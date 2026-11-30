<?php

use App\Models\Driver;
use App\Models\Manager;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\Zone;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\Support\TransporterTestSeeder;

beforeEach(function () {
    $this->withoutVite();
    $this->seed(TransporterTestSeeder::class);
    $this->manager = Manager::firstOrFail();
});

function hu6Registration(Manager $manager, array $overrides = []): array
{
    return [
        'email' => 'NUEVO.TRANSPORTISTA@example.test',
        'password' => 'PrimeraClave81',
        'password_confirmation' => 'PrimeraClave81',
        'first_name' => 'Ana',
        'last_name' => 'Pérez',
        'national_id' => '12345679-2',
        'license_number' => 'LIC-NUEVA-71',
        'phone' => '7000-0171',
        'manager_id' => $manager->id,
        ...$overrides,
    ];
}

function hu6RegistrationVehicle(Manager $manager, string $plate, string $status = 'available'): Vehicle
{
    return Vehicle::create([
        'manager_id' => $manager->id,
        'plate' => $plate,
        'brand' => 'Marca',
        'model' => 'Modelo',
        'year' => 2020,
        'capacity' => 2000,
        'status' => $status,
    ]);
}

function hu6ForeignManager(Manager $manager): Manager
{
    $user = User::create([
        'name' => 'Gerente ajeno',
        'email' => 'gerente-ajeno@example.test',
        'password' => 'CuentaPrueba99',
    ])->assignRole('manager');

    return Manager::create([
        'id' => $user->id,
        'administrator_id' => $manager->administrator_id,
        'zone_id' => Zone::whereKeyNot($manager->zone_id)->firstOrFail()->id,
        'first_name' => 'Gerente',
        'last_name' => 'Ajeno',
        'national_id' => '1234567898',
    ]);
}

