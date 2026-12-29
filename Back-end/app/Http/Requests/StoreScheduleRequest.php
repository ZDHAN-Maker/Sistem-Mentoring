<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;

class StoreScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Otorisasi detail akan kita tangani di Service
    }

    /**
     * Samakan semua input waktu ke UTC. Nilai tanpa offset (mis. "2026-01-05T15:00") dibaca
     * sebagai waktu setempat (WIB), bukan UTC, supaya jam yang tampil sama dengan yang diketik.
     */
    protected function prepareForValidation(): void
    {
        foreach (['start_time', 'end_time'] as $field) {
            $value = $this->input($field);
            if (!is_string($value) || trim($value) === '') {
                continue;
            }
            try {
                $this->merge([
                    $field => Carbon::parse($value, config('app.display_timezone'))->utc()->toDateTimeString(),
                ]);
            } catch (\Throwable) {
                // Biarkan aturan 'date' yang menolak formatnya
            }
        }
    }

    public function rules(): array
    {
        return [
            'pairing_id' => ['required', 'integer', 'exists:pairings,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'location' => ['nullable', 'string', 'max:255'],
            'meeting_link' => ['nullable', 'url:http,https', 'max:255'],
            // Waktu mulai minimal adalah waktu saat ini
            'start_time' => ['required', 'date', 'after_or_equal:now'],
            // Waktu selesai harus setelah waktu mulai
            'end_time' => ['required', 'date', 'after:start_time'],
        ];
    }

    public function messages(): array
    {
        return [
            'end_time.after' => 'Waktu selesai harus lebih lambat dari waktu mulai.',
            'start_time.after_or_equal' => 'Waktu mulai tidak boleh di masa lalu.',
            'meeting_link.url' => 'Link meeting harus berupa URL yang valid (mengandung http/https).'
        ];
    }
}