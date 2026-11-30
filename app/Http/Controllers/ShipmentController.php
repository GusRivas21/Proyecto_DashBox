<?php

namespace App\Http\Controllers;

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
            ]);

        return Inertia::render('shipments/index', [
            'shipments' => $shipments,
        ]);
    }
}