test('a manager registers a driver and an account that can sign in with the provided credentials', function () {
    $vehicle = hu6RegistrationVehicle($this->manager, 'P100501');
    hu6RegistrationVehicle($this->manager, 'P100502', 'under_maintenance');
    hu6RegistrationVehicle(hu6ForeignManager($this->manager), 'P100503');
    $data = hu6Registration($this->manager, ['vehicle_id' => $vehicle->id, 'role' => 'administrator']);

    $this->actingAs($this->manager->user)->get(route('transporters.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('transporters/create')
            ->where('managerZone.id', $this->manager->zone_id)
            ->where('managerId', $this->manager->id)
            ->has('options.managers', 1)
            ->has('options.vehicles', 1)
            ->where('options.vehicles.0.id', $vehicle->id));

    $this->post(route('transporters.store'), $data)
        ->assertRedirect(route('transporters.index'))
        ->assertSessionHas('success');

    $user = User::where('email', 'nuevo.transportista@example.test')->sole();
    expect($user->getRoleNames()->all())->toBe(['transporter']);
    expect($user->password)->not->toBe($data['password']);
    expect(Hash::check($data['password'], $user->password))->toBeTrue();

    $driver = Driver::findOrFail($user->id);
    expect($driver->zone_id)->toBe($this->manager->zone_id);
    expect($driver->manager_id)->toBe($this->manager->id);
    expect($driver->vehicle_id)->toBe($vehicle->id);
    expect($vehicle->refresh()->status)->toBe('assigned');

    $this->post(route('logout'));
    $this->post(route('login'), ['email' => $user->email, 'password' => $data['password']])
        ->assertRedirect(route('dashboard', absolute: false));
    $this->assertAuthenticatedAs($user);
});

test('a vehicle is optional and overrides outside the authenticated zone are rejected', function () {
    $otherManager = hu6ForeignManager($this->manager);
    $outside = hu6RegistrationVehicle($otherManager, 'P100511');
    $unavailable = hu6RegistrationVehicle($this->manager, 'P100512', 'under_maintenance');
    $url = route('transporters.store');
    $this->actingAs($this->manager->user);

    foreach ([
        'zone_id' => $otherManager->zone_id,
        'manager_id' => $otherManager->id,
        'vehicle_id' => $outside->id,
    ] as $field => $value) {
        $this->postJson($url, hu6Registration($this->manager, [$field => $value]))
            ->assertUnprocessable()->assertJsonValidationErrors($field);
    }
    $this->postJson($url, hu6Registration($this->manager, ['vehicle_id' => $unavailable->id]))
        ->assertUnprocessable()->assertJsonValidationErrors('vehicle_id');
    $this->assertDatabaseMissing('users', ['email' => 'nuevo.transportista@example.test']);
    expect($outside->refresh()->status)->toBe('available');

    $this->post($url, hu6Registration($this->manager, ['vehicle_id' => null]))->assertRedirect(route('transporters.index'));
    expect(User::where('email', 'nuevo.transportista@example.test')->sole()->driver->vehicle_id)->toBeNull();
});

test('registration catches duplicates even when legacy document or phone formatting differs', function () {
    $existing = Driver::firstOrFail();
    $existing->update(['national_id' => '123456792', 'license_number' => 'lic-nueva-71', 'phone' => '(7000) 0171']);
    $existing->user->update(['email' => 'Nuevo.Transportista@example.test']);
    $existing->delete();
    $existing->user->delete();
    $this->actingAs($this->manager->user);

    $this->postJson(route('transporters.store'), hu6Registration($this->manager))
        ->assertUnprocessable()->assertJsonValidationErrors(['national_id', 'license_number', 'phone']);

    $this->postJson(route('transporters.store'), hu6Registration($this->manager, [
        'national_id' => '12345679-3', 'license_number' => 'LIC-NUEVA-72', 'phone' => '7000-0172',
    ]))->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->assertDatabaseCount('drivers', 1);
});

test('phone and the initial password are validated without flashing the password back to the session', function () {
    $this->actingAs($this->manager->user)->from(route('transporters.create'))
        ->post(route('transporters.store'), hu6Registration($this->manager, ['phone' => '', 'password_confirmation' => 'otraClave123']))
        ->assertRedirect(route('transporters.create'))
        ->assertSessionHasErrors(['phone', 'password'])
        ->assertSessionMissing('_old_input.password')
        ->assertSessionMissing('_old_input.password_confirmation');
    $this->assertDatabaseMissing('users', ['email' => 'nuevo.transportista@example.test']);
});

test('registration requires the manager role and creation permission', function () {
    $url = route('transporters.store');
    $data = hu6Registration($this->manager);
    $this->postJson($url, $data)->assertUnauthorized();

    $driverUser = Driver::firstOrFail()->user;
    $driverUser->givePermissionTo('transporters.view', 'transporters.create');
    $this->actingAs($driverUser)->get(route('transporters.create'))->assertForbidden();
    $this->postJson($url, $data)->assertForbidden();

    Role::findByName('manager')->revokePermissionTo('transporters.create');
    $this->actingAs($this->manager->user)->get(route('transporters.create'))->assertForbidden();
    $this->postJson($url, $data)->assertForbidden();
});

test('a failed driver write rolls back the new user and vehicle assignment', function () {
    $vehicle = hu6RegistrationVehicle($this->manager, 'P100521');
    DB::statement("ALTER TABLE drivers ADD CHECK (license_number <> 'LIC-NUEVA-71')");

    $this->actingAs($this->manager->user)->from(route('transporters.create'))
        ->post(route('transporters.store'), hu6Registration($this->manager, ['vehicle_id' => $vehicle->id]))
        ->assertRedirect(route('transporters.create'))
        ->assertSessionHas('error')
        ->assertSessionMissing('success');

    $this->assertDatabaseMissing('users', ['email' => 'nuevo.transportista@example.test']);
    expect($vehicle->refresh()->status)->toBe('available');
    $this->assertDatabaseCount('drivers', 1);
});
