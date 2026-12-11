import { useRef } from 'react'
import type { ChangeEvent } from 'react'
import { Arrow, Step, primaryButton } from '../components/Step'
import type { SessionProps } from '../session'

const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)
const kind = (name: string, type: string) => (type === 'application/pdf' || name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Image')
const choice = 'min-h-11 flex-1 rounded-[10px] border border-line bg-surface text-[15px] font-semibold text-ink'

/** Step 2: optional reports. Files are read after the Talk Sheet is built, on this device. */
export function Upload({ session }: SessionProps) {
  const { state, actions } = session
  const fileInput = useRef<HTMLInputElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    for (const file of Array.from(e.target.files ?? [])) actions.attachFile(file)
    e.target.value = ''
  }

  return (
    <Step
      step={2}
      title="Upload medical reports"
      hint="Optional: lab results, referrals, or reports. They are read on this device."
      onBack={() => actions.goTo('landing')}
      footer={
        <>
          <button type="button" onClick={() => actions.goTo('symptoms')} className="min-h-11 text-[15px] text-ink-soft">Skip for now</button>
          <button type="button" onClick={() => actions.goTo('symptoms')} className={primaryButton}>
            Continue <Arrow />
          </button>
        </>
      }
    >
      <div className="flex flex-none flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-ok bg-ground px-4 py-5 text-center">
        <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#33423f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M12 17v-6M9.500 13.500L12 11l2.500 2.500" />
        </svg>
        <div className="text-[18px] font-semibold">Upload PDF or Image</div>
        <div className="text-[14px] text-ink-soft">Lab results, blood panels, referrals</div>
        <div className="flex gap-2 text-[12px] text-ink-soft">
          {['PDF', 'JPG', 'PNG'].map((t) => (
            <span key={t} className="rounded-full bg-line-soft px-2.5 py-0.5">{t}</span>
          ))}
        </div>
        <input ref={fileInput} type="file" accept="application/pdf,image/*" multiple className="hidden" onChange={onPick} data-testid="choose-file" />
        <input ref={photoInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPick} />
        <div className="mt-1 flex w-full gap-3">
          <button type="button" onClick={() => fileInput.current?.click()} className={choice}>Choose File</button>
          <button type="button" onClick={() => photoInput.current?.click()} className={choice}>Take Photo</button>
        </div>
      </div>

      {state.files.length > 0 && (
        <div className="flex flex-none flex-col gap-2">
          <div className="text-[14px] font-semibold">Attached ({state.files.length})</div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {state.files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-line-soft bg-surface px-3 py-2.5">
                <span aria-hidden="true" className="btn-primary flex h-9 w-8 flex-none items-center justify-center rounded-md text-[9px] font-bold text-white">{kind(f.name, f.type) === 'PDF' ? 'PDF' : 'IMG'}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-semibold">{f.name}</span>
                  <span className="text-[12px] text-muted">{kind(f.name, f.type)} · {kb(f.size)} · Stays on this device</span>
                </span>
                <button type="button" onClick={() => actions.removeFile(i)} aria-label={`Remove ${f.name}`} className="flex h-11 w-11 flex-none items-center justify-center text-ink-soft">
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Step>
  )
}
