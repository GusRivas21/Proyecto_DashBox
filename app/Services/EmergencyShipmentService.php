<?php

namespace App\Services;

use App\Models\Administrator;
use App\Models\Manager;
use App\Models\Recipient;
use App\Models\Shipment;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class EmergencyShipmentService
{
    public function manager(User $user, ?Shipment $lockedShipment = null): ?Manager
    {
        if ($user->hasRole('administrator')) {
            $profile = Administrator::whereKey($user->id);
            if ($lockedShipment) {
                $profile->sharedLock();
            }
            abort_unless($profile->first(), 403, 'Tu cuenta necesita un perfil de administrador activo.');

            return null;
        }

        abort_unless($user->hasRole('manager'), 403);
        if ($lockedShipment) {
            $managers = Manager::withTrashed()
                ->whereKey([$user->id, $lockedShipment->manager_id])
                ->orderBy('id')->sharedLock()->get()->keyBy('id');
            $manager = $managers->get($user->id);
            abort_unless($manager && ! $manager->trashed(), 403, 'Tu cuenta necesita un perfil de gerente activo.');
            abort_unless($manager->zone_id === $managers->get($lockedShipment->manager_id)?->zone_id, 404);

            return $manager;
        }

        $manager = Manager::with('zone:id,district')->find($user->id);
        abort_unless($manager?->zone, 403, 'Tu cuenta necesita un perfil de gerente activo con una zona asignada.');

        return $manager;
    }

    private function shipments(?Manager $manager): Builder
    {
        return Shipment::query()
            ->with([
                'company' => fn ($query) => $query->withTrashed()->select('id', 'name'),
                'recipient' => fn ($query) => $query->withTrashed()->select('id', 'name', 'address', 'deleted_at'),
                'manager' => fn ($query) => $query->withTrashed()->select('id', 'zone_id')->with('zone:id,district'),
                'shipmentStatus',
            ])
            ->when($manager, fn (Builder $query) => $query->whereHas(
                'manager',
                fn ($managerQuery) => $managerQuery->withTrashed()->where('zone_id', $manager->zone_id),
            ));
    }

    public function paginate(?Manager $manager, string $search, ?string $status): LengthAwarePaginator
    {
        return $this->shipments($manager)
            ->when($status, fn (Builder $query) => $query->whereStatus($status))
            ->when($search !== '', function (Builder $query) use ($search) {
                $id = preg_match('/^(?:DB-)?0*([1-9][0-9]*)$/iD', $search, $matches)
                    ? filter_var($matches[1], FILTER_VALIDATE_INT)
                    : false;
                $query->where(function (Builder $matches) use ($search, $id) {
                    $matches->whereHas('recipient', fn ($recipient) => $recipient->withTrashed()->where('name', 'ilike', "%{$search}%"))
                        ->orWhereHas('company', fn ($company) => $company->withTrashed()->where('name', 'ilike', "%{$search}%"));

                    if ($id !== false) {
                        $matches->orWhere('shipments.id', $id);
                    }
                });
            })
            ->latest('id')->paginate(12)
            ->appends(array_filter(['search' => $search, 'status' => $status], fn ($value) => $value !== '' && $value !== null))
            ->through(fn (Shipment $shipment) => $this->row($shipment));
    }

    public function find(?Manager $manager, int $shipmentId): Shipment
    {
        return $this->shipments($manager)->findOrFail($shipmentId);
    }

    public function row(Shipment $shipment): array
    {
        return [
            'id' => $shipment->id,
            'code' => 'DB-'.str_pad((string) $shipment->id, 4, '0', STR_PAD_LEFT),
            'company' => $shipment->company?->name,
            'zone' => $shipment->manager?->zone?->district,
            'recipient' => $shipment->recipient?->name,
            'address' => $shipment->deliveryAddress(),
            'status' => $shipment->shipmentStatus?->code ?? $shipment->status,
            'status_label' => $shipment->shipmentStatus?->label,
        ];
    }

    public function statuses(Shipment $shipment, bool $lockDriver = false): array
    {
        $statuses = [$shipment->status];
        if ($shipment->status === 'registered' && $shipment->driver_id === null) {
            $statuses[] = 'cancelled';
        }

        if ($shipment->status === 'assigned') {
            $driver = $shipment->driver();
            if ($lockDriver) {
                $driver->sharedLock();
            }
            if ($driver->first()) {
                $statuses[] = 'in_transit';
            }
        }

        if (in_array($shipment->status, ['assigned', 'in_transit'], true)
            && $shipment->driver_id !== null
            && $shipment->shipmentReturns()->where('status', 'pending')->doesntExist()
            && $shipment->deliveryProofs()->where('proof_date', '<=', now()->toDateString())->exists()) {
            $statuses[] = 'delivered';
        }

        return $statuses;
    }

    public function version(Shipment $shipment): string
    {
        return hash('sha256', serialize([
            $shipment->id, $shipment->recipient_id, $shipment->delivery_address, $shipment->recipient?->address, $shipment->recipient?->name,
            $shipment->recipient?->getRawOriginal('deleted_at'), $shipment->size, $shipment->cargo_type,
            $shipment->status, $shipment->manager_id, $shipment->driver_id, $shipment->getRawOriginal('updated_at'),
        ]));
    }

    public function update(User $user, int $shipmentId, array $data): bool
    {
        return DB::transaction(function () use ($user, $shipmentId, $data) {
            $shipment = Shipment::query()->lockForUpdate()->findOrFail($shipmentId);
            $this->manager($user, $shipment);

            $recipients = Recipient::withTrashed()->where('company_id', $shipment->company_id)
                ->whereKey([$shipment->recipient_id, (int) $data['recipient_id']])
                ->orderBy('id')->sharedLock()->get()->keyBy('id');
            $previousRecipient = $recipients->get($shipment->recipient_id);
            $shipment->setRelation('recipient', $previousRecipient);
            $recipient = $recipients->get((int) $data['recipient_id']);

            if (! hash_equals($this->version($shipment), $data['version'])) {
                throw ValidationException::withMessages(['version' => 'El envío cambió desde que lo abriste. Recarga la edición para ver los datos actuales.']);
            }
            if (! $recipient || ($recipient->trashed() && $recipient->id !== $shipment->recipient_id)) {
                throw ValidationException::withMessages(['recipient_id' => 'Selecciona un destinatario activo de la empresa del envío.']);
            }
            if (! in_array($data['status'], $this->statuses($shipment, true), true)) {
                throw ValidationException::withMessages(['status' => 'El estado solicitado no cumple las reglas de entrega para este envío.']);
            }

            $before = [
                'recipient' => $previousRecipient ? "#{$previousRecipient->id} · {$previousRecipient->name}" : null,
                'address' => $shipment->deliveryAddress(),
                'size' => $shipment->size,
                'cargo_type' => $shipment->cargo_type,
                'status' => $shipment->status,
            ];
            $after = [
                'recipient' => "#{$recipient->id} · {$recipient->name}",
                'address' => $data['address'],
                'size' => $data['size'] ?? $shipment->size,
                'cargo_type' => $data['cargo_type'] ?? $shipment->cargo_type,
                'status' => $data['status'],
            ];

            $changes = [];
            foreach ($before as $field => $value) {
                if ($value !== $after[$field]) {
                    $changes[$field] = ['before' => $value, 'after' => $after[$field]];
                }
            }

            if ($changes === []) {
                return false;
            }

            $shipment->fill([
                'recipient_id' => $recipient->id,
                'size' => $after['size'],
                'cargo_type' => $after['cargo_type'],
                'status' => $after['status'],
            ]);
            if (isset($changes['address']) || isset($changes['recipient'])) {
                $shipment->delivery_address = $data['address'] === $recipient->address ? null : $data['address'];
            }
            // This transaction records the emergency-specific audit entry below.
            $saved = $shipment->saveQuietly();
            if (! $saved || ! $shipment->auditLogs()->create([
                'user_id' => $user->id,
                'logged_at' => now(),
                'change_description' => 'Edición de emergencia del envío',
                'changes' => $changes,
            ])->exists) {
                throw ValidationException::withMessages(['version' => 'No se pudo guardar la corrección y su auditoría. Inténtalo nuevamente.']);
            }

            return true;
        }, 3);
    }
}
