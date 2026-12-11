import { Step, fieldLabel, primaryButton } from '../components/Step'
import type { SessionProps } from '../session'
import type { Duration } from '../types'

const DURATIONS: Exclude<Duration, ''>[] = ['Days', 'Weeks', 'Months']

/** Step 3: details and symptoms. */
export function Symptoms({ session }: SessionProps) {
  const { state, actions, config } = session
  return (
    <Step
      step={3}
      title="What are you noticing?"
      onBack={() => actions.goTo('upload')}
      footer={
        <button type="button" onClick={actions.buildSheet} className={primaryButton}>Build My Talk Sheet</button>
      }
    >
      <div className="flex flex-none flex-col gap-2">
        <div className={fieldLabel}>Select any that apply</div>
        <div className="flex flex-wrap gap-2">
          {config.symptoms.map((label) => {
            const on = state.symptoms.includes(label)
            return (
              <button key={label} type="button" aria-pressed={on} onClick={() => actions.toggleSymptom(label)}
                className={`flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium ${on ? 'border-accent bg-accent text-white' : 'border-line bg-surface text-ink'}`}>
                {label}
                {on && (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <div className="flex flex-none flex-col gap-2">
        <div className={fieldLabel}>For how long?</div>
        <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-line-soft p-1">
          {DURATIONS.map((d) => {
            const on = state.duration === d
            return (
              <button key={d} type="button" aria-pressed={on} onClick={() => actions.setDuration(d)}
                className={`min-h-11 rounded-lg text-[15px] font-medium ${on ? 'bg-accent text-white' : 'text-ink'}`}>
                {d}
              </button>
            )
          })}
        </div>
      </div>
      <div className="flex flex-none flex-col gap-2">
        <label htmlFor="dp-worry" className={fieldLabel}>What's worrying you most today?</label>
        <textarea id="dp-worry" rows={3} value={state.worry} onChange={(e) => actions.setWorry(e.target.value)} placeholder="One or two sentences are enough"
          className="w-full resize-none rounded-[10px] border border-line bg-surface p-3 text-[16px] leading-[1.4] text-ink outline-none focus:border-accent focus:ring-2 focus:ring-tint" />
      </div>
    </Step>
  )
}
