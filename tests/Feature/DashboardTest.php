<?php

use App\Models\Administrator;
use App\Models\Company;
use App\Models\DeliveryProof;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Shipment;
use App\Models\User;
use App\Models\Zone;
use Database\Seeders\DatabaseSeeder;
use Inertia\Testing\AssertableInertia as Assert;

function createDashboardShipment(Company $company, Manager $manager, string $status, ?int $driverId = null): Shipment
{
    $recipient = $company->recipients()->create(['name' => 'Destinatario', 'address' => 'Dirección de prueba']);

    return $company->shipments()->create([
        'recipient_id' => $recipient->id,
        'manager_id' => $manager->id,
        'driver_id' => $driverId,
        'size' => 'small',
        'cargo_type' => 'neutral',
        'status' => $status,
    ]);
}

test('guests are redirected to the login page', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

test('authenticated users without a supported role retain the generic dashboard', function () {
    $this->actingAs(User::factory()->create());

    $this->get('/dashboard')->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('dashboard')->missing('overview'));
});

test('administrator sees live global totals, five displayed states and completed deliveries', function () {
    $this->withoutVite()->seed(DatabaseSeeder::class);
    $admin = Administrator::firstOrFail();
    $company = Company::firstOrFail();
    $manager = Manager::firstOrFail();
    createDashboardShipment($company, $manager, 'registered');
    $delivered = createDashboardShipment($company, $manager, 'delivered');
    DeliveryProof::create([
        'shipment_id' => $delivered->id,
        'user_id' => $admin->id,
        'proof_date' => now(),
        'type' => 'signature',
    ]);

    $this->actingAs($admin->user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard/admin')
        ->where('overview.companies', 1)
        ->where('overview.managers', 1)
        ->where('overview.deliveries', 1)
        ->where('overview.zonesWithManager', 1)
        ->has('statuses', 5)
        ->where('deliveries.0.id', $delivered->id)
        ->where('access.audit', '/audit-logs'));
});

test('company dashboard and shipment detail only expose its own shipments', function () {
    $this->withoutVite()->seed(DatabaseSeeder::class);
    $company = Company::firstOrFail();
    $manager = Manager::firstOrFail();
    $own = createDashboardShipment($company, $manager, 'registered');

    $otherUser = User::factory()->create(['name' => 'Otra empresa']);
    $otherCompany = Company::forceCreate([
        'id' => $otherUser->id,
        'zone_id' => $company->zone_id,
        'administrator_id' => $company->administrator_id,
        'legal_name' => 'Otra Empresa S.A.',
        'name' => 'Otra Empresa',
        'tax_id' => '9999-999999-999-9',
    ]);
    $foreign = createDashboardShipment($otherCompany, $manager, 'registered');

    $this->actingAs($company->user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard/company')
        ->where('overview.shipments', 1)
        ->where('recentShipments.0.id', $own->id));

    $this->get(route('shipments.show', $own))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('shipments/show')->where('shipment.id', $own->id));
    $this->get(route('shipments.show', $foreign))->assertNotFound();
});

test('manager dashboard counts and lists only pending shipments from its zone', function () {
    $this->withoutVite()->seed(DatabaseSeeder::class);
    $manager = Manager::firstOrFail();
    $company = Company::firstOrFail();
    $pending = createDashboardShipment($company, $manager, 'registered');

    $otherZone = Zone::firstOrCreate(['department' => 'Usulután', 'district' => 'Usulután']);
    $otherUser = User::factory()->create();
    $otherCompany = Company::forceCreate([
        'id' => $otherUser->id,
        'zone_id' => $otherZone->id,
        'administrator_id' => $company->administrator_id,
        'legal_name' => 'Empresa de otra zona',
        'name' => 'Empresa de otra zona',
        'tax_id' => '8888-888888-888-8',
    ]);
    createDashboardShipment($otherCompany, $manager, 'registered');

    $this->actingAs($manager->user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard/manager')
        ->where('overview.pending', 1)
        ->has('pendingShipments', 1)
        ->where('pendingShipments.0.id', $pending->id)
        ->where('access.assign', '/unassigned-shipments'));
});

test('transporter dashboard and active shipment details are limited to its assignments', function () {
    $this->withoutVite()->seed(DatabaseSeeder::class);
    $driver = Driver::firstOrFail();
    $manager = Manager::firstOrFail();
    $company = Company::firstOrFail();
    $own = createDashboardShipment($company, $manager, 'assigned', $driver->id);

    $otherUser = User::factory()->create(['name' => 'Transportista ajeno']);
    $otherUser->syncRoles('transporter');
    Driver::forceCreate([
        'id' => $otherUser->id,
        'zone_id' => $driver->zone_id,
        'manager_id' => $driver->manager_id,
        'first_name' => 'Otro',
        'last_name' => 'Transportista',
        'national_id' => '1234567898',
        'license_number' => 'LIC-9999',
        'phone' => '70000099',
    ]);
    $foreign = createDashboardShipment($company, $manager, 'in_transit', $otherUser->id);

    $this->actingAs($driver->user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard/transporter')
        ->where('overview.assigned', 1)
        ->where('overview.inTransit', 0)
        ->has('activeShipments', 1)
        ->where('activeShipments.0.id', $own->id));

    $this->get(route('assigned-shipments.show', $own))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('assigned-shipments/show')->where('shipment.id', $own->id));
    $this->get(route('assigned-shipments.show', $foreign))->assertNotFound();
});
