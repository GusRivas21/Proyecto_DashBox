<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCompanyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // el acceso lo controla el middleware can:companies.edit
    }

    public function rules(): array
    {
        // En companies el id es el mismo del usuario (llave compartida)
        $id = (int) $this->route('company');

        return [
            'legal_name' => ['required', 'string', 'max:255'],
            'name'       => ['required', 'string', 'max:255'],
            'tax_id'     => ['required', 'string', 'max:20', Rule::unique('companies', 'tax_id')->ignore($id)],
            'zone_id'    => ['required', 'integer', 'exists:zones,id'],
            'phone'      => ['required', 'string', 'max:20'],
            'email'      => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($id)],
        ];
    }

    public function messages(): array
    {
        return [
            'legal_name.required' => 'La razón social es obligatoria.',
            'legal_name.string'   => 'La razón social no es válida.',
            'legal_name.max'      => 'La razón social no puede superar los 255 caracteres.',

            'name.required' => 'El nombre comercial es obligatorio.',
            'name.string'   => 'El nombre comercial no es válido.',
            'name.max'      => 'El nombre comercial no puede superar los 255 caracteres.',

            'tax_id.required' => 'El NIT es obligatorio.',
            'tax_id.string'   => 'El NIT no es válido.',
            'tax_id.max'      => 'El NIT no puede superar los 20 caracteres.',
            'tax_id.unique'   => 'Ya existe una empresa registrada con ese NIT.',

            'zone_id.required' => 'Selecciona el distrito de la empresa.',
            'zone_id.integer'  => 'El distrito seleccionado no es válido.',
            'zone_id.exists'   => 'El distrito seleccionado no existe.',

            'phone.required' => 'El teléfono es obligatorio.',
            'phone.string'   => 'El teléfono no es válido.',
            'phone.max'      => 'El teléfono no puede superar los 20 caracteres.',

            'email.required' => 'El correo electrónico es obligatorio.',
            'email.email'    => 'Ingresa un correo electrónico válido.',
            'email.max'      => 'El correo no puede superar los 255 caracteres.',
            'email.unique'   => 'Ya existe una cuenta con ese correo electrónico.',
        ];
    }
}