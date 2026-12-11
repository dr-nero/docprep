import type { SessionProps } from '../session'

export function Building(_props: SessionProps) {
  return (
    <div
      role="status"
      className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center"
    >
      <span
        aria-hidden="true"
        className="size-11 animate-spin rounded-full border-4 border-[#C9E2DC] border-t-accent"
      />
      <div className="text-lg font-semibold">Drafting your doctor brief locally...</div>
      <div className="text-sm text-muted">No data leaves this device.</div>
    </div>
  )
}
