import type { IntakeInput, IntakeResult, SheetUpdate, UploadResult } from '../types'

/**
 * The only door from the UI to a model. Implementations: MockProvider (scripted),
 * BackendProvider (FastAPI + Lemonade on this machine), later an on-device one.
 */
export interface LocalInferenceProvider {
  /** POST /api/intake */
  intake(input: IntakeInput): Promise<IntakeResult>
  /** POST /api/chat. Calls onToken with each text chunk and resolves with the full reply. */
  chat(sessionId: string, message: string, onToken: (chunk: string) => void): Promise<string>
  /** POST /api/upload (PDF or image). */
  upload(sessionId: string, file: File): Promise<UploadResult>
  /** POST /api/sheet/sync. Run after each chat turn. */
  syncSheet(sessionId: string): Promise<SheetUpdate>
  /** DELETE /api/session/{id} */
  wipe(sessionId: string): Promise<void>
}
