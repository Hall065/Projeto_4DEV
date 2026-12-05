import type { AnalysisContext, AssistantSuggestion } from '@/lib/chatbotContext';
import Constants from 'expo-constants';
import { supabase } from '@/lib/supabase';

export type ChatMessageRole = 'user' | 'assistant' | 'system';

export type ChatMessage = {
  id?: string;
  conversa_id?: string;
  usuario_id?: string;
  role: ChatMessageRole;
  conteudo: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
};

export type AssistantMetric = {
  label: string;
  value: string;
  detail?: string;
  evidence_id: string;
};

export type AssistantAction = {
  title: string;
  evidence_ids: string[];
  priority: 'alta' | 'media' | 'baixa';
  rationale: string;
  owner_role: string;
  deadline: string;
  dependencies: string;
  indicator: string;
  success_criterion: string;
  review_at: string;
};

export type ChatConversation = {
  id: string;
  usuario_id?: string;
  titulo: string;
  status: 'ativa' | 'arquivada';
  created_at?: string;
  updated_at?: string;
};

type ChatResponse = {
  conversation_id: string;
  message: ChatMessage;
  metadata?: Record<string, unknown>;
};

type SuggestionResponse = {
  suggestions: AssistantSuggestion[];
  context_fingerprint: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
const apiUrl =
  process.env.EXPO_PUBLIC_CHATBOT_API_URL ??
  extra.chatbotApiUrl ??
  (__DEV__ ? 'http://localhost:8000' : '');

function getBaseUrl() {
  const url = apiUrl.trim().replace(/\/+$/, '');
  if (!url) {
    throw new Error('O serviço de respostas do Nexus não está configurado nesta versão.');
  }
  return url;
}

async function getAccessToken() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error('Entre com uma conta autenticada para usar o assistente.');
  }
  return token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getBaseUrl();
  const token = await getAccessToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 65000);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers ?? {}),
      },
    });

    if (!response.ok) {
      let message = 'Nao consegui conectar ao assistente agora.';
      try {
        const payload = await response.json();
        message = typeof payload.detail === 'string' ? payload.detail : typeof payload.message === 'string' ? payload.message : response.status === 422 ? 'A consulta excedeu os limites ou contém filtros inválidos. Reduza o recorte.' : message;
      } catch {
        message = response.status === 404 ? 'Servico do assistente nao encontrado.' : message;
      }
      throw new Error(message);
    }

    return await response.json() as T;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('A consulta demorou demais. Atualize a conversa antes de tentar novamente.');
    if (error instanceof TypeError) {
      throw new Error('O serviço de respostas do Nexus está indisponível. Você ainda pode usar os atalhos.');
    }
    throw error;
  } finally { clearTimeout(timeout); }
}

export const chatbotService = {
  listConversations() {
    return request<ChatConversation[]>('/conversations');
  },

  createConversation(titulo = 'Nova conversa') {
    return request<ChatConversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ titulo }),
    });
  },

  listMessages(conversationId: string) {
    return request<ChatMessage[]>(`/conversations/${conversationId}/messages`);
  },

  listSuggestions(context: AnalysisContext) {
    return request<SuggestionResponse>('/suggestions', {
      method: 'POST',
      body: JSON.stringify(context),
    });
  },

  sendMessage(input: { conversationId?: string | null; message: string; suggestionId?: string; context?: AnalysisContext | null }) {
    return request<ChatResponse>('/chat', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id: input.conversationId ?? null,
        message: input.message,
        suggestion_id: input.suggestionId ?? null,
        page_context: input.context ?? null,
      }),
    });
  },

  savePlan(messageId: string, saved: boolean, note: string, status: string) {
    return request<ChatMessage>(`/messages/${encodeURIComponent(messageId)}/plan`, {
      method: 'PATCH', body: JSON.stringify({ saved, note, status }),
    });
  },

  archiveConversation(conversationId: string) {
    return request<{ status: string }>(`/conversations/${conversationId}`, {
      method: 'DELETE',
    });
  },
};
