<?php

namespace App\Http\Requests;

use App\Models\Contract;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateContractRequest extends StoreContractRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('contracts.update') ?? false;
    }
}