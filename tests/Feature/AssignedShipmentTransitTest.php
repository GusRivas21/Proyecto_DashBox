<?php

use App\Models\AuditLog;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Recipient;
use App\Models\Shipment;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Spatie\Permission\Models\Permission;

beforeEach(function () {
    $this->withoutVite();
    $this->seed(DatabaseSeeder::class);
    $this->manager = Manager::query()->firstOrFail();
    $this->company = Company::query()->firstOrFail();
    $this->recipient = $this->company->recipients()->create([
        'name' => 'Destinatario HU-16',
        'address' => 'San Salvador, Centro',
        'contact' => '7000-0000',
    ]);
    $this->transporter = hu16CreateTransporter($this->manager);
});

function hu16CreateTransporter(Manager $manager): User
{
    $user = User::factory()->create();
    $user->assignRole('transporter');

    $driver = new Driver([
        'zone_id' => $manager->zone_id,
        'manager_id' => $manager->id,
        'first_name' => 'Transportista',
        'last_name' => 'HU-16',
        'national_id' => str_pad((string) $user->id, 10, '0', STR_PAD_LEFT),
        'license_number' => 'HU16-'.$user->id,
        'phone' => '7000-0000',
    ]);
    $driver->id = $user->id;
    $driver->save();

    return $user;
}

function hu16CreateShipment(Company $company, Manager $manager, Recipient $recipient, User $driver, string $status = 'assigned'): Shipment
{
    return $company->shipments()->create([
        'recipient_id' => $recipient->id,
        'manager_id' => $manager->id,
        'driver_id' => $driver->id,
        'size' => 'small',
        'cargo_type' => 'fragile',
        'status' => $status,
    ]);
}

it('marks one assigned shipment in transit and records its audit entry', function () {
    $shipment = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter);

    $this->actingAs($this->transporter)
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [$shipment->id]])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($shipment->refresh()->status)->toBe('in_transit');

    $this->assertDatabaseHas('audit_logs', [
        'shipment_id' => $shipment->id,
        'user_id' => $this->transporter->id,
        'change_description' => 'El transportista marcó el envío como En camino.',
    ]);
    expect(AuditLog::query()->where('shipment_id', $shipment->id)->value('logged_at'))->not->toBeNull();
});

it('marks a selected group in transit and records an audit entry for each shipment', function () {
    $first = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter);
    $second = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter);
    $shipmentIds = [$first->id, $second->id];

    $this->actingAs($this->transporter)
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => $shipmentIds])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($first->refresh()->status)->toBe('in_transit')
        ->and($second->refresh()->status)->toBe('in_transit')
        ->and(AuditLog::query()->whereIn('shipment_id', $shipmentIds)->count())->toBe(2);
});

it('rejects a user without the transporter role', function () {
    $shipment = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter);
    $user = User::factory()->create();
    $user->givePermissionTo(Permission::findByName('shipments.update_status', 'web'));

    $this->actingAs($user)
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [$shipment->id]])
        ->assertForbidden();

    expect($shipment->refresh()->status)->toBe('assigned');
});

it('rejects a transporter account without an active driver profile', function () {
    $user = hu16CreateTransporter($this->manager);
    $shipment = hu16CreateShipment($this->company, $this->manager, $this->recipient, $user);
    Driver::query()->findOrFail($user->id)->delete();

    $this->actingAs($user)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [$shipment->id]])
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error', 'No se encontró un perfil de transportista activo para tu cuenta.');

    expect($shipment->refresh()->status)->toBe('assigned');
});

it('does not allow a transporter to update another transporters shipment', function () {
    $otherTransporter = hu16CreateTransporter($this->manager);
    $shipment = hu16CreateShipment($this->company, $this->manager, $this->recipient, $otherTransporter);

    $this->actingAs($this->transporter)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [$shipment->id]])
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error');

    expect($shipment->refresh()->status)->toBe('assigned')
        ->and(AuditLog::query()->where('shipment_id', $shipment->id)->exists())->toBeFalse();
});

it('keeps the whole selection unchanged when one shipment is not assigned', function () {
    $assigned = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter);
    $inTransit = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter, 'in_transit');

    $this->actingAs($this->transporter)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [$assigned->id, $inTransit->id]])
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error');

    expect($assigned->refresh()->status)->toBe('assigned')
        ->and($inTransit->refresh()->status)->toBe('in_transit')
        ->and(AuditLog::query()->whereIn('shipment_id', [$assigned->id, $inTransit->id])->count())->toBe(0);
});

it('keeps the selection unchanged when one shipment does not exist', function () {
    $assigned = hu16CreateShipment($this->company, $this->manager, $this->recipient, $this->transporter);

    $this->actingAs($this->transporter)
        ->from(route('assigned-shipments.index'))
        ->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [$assigned->id, 999999]])
        ->assertRedirect(route('assigned-shipments.index'))
        ->assertSessionHas('error');

    expect($assigned->refresh()->status)->toBe('assigned')
        ->and(AuditLog::query()->where('shipment_id', $assigned->id)->exists())->toBeFalse();
});

it('requires authentication for the status update', function () {
    $this->patch(route('assigned-shipments.update-status'), ['shipment_ids' => [1]])
        ->assertRedirect(route('login'));
});
