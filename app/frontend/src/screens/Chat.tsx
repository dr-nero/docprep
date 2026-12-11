import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { STARTER_PROMPTS } from '../specialties'
import type { SessionProps } from '../session'

export function Chat({ session }: SessionProps) {
  const { state, actions, busy } = session
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [state.items, state.typing])

  const banner = state.skipped
    ? 'Chat freely. Your Talk Sheet in the top right fills in as we talk, ready whenever you get called.'
    : 'Your Talk Sheet is ready in the top right if you get called now. Still waiting? Keep chatting to refine it.'

  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    actions.sendMessage(text)
    setDraft('')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-4 mt-3 rounded-xl bg-tint px-3.5 py-3 text-[13px] leading-[1.45] text-accent-dark">{banner}</div>
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3.5">
        {state.items.map((m) => {
          if (m.kind === 'bot')
            return (
              <div key={m.id} className="animate-fade-in max-w-[300px] self-start whitespace-pre-wrap rounded-[16px_16px_16px_4px] border border-line-soft bg-surface px-3.5 py-3 text-[15px] leading-normal">
                {m.text}
              </div>
            )
          if (m.kind === 'user')
            return (
              <div key={m.id} className="max-w-[280px] self-end whitespace-pre-wrap rounded-[16px_16px_4px_16px] btn-primary bg-accent px-3.5 py-3 text-[15px] leading-normal text-white">
                {m.text}
              </div>
            )
          if (m.kind === 'file')
            return (
              <div key={m.id} className="flex items-center gap-2.5 self-end rounded-xl border border-line bg-surface px-3 py-2.5">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0F6B5E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                  <path d="M14 3v5h5" />
                </svg>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[14px] font-semibold">{m.text}</span>
                  <span className="text-xs text-muted">Parsed locally</span>
                </span>
              </div>
            )
          return (
            <div key={m.id} className="animate-fade-in flex items-center gap-1.5 self-center rounded-full bg-warn-bg px-3 py-1.5 text-xs font-semibold text-warn-fg">
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12l5 5 9-10" />
              </svg>
              {m.text}
            </div>
          )
        })}
        {state.typing && (
          <div className="self-start rounded-[16px_16px_16px_4px] border border-line-soft bg-surface px-3.5 py-3 text-[14px] text-muted">Thinking locally...</div>
        )}
        {!state.startersUsed && !busy && (
          <div className="flex flex-col items-start gap-2 pt-1">
            {STARTER_PROMPTS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => actions.sendMessage(label)}
                className="min-h-11 rounded-full border border-accent bg-surface px-3.5 text-[14px] font-semibold text-accent-dark"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-line-soft bg-surface px-4 pb-1.5 pt-2.5">
        <input
          aria-label="Message"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Tell me more while you wait"
          className="h-[46px] min-w-0 flex-1 rounded-xl border border-line px-3.5 text-[15px] text-ink"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={busy}
          className="flex h-[46px] w-[46px] items-center justify-center rounded-xl border-none btn-primary bg-accent text-white disabled:opacity-50"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
      <div className="bg-surface px-4 pb-2.5 text-xs text-muted">Preparation aid. Not a diagnosis.</div>
    </div>
  )
}
