import { useRef } from 'react'
import type { ChangeEvent } from 'react'
import type { SessionProps } from '../session'

export function TopBar({ session }: SessionProps) {
  const { state, actions } = session
  const fileRef = useRef<HTMLInputElement>(null)

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) actions.attachFile(file)
    e.target.value = ''
  }

  return (
    <div className="flex items-center justify-between gap-2 border-b border-line-soft bg-surface px-4 py-3">
      <div className="flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1.5 text-xs font-semibold text-accent-dark">
        <span className="h-2 w-2 rounded-full bg-ok" />
        On-Device
      </div>
      <div className="flex items-center gap-2">
        <input ref={fileRef} type="file" accept="application/pdf,image/*" hidden onChange={onFile} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="relative flex h-11 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3" /></svg>
          File
          {state.fileCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-[10px] bg-accent text-xs font-bold text-white">{state.fileCount}</span>
          )}
        </button>
        <button
          type="button"
          onClick={actions.openSheet}
          className="relative flex h-11 items-center gap-1.5 rounded-xl border border-accent bg-accent px-3 text-sm font-semibold text-white"
        >
          {state.syncing ? (
            <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#9FD3C8] border-t-white" />
          ) : (
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>
          )}
          {state.syncing ? 'Syncing' : 'Talk Sheet'}
          {state.sheetUpdated && !state.syncing && (
            <span aria-label="Updated" role="img" className="absolute -right-1 -top-1 h-3 w-3 animate-dot rounded-full border-2 border-surface bg-warn" />
          )}
        </button>
      </div>
    </div>
  )
}
