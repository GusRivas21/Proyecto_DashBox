<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;
use Illuminate\Database\Eloquent\SoftDeletes;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;
    use HasRoles;
    use SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function administrator(): HasOne
    {
        return $this->hasOne(Administrator::class, 'id', 'id');
    }

    public function manager(): HasOne
    {
        return $this->hasOne(Manager::class, 'id', 'id');
    }

    public function driver(): HasOne
    {
        return $this->hasOne(Driver::class, 'id', 'id');
    }

    public function company(): HasOne
    {
        return $this->hasOne(Company::class, 'id', 'id');
    }

    public function getFullNameAttribute(): string
    {
        if ($this->administrator) {
            return $this->administrator->full_name;
        }
        if ($this->manager) {
            return $this->manager->full_name;
        }
        if ($this->driver) {
            return $this->driver->full_name;
        }
        if ($this->company) {
            return $this->company->full_name;
        }
        return $this->name;
    }

    public function getProfileAttribute()
    {
        return $this->administrator
            ?? $this->manager
            ?? $this->driver
            ?? $this->company;
    }
}
