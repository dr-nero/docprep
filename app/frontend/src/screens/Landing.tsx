import { Arrow, Step, field, fieldLabel, primaryButton } from '../components/Step'
import type { SessionProps } from '../session'
import { VISIT_TYPES } from '../specialties'

/** Step 1: basic info. */
export function Landing({ session }: SessionProps) {
  const { state, actions } = session
  return (
    <Step
      step={1}
      title="Prepare for your visit"
      hint="Organize your thoughts while you wait."
      footer={
        <button type="button" onClick={() => actions.goTo('upload')} className={primaryButton}>
          Continue <Arrow />
        </button>
      }
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="dp-name" className={fieldLabel}>First name</label>
        <input id="dp-name" value={state.name} onChange={(e) => actions.setName(e.target.value)} placeholder="First name" autoComplete="off" className={field} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="dp-doctor" className={fieldLabel}>Doctor specialist</label>
        <input id="dp-doctor" value={state.otherSpecialty} onChange={(e) => actions.setOtherSpecialty(e.target.value)} placeholder="e.g. General practice, Gynecologist" autoComplete="off" className={field} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="dp-visit" className={fieldLabel}>What brings you today?</label>
        <select id="dp-visit" value={state.visitType} onChange={(e) => actions.setVisitType(e.target.value)} className={field}>
          {VISIT_TYPES.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>
      <p className="m-0 text-[12px] leading-normal text-muted">Everything stays on this device. Smarter Patient helps you prepare and does not diagnose.</p>
    </Step>
  )
}
