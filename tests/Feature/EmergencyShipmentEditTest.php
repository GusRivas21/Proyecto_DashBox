<?php

use App\Models\Administrator;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Shipment;
use App\Models\User;
use App\Models\Zone;
use App\Services\EmergencyShipmentService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withoutVite();
    $this->seed(DatabaseSeeder::class);
    $this->admin = Administrator::firstOrFail();
    $this->manager = Manager::firstOrFail();
    $this->company = Company::firstOrFail();
});

function hu10Shipment(Company $company, Manager $manager, string $status = 'registered'): Shipment
{
    $recipient = $company->recipients()->create(['name' => 'Claudia Pineda', 'address' => 'Calle Original']);

    return $company->shipments()->create([
        'recipient_id' => $recipient->id,
        'manager_id' => $manager->id,
        'status' => $status,
        'size' => 'small',
        'cargo_type' => 'neutral',
    ]);
}

function hu10Manager(Manager $reference, int $zone): Manager
{
    $user = User::create([
        'name' => 'Gerente HU10',
        'email' => Str::uuid().'@dashbox.test',
        'password' => Str::random(32),
    ])->assignRole('manager');

    return Manager::create([
        'id' => $user->id,
        'administrator_id' => $reference->administrator_id,
        'zone_id' => $zone,
        'first_name' => 'Gerente',
        'last_name' => 'Prueba',
        'national_id' => (string) (1234567800 + $user->id),
    ]);
}

function hu10Correction(Shipment $shipment, array $changes = []): array
{
    $service = app(EmergencyShipmentService::class);
    $shipment = $service->find(null, $shipment->id);

    return [
        'recipient_id' => $shipment->recipient_id,
        'address' => $shipment->deliveryAddress(),
        'status' => $shipment->status,
        'version' => $service->version($shipment),
        ...$changes,
    ];
}

