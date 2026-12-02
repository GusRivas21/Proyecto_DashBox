<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCompanyRequest;
use App\Http\Requests\UpdateCompanyRequest;
use Illuminate\Http\Request;
use App\Models\Company;
use App\Models\Zone;
use App\Services\CompanyService;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Inertia\Inertia;


class CompanyController extends Controller implements HasMiddleware
{
    /**
     * Display a listing of the resource.
     */
    public static function middleware(): array
    {
        return [
            new Middleware('can:companies.view', only: ['index']),
            new Middleware('can:companies.create', only: ['create', 'store']),
            new Middleware('can:companies.edit', only: ['edit', 'update']),
            new Middleware('can:companies.deactivate', only: ['destroy']),
            new Middleware('can:companies.activate', only: ['activate'])
        ];
    }

    public function index(Request $request, CompanyService $service)
    {
        $filters = [
            'search' => trim((string) $request->query('search', '')),
            'status' => in_array($request->query('status'), ['active', 'inactive'])
                ? $request->query('status')
                : 'all',
        ];

        $companies = $service->paginate($filters)
            ->withQueryString()
            ->through(fn ($c) => [
                'id'         => $c->id,
                'name'       => $c->name,
                'legal_name' => $c->legal_name,
                'tax_id'     => $c->tax_id,
                'phone'      => $c->phone,

                'user' => $c->user ? [
                    'name'  => $c->user->name,
                    'email' => $c->user->email,
                ] : null,

                'zone' => $c->zone ? [
                    'department' => $c->zone->department,
                    'district'   => $c->zone->district,
                ] : null,

                'active' => $c->deleted_at === null,
            ]);

        return Inertia::render('companies/index', [
            'companies' => $companies,
            'filters'   => $filters,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return Inertia::render('companies/create', [
            'zones' => Zone::orderBy('department')
            ->orderBy('district')
            ->get(['id', 'department','district']),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreCompanyRequest $request, CompanyService $service)
    {
        try {
            $service->register([
                ...$request->validated(),
                'administrator_id' => $request->user()->id,
            ]);

            return redirect()
                ->route('companies.index')
                ->with('success', 'Empresa registrada correctamente.');

        } catch (\Exception $e) {

            report($e);

            return redirect()
                ->back()
                ->with('error', 'No se pudo registrar la empresa. Inténtalo nuevamente.')
                ->withInput();
        }
    }
   
    public function edit(int $company, CompanyService $service)
    {
        try {
            $company = $service->findActive($company);

            return Inertia::render('companies/edit', [
                'company' => [
                    'id'         => $company->id,
                    'legal_name' => $company->legal_name,
                    'name'       => $company->name,
                    'tax_id'     => $company->tax_id,
                    'phone'      => $company->phone,
                    'zone_id'    => $company->zone_id,
                    'email'      => $company->user?->email,
                ],
                'zones' => Zone::orderBy('department')
                    ->orderBy('district')
                    ->get(['id', 'department', 'district']),
            ]);

        } catch (DomainException $e) {

            return redirect()
                ->route('companies.index')
                ->with('error', $e->getMessage());
        }
    }

    public function update(UpdateCompanyRequest $request, int $company, CompanyService $service)
    {
        try {
            $service->update($company, $request->validated());

            return redirect()
                ->route('companies.index')
                ->with('success', 'Empresa actualizada correctamente.');

        } catch (ModelNotFoundException $e) {

            abort(404);

        } catch (DomainException $e) {

            return redirect()
                ->route('companies.index')
                ->with('error', $e->getMessage());

        } catch (\Exception $e) {

            report($e);

            return redirect()
                ->back()
                ->with('error', 'No se pudo actualizar la empresa. Inténtalo nuevamente.')
                ->withInput();
        }
    }
    /**
     * Remove the specified resource from storage.
     */
    public function destroy(int $company, CompanyService $companyService)
    {
        $companyService->deactivate($company);

        return redirect()
            ->route('companies.index')
            ->with('success', 'Empresa desactivada correctamente.');
    }

    public function activate(int $company, CompanyService $service)
    {
        try {
            $service->activate($company);

            return redirect()
                ->route('companies.index')
                ->with('success', 'Empresa activada correctamente.');

        } catch (ModelNotFoundException $e) {

            abort(404);

        } catch (DomainException $e) {

            return redirect()
                ->route('companies.index')
                ->with('error', $e->getMessage());

        } catch (\Exception $e) {

            report($e);

            return redirect()
                ->back()
                ->with('error', 'No se pudo activar la empresa. Inténtalo nuevamente.');
        }
    }
}
