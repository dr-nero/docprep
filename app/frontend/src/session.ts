import type { SpecialtyConfig } from './specialties'
import type { Duration, TalkSheet } from './types'

export type Screen = 'landing' | 'reason' | 'symptoms' | 'building' | 'chat'

export interface ChatItem {
  id: string
  /** bot/user: chat bubbles. file: attached-file chip (text = filename). pill: "sheet updated" notice. */
  kind: 'bot' | 'user' | 'file' | 'pill'
  text: string
}

export interface SessionState {
  screen: Screen
  name: string
  /** True when the clinic came from a QR code or booking; false shows the specialty picker at once. */
  clinicKnown: boolean
  /** User tapped "Seeing a different doctor?". */
  pickingSpecialty: boolean
  /** One of the keys of SPECIALTIES, or '' when otherSpecialty is typed. */
  specialty: string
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
  startersUsed: boolean
}

export interface SessionActions {
  setName(name: string): void
  showSpecialtyPicker(): void
  pickSpecialty(label: string): void
  setOtherSpecialty(text: string): void
  goTo(screen: 'landing' | 'reason' | 'symptoms'): void
  /** Sets the visit type and moves to the symptoms screen. */
  pickVisitType(label: string): void
  toggleSymptom(label: string): void
  setDuration(duration: Duration): void
  setWorry(text: string): void
  /** Runs the intake and lands in chat with Talk Sheet v1. */
  buildSheet(): void
  /** Lands in chat without symptoms. */
  skipToChat(): void
  sendMessage(text: string): void
  attachFile(file: File): void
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
