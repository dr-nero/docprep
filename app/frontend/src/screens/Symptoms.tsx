import type { SessionProps } from '../session'
import type { Duration } from '../types'

const DURATIONS: Exclude<Duration, ''>[] = ['Days', 'Weeks', 'Months']

const sel = (on: boolean) =>
  on ? 'btn-primary bg-accent text-white border-accent' : 'bg-white text-ink border-line'

export function Symptoms({ session }: SessionProps) {
  const { state, actions, config } = session
  return (
    <div className="flex flex-1 flex-col gap-[18px] overflow-y-auto px-5 pt-6 pb-5">
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => actions.goTo('reason')}
          className="min-h-[44px] self-start border-none bg-transparent p-0 text-[13px] font-semibold text-accent"
        >
          Back · Step 2 of 2 · {state.visitType}
        </button>
        <h1 className="m-0 text-[26px] leading-[1.2] font-bold">What are you noticing?</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        {config.symptoms.map((label) => {
          const on = state.symptoms.includes(label)
          return (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={() => actions.toggleSymptom(label)}
              className={`min-h-[44px] rounded-full border px-4 text-[15px] font-semibold ${sel(on)}`}
            >
              {label}
            </button>
          )
        })}
      </div>
      <div className="flex flex-col gap-2">
        <div className="text-sm font-semibold">For how long?</div>
        <div className="grid grid-cols-3 gap-2">
          {DURATIONS.map((label) => {
            const on = state.duration === label
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => actions.setDuration(label)}
                className={`min-h-[44px] rounded-xl border text-[15px] font-semibold ${sel(on)}`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="dp-worry" className="text-sm font-semibold">
          What's worrying you most today?
        </label>
        <textarea
          id="dp-worry"
          rows={3}
          value={state.worry}
          onChange={(e) => actions.setWorry(e.target.value)}
          placeholder="One or two sentences are enough"
          className="box-border w-full resize-none rounded-xl border border-line bg-white p-3 text-[15px] leading-[1.4] text-ink"
        />
      </div>
      <button
        type="button"
        onClick={() => actions.buildSheet()}
        className="mt-auto min-h-[54px] rounded-[14px] border-none btn-primary bg-accent text-[17px] font-bold text-white"
      >
        Build My Talk Sheet
      </button>
    </div>
  )
}
