import type { SessionProps } from '../session'

const H = 'text-[12px] font-bold uppercase tracking-[0.06em] text-accent-dark'

function NewTag() {
  return (
    <span className="inline-block rounded-full bg-warn-bg px-[7px] py-px align-middle text-[11px] font-bold text-warn-fg">
      New
    </span>
  )
}

export function TalkSheet({ session }: SessionProps) {
  const { state, actions } = session
  const sheet = state.sheet
  const name = state.name.trim()

  return (
    <div
      role="dialog"
      aria-label="Talk Sheet"
      className="absolute inset-0 z-10 box-border flex animate-slide-in flex-col gap-[14px] overflow-y-auto bg-surface px-5 py-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="m-0 text-[24px] font-bold">{name ? `${name}'s Talk Sheet` : 'Talk Sheet'}</h2>
          {sheet && <span className="text-[13px] font-semibold text-muted">v{sheet.version}</span>}
        </div>
        <button
          type="button"
          onClick={actions.closeSheet}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {!sheet && (
        <p className="m-0 text-[16px] leading-normal text-muted">
          Your Talk Sheet appears here after the two intake steps, or as soon as you start chatting.
        </p>
      )}

      {sheet && (
        <div className="flex flex-col gap-[14px]">
          <div className="flex flex-col gap-[6px]">
            <div className={H}>30-second opening</div>
            <p className="m-0 text-[17px] font-medium leading-[1.35]">{sheet.opening_script}</p>
          </div>

          <div className="flex flex-col gap-1">
            <div className={`${H} pb-1`}>Top 4 questions to ask</div>
            {sheet.questions.map((q) => (
              <label
                key={q.id}
                className={`flex min-h-11 items-start gap-3 text-[15px] leading-[1.35] ${q.checked ? 'text-muted' : 'text-ink'}`}
              >
                <input
                  type="checkbox"
                  checked={q.checked}
                  onChange={() => actions.toggleQuestion(q.id)}
                  className="m-0 h-6 w-6 flex-none accent-accent"
                />
                <span>
                  {q.text} {q.is_new && <NewTag />}
                </span>
              </label>
            ))}
          </div>

          {sheet.document_insights.length > 0 && (
            <div className="flex flex-col gap-1">
              <div className={`${H} pb-0.5`}>Key lab notes</div>
              {sheet.document_insights.map((i, idx) => (
                <div key={idx} className="text-[14px] leading-[1.4] text-ink-soft">
                  <b className="text-ink">{i.marker}</b> {i.plain_english}
                </div>
              ))}
              <div className="text-[12px] text-muted">Questions to clarify, not a diagnosis.</div>
            </div>
          )}

          <div className="flex flex-col gap-[6px]">
            <div className={H}>Don't forget to mention</div>
            <ul className="list-disc m-0 flex flex-col gap-1 pl-5 text-[15px] leading-[1.35]">
              {sheet.reminders.map((r, idx) => (
                <li key={idx}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={actions.wipe}
        className="mt-auto min-h-11 flex-none rounded-xl border border-danger bg-surface text-[15px] font-bold text-danger"
      >
        Wipe Session · clears chat, files and sheet
      </button>
    </div>
  )
}
