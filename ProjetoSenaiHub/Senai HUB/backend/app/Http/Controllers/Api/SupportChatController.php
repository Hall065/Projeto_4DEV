<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Support\GroqSupportChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Throwable;

class SupportChatController extends Controller
{
    public function __construct(
        private readonly GroqSupportChatService $chat,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $maxLength = (int) config('support_chat.message_max_length', 1000);

        $validated = $request->validate([
            'message' => ['required', 'string', 'min:1', 'max:'.$maxLength],
            'history' => ['sometimes', 'array', 'max:16'],
            'history.*.role' => ['required_with:history', 'string', 'in:user,assistant'],
            'history.*.content' => ['required_with:history', 'string', 'max:2000'],
        ]);

        $message = trim($validated['message']);
        $history = $validated['history'] ?? [];

        try {
            $reply = $this->chat->reply($message, $history);

            return response()->json([
                'data' => [
                    'reply' => $reply,
                ],
            ]);
        } catch (RuntimeException $e) {
            return response()->json([
                'message' => 'Não foi possível obter resposta do assistente agora. Tente novamente em instantes ou escreva para suporte@senaihub.local.',
                'error' => 'support_chat_unavailable',
            ], 503);
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Erro inesperado no chat de suporte. Tente novamente ou use o e-mail suporte@senaihub.local.',
                'error' => 'support_chat_error',
            ], 500);
        }
    }
}
