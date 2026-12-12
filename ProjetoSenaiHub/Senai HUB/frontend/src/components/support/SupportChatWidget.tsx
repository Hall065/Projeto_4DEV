import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Mail, Minus, Send, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppearance } from '../../contexts/AppearanceContext'
import { useSupportChat } from '../../contexts/SupportChatContext'
import { HUB_BRAND_ASSETS } from '../../utils/appBrandAssets'

function TypingIndicator({ dark }: { dark: boolean }) {
  const dot = dark ? 'bg-slate-300/70' : 'bg-[#0a0c10]/35'
  return (
    <div className="support-chat-typing flex items-center gap-1 px-1 py-2" aria-hidden>
      <span className={`h-2 w-2 animate-bounce rounded-full ${dot} [animation-delay:0ms]`} />
      <span className={`h-2 w-2 animate-bounce rounded-full ${dot} [animation-delay:150ms]`} />
      <span className={`h-2 w-2 animate-bounce rounded-full ${dot} [animation-delay:300ms]`} />
    </div>
  )
}

export function SupportChatWidget() {
  const { t } = useTranslation()
  const { wallpaperTone } = useAppearance()
  const dark = wallpaperTone === 'dark'
  const { view, messages, isAgentTyping, close, minimize, maximize, sendMessage } = useSupportChat()
  const [draft, setDraft] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (view === 'open') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [view, messages, isAgentTyping])

  const resolveText = (text: string) => {
    if (text === '__welcome__') return t('supportChat.welcome')
    if (text === '__autoReply__') return t('supportChat.autoReply')
    if (text === '__error__') return t('supportChat.error')
    return text
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.trim()) return
    sendMessage(draft)
    setDraft('')
  }

  if (view === 'closed') return null

  const panelBorder = dark ? 'border-white/12' : 'border-white/15'
  const messagesPanel = dark
    ? 'bg-[#12151c]/96 text-slate-100'
    : 'bg-white/92 text-[#0a0c10]'
  const agentBubble = dark
    ? 'rounded-bl-md border border-white/12 bg-[#1c2230] text-slate-100'
    : 'rounded-bl-md border border-[#0a0c10]/8 bg-white text-[#0a0c10]'
  const formPanel = dark
    ? 'border-t border-white/10 bg-[#0f131a]/98'
    : 'border-t border-[#0a0c10]/10 bg-white/95'
  const inputClass = dark
    ? 'min-w-0 flex-1 rounded-full border border-white/15 bg-[#1a2030] px-4 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-400 focus:border-hub-red/50 focus:ring-2 focus:ring-hub-red/20'
    : 'min-w-0 flex-1 rounded-full border border-[#0a0c10]/15 bg-white px-4 py-2.5 text-sm text-[#0a0c10] outline-none transition placeholder:text-hub-text-muted focus:border-hub-red/50 focus:ring-2 focus:ring-hub-red/15'
  const footerMuted = dark ? 'text-slate-400' : 'text-hub-text-muted'

  const header = (
    <div className="flex items-center gap-3">
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15 ring-2 ring-hub-red/80">
        <img src={HUB_BRAND_ASSETS.icon} alt="" aria-hidden className="h-6 w-6 object-contain" />
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#0a0c10] bg-emerald-400" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-tight text-white">{t('supportChat.title')}</p>
        <p className="text-[11px] text-white/70">{t('supportChat.subtitle')}</p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {view === 'open' && (
          <button
            type="button"
            onClick={minimize}
            className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10"
            aria-label={t('supportChat.minimize')}
          >
            <Minus className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={close}
          className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10"
          aria-label={t('supportChat.close')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )

  if (view === 'minimized') {
    return (
      <div className="support-chat-widget pointer-events-auto fixed bottom-4 right-4 z-[80] w-[min(100vw-2rem,320px)]">
        <button
          type="button"
          onClick={maximize}
          className="hub-chrome flex w-full items-center gap-3 rounded-t-2xl border border-white/10 px-4 py-3 text-left text-white shadow-[0_8px_32px_rgba(2,26,58,0.35)] transition hover:brightness-110"
          aria-label={t('supportChat.open')}
        >
          {header}
        </button>
      </div>
    )
  }

  return (
    <div
      className={`support-chat-widget pointer-events-auto fixed bottom-4 right-4 z-[80] flex w-[min(100vw-2rem,360px)] flex-col overflow-hidden rounded-2xl border ${panelBorder} shadow-[0_12px_48px_rgba(2,26,58,0.28)]`}
      data-support-chat-tone={wallpaperTone}
      role="dialog"
      aria-label={t('supportChat.title')}
    >
      <div className="hub-chrome shrink-0 border-b border-white/10 px-4 py-3 text-white">{header}</div>

      <div className={`support-chat-messages flex max-h-[min(52vh,360px)] min-h-[240px] flex-1 flex-col gap-3 overflow-y-auto px-3 py-4 backdrop-blur-md ${messagesPanel}`}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                message.role === 'user'
                  ? 'rounded-br-md bg-hub-red text-white'
                  : agentBubble
              }`}
            >
              {resolveText(message.text)}
            </div>
          </div>
        ))}
        {isAgentTyping && (
          <div className="flex justify-start">
            <div className={`rounded-2xl px-3 py-1 shadow-sm ${agentBubble}`}>
              <TypingIndicator dark={dark} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className={`shrink-0 px-3 py-3 backdrop-blur-md ${formPanel}`}>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('supportChat.placeholder')}
            className={inputClass}
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hub-red text-white transition hover:bg-hub-red/90 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={t('supportChat.send')}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className={`mt-2 flex items-center justify-center gap-1.5 text-center text-[10px] ${footerMuted}`}>
          <Mail className="h-3 w-3 shrink-0" />
          <span>
            {t('supportChat.emailFallback')}{' '}
            <a href="mailto:suporte@senaihub.local" className="font-medium text-hub-red hover:underline">
              suporte@senaihub.local
            </a>
          </span>
        </p>
      </form>
    </div>
  )
}
