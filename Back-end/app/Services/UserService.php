<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserService
{
    /**
     * Get all users
     */
    public function getAllUsers()
    {
        return User::with('roles')->get();
    }

    /**
     * Get user by id
     */
    public function getUserById($id)
    {
        return User::with('roles')->findOrFail($id);
    }

    /**
     * Update user profile
     */
    public function updateProfile($id, array $data)
    {
        $user = User::findOrFail($id);

        // Update field yang diperbolehkan
        $user->name  = $data['name'] ?? $user->name;
        $user->email = isset($data['email']) ? Str::lower(trim($data['email'])) : $user->email;
        if (array_key_exists('phone', $data)) {
            $user->phone = $data['phone'];
        }
        if (array_key_exists('bio', $data)) {
            $user->bio = $data['bio'];
        }
        if (array_key_exists('avatar', $data)) {
            $user->avatar = $data['avatar'];
        }
        if (array_key_exists('muted_notifications', $data)) {
            $user->muted_notifications = $data['muted_notifications'];
        }
        if (array_key_exists('is_active', $data)) {
            $user->is_active = (bool) $data['is_active'];
            if (!$user->is_active) {
                $user->tokens()->delete();
            }
        }

        if (!empty($data['password'])) {
            $user->password = Hash::make($data['password']);
            $user->tokens()->delete();
        }

        $user->save();

        return $user;
    }

    /**
     * Change password
     */
    public function changePassword($id, $oldPassword, $newPassword)
    {
        $user = User::findOrFail($id);

        if (!Hash::check($oldPassword, $user->password)) {
            throw ValidationException::withMessages([
                'password' => 'Old password is incorrect.'
            ]);
        }

        $user->password = Hash::make($newPassword);
        $user->save();

        // Keluarkan perangkat lain; sesi yang sedang dipakai tetap berjalan
        $currentToken = $user->is(auth()->user()) ? auth()->user()->currentAccessToken() : null;
        $user->tokens()
            ->when($currentToken?->id, fn ($q, $id) => $q->whereKeyNot($id))
            ->delete();

        return $user;
    }

    /**
     * Delete user
     */
    public function deleteUser($id)
    {
        $user = User::findOrFail($id);
        return $user->delete();
    }

    public function getAuthenticatedUser($request)
    {
        return $request->user();
    }
}
