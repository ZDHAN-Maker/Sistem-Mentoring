<?php

namespace App\Http\Controllers;

use App\Services\UserService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    protected $userService;

    public function __construct(UserService $userService)
    {
        $this->userService = $userService;
    }

    public function index()
    {
        return response()->json($this->userService->getAllUsers());
    }

    public function show($id)
    {
        return response()->json($this->userService->getUserById($id));
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'name'      => ['sometimes', 'required', 'string', 'max:255'],
            'email'     => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($id)],
            'phone'     => ['nullable', 'string', 'max:30'],
            'bio'       => ['nullable', 'string', 'max:1000'],
            'password'  => ['nullable', 'string', 'min:8'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if ((int) $request->user()->id === (int) $id && array_key_exists('is_active', $validated) && !$validated['is_active']) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda tidak dapat menonaktifkan akun Anda sendiri.'
            ], 422);
        }

        $user = $this->userService->updateProfile($id, $validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data pengguna berhasil diperbarui.',
            'user'    => $user->load('roles')
        ]);
    }

    public function changePassword(Request $request, $id)
    {
        $request->validate([
            'old_password' => 'required',
            'new_password' => 'required|min:8'
        ]);

        $this->userService->changePassword($id, $request->old_password, $request->new_password);

        return response()->json(['message' => 'Password changed successfully']);
    }

    /**
     * Memperbarui profil akun user yang sedang login (semua role)
     */
    public function updateMyProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name'   => ['sometimes', 'required', 'string', 'max:255'],
            'email'  => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone'  => ['nullable', 'string', 'max:30'],
            'bio'    => ['nullable', 'string', 'max:1000'],
            'avatar' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $updatedUser = $this->userService->updateProfile($user->id, $validated);

            return response()->json([
                'status'  => 'success',
                'message' => 'Profil berhasil diperbarui.',
                'data'    => $updatedUser->load('roles')
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal memperbarui profil.'
            ], 400);
        }
    }

    /**
     * Mengubah password akun user yang sedang login (semua role)
     */
    public function changeMyPassword(Request $request)
    {
        $request->validate([
            'old_password' => 'required',
            'new_password' => 'required|min:8'
        ]);

        try {
            $this->userService->changePassword($request->user()->id, $request->old_password, $request->new_password);

            return response()->json([
                'status'  => 'success',
                'message' => 'Password berhasil diubah.'
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Password lama tidak sesuai.'
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal mengubah password.'
            ], 400);
        }
    }

    public function destroy(Request $request, $id)
    {
        if ((int) $request->user()->id === (int) $id) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda tidak dapat menghapus akun Anda sendiri.'
            ], 422);
        }

        $this->userService->deleteUser($id);

        return response()->json(['message' => 'User deleted successfully']);
    }
}
