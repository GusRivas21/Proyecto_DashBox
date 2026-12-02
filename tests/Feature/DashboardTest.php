<?php

use App\Models\Administrator;
use App\Models\Company;
use App\Models\Manager;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

test('authenticated users can visit the dashboard', function () {
    $this->actingAs(User::factory()->create());

    $this->get('/dashboard')->assertOk()->assertInertia(fn (Assert $page) => $page->component('dashboard')->missing('overview'));
});

test('an active administrator sees live figures and recent shipments', function () {
    $this->withoutVite();
    $this->seed(DatabaseSeeder::class);
    $admin = Administrator::firstOrFail();
    $company = Company::firstOrFail();
    $manager = Manager::firstOrFail();
    $recipient = $company->recipients()->create(['name' => 'Persona de prueba', 'address' => 'Dirección de prueba']);
    $data = ['recipient_id' => $recipient->id, 'manager_id' => $manager->id, 'size' => 'small', 'cargo_type' => 'neutral'];
    $company->shipments()->create([...$data, 'status' => 'registered']);
    $recent = $company->shipments()->create([...$data, 'status' => 'in_transit']);

    $this->actingAs($admin->user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard/admin')
        ->where('overview.shipments', 2)
        ->where('overview.pending', 1)
        ->where('overview.inTransit', 1)
        ->where('overview.companies', 1)
        ->where('overview.managers', 1)
        ->where('canViewReports', true)
        ->has('statuses', 6)
        ->has('recentShipments', 2)
        ->where('recentShipments.0.id', $recent->id)
        ->where('recentShipments.0.statusLabel', 'En camino')
        ->where('recentShipments.0.company', $company->name));

    $this->actingAs($manager->user)->get(route('dashboard'))
        ->assertOk()->assertInertia(fn (Assert $page) => $page->component('dashboard')->missing('overview'));
});
