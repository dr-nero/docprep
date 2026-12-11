import type { SessionProps } from '../session'
import { SAMPLE_CLINIC, SPECIALTIES } from '../specialties'

export function Landing({ session }: SessionProps) {
  const { state, actions } = session
  const showClinic = state.clinicKnown && !state.pickingSpecialty

  return (
    <div className="flex flex-1 flex-col gap-[22px] px-5 pb-5 pt-8">
      <div className="flex flex-col gap-2.5">
        <h1 className="m-0 text-[34px] font-bold leading-[1.15]">Hello</h1>
        <label htmlFor="dp-name" className="text-sm font-semibold text-muted">What should we call you?</label>
        <input
          id="dp-name"
          value={state.name}
          onChange={(e) => actions.setName(e.target.value)}
          placeholder="First name"
          className="box-border h-[52px] rounded-xl border border-line bg-surface px-3.5 text-lg text-ink"
        />
      </div>
      {showClinic ? (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface px-4 py-[18px]">
          <div className="text-xs font-semibold text-muted">From the waiting-room QR code or your Doctolib booking</div>
          <div className="text-xl font-bold leading-tight">Welcome to {SAMPLE_CLINIC.name}</div>
          <div className="text-[15px] text-muted">{SAMPLE_CLINIC.specialty} · sample clinic</div>
          <button type="button" onClick={actions.showSpecialtyPicker} className="min-h-11 self-start border-none bg-transparent p-0 text-sm font-semibold text-accent">
            Seeing a different doctor?
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-semibold">What kind of doctor are you seeing?</div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(SPECIALTIES).map((label) => {
              const on = state.specialty === label && !state.otherSpecialty.trim()
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => actions.pickSpecialty(label)}
                  className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold ${on ? 'border-accent btn-primary bg-accent text-white' : 'border-line bg-surface text-ink'}`}
                >
                  {label}
                </button>
              )
            })}
          </div>
          <input
            aria-label="Other type of doctor"
            value={state.otherSpecialty}
            onChange={(e) => actions.setOtherSpecialty(e.target.value)}
            placeholder="Or type it, e.g. Neurology"
            className="box-border h-12 rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink"
          />
        </div>
      )}
      <div className="mt-auto flex flex-col gap-3">
        <button type="button" onClick={() => actions.goTo('reason')} className="min-h-[54px] rounded-[14px] border-none btn-primary bg-accent text-[17px] font-bold text-white">
          Get ready for my appointment
        </button>
        <p className="m-0 text-xs leading-normal text-muted">Everything stays on this device. Smart Patient helps you prepare and does not diagnose.</p>
      </div>
    </div>
  )
}
