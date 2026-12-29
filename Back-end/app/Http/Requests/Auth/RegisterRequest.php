<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower(trim($this->input('email')))]);
        }
    }

    public function rules(): array
    {
        return [
            'name'           => ['required', 'string', 'max:255'],
            'email'          => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password'       => ['required', 'confirmed', Password::defaults()],
            'role'           => ['required', 'string', 'in:Mentor,Mentee'],
            'plan_code'      => ['nullable', 'string', 'in:starter,pro,studio,mentorship'],
            'billing_cycle'  => ['nullable', 'string', 'in:monthly,yearly'],
            'workspace_name' => ['nullable', 'string', 'max:150'],
            'invite_code'    => ['nullable', 'string', 'max:32'],
        ];
    }
}
