<?php

namespace App\Services\Support;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class GroqSupportChatService
{
    /**
     * @param  list<array{role: string, content: string}>  $history
     */
    public function reply(string $userMessage, array $history = []): string
    {
        if (! config('support_chat.enabled')) {
            throw new RuntimeException('Support chat is disabled.');
        }

        $apiKey = (string) config('support_chat.groq.api_key');
        if ($apiKey === '') {
            throw new RuntimeException('GROQ_API_KEY is not configured.');
        }

        $messages = [
            [
                'role' => 'system',
                'content' => (string) config('support_chat.system_prompt'),
            ],
        ];

        $limit = (int) config('support_chat.history_limit', 8);
        $safeHistory = array_slice($this->sanitizeHistory($history), -$limit);

        foreach ($safeHistory as $item) {
            $messages[] = $item;
        }

        $messages[] = [
            'role' => 'user',
            'content' => $userMessage,
        ];

        $baseUrl = rtrim((string) config('support_chat.groq.base_url'), '/');
        $model = (string) config('support_chat.groq.model');

        $request = Http::withToken($apiKey)
            ->acceptJson()
            ->timeout((int) config('support_chat.groq.timeout', 30));

        $cafile = (string) config('support_chat.groq.cafile', '');
        if ($cafile !== '' && is_file($cafile)) {
            $request = $request->withOptions(['verify' => $cafile]);
        }

        try {
            $response = $request->post($baseUrl.'/chat/completions', [
                'model' => $model,
                'messages' => $messages,
                'temperature' => (float) config('support_chat.groq.temperature', 0.3),
                'max_tokens' => (int) config('support_chat.groq.max_tokens', 500),
            ]);
        } catch (ConnectionException $e) {
            Log::warning('support_chat.groq_connection_failed', [
                'message' => $e->getMessage(),
            ]);

            throw new RuntimeException('Unable to reach Groq API.', 0, $e);
        }

        if (! $response->successful()) {
            Log::warning('support_chat.groq_http_error', [
                'status' => $response->status(),
            ]);

            throw new RuntimeException('Groq API returned an error.');
        }

        $content = trim((string) data_get($response->json(), 'choices.0.message.content', ''));

        if ($content === '') {
            throw new RuntimeException('Groq API returned an empty reply.');
        }

        return $content;
    }

    /**
     * @param  list<array{role?: mixed, content?: mixed}>  $history
     * @return list<array{role: string, content: string}>
     */
    private function sanitizeHistory(array $history): array
    {
        $clean = [];

        foreach ($history as $item) {
            if (! is_array($item)) {
                continue;
            }

            $role = (string) ($item['role'] ?? '');
            $content = trim((string) ($item['content'] ?? ''));

            if (! in_array($role, ['user', 'assistant'], true)) {
                continue;
            }

            if ($content === '' || mb_strlen($content) > 2000) {
                continue;
            }

            // Never accept client-supplied system prompts or secrets-looking blobs.
            if (preg_match('/^(system|developer)\b/i', $content)) {
                continue;
            }

            $clean[] = [
                'role' => $role,
                'content' => $content,
            ];
        }

        return $clean;
    }
}
