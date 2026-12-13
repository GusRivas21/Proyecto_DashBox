<?php

namespace App\Services;

use App\Models\Manager;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ManagerService
{
    protected AuditService $audit;

    public function __construct(AuditService $audit)
    {
        $this->audit = $audit;
    }
    public function paginate(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        $search = trim($filters['search'] ?? '');
        $status = $filters['status'] ?? 'all';

        return Manager::query()
            ->with([
                'user' => fn ($query) => $query->withTrashed()->select('id', 'name', 'email'),
                'zone:id,department,district',
            ])
            ->withTrashed()
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->whereRaw("CONCAT(first_name, ' ', last_name) like ?", ["%{$search}%"])
                        ->orWhere('national_id', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($u) => $u->withTrashed()->where('email', 'like', "%{$search}%"));
                });
            })
            ->when($status === 'active', fn ($query) => $query->whereNull('deleted_at'))
            ->when($status === 'inactive', fn ($query) => $query->whereNotNull('deleted_at'))
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function find(int $id): Manager
    {
        return Manager::withTrashed()
            ->with(['user' => fn ($query) => $query->withTrashed(), 'zone:id,department,district'])
            ->findOrFail($id);
    }

    public function register(array $data): Manager
    {
        return DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['first_name'].' '.$data['last_name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);
            $user->assignRole('manager');

            $manager = Manager::create([
                'id' => $user->id,
                'administrator_id' => $data['administrator_id'],
                'zone_id' => $data['zone_id'],
                'first_name' => $data['first_name'],
                'last_name' => $data['last_name'],
                'national_id' => $data['national_id'],
                'phone' => $data['phone'],
            ]);

            $this->audit->logCreated('gerente', $manager);

            return $manager;
        });
    }

    public function update(int $id, array $data): Manager
    {
        return DB::transaction(function () use ($id, $data) {
            $manager = Manager::query()->findOrFail($id);

            $oldData = $manager->only(['first_name', 'last_name', 'national_id', 'phone', 'zone_id']);

            $manager->update($data);
            $manager->user()->withTrashed()->firstOrFail()->update([
                'name' => $manager->first_name.' '.$manager->last_name,
            ]);

            $changes = [];
            foreach ($oldData as $key => $oldValue) {
                if ($manager->$key != $oldValue) {
                    $changes[$key] = ['old' => $oldValue, 'new' => $manager->$key];
                }
            }

            if (!empty($changes)) {
                $this->audit->logUpdated('gerente', $manager, $changes);
            }

            return $manager->load(['user:id,name,email', 'zone:id,department,district']);
        });
    }

    public function deactivate(int $id): void
    {
        DB::transaction(function () use ($id) {
            $manager = Manager::query()->findOrFail($id);
            $manager->delete();
            $manager->user()->delete();

            $this->audit->logDeleted('gerente', $id);
        });
    }

    public function activate(int $id): Manager
    {
        return DB::transaction(function () use ($id) {
            $manager = Manager::withTrashed()
                ->with(['user' => fn ($q) => $q->withTrashed()])
                ->findOrFail($id);

            if (! $manager->trashed()) {
                throw new DomainException('El gerente ya está activo.');
            }

            $manager->restore();
            $manager->user?->restore();

            $this->audit->log('Restauración de gerente', $manager, ['event' => 'restored', 'resource_type' => 'gerente']);

            return $manager;
        });
    }
}
