import { useRef } from 'react'
import type { ChangeEvent } from 'react'
import type { SessionProps } from '../session'
import { Logo } from './Logo'

/** Fixed height: the Talk Sheet view starts right below it (see TalkSheet.tsx). */
export function TopBar({ session }: SessionProps) {
  const { state, actions } = session
  const fileInput = useRef<HTMLInputElement>(null)
  /** The app name is shown during onboarding only; chat and Talk Sheet keep the bar minimal. */
  const onboarding = state.screen !== 'chat'

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) actions.attachFile(file)
    e.target.value = ''
  }

  return (
    <div className="flex h-[72px] flex-none items-center justify-between gap-2 border-b border-line-soft bg-surface px-4">
      <div className="flex min-w-0 items-center gap-2">
        <Logo size={38} />
        <div className="flex min-w-0 flex-col gap-0.5">
          {onboarding && <div className="truncate text-[17px] font-semibold leading-tight">Smarter Patient</div>}
          <div className={`flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full bg-tint font-semibold text-accent-dark ${onboarding ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]'}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-ok" />
            On-Device · Offline
          </div>
        </div>
      </div>
      <div className="flex flex-none items-center gap-2">
        <input ref={fileInput} type="file" accept="application/pdf,image/*" className="hidden" onChange={onFile} />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          aria-label={state.fileCount > 0 ? `Add file, ${state.fileCount} attached` : 'Add file'}
          className="flex h-11 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 text-[14px] font-semibold text-ink"
        >
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#14906a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          {state.fileCount > 0 ? `File [${state.fileCount}]` : 'File'}
        </button>
        {state.screen === 'chat' && !state.sheetOpen && (
          <button
            type="button"
            onClick={actions.openSheet}
            aria-label={state.syncing ? 'Talk Sheet, updating' : state.sheetUpdated ? 'Talk Sheet, updated' : 'Talk Sheet'}
            className="btn-primary relative flex h-11 items-center gap-1.5 rounded-[10px] px-3 text-[14px] font-semibold text-white"
          >
            {state.syncing ? (
              <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/50 border-t-white" />
            ) : (
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="3" width="16" height="18" rx="2" />
                <path d="M8 8h8M8 12h8M8 16h5" />
              </svg>
            )}
            {state.syncing ? 'Syncing' : 'Talk Sheet'}
            {state.sheetUpdated && !state.syncing && (
              <span className="absolute -right-1 -top-1 h-3 w-3 animate-dot rounded-full border-2 border-white bg-warn" />
            )}
          </button>
        )}
      </div>
    </div>
  )
}
