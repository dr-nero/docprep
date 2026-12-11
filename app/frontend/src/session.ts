import type { SpecialtyConfig } from './specialties'
import type { Duration, TalkSheet } from './types'

/** landing = step 1 (basic info), upload = step 2, symptoms = step 3. */
export type Screen = 'landing' | 'upload' | 'symptoms' | 'building' | 'chat'

export interface AttachedFile {
  name: string
  size: number
  type: string
}

export interface ChatItem {
  id: string
  /** bot/user: chat bubbles. file: attached-file chip (text = filename). pill: "sheet updated" notice. */
  kind: 'bot' | 'user' | 'file' | 'pill'
  text: string
}

export interface SessionState {
  screen: Screen
  name: string
  /** Key of SPECIALTIES matched from what the patient typed (decides the symptom chips). */
  specialty: string
  /** Doctor type as typed by the patient. */
  otherSpecialty: string
  visitType: string
  symptoms: string[]
  duration: Duration
  worry: string
  /** User jumped straight into chat without the intake steps. */
  skipped: boolean
  items: ChatItem[]
  /** Model is producing a chat reply (show "Thinking locally..." until the first token). */
  typing: boolean
  /** Talk Sheet is being updated in the background. */
  syncing: boolean
  sheet: TalkSheet | null
  sheetOpen: boolean
  /** Sheet changed since it was last opened (pulsing dot). */
  sheetUpdated: boolean
  fileCount: number
  /** Files attached so far, in order. */
  files: AttachedFile[]
  startersUsed: boolean
}

export interface SessionActions {
  setName(name: string): void
  setOtherSpecialty(text: string): void
  goTo(screen: 'landing' | 'upload' | 'symptoms'): void
  setVisitType(label: string): void
  toggleSymptom(label: string): void
  setDuration(duration: Duration): void
  setWorry(text: string): void
  /** Runs the intake and lands in chat with Talk Sheet v1. */
  buildSheet(): void
  /** Lands in chat without symptoms. */
  skipToChat(): void
  sendMessage(text: string): void
  attachFile(file: File): void
  /** Only before the Talk Sheet is built; later files are already part of the conversation. */
  removeFile(index: number): void
  openSheet(): void
  closeSheet(): void
  toggleQuestion(id: string): void
  wipe(): void
}

export interface Session {
  state: SessionState
  actions: SessionActions
  /** Label to show for the current specialty (typed or picked). */
  specialtyLabel: string
  /** Visit reasons and symptom chips for the current specialty. */
  config: SpecialtyConfig
  /** True while a reply or sync is running; disable sending. */
  busy: boolean
}

/** Every screen and component takes exactly this prop. */
export interface SessionProps {
  session: Session
}
