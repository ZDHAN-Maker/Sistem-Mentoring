<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use App\Models\Pairing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CertificateController extends Controller
{
    /**
     * GET /api/certificates
     * Mendapatkan daftar sertifikat milik user yang login (Mentee), diterbitkan oleh Mentor, atau semua (Admin)
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Certificate::with(['mentee:id,name', 'mentor:id,name']);

        if ($user->hasRole('Mentee')) {
            $query->where('user_id', $user->id);
        } elseif ($user->hasRole('Mentor')) {
            $query->where('mentor_id', $user->id);
        }

        $certificates = $query->latest('issue_date')->get();

        return response()->json([
            'status' => 'success',
            'data'   => $certificates,
        ]);
    }

    /**
     * GET /api/certificates/{code}
     * Detail sertifikat (hanya pemilik, mentor penerbit, atau Admin)
     */
    public function show(Request $request, string $code): JsonResponse
    {
        $certificate = Certificate::with(['mentee:id,name', 'mentor:id,name'])
            ->where('certificate_code', $code)
            ->first();

        if (!$certificate) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Sertifikat dengan nomor registrasi tersebut tidak ditemukan.',
            ], 404);
        }

        $user = $request->user();
        if (
            !$user->hasRole('Admin') &&
            (int) $certificate->user_id !== (int) $user->id &&
            (int) $certificate->mentor_id !== (int) $user->id
        ) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Anda tidak memiliki akses ke sertifikat ini.',
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $certificate,
        ]);
    }

    /**
     * GET /api/public/verify-certificate/{code}
     * Endpoint publik verifikasi sertifikat (tanpa membocorkan PII email/telepon)
     */
    public function verify(string $code): JsonResponse
    {
        $certificate = Certificate::with([
            'mentee:id,name',
            'mentor:id,name'
        ])
        ->where('certificate_code', trim($code))
        ->first();

        if (!$certificate) {
            return response()->json([
                'status'   => 'not_found',
                'verified' => false,
                'message'  => 'Nomor sertifikat tidak terdaftar dalam pangkalan data verifikasi.',
            ], 404);
        }

        return response()->json([
            'status'   => 'verified',
            'verified' => true,
            'message'  => 'Sertifikat terdaftar dan diterbitkan oleh mentor pembimbing.',
            'data'     => [
                'certificate_code' => $certificate->certificate_code,
                'recipient_name'   => $certificate->mentee->name ?? 'Peserta Terdaftar',
                'title'            => $certificate->title,
                'program_track'    => $certificate->program_track,
                'skkni_reference'  => $certificate->skkni_reference,
                'grade'            => $certificate->grade,
                'competencies'     => $certificate->competencies ?? [],
                'issue_date'       => $certificate->issue_date?->format('d F Y'),
                'status'           => $certificate->status,
                'mentor_name'      => $certificate->mentor->name ?? 'Mentor Pembimbing',
            ],
        ]);
    }

    /**
     * POST /api/certificates
     * Penerbitan catatan/berkas sertifikat oleh Mentor kepada Mentee bimbingannya (atau Admin)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id'         => 'required|integer|exists:users,id',
            'title'           => 'required|string|max:255',
            'program_track'   => 'required|string|max:255',
            'skkni_reference' => 'nullable|string|max:255',
            'grade'           => 'nullable|string|max:100',
            'competencies'    => 'nullable|array',
            'credential_url'  => 'nullable|url:http,https|max:500',
        ]);

        $issuer = $request->user();

        if (!$issuer->hasRole('Admin')) {
            $hasPairing = Pairing::where('mentor_id', $issuer->id)
                ->where('mentee_id', $validated['user_id'])
                ->exists();

            if (!$hasPairing) {
                return response()->json([
                    'status'  => 'forbidden',
                    'message' => 'Anda hanya dapat menerbitkan sertifikat untuk mentee bimbingan Anda.',
                ], 403);
            }
        }

        $code = 'CERT-MCLS-' . date('Y') . '-' . strtoupper(Str::random(6));

        $certificate = Certificate::create([
            'certificate_code' => $code,
            'user_id'          => $validated['user_id'],
            'mentor_id'        => $issuer->id,
            'title'            => $validated['title'],
            'program_track'    => $validated['program_track'],
            'skkni_reference'  => $validated['skkni_reference'] ?? 'Evaluasi Program Mentoring',
            'grade'            => $validated['grade'] ?? 'Lulus',
            'competencies'     => $validated['competencies'] ?? [],
            'credential_url'   => $validated['credential_url'] ?? null,
            'issue_date'       => now()->toDateString(),
            'status'           => 'active',
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Catatan sertifikat mentor berhasil diterbitkan.',
            'data'    => $certificate,
        ], 201);
    }
}
