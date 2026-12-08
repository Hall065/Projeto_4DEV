<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('grid_ticket_attachments')) {
            Schema::table('grid_ticket_attachments', function (Blueprint $table) {
                if (! Schema::hasColumn('grid_ticket_attachments', 'arquivo_id')) {
                    $table->uuid('arquivo_id')->nullable()->after('disk_path');
                }
                if (! Schema::hasColumn('grid_ticket_attachments', 'public_id')) {
                    $table->string('public_id')->nullable()->after('arquivo_id');
                }
                if (! Schema::hasColumn('grid_ticket_attachments', 'public_url')) {
                    $table->text('public_url')->nullable()->after('public_id');
                }
            });
        }

        if (Schema::hasTable('connect_contract_attachments')) {
            Schema::table('connect_contract_attachments', function (Blueprint $table) {
                if (! Schema::hasColumn('connect_contract_attachments', 'arquivo_id')) {
                    $table->uuid('arquivo_id')->nullable()->after('disk_path');
                }
                if (! Schema::hasColumn('connect_contract_attachments', 'public_id')) {
                    $table->string('public_id')->nullable()->after('arquivo_id');
                }
                if (! Schema::hasColumn('connect_contract_attachments', 'public_url')) {
                    $table->text('public_url')->nullable()->after('public_id');
                }
            });
        }

        if (Schema::hasTable('grid_inventory_items')) {
            Schema::table('grid_inventory_items', function (Blueprint $table) {
                if (! Schema::hasColumn('grid_inventory_items', 'image_arquivo_id')) {
                    $table->uuid('image_arquivo_id')->nullable()->after('image_url');
                }
                if (! Schema::hasColumn('grid_inventory_items', 'image_public_id')) {
                    $table->string('image_public_id')->nullable()->after('image_arquivo_id');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('grid_ticket_attachments')) {
            Schema::table('grid_ticket_attachments', function (Blueprint $table) {
                foreach (['arquivo_id', 'public_id', 'public_url'] as $column) {
                    if (Schema::hasColumn('grid_ticket_attachments', $column)) {
                        $table->dropColumn($column);
                    }
                }
            });
        }

        if (Schema::hasTable('connect_contract_attachments')) {
            Schema::table('connect_contract_attachments', function (Blueprint $table) {
                foreach (['arquivo_id', 'public_id', 'public_url'] as $column) {
                    if (Schema::hasColumn('connect_contract_attachments', $column)) {
                        $table->dropColumn($column);
                    }
                }
            });
        }

        if (Schema::hasTable('grid_inventory_items')) {
            Schema::table('grid_inventory_items', function (Blueprint $table) {
                foreach (['image_arquivo_id', 'image_public_id'] as $column) {
                    if (Schema::hasColumn('grid_inventory_items', $column)) {
                        $table->dropColumn($column);
                    }
                }
            });
        }
    }
};
