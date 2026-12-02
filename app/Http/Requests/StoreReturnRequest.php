<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreReturnRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'min:10', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'Indica el motivo de la devolución.',
            'reason.string'   => 'Escribe el motivo de la devolución como texto.',
            'reason.min'      => 'El motivo debe tener al menos 10 caracteres.',
            'reason.max'      => 'El motivo puede tener hasta 255 caracteres.',
        ];
    }
}