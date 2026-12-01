<?php

namespace App\Services;

use App\Models\Recipient;
use DomainException;
use Illuminate\Pagination\LengthAwarePaginator;

class RecipientService
{
    /**
     * Estados de envío que impiden dar de baja a un destinatario.
     */
    private const OPEN_SHIPMENT_STATUSES = ['registered', 'assigned', 'in_transit'];

    public function paginate(int $companyId, array $filters): LengthAwarePaginator
    {
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';

        return Recipient::query()
            ->where('company_id', $companyId)
            ->when($status === 'all', fn ($query) => $query->withTrashed())
            ->when($status === 'inactive', fn ($query) => $query->onlyTrashed())
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search) {
                $query->where('name', 'ilike', "%{$search}%")
                    ->orWhere('address', 'ilike', "%{$search}%")
                    ->orWhere('contact', 'ilike', "%{$search}%");
            }))
            // Los activos primero, los dados de baja al final
            ->orderByRaw('deleted_at IS NOT NULL')
            ->orderBy('name')
            ->paginate(10);
    }

    /**
     * Destinatario activo de la empresa (para editarlo).
     */
    public function findForCompany(int $id, int $companyId): Recipient
    {
        return Recipient::where('company_id', $companyId)->findOrFail($id);
    }

    /**
     * Destinatario de la empresa, esté activo o dado de baja.
     */
    private function findWithTrashed(int $id, int $companyId): Recipient
    {
        return Recipient::withTrashed()->where('company_id', $companyId)->findOrFail($id);
    }

    public function register(array $data): Recipient
    {
        return Recipient::create($data);
    }

    public function update(int $id, int $companyId, array $data): Recipient
    {
        $recipient = $this->findForCompany($id, $companyId);
        $recipient->update($data);

        return $recipient;
    }

    public function deactivate(int $id, int $companyId): void
    {
        $recipient = $this->findWithTrashed($id, $companyId);

        if ($recipient->trashed()) {
            throw new DomainException('El destinatario ya está dado de baja.');
        }

        if ($recipient->shipments()->whereIn('status', self::OPEN_SHIPMENT_STATUSES)->exists()) {
            throw new DomainException('No se puede dar de baja: el destinatario tiene envíos en proceso.');
        }

        $recipient->delete();
    }

    public function activate(int $id, int $companyId): void
    {
        $recipient = $this->findWithTrashed($id, $companyId);

        if (! $recipient->trashed()) {
            throw new DomainException('El destinatario ya está activo.');
        }

        $recipient->restore();
    }
}