<?php

namespace Tests\Feature;

use App\Models\Connect\ConnectContract;
use App\Models\Connect\ConnectStudent;
use App\Models\User;
use App\Services\Media\HubMediaUploadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Mockery;
use Tests\TestCase;

class ConnectContractAttachmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->mock(HubMediaUploadService::class, function ($mock): void {
            $mock->shouldReceive('uploadFile')->andReturnUsing(function (UploadedFile $file) {
                return [
                    'arquivo_id' => 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
                    'url_segura' => 'https://res.cloudinary.com/db9yjt5er/raw/upload/v1/senai-hub/demo/'.$file->getClientOriginalName(),
                    'public_id' => 'senai-hub/demo/'.$file->getClientOriginalName(),
                    'tamanho_bytes' => (int) ($file->getSize() ?: 100),
                    'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                    'original_name' => $file->getClientOriginalName(),
                    'delete_token' => null,
                    'cloud_name' => 'db9yjt5er',
                    'owner_id' => '00000000-0000-0000-0000-000000000001',
                    'relacionamento_id' => 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
                ];
            });
            $mock->shouldReceive('uploadContents')->andReturnUsing(function (string $contents, string $originalName, string $mimeType) {
                return [
                    'arquivo_id' => 'cccccccc-cccc-cccc-cccc-cccccccccccc',
                    'url_segura' => 'https://res.cloudinary.com/db9yjt5er/raw/upload/v1/senai-hub/demo/'.$originalName,
                    'public_id' => 'senai-hub/demo/'.$originalName,
                    'tamanho_bytes' => strlen($contents),
                    'mime_type' => $mimeType,
                    'original_name' => $originalName,
                    'delete_token' => null,
                    'cloud_name' => 'db9yjt5er',
                    'owner_id' => '00000000-0000-0000-0000-000000000001',
                    'relacionamento_id' => 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
                ];
            });
            $mock->shouldReceive('deleteArquivo')->andReturnNull();
        });
    }

    public function test_admin_can_upload_and_generate_contract_attachment(): void
    {
        $this->seed();

        $admin = User::query()->where('email', 'admin@senaihub.local')->firstOrFail();
        $student = ConnectStudent::query()->firstOrFail();

        $contract = ConnectContract::query()->create([
            'connect_student_id' => $student->id,
            'contract_type' => 'aprendizagem',
            'weekly_hours' => 8,
            'start_date' => now()->toDateString(),
            'monthly_value' => 1200,
            'company_name' => 'Empresa Teste Ltda',
            'company_email' => 'rh@empresa.test',
            'status' => 'active',
        ]);

        $this->actingAs($admin)
            ->postJson("/api/connect/contracts/{$contract->id}/attachments", [
                'file' => UploadedFile::fake()->create('contrato-assinado.pdf', 120, 'application/pdf'),
            ])
            ->assertCreated()
            ->assertJsonPath('data.original_name', 'contrato-assinado.pdf')
            ->assertJsonPath('data.arquivo_id', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

        $this->actingAs($admin)
            ->postJson("/api/connect/contracts/{$contract->id}/generate-document", [
                'replace_existing' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.is_generated', true)
            ->assertJsonPath('data.mime_type', 'application/pdf');

        $this->assertDatabaseCount('connect_contract_attachments', 2);
    }

    public function test_store_contract_can_generate_document_on_create(): void
    {
        $this->seed();

        $admin = User::query()->where('email', 'admin@senaihub.local')->firstOrFail();
        $student = ConnectStudent::query()->firstOrFail();

        $response = $this->actingAs($admin)
            ->postJson('/api/connect/contracts', [
                'connect_student_id' => $student->id,
                'contract_type' => 'estagio',
                'weekly_hours' => 6,
                'start_date' => now()->toDateString(),
                'monthly_value' => 900,
                'company_name' => 'Industria Exemplo SA',
                'generate_document' => true,
            ])
            ->assertCreated();

        $contractId = (int) $response->json('data.id');

        $this->assertDatabaseHas('connect_contract_attachments', [
            'connect_contract_id' => $contractId,
            'is_generated' => true,
            'mime_type' => 'application/pdf',
            'arquivo_id' => 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        ]);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }
}
