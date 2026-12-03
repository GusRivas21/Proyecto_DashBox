<?php

use App\Models\AuditLog;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Shipment;
use App\Models\User;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

beforeEach(function () {
    $this->withoutVite();
    $this->seed(Database\Seeders\DatabaseSeeder::class);
    $this->company = Company::firstOrFail();
    $this->manager = Manager::firstOrFail();
});

function hu18CreateDriver(Manager $manager, bool $transporter = true, bool $permission = true): User
{
    $user = User::create([
        'name' => 'Transportista HU-18',
        'email' => Str::uuid().'@dashbox.test',
        'password' => Str::random(32),
    ]);

    $driver = new Driver([
        'zone_id' => $manager->zone_id,
        'manager_id' => $manager->id,
        'first_name' => 'Transportista',
        'last_name' => 'HU-18',
        'national_id' => str_pad((string) $user->id, 10, '0', STR_PAD_LEFT),
        'license_number' => 'HU18-'.$user->id,
        'phone' => '7000-0000',
    ]);
    $driver->id = $user->id;
    $driver->save();

    if ($transporter) {
        $user->assignRole('transporter');
    }
    if ($permission) {
        $user->givePermissionTo('shipments.update_status');
    }

    app(PermissionRegistrar::class)->forgetCachedPermissions();

    return $user;
}

function hu18CreateShipment(Company $company, Manager $manager, User $driver, string $status): Shipment
{
    $recipient = $company->recipients()->create([
        'name' => 'Destinatario HU-18',
        'address' => 'San Salvador',
        'contact' => '7000-0000',
    ]);

    return Shipment::create([
        'company_id' => $company->id,
        'recipient_id' => $recipient->id,
        'manager_id' => $manager->id,
        'driver_id' => $driver->id,
        'size' => 'small',
        'cargo_type' => 'neutral',
        'status' => $status,
    ]);
}

it('requires an authenticated user to register a delivery', function () {
    $this->patch(route('assigned-shipments.deliver', 1))->assertRedirect(route('login'));
});

it('requires the transporter role and the existing status permission', function () {
    $user = hu18CreateDriver($this->manager, transporter: false);
    $shipment = hu18CreateShipment($this->company, $this->manager, $user, 'assigned');

    $this->actingAs($user)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.deliver', $shipment))
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error', 'Solo un transportista puede registrar una entrega.');
    expect($shipment->fresh()->status)->toBe('assigned');

    Role::findByName('transporter')->revokePermissionTo('shipments.update_status');
    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $transporterWithoutPermission = hu18CreateDriver($this->manager, permission: false);
    $otherShipment = hu18CreateShipment($this->company, $this->manager, $transporterWithoutPermission, 'assigned');
    $this->actingAs($transporterWithoutPermission)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.deliver', $otherShipment))
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error', 'No tienes permiso para registrar entregas.');
    expect($otherShipment->fresh()->status)->toBe('assigned');
});

it('does not allow a transporter to deliver another drivers shipment', function () {
    $owner = hu18CreateDriver($this->manager);
    $otherDriver = hu18CreateDriver($this->manager);
    $shipment = hu18CreateShipment($this->company, $this->manager, $owner, 'in_transit');

    $this->actingAs($otherDriver)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.deliver', $shipment))
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error', 'Este envío no está asignado a tu cuenta.');

    expect($shipment->fresh()->status)->toBe('in_transit');
    $this->assertDatabaseCount('audit_logs', 0);
});

it('delivers shipments assigned or in transit and writes the transition audit', function (string $status) {
    $driver = hu18CreateDriver($this->manager);
    $shipment = hu18CreateShipment($this->company, $this->manager, $driver, $status);

    $this->actingAs($driver)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.deliver', $shipment))
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('success');

    expect($shipment->fresh()->status)->toBe('delivered');
    $this->assertDatabaseHas('audit_logs', [
        'shipment_id' => $shipment->id,
        'user_id' => $driver->id,
        'change_description' => 'Entrega registrada por el transportista',
    ]);

    $audit = AuditLog::query()->where('shipment_id', $shipment->id)->firstOrFail();
    expect($audit->logged_at)->not->toBeNull()
        ->and($audit->user_id)->toBe($driver->id)
        ->and($audit->change_description)->toBe('Entrega registrada por el transportista');
})->with(['assigned', 'in_transit']);

it('rejects states outside the delivery workflow without changing them', function (string $status) {
    $driver = hu18CreateDriver($this->manager);
    $shipment = hu18CreateShipment($this->company, $this->manager, $driver, $status);

    $this->actingAs($driver)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.deliver', $shipment))
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error');

    expect($shipment->fresh()->status)->toBe($status);
    $this->assertDatabaseCount('audit_logs', 0);
})->with(['delivered', 'returned', 'registered']);

it('shows only the authenticated transporters delivered shipments and delivery details', function () {
    $driver = hu18CreateDriver($this->manager);
    $otherDriver = hu18CreateDriver($this->manager);
    $delivered = hu18CreateShipment($this->company, $this->manager, $driver, 'assigned');
    $foreignDelivered = hu18CreateShipment($this->company, $this->manager, $otherDriver, 'in_transit');

    $this->actingAs($driver)->patch(route('assigned-shipments.deliver', $delivered));
    $this->actingAs($otherDriver)->patch(route('assigned-shipments.deliver', $foreignDelivered));

    $audit = AuditLog::where('shipment_id', $delivered->id)->firstOrFail();

    $this->actingAs($driver)
        ->get(route('deliveries.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('deliveries/index')
            ->has('deliveries.data', 1)
            ->where('deliveries.data.0.id', $delivered->id)
            ->where('deliveries.data.0.status', 'delivered')
            ->where('deliveries.data.0.delivered_at', $audit->logged_at->toIso8601String())
            ->where('deliveries.data.0.recipient', 'Destinatario HU-18'));

    $this->actingAs($driver)
        ->get(route('deliveries.show', $delivered))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('deliveries/show')
            ->where('delivery.id', $delivered->id)
            ->where('delivery.delivered_at', $audit->logged_at->toIso8601String())
            ->where('delivery.status', 'delivered'));

    $this->actingAs($driver)
        ->get(route('deliveries.show', $foreignDelivered))
        ->assertNotFound();
});

it('rolls back the status update if audit creation fails', function () {
    $driver = hu18CreateDriver($this->manager);
    $shipment = hu18CreateShipment($this->company, $this->manager, $driver, 'in_transit');

    AuditLog::creating(function () {
        throw new RuntimeException('Audit write failed');
    });

    $this->actingAs($driver)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.deliver', $shipment))
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error');

    expect($shipment->fresh()->status)->toBe('in_transit');
    $this->assertDatabaseCount('audit_logs', 0);
});
