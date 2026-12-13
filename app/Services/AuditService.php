<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class AuditService
{
    public function log(
        string $description,
        ?Model $subject = null,
        array $changes = [],
        ?User $user = null,
        array $metadata = []
    ): AuditLog {
        return AuditLog::create([
            'shipment_id' => $subject instanceof \App\Models\Shipment ? $subject->id : null,
            'user_id' => $user?->id ?? Auth::id(),
            'logged_at' => now(),
            'change_description' => $description,
            'changes' => array_merge($changes, $metadata),
        ]);
    }

    public function logCreated(string $resourceType, Model $model, ?User $user = null): AuditLog
    {
        return $this->log(
            "Se creó {$resourceType} #{$model->id}",
            $model,
            ['event' => 'created', 'resource_type' => $resourceType],
            $user
        );
    }

    public function logUpdated(string $resourceType, Model $model, array $changes, ?User $user = null): AuditLog
    {
        return $this->log(
            "Se actualizó {$resourceType} #{$model->id}",
            $model,
            array_merge(['event' => 'updated', 'resource_type' => $resourceType], $changes),
            $user
        );
    }

    public function logDeleted(string $resourceType, int $id, ?User $user = null): AuditLog
    {
        return $this->log(
            "Se eliminó {$resourceType} #{$id}",
            null,
            ['event' => 'deleted', 'resource_type' => $resourceType],
            $user
        );
    }

    public function logStatusChange(string $resourceType, Model $model, string $from, string $to, ?User $user = null): AuditLog
    {
        return $this->log(
            "Cambio de estado en {$resourceType} #{$model->id}: {$from} → {$to}",
            $model,
            [
                'event' => 'status_change',
                'resource_type' => $resourceType,
                'old_status' => $from,
                'new_status' => $to,
            ],
            $user
        );
    }

    public function logAuthEvent(string $event, ?User $user = null, array $metadata = []): AuditLog
    {
        return $this->log(
            "Evento de autenticación: {$event}",
            null,
            array_merge(['event' => 'auth', 'auth_event' => $event], $metadata),
            $user
        );
    }

    public function logSecurityEvent(string $event, string $description, ?User $user = null, array $metadata = []): AuditLog
    {
        return $this->log(
            "Evento de seguridad: {$description}",
            null,
            array_merge(['event' => 'security', 'security_event' => $event], $metadata),
            $user
        );
    }

    public function logPermissionDenied(string $action, ?User $user = null, array $metadata = []): AuditLog
    {
        return $this->logSecurityEvent(
            'permission_denied',
            "Acceso denegado a: {$action}",
            $user,
            $metadata
        );
    }

    public function logDataExport(string $resource, ?User $user = null, array $filters = []): AuditLog
    {
        return $this->log(
            "Exportación de datos: {$resource}",
            null,
            [
                'event' => 'data_export',
                'resource_type' => $resource,
                'filters' => $filters,
            ],
            $user
        );
    }

    public function logBulkAction(string $action, string $resource, int $count, ?User $user = null, array $ids = []): AuditLog
    {
        return $this->log(
            "Acción masiva: {$action} sobre {$count} {$resource}(s)",
            null,
            [
                'event' => 'bulk_action',
                'action' => $action,
                'resource_type' => $resource,
                'affected_count' => $count,
                'affected_ids' => $ids,
            ],
            $user
        );
    }
}