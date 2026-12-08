<?php

namespace Tests\Feature;

use App\Models\Grid\GridTicket;
use App\Models\User;
use App\Services\Media\HubMediaUploadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Mockery;
use Tests\TestCase;

class GridTicketAttachmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->mock(HubMediaUploadService::class, function ($mock): void {
            $mock->shouldReceive('uploadFile')->andReturnUsing(function (UploadedFile $file) {
                return [
                    'arquivo_id' => '11111111-1111-1111-1111-111111111111',
                    'url_segura' => 'https://res.cloudinary.com/db9yjt5er/image/upload/v1/senai-hub/demo/'.$file->getClientOriginalName(),
                    'public_id' => 'senai-hub/demo/'.$file->getClientOriginalName(),
                    'tamanho_bytes' => (int) ($file->getSize() ?: 100),
                    'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                    'original_name' => $file->getClientOriginalName(),
                    'delete_token' => null,
                    'cloud_name' => 'db9yjt5er',
                    'owner_id' => '00000000-0000-0000-0000-000000000001',
                    'relacionamento_id' => '22222222-2222-2222-2222-222222222222',
                ];
            });
            $mock->shouldReceive('deleteArquivo')->andReturnNull();
        });
    }

    public function test_ticket_attachment_can_be_uploaded_and_listed(): void
    {
        $this->seed();

        $manager = User::query()->where('email', 'joao.chefe@grid.senai.local')->firstOrFail();
        Sanctum::actingAs($manager);

        $ticket = GridTicket::query()->firstOrFail();

        $response = $this->postJson("/api/grid/tickets/{$ticket->id}/attachments", [
            'file' => UploadedFile::fake()->create('problema.jpg', 100, 'image/jpeg'),
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.original_name', 'problema.jpg')
            ->assertJsonPath('data.is_image', true)
            ->assertJsonPath('data.arquivo_id', '11111111-1111-1111-1111-111111111111')
            ->assertJsonStructure(['data' => ['id', 'url', 'is_image', 'arquivo_id']]);

        $this->assertStringContainsString('res.cloudinary.com', (string) $response->json('data.url'));

        $show = $this->getJson("/api/grid/tickets/{$ticket->id}");

        $show->assertOk()
            ->assertJsonCount(1, 'data.attachments');
    }

    public function test_uploader_can_delete_own_attachment(): void
    {
        $this->seed();

        $secretaria = User::query()->where('email', 'sandra.secretaria@grid.senai.local')->firstOrFail();
        Sanctum::actingAs($secretaria);

        $ticket = $this->postJson('/api/grid/tickets', [
            'requester' => $secretaria->name,
            'title' => 'Chamado com anexo de teste',
            'summary' => 'Teste de remocao de anexo',
        ])->assertCreated()->json('data');

        $ticketId = (int) $ticket['id'];

        $upload = $this->postJson("/api/grid/tickets/{$ticketId}/attachments", [
            'file' => UploadedFile::fake()->create('laudo.pdf', 120, 'application/pdf'),
        ]);

        $attachmentId = (int) $upload->json('data.id');

        $this->deleteJson("/api/grid/tickets/{$ticketId}/attachments/{$attachmentId}")
            ->assertOk();

        $this->getJson("/api/grid/tickets/{$ticketId}")
            ->assertOk()
            ->assertJsonCount(0, 'data.attachments');
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }
}
