import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { askSupportChat, type SupportChatHistoryItem } from '../services/supportChatService'

export type SupportChatRole = 'agent' | 'user'

export interface SupportChatMessage {
  id: string
  role: SupportChatRole
  text: string
  createdAt: number
}

type SupportChatView = 'closed' | 'minimized' | 'open'

interface SupportChatContextValue {
  view: SupportChatView
  messages: SupportChatMessage[]
  isAgentTyping: boolean
  open: () => void
  close: () => void
  minimize: () => void
  maximize: () => void
  sendMessage: (text: string) => void
}

const SupportChatContext = createContext<SupportChatContextValue | null>(null)

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function toApiHistory(messages: SupportChatMessage[]): SupportChatHistoryItem[] {
  return messages
    .filter((message) => message.text !== '__welcome__' && message.text !== '__error__')
    .map((message) => ({
      role: message.role === 'user' ? 'user' : 'assistant',
      content: message.text,
    }))
    .slice(-8)
}

export function SupportChatProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<SupportChatView>('closed')
  const [messages, setMessages] = useState<SupportChatMessage[]>([])
  const [isAgentTyping, setIsAgentTyping] = useState(false)
  const welcomeAddedRef = useRef(false)
  const requestSeqRef = useRef(0)
  const messagesRef = useRef<SupportChatMessage[]>([])

  messagesRef.current = messages

  const open = useCallback(() => {
    setView('open')
    if (!welcomeAddedRef.current) {
      welcomeAddedRef.current = true
      setMessages([
        {
          id: createMessageId(),
          role: 'agent',
          text: '__welcome__',
          createdAt: Date.now(),
        },
      ])
    }
  }, [])

  const close = useCallback(() => {
    setView('closed')
    setIsAgentTyping(false)
    requestSeqRef.current += 1
  }, [])

  const minimize = useCallback(() => {
    setView('minimized')
  }, [])

  const maximize = useCallback(() => {
    setView('open')
  }, [])

  const sendMessage = useCallback((text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const history = toApiHistory(messagesRef.current)
    const userMessage: SupportChatMessage = {
      id: createMessageId(),
      role: 'user',
      text: trimmed,
      createdAt: Date.now(),
    }

    setMessages((prev) => [...prev, userMessage])
    setIsAgentTyping(true)

    const seq = ++requestSeqRef.current

    void askSupportChat(trimmed, history)
      .then((reply) => {
        if (seq !== requestSeqRef.current) return
        setMessages((current) => [
          ...current,
          {
            id: createMessageId(),
            role: 'agent',
            text: reply,
            createdAt: Date.now(),
          },
        ])
      })
      .catch(() => {
        if (seq !== requestSeqRef.current) return
        setMessages((current) => [
          ...current,
          {
            id: createMessageId(),
            role: 'agent',
            text: '__error__',
            createdAt: Date.now(),
          },
        ])
      })
      .finally(() => {
        if (seq === requestSeqRef.current) {
          setIsAgentTyping(false)
        }
      })
  }, [])

  const value = useMemo(
    () => ({
      view,
      messages,
      isAgentTyping,
      open,
      close,
      minimize,
      maximize,
      sendMessage,
    }),
    [view, messages, isAgentTyping, open, close, minimize, maximize, sendMessage],
  )

  return <SupportChatContext.Provider value={value}>{children}</SupportChatContext.Provider>
}

export function useSupportChat(): SupportChatContextValue {
  const ctx = useContext(SupportChatContext)
  if (!ctx) {
    throw new Error('useSupportChat must be used within SupportChatProvider')
  }
  return ctx
}
