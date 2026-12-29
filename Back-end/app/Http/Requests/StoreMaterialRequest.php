<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMaterialRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'pairing_id'   => ['nullable'],
            'pairing_ids'  => ['nullable', 'array'],
            'pairing_ids.*'=> ['integer', 'exists:pairings,id'],
            'is_general'   => ['nullable'],
            'title'        => ['required', 'string', 'max:255'],
            'description'  => ['nullable', 'string'],
            'type'         => ['required', 'string', 'in:video,pdf,link'],
            'file'         => ['nullable', 'file', 'mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,png,jpg,jpeg,webp', 'max:15360'],
            'external_url' => ['nullable', 'url:http,https', 'max:500'],
            'duration'     => ['nullable', 'integer'],
            'status'       => ['nullable', 'string', 'in:draft,published'],
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $material = $this->route('material');
            $hasExistingSource = $material && (!empty($material->file_path) || !empty($material->external_url));
            $hasFile = $this->hasFile('file');
            $hasUrl = !empty($this->input('external_url'));
            $type = $this->input('type');

            if ($type === 'video') {
                if ($hasFile) {
                    $validator->errors()->add('file', 'Untuk menjaga performa & kuota storage server, materi video wajib menggunakan tautan embed (YouTube / Google Drive / Vimeo / Loom).');
                }
                if (!$hasUrl && !($material && !empty($material->external_url))) {
                    $validator->errors()->add('external_url', 'Masukkan tautan video embed (YouTube / Google Drive / Loom / Vimeo).');
                }
                return;
            }

            if (!$hasFile && !$hasUrl && !$hasExistingSource) {
                $validator->errors()->add('file', 'Unggah berkas dokumen (PDF/Doc/PPT/Gambar) atau masukkan tautan URL materi.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'external_url.url' => 'Tautan harus berupa alamat lengkap yang diawali http:// atau https://.',
            'file.mimes' => 'Format file yang didukung: PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, PNG, JPG, WEBP. Untuk video, gunakan tautan embed YouTube/Google Drive.',
            'file.max'   => 'Ukuran file maksimal adalah 15 MB (sesuai batas paket langganan Anda).',
        ];
    }
}
