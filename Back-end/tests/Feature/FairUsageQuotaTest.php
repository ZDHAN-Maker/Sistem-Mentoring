<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Services\QuotaService;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FairUsageQuotaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    public function test_subscription_plan_seeder_sets_realistic_fair_usage_caps(): void
    {
        $this->seed(SubscriptionPlanSeeder::class);

        $starter = SubscriptionPlan::where('code', 'starter')->firstOrFail();
        $pro     = SubscriptionPlan::where('code', 'pro')->firstOrFail();
        $studio  = SubscriptionPlan::where('code', 'studio')->firstOrFail();

        $this->assertSame(15, $starter->max_mentees);
        $this->assertSame(2, $starter->max_classes);
        $this->assertSame(40, $starter->max_questions);
        $this->assertSame(250, $starter->max_storage_mb);
        $this->assertSame(5, $starter->max_file_size_mb);
        $this->assertSame(2, $starter->max_live_participants);
        $this->assertSame(45, $starter->max_live_duration_minutes);
        $this->assertSame(1, $starter->max_concurrent_live_rooms);

        $this->assertSame(75, $pro->max_mentees);
        $this->assertSame(15, $pro->max_classes);
        $this->assertSame(300, $pro->max_questions);
        $this->assertSame(1024, $pro->max_storage_mb);
        $this->assertSame(10, $pro->max_file_size_mb);
        $this->assertSame(6, $pro->max_live_participants);
        $this->assertSame(180, $pro->max_live_duration_minutes);
        $this->assertSame(1, $pro->max_concurrent_live_rooms);

        $this->assertSame(250, $studio->max_mentees);
        $this->assertSame(50, $studio->max_classes);
        $this->assertSame(5, $studio->max_mentors);
        $this->assertSame(1500, $studio->max_questions);
        $this->assertSame(4096, $studio->max_storage_mb);
        $this->assertSame(15, $studio->max_file_size_mb);
        $this->assertSame(8, $studio->max_live_participants);
        $this->assertSame(240, $studio->max_live_duration_minutes);
        $this->assertSame(3, $studio->max_concurrent_live_rooms);
    }

    public function test_material_upload_blocks_raw_video_and_enforces_starter_file_size_limit(): void
    {
        Storage::fake('public');
        $this->seed(SubscriptionPlanSeeder::class);

        $mentorRole = Role::create(['name' => 'Mentor']);
        $mentor = User::create([
            'name'      => 'Mentor Quota',
            'email'     => 'mentor-quota@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);

        app(QuotaService::class)->provisionWorkspaceForMentor($mentor, 'starter', 'monthly');
        Sanctum::actingAs($mentor);

        // 1. Raw video upload must be rejected (422)
        $fakeVideo = UploadedFile::fake()->create('lesson.mp4', 1024, 'video/mp4');
        $this->post('/api/materials', [
            'title'      => 'Video Lokal',
            'type'       => 'video',
            'is_general' => true,
            'file'       => $fakeVideo,
        ], ['Accept' => 'application/json'])->assertStatus(422);

        // 2. Embed video link succeeds (201)
        $this->postJson('/api/materials', [
            'title'        => 'Video YouTube Unlisted',
            'type'         => 'video',
            'is_general'   => true,
            'external_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        ])->assertCreated();

        // 3. PDF exceeding Starter's 5 MB file size cap must return 403 QUOTA_EXCEEDED
        $oversizedPdf = UploadedFile::fake()->create('modul-besar.pdf', 6144, 'application/pdf');
        $this->post('/api/materials', [
            'title'      => 'Modul Terlalu Besar',
            'type'       => 'pdf',
            'is_general' => true,
            'file'       => $oversizedPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(403)
            ->assertJsonPath('code', 'QUOTA_EXCEEDED')
            ->assertJsonPath('resource', 'file_size');
    }
}
