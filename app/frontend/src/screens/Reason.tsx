import type { SessionProps } from '../session'

export function Reason({ session }: SessionProps) {
  const { state, actions, config, specialtyLabel } = session
  const name = state.name.trim()

  return (
    <div className="flex flex-1 flex-col gap-5 px-5 pb-5 pt-4">
      <div className="flex flex-col gap-1">
        <button type="button" onClick={() => actions.goTo('landing')} className="min-h-11 self-start border-none bg-transparent p-0 text-[13px] font-semibold text-accent">
          Back · Step 1 of 2 · {specialtyLabel}
        </button>
        <h1 className="m-0 text-[26px] font-bold leading-[1.2]">{name ? `Hi ${name}, what brings you in today?` : 'What brings you in today?'}</h1>
      </div>
      <div className="flex flex-col gap-3">
        {config.reasons.map((r) => (
          <button
            key={r.label}
            type="button"
            onClick={() => actions.pickVisitType(r.label)}
            className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-[18px] text-left text-ink"
          >
            <span className="flex flex-col gap-1">
              <span className="text-[17px] font-semibold">{r.label}</span>
              <span className="text-sm text-muted">{r.hint}</span>
            </span>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#51615E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        ))}
      </div>
      <div className="mt-auto flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-[#9DB3AD] px-4 py-[18px] text-center">
        <div className="text-[15px] leading-snug text-muted">Rather explain it in your own words?</div>
        <button type="button" onClick={actions.skipToChat} className="min-h-12 rounded-xl border border-accent bg-surface px-5 text-base font-bold text-accent-dark">
          Jump straight into chat
        </button>
      </div>
    </div>
  )
}
