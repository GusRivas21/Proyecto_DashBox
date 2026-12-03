<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreVehicleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'manager_id' => [
                $this->user()?->hasRole('administrator') ? 'required' : 'sometimes',
                'integer',
                Rule::exists('managers', 'id')->whereNull('deleted_at'),
            ],
            'plate' => ['required', 'string', 'max:15', Rule::unique('vehicles', 'plate')],
            'brand' => ['required', 'string', 'max:50'],
            'model' => ['required', 'string', 'max:50'],
            'year' => ['required', 'integer', 'between:1980,' . (date('Y') + 1)],
            'capacity' => ['required', 'numeric', 'gt:0', 'max:99999999.99'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('plate'))) {
            $this->merge(['plate' => mb_strtoupper(trim($this->input('plate')))]);
        }
    }

    public function messages(): array
    {
        return [
            'plate.unique' => 'Ya existe un vehículo registrado con esta placa.',
            'capacity.gt' => 'La capacidad debe ser mayor que cero.',
            'capacity.numeric' => 'Ingresá una capacidad numérica válida.',
        ];
    }
}
