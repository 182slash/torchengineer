'use client'

import { useEffect, useRef, useState } from 'react'
import { X, ArrowUp } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { useVisitorSocket } from '@/hooks/useSocket'
import { useLanguage } from '@/lib/i18n/LanguageContext'

function visitorId(): string {
  if (typeof window === 'undefined') return ''
  const key = 'torch_visitor_id'
  let id = localStorage.getItem(key)
  if (!id) { id = uuidv4(); localStorage.setItem(key, id) }
  return id
}

/** Minimal black & white live-chat panel. Mount only when opened. */
export function ChatWidget({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage()
  const [id, setId] = useState('')
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => setId(visitorId()), [])
  const { isConnected, messages, isAdminTyping, sendMessage, sendTyping } = useVisitorSocket(id)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, isAdminTyping])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const v = text.trim()
    if (!v) return
    sendMessage(v); sendTyping(false); setText('')
  }

  return (
    <div
      role="dialog" aria-label={t.hub.chatTitle}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[78dvh] flex-col border bg-black sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[560px] sm:w-[380px] sm:rounded-3xl"
      style={{ borderColor: 'var(--line-strong)' }}
    >
      <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--line)' }}>
        <div>
          <p className="text-base font-light">{t.hub.chatTitle}</p>
          <p className="t-eyebrow mt-1 flex items-center gap-2">
            <span className="live-dot" style={{ opacity: isConnected ? 1 : 0.3 }} />
            {isConnected ? 'online' : t.hub.chatOffline}
          </p>
        </div>
        <button onClick={onClose} aria-label={t.hub.close} className="grid h-10 w-10 place-items-center rounded-full border hover:bg-white hover:text-black" style={{ borderColor: 'var(--line)' }}>
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{t.hub.chatWelcome}</p>
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.sender === 'visitor' ? 'justify-end' : 'justify-start'}`}>
            <p
              className="max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
              style={m.sender === 'visitor' ? { background: 'var(--fg)', color: 'var(--bg)' } : { border: '1px solid var(--line-strong)' }}
            >
              {m.content}
            </p>
          </div>
        ))}
        {isAdminTyping && <p className="t-eyebrow">…</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t p-3" style={{ borderColor: 'var(--line)' }}>
        <input
          value={text}
          onChange={e => { setText(e.target.value); sendTyping(e.target.value.length > 0) }}
          placeholder={t.hub.chatPlaceholder}
          className="h-12 flex-1 rounded-full border bg-transparent px-5 text-base outline-none focus:border-white"
          style={{ borderColor: 'var(--line-strong)' }}
        />
        <button type="submit" disabled={!isConnected} aria-label="Send" className="grid h-12 w-12 place-items-center rounded-full bg-white text-black disabled:opacity-30">
          <ArrowUp size={18} />
        </button>
      </form>
    </div>
  )
}
