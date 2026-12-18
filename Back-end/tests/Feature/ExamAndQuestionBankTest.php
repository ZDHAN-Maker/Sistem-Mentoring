<?php

namespace Tests\Feature;

use App\Models\Pairing;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExamAndQuestionBankTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Safety guard: ensure tests always run on isolated in-memory SQLite
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    private function bootstrapWorkspaceAndUsers(?int $maxQuestions = 30, ?int $maxExams = 3): array
    {
        $mentorRole = Role::create(['name' => 'Mentor']);
        $menteeRole = Role::create(['name' => 'Mentee']);

        $plan = SubscriptionPlan::create([
            'code'             => 'starter',
            'title'            => 'Paket Starter',
            'price'            => 'Rp 50.000',
            'numeric_price'    => 50000,
            'period'           => '/ bulan',
            'max_mentees'      => 10,
            'max_classes'      => 2,
            'max_mentors'      => 1,
            'max_questions'    => $maxQuestions,
            'max_exams'        => $maxExams,
            'features'         => ['Bank Soal & Ujian'],
            'is_active'        => true,
        ]);

        $mentor = User::create([
            'name'      => 'Mentor Uji',
            'email'     => 'mentor-cbt@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);

        $mentee = User::create([
            'name'      => 'Mentee Uji',
            'email'     => 'mentee-cbt@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentee->roles()->attach($menteeRole->id);

        $workspace = Workspace::create([
            'owner_id' => $mentor->id,
            'name'     => 'Workspace CBT Uji',
            'slug'     => 'workspace-cbt-uji',
            'status'   => 'active',
        ]);

        WorkspaceMember::create([
            'workspace_id' => $workspace->id,
            'user_id'      => $mentor->id,
            'role'         => 'owner',
            'status'       => 'active',
        ]);

        WorkspaceMember::create([
            'workspace_id' => $workspace->id,
            'user_id'      => $mentee->id,
            'role'         => 'mentee',
            'status'       => 'active',
        ]);

        WorkspaceSubscription::create([
            'workspace_id'         => $workspace->id,
            'subscription_plan_id' => $plan->id,
            'billing_cycle'        => 'monthly',
            'status'               => 'active',
            'starts_at'            => now(),
            'ends_at'              => now()->addMonth(),
            'limits_snapshot'      => [
                'max_mentees'   => 10,
                'max_classes'   => 2,
                'max_mentors'   => 1,
                'max_questions' => $maxQuestions,
                'max_exams'     => $maxExams,
            ],
        ]);

        Pairing::create([
            'workspace_id' => $workspace->id,
            'mentor_id'    => $mentor->id,
            'mentee_id'    => $mentee->id,
            'topic'        => 'Fullstack Engineering',
            'start_date'   => now()->toDateString(),
            'end_date'     => now()->addMonths(3)->toDateString(),
            'status'       => 'active',
        ]);

        return compact('mentor', 'mentee', 'workspace', 'plan');
    }

    public function test_full_cbt_flow_auto_grading_and_manual_essay_grading(): void
    {
        ['mentor' => $mentor, 'mentee' => $mentee] = $this->bootstrapWorkspaceAndUsers(30, 3);

        // 1. Mentor creates category & 3 questions (Multiple Choice, True/False, Essay)
        Sanctum::actingAs($mentor);

        $catRes = $this->postJson('/api/question-categories', [
            'name'        => 'Arsitektur Backend',
            'description' => 'Soal dasar API & Database',
        ])->assertCreated();
        $catId = $catRes->json('data.id');

        $mcRes = $this->postJson('/api/questions', [
            'category_id'    => $catId,
            'type'           => 'multiple_choice',
            'difficulty'     => 'medium',
            'question_text'  => 'Status HTTP untuk resource berhasil dibuat adalah?',
            'options'        => [
                ['key' => 'A', 'text' => '200 OK'],
                ['key' => 'B', 'text' => '201 Created'],
                ['key' => 'C', 'text' => '204 No Content'],
            ],
            'correct_answer' => 'B',
            'explanation'    => 'HTTP 201 Created menandakan resource baru berhasil dibuat.',
            'default_points' => 40,
        ])->assertCreated();
        $mcId = $mcRes->json('data.id');

        $tfRes = $this->postJson('/api/questions', [
            'category_id'    => $catId,
            'type'           => 'true_false',
            'difficulty'     => 'easy',
            'question_text'  => 'REST API bersifat stateless.',
            'correct_answer' => 'TRUE',
            'explanation'    => 'Setiap request REST harus membawa informasi autentikasi/konteks secara mandiri.',
            'default_points' => 20,
        ])->assertCreated();
        $tfId = $tfRes->json('data.id');

        $essayRes = $this->postJson('/api/questions', [
            'category_id'    => $catId,
            'type'           => 'essay',
            'difficulty'     => 'hard',
            'question_text'  => 'Jelaskan perbedaan indeks B-Tree dan Hash pada database relasional.',
            'explanation'    => 'B-Tree mendukung range query, sedangkan Hash optimal untuk equality lookup.',
            'default_points' => 40,
        ])->assertCreated();
        $essayId = $essayRes->json('data.id');

        // 2. Mentor publishes Exam containing the 3 questions (total max_points = 100, KKM = 75)
        $examRes = $this->postJson('/api/exams', [
            'title'             => 'Evaluasi Tengah Batch Backend',
            'description'       => 'Ujian evaluasi pemahaman REST & SQL',
            'duration_minutes'  => 45,
            'passing_score'     => 75,
            'shuffle_questions' => false,
            'shuffle_options'   => false,
            'show_explanation'  => true,
            'max_attempts'      => 1,
            'status'            => 'published',
            'question_ids'      => [$mcId, $tfId, $essayId],
        ])->assertCreated();
        $examId = $examRes->json('data.id');

        // 3. Mentee lists exams and starts CBT session
        Sanctum::actingAs($mentee);

        $this->getJson('/api/mentee/exams')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $examId);

        $startRes = $this->postJson("/api/mentee/exams/{$examId}/start")->assertOk();
        $attemptId = $startRes->json('data.attempt.id');
        $questionsPayload = $startRes->json('data.questions');

        $this->assertCount(3, $questionsPayload);
        // Security check: correct_answer and explanation MUST NOT be exposed during in_progress
        foreach ($questionsPayload as $qRow) {
            $this->assertArrayNotHasKey('correct_answer', $qRow);
            $this->assertArrayNotHasKey('explanation', $qRow);
        }

        // 4. Mentee saves answers (MC correct = 40 pts, TF correct = 20 pts, Essay text)
        $this->postJson("/api/mentee/exam-attempts/{$attemptId}/answer", [
            'question_id' => $mcId,
            'answer_text' => 'B',
            'is_flagged'  => false,
        ])->assertOk();

        $this->postJson("/api/mentee/exam-attempts/{$attemptId}/answer", [
            'question_id' => $tfId,
            'answer_text' => 'TRUE',
            'is_flagged'  => true,
        ])->assertOk();

        $this->postJson("/api/mentee/exam-attempts/{$attemptId}/answer", [
            'question_id' => $essayId,
            'answer_text' => 'B-Tree terurut sehingga bisa ORDER BY dan BETWEEN, Hash hanya untuk =.',
        ])->assertOk();

        // 5. Mentee submits attempt -> MC & TF auto-graded (60/100), flagged for manual essay review
        $submitRes = $this->postJson("/api/mentee/exam-attempts/{$attemptId}/submit")->assertOk();
        $this->assertSame('submitted', $submitRes->json('data.attempt.status'));
        $this->assertTrue($submitRes->json('data.attempt.needs_manual_grading'));
        $this->assertEquals(60.0, (float) $submitRes->json('data.attempt.earned_points'));
        $this->assertEquals(100.0, (float) $submitRes->json('data.attempt.max_points'));

        // 6. Mentor grades the essay (awards 32/40 points) -> final score becomes 92.0 (PASSED >= 75)
        Sanctum::actingAs($mentor);

        $gradeRes = $this->postJson("/api/exam-attempts/{$attemptId}/grade", [
            'grades' => [
                [
                    'question_id'     => $essayId,
                    'points_awarded'  => 32,
                    'mentor_feedback' => 'Penjelasan B-Tree vs Hash sangat tepat.',
                ],
            ],
            'mentor_notes' => 'Pertahankan performa Anda!',
        ])->assertOk();

        $this->assertSame('graded', $gradeRes->json('data.status'));
        $this->assertFalse($gradeRes->json('data.needs_manual_grading'));
        $this->assertEquals(92.0, (float) $gradeRes->json('data.total_score'));
        $this->assertTrue($gradeRes->json('data.is_passed'));

        // 7. Mentee views final result & explanation is now revealed
        Sanctum::actingAs($mentee);
        $finalRes = $this->getJson("/api/mentee/exam-attempts/{$attemptId}")->assertOk();
        $this->assertSame('graded', $finalRes->json('data.attempt.status'));
        $this->assertEquals(92.0, (float) $finalRes->json('data.attempt.total_score'));
        $this->assertSame('B', $finalRes->json('data.questions.0.correct_answer'));
        $this->assertNotEmpty($finalRes->json('data.questions.0.explanation'));
    }

    public function test_quota_limits_block_excess_questions_and_exams_on_starter_plan(): void
    {
        ['mentor' => $mentor] = $this->bootstrapWorkspaceAndUsers(2, 1);

        Sanctum::actingAs($mentor);

        // Create 2 questions (reaches max_questions = 2)
        for ($i = 1; $i <= 2; $i++) {
            $this->postJson('/api/questions', [
                'type'           => 'true_false',
                'question_text'  => "Soal Uji Kuota #{$i}",
                'correct_answer' => 'TRUE',
            ])->assertCreated();
        }

        // 3rd question must be blocked by QuotaService (HTTP 403 QUOTA_EXCEEDED)
        $this->postJson('/api/questions', [
            'type'           => 'true_false',
            'question_text'  => 'Soal Melebihi Batas',
            'correct_answer' => 'FALSE',
        ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'QUOTA_EXCEEDED');

        // Create 1 exam (reaches max_exams = 1)
        $this->postJson('/api/exams', [
            'title'  => 'Ujian Pertama',
            'status' => 'draft',
        ])->assertCreated();

        // 2nd exam must be blocked by QuotaService (HTTP 403 QUOTA_EXCEEDED)
        $this->postJson('/api/exams', [
            'title'  => 'Ujian Kedua Melebihi Kuota',
            'status' => 'draft',
        ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'QUOTA_EXCEEDED');
    }
}
