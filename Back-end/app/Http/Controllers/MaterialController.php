<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Http\Requests\StoreMaterialRequest;
use App\Models\Material;
use App\Models\Pairing;
use App\Services\MaterialService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MaterialController extends Controller
{
    protected $materialService;

    public function __construct(MaterialService $materialService)
    {
        $this->materialService = $materialService;
    }

    /**
     * GET: Menampilkan daftar materi
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        if ($user->hasRole('Admin')) {
            $materials = Material::with(['mentor:id,name', 'pairing.mentee:id,name,email,avatar'])
                ->latest()
                ->get();
        } else if ($user->hasRole('Mentor')) {
            // Mentor melihat semua materi yang dia buat
            $materials = Material::where('mentor_id', $user->id)
                ->with(['pairing.mentee:id,name,email,avatar'])
                ->latest()
                ->get();
        } else if ($user->hasRole('Mentee')) {
            // Mentee melihat materi dari pairing aktif miliknya (materi spesifik ATAU materi general dari mentornya)
            $activePairings = Pairing::where('mentee_id', $user->id)
                ->where('status', 'active')
                ->get(['id', 'mentor_id']);
            $mentorIds = $activePairings->pluck('mentor_id')->unique();
            $pairingIds = $activePairings->pluck('id');

            $materials = Material::where('status', 'published')
                ->where(function ($query) use ($mentorIds, $pairingIds) {
                    $query->whereIn('pairing_id', $pairingIds)
                          ->orWhere(function ($q) use ($mentorIds) {
                              $q->whereNull('pairing_id')->whereIn('mentor_id', $mentorIds);
                          });
                })->latest()->get();
        } else {
            return response()->json(['message' => 'Role tidak valid.'], 403);
        }

        return response()->json([
            'status' => 'success',
            'data' => $materials
        ], 200);
    }

    /**
     * POST: Mentor membuat materi baru
     */
    public function store(StoreMaterialRequest $request)
    {
        try {
            $user = Auth::user();
            $file = $request->file('file'); // Ambil file jika ada

            $materials = $this->materialService->createMaterials($request->validated(), $user, $file);

            return response()->json([
                'status' => 'success',
                'message' => count($materials) > 1
                    ? count($materials) . ' materi berhasil dibagikan ke mentee terpilih.'
                    : 'Materi berhasil diunggah.',
                'data' => count($materials) === 1 ? $materials[0] : $materials,
                'count' => count($materials)
            ], 201);

        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (Exception $e) {
            $statusCode = $e->getCode() === 403 ? 403 : 400;
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], $statusCode);
        }
    }

    /**
     * POST: Mentor mengubah materi (Menggunakan POST karena upload file di PHP via PUT sering bermasalah)
     */
    public function update(StoreMaterialRequest $request, Material $material)
    {
        try {
            $user = Auth::user();
            $file = $request->file('file');

            $updatedMaterial = $this->materialService->updateMaterial($material, $request->validated(), $user, $file);

            return response()->json([
                'status' => 'success',
                'message' => 'Materi berhasil diperbarui.',
                'data' => $updatedMaterial
            ], 200);

        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (Exception $e) {
            $statusCode = $e->getCode() === 403 ? 403 : 400;
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], $statusCode);
        }
    }

    /**
     * DELETE: Mentor menghapus materi
     */
    public function destroy(Material $material)
    {
        try {
            $user = Auth::user();
            $this->materialService->deleteMaterial($material, $user);

            return response()->json([
                'status' => 'success',
                'message' => 'Materi berhasil dihapus.'
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], 403);
        }
    }
}