<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('grid_tickets', function (Blueprint $table) {
            $table->string('campus_room_id', 32)->nullable()->after('block')->index();
        });

        Schema::table('grid_tasks', function (Blueprint $table) {
            $table->string('campus_room_id', 32)->nullable()->after('block')->index();
        });
    }

    public function down(): void
    {
        Schema::table('grid_tickets', function (Blueprint $table) {
            $table->dropColumn('campus_room_id');
        });

        Schema::table('grid_tasks', function (Blueprint $table) {
            $table->dropColumn('campus_room_id');
        });
    }
};
