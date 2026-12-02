<?php

namespace App\Http\Requests;

use App\Models\Contract;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreContractRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('contracts.create') ?? false;
    }

    public function rules(): array
    {
        return [
            'company_id' => [
                'required',
                'integer',
                Rule::exists('companies', 'id')
                    ->whereNull('deleted_at'),
            ],

            'title' => [
                'required',
                'string',
                'max:150',
            ],

            'description' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'amount' => [
                'required',
                'numeric',
                'min:0.01',
                'max:9999999999.99',
                'decimal:0,2',
            ],

            'payment_frequency' => [
                'required',
                Rule::in(Contract::PAYMENT_FREQUENCIES),
            ],

            'start_date' => [
                'required',
                'date_format:Y-m-d',
            ],

            'end_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:start_date',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'company_id.required' => 'Selecciona una empresa.',
            'company_id.exists' => 'La empresa seleccionada no está disponible.',

            'title.required' => 'Ingresa el título del contrato.',
            'title.max' => 'El título no puede superar los 150 caracteres.',

            'description.max' => 'La descripción no puede superar los 2000 caracteres.',

            'amount.required' => 'Ingresa el monto del contrato.',
            'amount.numeric' => 'El monto debe ser numérico.',
            'amount.min' => 'El monto debe ser mayor a cero.',
            'amount.max' => 'El monto supera el límite permitido.',
            'amount.decimal' => 'El monto solo puede tener dos decimales.',

            'payment_frequency.required' => 'Selecciona la frecuencia de pago.',
            'payment_frequency.in' => 'La frecuencia de pago no es válida.',

            'start_date.required' => 'Ingresa la fecha de inicio.',
            'start_date.date_format' => 'La fecha de inicio no es válida.',

            'end_date.required' => 'Ingresa la fecha de vencimiento.',
            'end_date.date_format' => 'La fecha de vencimiento no es válida.',
            'end_date.after_or_equal' => 'La fecha de vencimiento no puede ser anterior a la fecha de inicio.',
        ];
    }
}