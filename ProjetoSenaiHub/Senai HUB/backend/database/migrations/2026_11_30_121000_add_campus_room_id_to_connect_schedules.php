<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('connect_class_weekly_patterns', function (Blueprint $table) {
            $table->string('campus_room_id', 32)->nullable()->after('subject')->index();
        });

        Schema::table('connect_lesson_schedules', function (Blueprint $table) {
            $table->string('campus_room_id', 32)->nullable()->after('notes')->index();
        });
    }

    public function down(): void
    {
        Schema::table('connect_class_weekly_patterns', function (Blueprint $table) {
            $table->dropColumn('campus_room_id');
        });

        Schema::table('connect_lesson_schedules', function (Blueprint $table) {
            $table->dropColumn('campus_room_id');
        });
    }
};
