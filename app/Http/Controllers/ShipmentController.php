<?php

namespace App\Http\Controllers;

<<<<<<< HEAD
use App\Http\Requests\StoreShipmentRequest;
use App\Http\Requests\UpdateShipmentRequest;
use App\Models\Company;
use App\Models\Shipment;
use App\Services\ShipmentService;
use DomainException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ShipmentController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('can:shipments.view', only: ['index']),
            new Middleware('can:shipments.create', only: ['create', 'store']),
            new Middleware('can:shipments.edit', only: ['edit', 'update']),
            new Middleware('can:shipments.delete', only: ['destroy']),
        ];
    }

    /**
     * El id de la empresa es el id del usuario con el que se inicia sesión.
     */
    private function companyId(Request $request): int
    {
        return $request->user()->id;
    }

    public function index(Request $request, ShipmentService $service)
    {
        $companyId = $this->companyId($request);
        abort_unless($request->user()->hasRole('company') && Company::whereKey($companyId)->exists(), 403);

        $dates = $request->validate([
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('date_from'), 'after_or_equal:date_from')],
        ], [
            'date_from.date_format' => 'Ingresá una fecha inicial válida.',
            'date_to.date_format' => 'Ingresá una fecha final válida.',
            'date_to.after_or_equal' => 'La fecha final debe ser igual o posterior a la fecha inicial.',
        ]);

        $search = $request->query('search');
        $status = $request->query('status');
        $filters = [
            'search' => is_string($search) ? trim($search) : '',
            'status' => in_array($status, Shipment::STATUSES, true) ? $status : 'all',
            'date_from' => $dates['date_from'] ?? '',
            'date_to' => $dates['date_to'] ?? '',
        ];

        $shipments = $service->paginate($companyId, $filters)
            ->appends(array_filter([
                ...$filters,
                'status' => $filters['status'] === 'all' ? '' : $filters['status'],
            ], fn ($value) => $value !== ''))
            ->through(fn ($s) => [
                'id'         => $s->id,
                'recipient'  => $s->recipient?->name,
                'size'       => $s->size,
                'cargo_type' => $s->cargo_type,
                'status'     => $s->status,
                'created_at' => $s->created_at->format('Y-m-d'),
                'editable'   => $s->status === 'registered',
=======
use App\Models\Driver;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ShipmentController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        abort_unless($user->hasRole('transporter'), 403);

        $driver = Driver::query()->find($user->id);

        abort_unless($driver, 403, 'Tu usuario no está asociado a un transportista.');

        $shipments = $driver->shipments()
            ->where('status', 'assigned')
            ->with([
                'company:id,name',
                'recipient:id,company_id,name,address,contact',
            ])
            ->paginate(10)
            ->withQueryString()
            ->through(fn ($shipment) => [
                'id' => $shipment->id,
                'size' => $shipment->size,
                'cargo_type' => $shipment->cargo_type,
                'status' => $shipment->status,
                'created_at' => $shipment->created_at?->toISOString(),
                'company' => $shipment->company ? [
                    'name' => $shipment->company->name,
                ] : null,
                'recipient' => $shipment->recipient ? [
                    'name' => $shipment->recipient->name,
                    'address' => $shipment->recipient->address,
                    'contact' => $shipment->recipient->contact,
                ] : null,
>>>>>>> feat/manage-assigned-orders
            ]);

        return Inertia::render('shipments/index', [
            'shipments' => $shipments,
<<<<<<< HEAD
            'filters'   => $filters,
        ]);
    }

    public function create(Request $request, ShipmentService $service)
    {
        $companyId = $this->companyId($request);

        try {
            $service->ensureActiveContract($companyId);

            return Inertia::render('shipments/create', [
                'recipients' => $service->recipientsForCompany($companyId),
            ]);

        } catch (DomainException $e) {

            return redirect()
                ->route('shipments.index')
                ->with('error', $e->getMessage());
        }
    }

    public function store(StoreShipmentRequest $request, ShipmentService $service)
    {
        try {
            $service->register($this->companyId($request), $request->validated());

            return redirect()
                ->route('shipments.index')
                ->with('success', 'Envío registrado correctamente.');

        } catch (DomainException $e) {

            return redirect()
                ->back()
                ->with('error', $e->getMessage())
                ->withInput();

        } catch (\Exception $e) {

            report($e);

            return redirect()
                ->back()
                ->with('error', 'No se pudo registrar el envío. Inténtalo nuevamente.')
                ->withInput();
        }
    }

    public function edit(Request $request, int $shipment, ShipmentService $service)
    {
        try {
            $companyId = $this->companyId($request);
            $shipment  = $service->findEditable($shipment, $companyId);

            return Inertia::render('shipments/edit', [
                'shipment'   => $shipment->only('id', 'recipient_id', 'size', 'cargo_type'),
                'recipients' => $service->recipientsForCompany($companyId),
            ]);

        } catch (DomainException $e) {

            return redirect()
                ->route('shipments.index')
                ->with('error', $e->getMessage());
        }
    }

    public function update(UpdateShipmentRequest $request, int $shipment, ShipmentService $service)
    {
        try {
            $service->update($shipment, $this->companyId($request), $request->validated());

            return redirect()
                ->route('shipments.index')
                ->with('success', 'Envío actualizado correctamente.');

        } catch (ModelNotFoundException $e) {

            abort(404);

        } catch (DomainException $e) {

            return redirect()
                ->route('shipments.index')
                ->with('error', $e->getMessage());

        } catch (\Exception $e) {

            report($e);

            return redirect()
                ->back()
                ->with('error', 'No se pudo actualizar el envío. Inténtalo nuevamente.')
                ->withInput();
        }
    }

    public function destroy(Request $request, int $shipment, ShipmentService $service)
    {
        try {
            $service->cancel($shipment, $this->companyId($request));

            return redirect()
                ->route('shipments.index')
                ->with('success', 'Envío cancelado correctamente.');

        } catch (DomainException $e) {

            return redirect()
                ->route('shipments.index')
                ->with('error', $e->getMessage());
        }
    }
}
=======
        ]);
    }
}
>>>>>>> feat/manage-assigned-orders
