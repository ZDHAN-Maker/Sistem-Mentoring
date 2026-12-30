<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Mentee yang bimbingannya diselesaikan sebelum perbaikan ini masih tercatat aktif dan memakan kuota.
 */
return new class extends Migration
{
    public function up(): void
    {
        $pairings = fn ($query) => $query->select(DB::raw(1))
            ->from('pairings')
            ->whereColumn('pairings.workspace_id', 'workspace_members.workspace_id')
            ->whereColumn('pairings.mentee_id', 'workspace_members.user_id');

        DB::table('workspace_members')
            ->where('role', 'mentee')
            ->where('status', 'active')
            ->whereExists(fn ($query) => $pairings($query)->where('pairings.status', 'completed'))
            ->whereNotExists(fn ($query) => $pairings($query)->where('pairings.status', 'active'))
            ->update(['status' => 'inactive']);
    }

    public function down(): void
    {
        // Status sebelumnya tidak disimpan, jadi tidak ada yang dikembalikan.
    }
};
