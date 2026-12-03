<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DeliverShipmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // los permisos van en el middleware del controller
    }

    public function rules(): array
    {
        return [
            'type'        => ['required', 'in:photo,signature'],
            'received_by' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
            'file'        => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:4096'],
        ];
    }

    public function attributes(): array
    {
        return [
            'type'        => 'tipo de prueba',
            'received_by' => 'persona que recibe',
            'description' => 'observaciones',
            'file'        => 'archivo',
        ];
    }
}