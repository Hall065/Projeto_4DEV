import api from './api'

export type SupportChatHistoryItem = {
  role: 'user' | 'assistant'
  content: string
}

export async function askSupportChat(
  message: string,
  history: SupportChatHistoryItem[] = [],
): Promise<string> {
  const { data } = await api.post<{ data: { reply: string } }>('/support/chat', {
    message,
    history,
  })

  return data.data.reply
}
