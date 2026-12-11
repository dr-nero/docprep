import type { ReactNode } from 'react'

export const primaryButton = 'btn-primary flex min-h-[54px] flex-none items-center justify-center gap-2 rounded-xl text-[17px] font-semibold text-white shadow-sm'
export const fieldLabel = 'text-[14px] font-semibold text-ink'
export const field = 'h-[52px] w-full rounded-[10px] border border-line bg-surface px-3.5 text-[16px] text-ink outline-none focus:border-accent focus:ring-2 focus:ring-tint'

export function Arrow() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

interface StepProps {
  step: 1 | 2 | 3
  title: string
  hint?: string
  onBack?: () => void
  children: ReactNode
  /** Pinned to the bottom of the screen. */
  footer: ReactNode
}

/** Frame shared by the three onboarding steps: progress, title, scrolling content, pinned action. */
export function Step({ step, title, hint, onBack, children, footer }: StepProps) {
  const percent = [33, 66, 100][step - 1]
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-surface">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-3">
        <div className="flex flex-none flex-col gap-1">
          <div className="flex items-center justify-between text-[14px]">
            {onBack ? (
              <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-2 text-ink-soft">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
                Back · Step {step} of 3
              </button>
            ) : (
              <span className="flex min-h-11 items-center text-ink-soft">Step {step} of 3</span>
            )}
            <span className="font-semibold text-accent-dark">{percent}%</span>
          </div>
          <div role="progressbar" aria-label="Onboarding progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 rounded-full bg-line-soft">
            <div className="btn-primary h-2 rounded-full transition-[width] duration-300" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <div className="flex flex-none flex-col gap-1">
          <h1 className="m-0 text-[26px] font-semibold leading-tight">{title}</h1>
          {hint && <p className="m-0 text-[15px] leading-[1.4] text-ink-soft">{hint}</p>}
        </div>
        {children}
      </div>
      <div className="flex flex-none flex-col gap-2 px-5 pb-5 pt-3">{footer}</div>
    </div>
  )
}
