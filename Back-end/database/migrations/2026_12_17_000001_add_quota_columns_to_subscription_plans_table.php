<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_plans', function (Blueprint $table) {
            if (!Schema::hasColumn('subscription_plans', 'code')) {
                $table->string('code')->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_mentees')) {
                $table->unsignedInteger('max_mentees')->nullable()->after('numeric_price');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_mentors')) {
                $table->unsignedInteger('max_mentors')->nullable()->after('max_mentees');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_classes')) {
                $table->unsignedInteger('max_classes')->nullable()->after('max_mentors');
            }
            if (!Schema::hasColumn('subscription_plans', 'feature_flags')) {
                $table->json('feature_flags')->nullable()->after('features');
            }
        });
    }

    public function down(): void
    {
        Schema::table('subscription_plans', function (Blueprint $table) {
            $table->dropColumn(['code', 'max_mentees', 'max_mentors', 'max_classes', 'feature_flags']);
        });
    }
};
