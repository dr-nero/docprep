// Shared contract between frontend and backend (see 01_plan/plan.md).

export interface Question {
  id: string
  text: string
  checked: boolean
  is_new: boolean
}

export interface DocumentInsight {
  marker: string
  plain_english: string
}

/** Fits one phone screen: at most 4 questions, 3 insights, 3 reminders. */
export interface TalkSheet {
  version: number
  opening_script: string
  questions: Question[]
  document_insights: DocumentInsight[]
  reminders: string[]
}

export type Duration = '' | 'Days' | 'Weeks' | 'Months'

export interface IntakeInput {
  session_id: string
  specialty: string
  visit_type?: string
  symptoms?: string[]
  duration?: Duration
  worry?: string
}

export interface IntakeResult {
  assistant_greeting: string
  talk_sheet: TalkSheet
}

export interface SheetUpdate {
  talk_sheet: TalkSheet
  /** Empty string when nothing changed. */
  last_change_summary: string
}

export interface UploadResult extends SheetUpdate {
  file_summary: string
}
