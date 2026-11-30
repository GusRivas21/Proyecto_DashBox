<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class StoreDriverRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->hasRole('manager');
    }

    protected function prepareForValidation(): void
    {
        $email = $this->input('email');
        if (is_string($email)) {
            $this->merge(['email' => mb_strtolower(trim($email))]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'vehicle_id' => ['nullable', 'integer', 'min:1'],
            'zone_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'manager_id' => ['required', 'integer', 'min:1'],
            'first_name' => ['required', 'string', 'max:80'],
            'last_name' => ['required', 'string', 'max:80'],
            'national_id' => ['required', 'string', 'regex:/^\d{8}-\d$/D'],
            'license_number' => ['required', 'string', 'max:30'],
            'phone' => ['required', 'string', 'max:20', 'regex:/^(?=(?:\D*\d){8,15}\D*$)\+?[0-9() \-]+$/D'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => [
                'bail', 'required', 'string', 'confirmed', Password::min(8)->letters()->numbers(),
                function (string $attribute, string $value, \Closure $fail): void {
                    if (strlen($value) > 72 || str_contains($value, "\0")) {
                        $fail('Usá una clave de hasta 72 bytes sin caracteres nulos.');
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'national_id.regex' => 'Ingresá el documento con formato 00000000-0.',
            'phone.required' => 'Ingresá un teléfono.',
            'phone.regex' => 'Ingresá un teléfono válido de 8 a 15 dígitos.',
            'email.required' => 'Ingresá el correo del transportista.',
            'email.email' => 'Ingresá un correo válido.',
            'password.required' => 'Ingresá la clave inicial.',
            'password.confirmed' => 'Las claves no coinciden.',
        ];
    }
}
