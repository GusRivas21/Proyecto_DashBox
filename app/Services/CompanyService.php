<?php

namespace App\Services;

use App\Models\Company;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Pagination\LengthAwarePaginator;
use DomainException;

class CompanyService
{
    protected AuditService $audit;

    public function __construct(AuditService $audit)
    {
        $this->audit = $audit;
    }

    public function register(array $data): Company
    {
        return DB::transaction(function () use ($data) {
            $user = User::create([
                'name'     => $data['name'],
                'email'    => $data['email'],
                'password' => $data['password'],
            ]);
            $user->assignRole('company');

            $company = $user->company()->create(
                Arr::only($data, ['zone_id', 'administrator_id', 'legal_name', 'name', 'tax_id', 'phone'])
            );

            $this->audit->logCreated('empresa', $company);

            return $company;
        });
    }


    public function paginate(array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';

        return Company::withTrashed()
            ->with('zone:id,district')
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('name', 'ilike', "%{$search}%")
                ->orWhere('legal_name', 'ilike', "%{$search}%")
                ->orWhere('tax_id', 'ilike', "%{$search}%")))
            ->when($status === 'active', fn ($q) => $q->whereNull('deleted_at'))
            ->when($status === 'inactive', fn ($q) => $q->whereNotNull('deleted_at'))
            ->orderBy('name')
            ->paginate($perPage);
    }

    /**
     * Empresa activa con su usuario y su zona (para editarla).
     */
    public function findActive(int $id): Company
    {
        $company = Company::withTrashed()->with(['user', 'zone'])->findOrFail($id);

        if ($company->trashed()) {
            throw new DomainException('La empresa está dada de baja y no se puede editar.');
        }

        return $company;
    }

    /**
     * Actualiza los datos de la empresa y de su cuenta de acceso.
     */
    public function update(int $id, array $data): Company
    {
        return DB::transaction(function () use ($id, $data) {
            $company = $this->findActive($id);
            $user    = $company->user;

            if (! $user) {
                throw new DomainException('La empresa no tiene una cuenta de acceso asociada.');
            }

            $oldCompanyData = $company->only(['legal_name', 'name', 'tax_id', 'zone_id', 'phone']);
            $oldUserData = $user->only(['name', 'email']);

            $company->update(Arr::only($data, ['legal_name', 'name', 'tax_id', 'zone_id', 'phone']));

            $user->name  = $data['name'];
            $user->email = $data['email'];

            // El modelo User ya cifra la contraseña con el cast "hashed"
            if (! empty($data['password'])) {
                $user->password = $data['password'];
            }

            $user->save();

            $changes = [];
            foreach ($oldCompanyData as $key => $oldValue) {
                if ($company->$key != $oldValue) {
                    $changes[$key] = ['old' => $oldValue, 'new' => $company->$key];
                }
            }
            foreach ($oldUserData as $key => $oldValue) {
                if ($user->$key != $oldValue) {
                    $changes["user.{$key}"] = ['old' => $oldValue, 'new' => $user->$key];
                }
            }

            if (!empty($changes)) {
                $this->audit->logUpdated('empresa', $company, $changes);
            }

            return $company;
        });
    }

    public function deactivate(int $id): void
    {
        DB::transaction(function () use ($id) {

            $company = Company::query()->findOrFail($id);

            $user = $company->user()->firstOrFail();

            $company->delete();

            $user->delete();

            $this->audit->logDeleted('empresa', $id);
        });
    }

    /**
     * Reactiva una empresa dada de baja y su cuenta de acceso.
     */
    public function activate(int $id): Company
    {
        return DB::transaction(function () use ($id) {
            $company = Company::withTrashed()->with(['user' => fn ($q) => $q->withTrashed()])->findOrFail($id);

            if (! $company->trashed()) {
                throw new DomainException('La empresa ya está activa.');
            }

            $company->restore();
            $company->user?->restore();

            $this->audit->log('Restauración de empresa', $company, ['event' => 'restored', 'resource_type' => 'empresa']);

            return $company;
        });
    }
}