test('admins can search all zones and managers can edit shipments handled by peers in their zone', function () {
    $peer = hu10Manager($this->manager, $this->manager->zone_id);
    $otherZone = Zone::whereKeyNot($peer->zone_id)->firstOrFail();
    $foreign = hu10Manager($this->manager, $otherZone->id);
    $local = hu10Shipment($this->company, $peer);
    $remote = hu10Shipment($this->company, $foreign);
    $code = 'DB-'.str_pad((string) $remote->id, 4, '0', STR_PAD_LEFT);

    $this->actingAs($this->manager->user)->get(route('emergency.index', ['search' => 'claudia', 'status' => 'registered']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('emergency/index')
            ->where('canEdit', true)
            ->has('shipments.data', 1)
            ->where('shipments.data.0.id', $local->id));
    $this->get(route('emergency.edit', $remote))->assertNotFound();
    $this->patchJson(route('emergency.update', $remote), hu10Correction($remote))->assertNotFound();
    $this->patch(route('emergency.update', $local), hu10Correction($local, ['address' => 'Dirección zona local']))
        ->assertRedirect(route('emergency.edit', $local));

    $this->actingAs($this->admin->user)->get(route('emergency.index', ['search' => $code]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('shipments.data', 1)
            ->where('shipments.data.0.code', $code)
            ->where('shipments.data.0.id', $remote->id));
    $this->patch(route('emergency.update', $remote), hu10Correction($remote, ['address' => 'Dirección segunda zona']))
        ->assertRedirect(route('emergency.edit', $remote));
    expect($remote->refresh()->delivery_address)->toBe('Dirección segunda zona');
    expect($local->auditLogs()->count())->toBe(2)
        ->and($remote->auditLogs()->count())->toBe(2);
});

test('a correction updates only one shipment and audits the full old and new values', function () {
    $shipment = hu10Shipment($this->company, $this->manager);
    $other = hu10Shipment($this->company, $this->manager);
    $previous = $shipment->recipient;
    $other->update(['recipient_id' => $previous->id]);
    $replacement = $this->company->recipients()->create(['name' => 'Nuevo Destinatario', 'address' => 'Dirección de su ficha']);
    $address = str_repeat('a', 255);
    $payload = hu10Correction($shipment, ['recipient_id' => $replacement->id, 'address' => $address, 'status' => 'cancelled']);

    $this->actingAs($this->manager->user)->patch(route('emergency.update', $shipment), $payload)
        ->assertRedirect(route('emergency.edit', $shipment))
        ->assertSessionHas('success');
    expect($shipment->refresh()->recipient_id)->toBe($replacement->id);
    expect($shipment->deliveryAddress())->toBe($address);
    expect($shipment->status)->toBe('cancelled');
    expect($other->fresh()->deliveryAddress())->toBe('Calle Original');
    expect($replacement->refresh()->address)->toBe('Dirección de su ficha');

    $entry = $shipment->auditLogs()->latest('id')->firstOrFail();
    expect($entry->user_id)->toBe($this->manager->id);
    expect($entry->logged_at->format('Y-m-d H:i'))->toBe(now()->format('Y-m-d H:i'));
    expect($entry->changes)->toEqual([
        'recipient' => ['before' => "#{$previous->id} · Claudia Pineda", 'after' => "#{$replacement->id} · Nuevo Destinatario"],
        'address' => ['before' => 'Calle Original', 'after' => $address],
        'status' => ['before' => 'registered', 'after' => 'cancelled'],
    ]);
    $this->get(route('emergency.edit', $shipment))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('emergency/edit')
            ->where('shipment.address', $address)
            ->where('allowedStatuses', ['cancelled'])
            ->where('audit.data.0.user', $this->manager->user->name)
            ->where('audit.data.0.changes.address.after', $address));
    $this->patchJson(route('emergency.update', $shipment), $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('version');
    $this->patch(route('emergency.update', $shipment), hu10Correction($shipment))->assertRedirect();
    expect($shipment->auditLogs()->count())->toBe(2);
});

test('emergency edits validate and audit package corrections without replacing the recipient', function () {
    $shipment = hu10Shipment($this->company, $this->manager);
    $update = route('emergency.update', $shipment);
    $edit = route('emergency.edit', $shipment);
    $this->actingAs($this->manager->user);
    $payload = hu10Correction($shipment, ['size' => 'large', 'cargo_type' => 'fragile']);

    $this->patchJson($update, [...$payload, 'size' => 'unknown', 'cargo_type' => 'unknown'])
        ->assertUnprocessable()->assertJsonValidationErrors(['size', 'cargo_type']);
    expect($shipment->auditLogs()->count())->toBe(1);

    // A classification change must invalidate the version even within the same timestamp.
    DB::table('shipments')->where('id', $shipment->id)->update(['size' => 'medium']);
    $this->patchJson($update, $payload)->assertUnprocessable()->assertJsonValidationErrors('version');

    $this->patch($update, hu10Correction($shipment, ['size' => 'large', 'cargo_type' => 'fragile']))
        ->assertRedirect($edit)->assertSessionHas('success');
    $this->get($edit)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('shipment.recipient_id', $shipment->recipient_id)
        ->where('shipment.address', 'Calle Original')
        ->where('shipment.status', 'registered')
        ->where('shipment.size', 'large')
        ->where('shipment.cargo_type', 'fragile')
        ->where('audit.data.0.changes.size.before', 'medium')
        ->where('audit.data.0.changes.size.after', 'large')
        ->where('audit.data.0.changes.cargo_type.before', 'neutral')
        ->where('audit.data.0.changes.cargo_type.after', 'fragile'));
    expect($shipment->auditLogs()->count())->toBe(2);
});

test('a historical shipment can keep its inactive recipient but cannot use another inactive recipient', function () {
    $shipment = hu10Shipment($this->company, $this->manager, 'delivered');
    $recipientId = $shipment->recipient_id;
    $shipment->recipient->delete();
    $other = $this->company->recipients()->create(['name' => 'Otro dado de baja', 'address' => 'Otra dirección']);
    $other->delete();
    $edit = route('emergency.edit', $shipment);
    $update = route('emergency.update', $shipment);
    $this->actingAs($this->admin->user);

    $this->get($edit)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('shipment.recipient', 'Claudia Pineda')
        ->where('shipment.address', 'Calle Original'));
    $payload = hu10Correction($shipment, ['size' => 'medium']);
    $this->patchJson($update, [...$payload, 'recipient_id' => $other->id])
        ->assertUnprocessable()->assertJsonValidationErrors('recipient_id');
    $this->patch($update, $payload)->assertRedirect($edit);
    expect($shipment->refresh()->recipient_id)->toBe($recipientId);
    expect($shipment->size)->toBe('medium');
});

