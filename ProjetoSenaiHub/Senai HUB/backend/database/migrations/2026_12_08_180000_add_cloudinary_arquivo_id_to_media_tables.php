<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Align Hub Laravel media with Mobile contract:
 * Cloudinary URL + hub.arquivos UUID (arquivo_id), not local disk as canonical store.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->uuid('supabase_user_id')->nullable()->after('id');
            $table->uuid('foto_arquivo_id')->nullable()->after('avatar_url');
            $table->index('supabase_user_id');
        });

        Schema::table('grid_ticket_attachments', function (Blueprint $table): void {
            $table->uuid('arquivo_id')->nullable()->after('uploaded_by_user_id');
            $table->string('url', 2048)->nullable()->after('disk_path');
            $table->string('public_id', 512)->nullable()->after('url');
            $table->index('arquivo_id');
        });

        Schema::table('connect_contract_attachments', function (Blueprint $table): void {
            $table->uuid('arquivo_id')->nullable()->after('uploaded_by_user_id');
            $table->string('url', 2048)->nullable()->after('disk_path');
            $table->string('public_id', 512)->nullable()->after('url');
            $table->index('arquivo_id');
        });

        Schema::table('grid_inventory_items', function (Blueprint $table): void {
            $table->uuid('foto_arquivo_id')->nullable()->after('image_url');
            $table->string('image_public_id', 512)->nullable()->after('foto_arquivo_id');
            $table->index('foto_arquivo_id');
        });
    }

    public function down(): void
    {
        Schema::table('grid_inventory_items', function (Blueprint $table): void {
            $table->dropIndex(['foto_arquivo_id']);
            $table->dropColumn(['foto_arquivo_id', 'image_public_id']);
        });

        Schema::table('connect_contract_attachments', function (Blueprint $table): void {
            $table->dropIndex(['arquivo_id']);
            $table->dropColumn(['arquivo_id', 'url', 'public_id']);
        });

        Schema::table('grid_ticket_attachments', function (Blueprint $table): void {
            $table->dropIndex(['arquivo_id']);
            $table->dropColumn(['arquivo_id', 'url', 'public_id']);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['supabase_user_id']);
            $table->dropColumn(['supabase_user_id', 'foto_arquivo_id']);
        });
    }
};
