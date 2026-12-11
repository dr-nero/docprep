import { useState } from 'react'
import type { ReactNode } from 'react'
import type { SessionProps } from '../session'

interface Card {
  key: string
  title: string
  hint: string
  body: ReactNode
}

const box = 'rounded-xl border border-line-soft bg-surface'

/** The Talk Sheet as a deck of cards, one per screen: opening, reminders, questions, and lab insights when a file is attached. */
export function TalkSheet({ session }: SessionProps) {
  const { state, actions } = session
  const sheet = state.sheet
  const [step, setStep] = useState(0)

  const cards: Card[] = !sheet
    ? []
    : [
        {
          key: 'opening',
          title: '30-Second Opening Script',
          hint: 'Quick brief to read or summarize for your doctor:',
          body: (
            <ul className={`${box} m-0 flex list-disc flex-col gap-3 py-4 pl-9 pr-4 text-[16px] leading-[1.45] marker:text-muted`}>
              {sheet.opening_script.split(/(?<=[.!?])\s+/).filter(Boolean).map((sentence, i) => (
                <li key={i}>{sentence}</li>
              ))}
            </ul>
          ),
        },
        {
          key: 'reminders',
          title: "Don't Forget to Mention",
          hint: 'Key contextual details for your appointment:',
          body: (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {sheet.reminders.map((text) => (
                <li key={text} className={`${box} flex items-start gap-3 px-4 py-3.5 text-[16px] font-medium leading-[1.4]`}>
                  <span aria-hidden="true" className="mt-[7px] h-2 w-2 flex-none rounded-full bg-ok" />
                  {text}
                </li>
              ))}
            </ul>
          ),
        },
        {
          key: 'questions',
          title: `Top ${sheet.questions.length} Questions to Ask`,
          hint: 'Check off during your discussion:',
          body: (
            <div className="flex flex-col gap-3">
              {sheet.questions.map((q) => (
                <label key={q.id} className={`${box} flex min-h-11 cursor-pointer items-start gap-3 px-4 py-3.5 text-[16px] leading-[1.4] ${q.checked ? 'text-muted' : 'text-ink'}`}>
                  <input type="checkbox" checked={q.checked} onChange={() => actions.toggleQuestion(q.id)} className="mt-0.5 h-5 w-5 flex-none accent-accent" />
                  <span>
                    {q.text}{' '}
                    {q.is_new && <span className="inline-block rounded-full bg-warn-bg px-[7px] py-px align-middle text-[11px] font-bold text-warn-fg">New</span>}
                  </span>
                </label>
              ))}
            </div>
          ),
        },
        ...(sheet.document_insights.length
          ? [{
              key: 'insights',
              title: 'Plain-Language Lab Insights',
              hint: 'Based on your attached document:',
              body: (
                <div className="flex flex-col gap-3">
                  {sheet.document_insights.map((i) => (
                    <div key={i.marker} className={`${box} px-4 py-3.5 text-[15px] leading-[1.4] text-ink-soft`}>
                      <b className="text-ink">{i.marker}:</b> {i.plain_english}
                    </div>
                  ))}
                </div>
              ),
            }]
          : []),
      ]

  const current = cards[Math.min(step, cards.length - 1)]
  const last = step >= cards.length - 1
  const who = [state.name.trim(), session.specialtyLabel, state.visitType].filter(Boolean).join(' · ')

  return (
    <div role="dialog" aria-label="Talk Sheet" className="absolute inset-x-0 bottom-0 top-[72px] z-10 flex animate-slide-in flex-col gap-4 overflow-y-auto bg-surface px-5 pb-5 pt-4">
      {cards.length > 0 && (
        <div className="flex flex-none gap-2">
          {cards.map((c, i) => (
            <button key={c.key} type="button" onClick={() => setStep(i)} aria-label={`Card ${i + 1} of ${cards.length}: ${c.title}`} aria-current={i === step ? 'step' : undefined} className="flex h-6 flex-1 items-center">
              <span className={`h-2 w-full rounded-full ${i <= step ? 'btn-primary' : 'bg-line-soft'}`} />
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-none items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap gap-2">
          <span className="truncate rounded-md bg-ground px-2.5 py-1 text-[13px] text-ink-soft">{who}</span>
          {current?.key === 'insights' && <span className="rounded-md bg-tint px-2.5 py-1 text-[13px] text-accent-dark">Optional · Lab Input</span>}
        </div>
        <button type="button" onClick={actions.closeSheet} className="min-h-11 flex-none text-[13px] font-semibold text-accent-dark">Back to chat</button>
      </div>

      {!current ? (
        <p className="m-0 text-[16px] leading-[1.5] text-muted">Your Talk Sheet appears here after the two intake steps, or as soon as you start chatting.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-[24px] font-semibold leading-tight">{current.title}</h2>
            <p className="m-0 text-[15px] leading-[1.4] text-ink-soft">{current.hint}</p>
          </div>
          {current.body}
        </div>
      )}

      <div className="mt-auto flex flex-none flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
          <span>Preparation coach only · Not a diagnosis</span>
          <button type="button" onClick={actions.wipe} className="min-h-11 font-semibold text-danger">Wipe Session</button>
        </div>
        {current && (
          <button type="button" onClick={() => (last ? actions.closeSheet() : setStep(step + 1))} className="btn-primary flex min-h-[54px] items-center justify-center gap-2 rounded-xl text-[17px] font-semibold text-white shadow-sm">
            {last ? 'Ready for Visit' : 'Next Card'}
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              {last ? <path d="M5 12l5 5 9-10" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
