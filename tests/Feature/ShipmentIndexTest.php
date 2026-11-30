<?php

use App\Models\Administrator;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Recipient;
use App\Models\Shipment;
use App\Models\User;
use App\Models\Zone;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

function hu12ShipmentContext(): array
{
    $zone = Zone::create([
        'department' => 'San Salvador',
        'district' => 'Centro',
    ]);

    $administratorUser = hu12CreateUser();
    Administrator::create([
        'id' => $administratorUser->id,
        'first_name' => 'Admin',
        'last_name' => 'Test',
    ]);

    $managerUser = hu12CreateUser();
    Manager::create([
        'id' => $managerUser->id,
        'administrator_id' => $administratorUser->id,
        'zone_id' => $zone->id,
        'first_name' => 'Manager',
        'last_name' => 'Test',
        'national_id' => '0101010101',
    ]);

    $companyUser = hu12CreateUser();
    $company = new Company([
        'zone_id' => $zone->id,
        'administrator_id' => $administratorUser->id,
        'legal_name' => 'Empresa de prueba, S.A. de C.V.',
        'name' => 'Empresa de prueba',
        'tax_id' => '0614-TEST-001',
    ]);
    $company->id = $companyUser->id;
    $company->save();

    $recipient = Recipient::create([
        'company_id' => $company->id,
        'name' => 'Destinatario de prueba',
        'address' => 'San Salvador, Centro',
        'contact' => '2222-0000',
    ]);

    return compact('administratorUser', 'company', 'managerUser', 'recipient', 'zone');
}

function hu12CreateUser(): User
{
    return User::create([
        'name' => 'HU-12 test user',
        'email' => Str::uuid().'@example.test',
        'password' => 'test-password',
    ]);
}

function hu12CreateDriver(array $context): User
{
    $user = hu12CreateUser();

    $driver = new Driver([
        'zone_id' => $context['zone']->id,
        'manager_id' => $context['managerUser']->id,
        'first_name' => 'Transportista',
        'last_name' => 'Prueba',
        'national_id' => str_pad((string) $user->id, 10, '0', STR_PAD_LEFT),
        'license_number' => 'LIC-'.$user->id,
        'phone' => '7000-0000',
    ]);
    $driver->id = $user->id;
    $driver->save();

    return $user;
}

function hu12GrantPermission(User $user, string $roleName): void
{
    $permission = Permission::findOrCreate('shipments.view', 'web');
    $role = Role::findOrCreate($roleName, 'web');
    $role->syncPermissions([$permission]);
    $user->assignRole($role);

    app(PermissionRegistrar::class)->forgetCachedPermissions();
}

function hu12CreateShipment(array $context, User $driver, string $status): Shipment
{
    return Shipment::create([
        'company_id' => $context['company']->id,
        'recipient_id' => $context['recipient']->id,
        'manager_id' => $context['managerUser']->id,
        'driver_id' => $driver->id,
        'size' => 'Mediano',
        'cargo_type' => 'Paquete',
        'status' => $status,
    ]);
}

it('returns only assigned shipments for the authenticated transporter', function () {
    $context = hu12ShipmentContext();
    $driver = hu12CreateDriver($context);
    $otherDriver = hu12CreateDriver($context);
    hu12GrantPermission($driver, 'transporter');

    $assignedShipment = hu12CreateShipment($context, $driver, 'assigned');
    hu12CreateShipment($context, $driver, 'in_transit');
    hu12CreateShipment($context, $otherDriver, 'assigned');

    $this->actingAs($driver)
        ->get(route('shipments.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('shipments/index')
            ->has('shipments.data', 1)
            ->where('shipments.data.0.id', $assignedShipment->id)
            ->where('shipments.data.0.status', 'assigned')
            ->where('shipments.data.0.company.name', $context['company']->name)
            ->where('shipments.data.0.recipient.address', $context['recipient']->address));
});

it('shows an empty paginated list when the transporter has no pending shipments', function () {
    $context = hu12ShipmentContext();
    $driver = hu12CreateDriver($context);
    hu12GrantPermission($driver, 'transporter');
    hu12CreateShipment($context, $driver, 'delivered');

    $this->actingAs($driver)
        ->get(route('shipments.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('shipments/index')
            ->has('shipments.data', 0));
});

it('denies users with the view permission who do not have the transporter role', function () {
    $user = hu12CreateUser();
    hu12GrantPermission($user, 'company');

    $this->actingAs($user)
        ->get(route('shipments.index'))
        ->assertForbidden();
});

it('requires authentication', function () {
    $this->get(route('shipments.index'))
        ->assertRedirect(route('login'));
});

it('denies a transporter without an associated driver record', function () {
    $user = hu12CreateUser();
    hu12GrantPermission($user, 'transporter');

    $this->actingAs($user)
        ->get(route('shipments.index'))
        ->assertForbidden();
});