test('state corrections respect assignment, evidence, and the return workflow', function () {
    $shipment = hu10Shipment($this->company, $this->manager);
    $url = route('emergency.update', $shipment);

    $this->actingAs($this->admin->user)->patchJson($url, hu10Correction($shipment, ['status' => 'assigned']))
        ->assertUnprocessable()->assertJsonValidationErrors('status');
    $shipment->update(['driver_id' => Driver::firstOrFail()->id, 'status' => 'assigned']);
    $this->patch($url, hu10Correction($shipment, ['status' => 'in_transit']))->assertRedirect();
    expect($shipment->refresh()->status)->toBe('in_transit');
    $this->patchJson($url, hu10Correction($shipment, ['status' => 'returned']))
        ->assertUnprocessable()->assertJsonValidationErrors('status');
    $this->patchJson($url, hu10Correction($shipment, ['status' => 'delivered']))
        ->assertUnprocessable()->assertJsonValidationErrors('status');
    $shipment->deliveryProofs()->create(['type' => 'signature', 'proof_date' => now()->toDateString()]);
    $pending = $shipment->shipmentReturns()->create(['status' => 'pending', 'reason' => 'Pendiente', 'return_date' => now()->toDateString()]);
    $this->patchJson($url, hu10Correction($shipment, ['status' => 'delivered']))
        ->assertUnprocessable()->assertJsonValidationErrors('status');
    $pending->update(['status' => 'rejected']);
    $this->patch($url, hu10Correction($shipment, ['status' => 'delivered']))->assertRedirect();
    expect($shipment->refresh()->status)->toBe('delivered');
    $this->patchJson($url, hu10Correction($shipment, ['status' => 'registered']))
        ->assertUnprocessable()->assertJsonValidationErrors('status');
    expect($shipment->auditLogs()->count())->toBe(4);
});

test('companies and transporters cannot access emergency edits and an inactive manager cannot save', function () {
    $shipment = hu10Shipment($this->company, $this->manager);
    $edit = route('emergency.edit', $shipment);
    $update = route('emergency.update', $shipment);
    $payload = hu10Correction($shipment);
    $this->get($edit)->assertRedirect(route('login'));
    $this->patchJson($update, $payload)->assertUnauthorized();

    foreach ([$this->company->user, Driver::firstOrFail()->user] as $user) {
        $user->givePermissionTo('emergency.view', 'emergency.edit');
        $this->actingAs($user)->get($edit)->assertForbidden();
        $this->patchJson($update, $payload)->assertForbidden();
    }

    $managerUser = $this->manager->user;
    $this->manager->delete();
    $this->actingAs($managerUser)->get($edit)->assertForbidden();
    $this->patchJson($update, $payload)->assertForbidden();
    expect($shipment->auditLogs()->count())->toBe(1);
});

test('a recipient from another company is rejected and a failed audit rolls back the correction', function () {
    $shipment = hu10Shipment($this->company, $this->manager);
    $secondUser = User::create(['name' => 'Otra empresa', 'email' => 'empresa-hu10@dashbox.test', 'password' => Str::random(32)]);
    $secondCompany = $this->company->replicate();
    $secondCompany->forceFill(['id' => $secondUser->id, 'name' => 'Segunda empresa', 'tax_id' => '987654321']);
    $secondCompany->save();
    $recipient = $secondCompany->recipients()->create(['name' => 'Destinatario ajeno', 'address' => 'Otra dirección']);

    $this->actingAs($this->admin->user)->patchJson(route('emergency.update', $shipment), hu10Correction($shipment, ['recipient_id' => $recipient->id]))
        ->assertUnprocessable()->assertJsonValidationErrors('recipient_id');
    DB::statement("ALTER TABLE audit_logs ADD CHECK (change_description <> 'Edición de emergencia del envío')");

    $this->from(route('emergency.edit', $shipment))->patch(route('emergency.update', $shipment), hu10Correction($shipment, ['address' => 'No debe guardarse']))
        ->assertRedirect(route('emergency.edit', $shipment))
        ->assertSessionHas('error')
        ->assertSessionMissing('success');
    expect($shipment->fresh()->deliveryAddress())->toBe('Calle Original');
    expect($shipment->auditLogs()->count())->toBe(1);
});
