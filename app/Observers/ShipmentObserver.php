<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\Shipment;
use Illuminate\Support\Facades\Auth;

class ShipmentObserver
{
    private const IGNORED_FIELDS = [
        'id',
        'created_at',
        'updated_at',
        'deleted_at',
    ];

    private const AUDITED_FIELDS = [
        'status',
        'company_id',
        'contract_id',
        'weight',
        'amount',
        'shipping_cost',
        'driver_id',
        'shipped_at',
        'delivered_at',
    ];

    public function created(Shipment $shipment): void
    {
        $changes = [];

        foreach ($shipment->getAttributes() as $field => $value) {
            if (in_array($field, self::AUDITED_FIELDS, true)) {
                $changes[$field] = [
                    'old' => null,
                    'new' => $value,
                ];
            }
        }

        $this->record(
            $shipment,
            'Se registró el envío #' . $shipment->id,
            $changes
        );
    }

    public function updated(Shipment $shipment): void
    {
        $changes = [];

        foreach ($shipment->getChanges() as $field => $value) {
            if (in_array($field, self::IGNORED_FIELDS, true)) {
                continue;
            }

            if (!in_array($field, self::AUDITED_FIELDS, true)) {
                $changes[$field] = [
                    'redacted' => true,
                ];

                continue;
            }

            $changes[$field] = [
                'old' => $shipment->getRawOriginal($field),
                'new' => $value,
            ];
        }

        if (empty($changes)) {
            return;
        }

        $description = array_key_exists('status', $changes)
            ? 'Se actualizó el estado del envío #'
            : 'Se modificó el envío #';

        $this->record(
            $shipment,
            $description . $shipment->id,
            $changes
        );
    }

    public function deleted(Shipment $shipment): void
    {
        $this->record(
            $shipment,
            'Se eliminó el envío #' . $shipment->id
        );
    }

    public function restored(Shipment $shipment): void
    {
        $this->record(
            $shipment,
            'Se restauró el envío #' . $shipment->id
        );
    }

    private function record(
        Shipment $shipment,
        string $description,
        array $changes = []
    ): void {
        AuditLog::create([
            'shipment_id' => $shipment->exists
                ? $shipment->id
                : null,

            'user_id' => Auth::id(),

            'logged_at' => now(),

            'change_description' => $description,

            'changes' => $changes,
        ]);
    }
}
