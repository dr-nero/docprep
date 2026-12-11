import { STARTER_PROMPTS } from '../specialties'
import type { IntakeInput, IntakeResult, Question, SheetUpdate, TalkSheet, UploadResult } from '../types'
import type { LocalInferenceProvider } from './LocalInferenceProvider'

/** Scripted provider, no network. Ports the behaviour of 01_plan/mockup/Main.dc.html. */

interface Pending {
  kind: 'question' | 'reminder'
  text: string
}

interface SessionState {
  sheet: TalkSheet
  pending: Pending | null
  hasLab: boolean
}

const STARTERS: { reply: string; question: string }[] = [
  {
    reply:
      'A clear timeline helps most: when it started, how often it happens, and whether it is getting better or worse. Start with the first day you noticed it, then say what a typical day looks like now.',
    question: 'Could this be linked to changes in sleep, stress or diet over this period?',
  },
  {
    reply:
      'Doctors often start with a conversation and a physical check, and sometimes a blood test. It is fine to ask which tests are planned and what each one would show.',
    question: 'Would a blood test, for example blood count, iron or thyroid, be useful?',
  },
  {
    reply:
      'Mention anything that changed recently: new medication, travel, illness in the family, or big changes at work or home. Small details often matter.',
    question: 'Is there anything in my history or family history that matters here?',
  },
]

const FREE_REPLY = "Noted. I've put that under \"Don't forget to mention\" so it doesn't get lost in the room."

const FILE_SUMMARY =
  'I read your lab report on this device. Two values are flagged: ferritin is low at 11.0 ng/mL, and TSH is slightly high at 4.85 mIU/L. Ferritin is your iron store; TSH is the signal that steers the thyroid. Both are worth asking about. I cannot tell you what they mean for you, your doctor can.'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function capQ(list: Question[]): Question[] {
  const out = list.slice()
  while (out.length > 4) {
    let k = -1
    out.forEach((q, n) => {
      if (q.id[0] === 'q' && !q.checked) k = n
    })
    out.splice(k < 0 ? out.length - 1 : k, 1)
  }
  return out
}

function capR(list: string[]): string[] {
  return list.length > 3 ? list.slice(list.length - 3) : list
}

function emptySheet(): TalkSheet {
  return { version: 1, opening_script: '', questions: [], document_insights: [], reminders: [] }
}

function makeSheet(input: IntakeInput): TalkSheet {
  const skipped = !input.visit_type
  const sym = (input.symptoms ?? []).map((x) => x.toLowerCase())
  const list = sym.length > 1 ? sym.slice(0, -1).join(', ') + ' and ' + sym[sym.length - 1] : sym[0]
  const dur = ({ Days: 'a few days', Weeks: 'several weeks', Months: 'several months' } as Record<string, string>)[input.duration ?? '']
  let opening = sym.length
    ? "I've been dealing with " + list + (dur ? ' for ' + dur : '') + '.'
    : skipped
      ? "I'd like to talk through what brought me here today."
      : "I'm here for: " + (input.visit_type ?? '').toLowerCase() + '.'
  const worry = (input.worry ?? '').trim()
  if (worry) opening += ' What worries me most: ' + worry.slice(0, 70).replace(/[.!?]+$/, '') + '.'
  if (!skipped) {
    opening += (input.visit_type ?? '').includes('Results')
      ? " I'd like to go through my recent results with you."
      : " I'd like to understand what could be behind it and what we should check."
  }
  return {
    version: 1,
    opening_script: opening,
    questions: [
      { id: 'q1', text: 'What could be causing this, and what should we rule out first?', checked: false, is_new: false },
      { id: 'q2', text: 'Which tests or examinations make sense now?', checked: false, is_new: false },
      { id: 'q3', text: 'What should I watch for, and when should I come back?', checked: false, is_new: false },
    ],
    document_insights: [],
    reminders: ['Current medication and supplements', 'When it started and what makes it better or worse'],
  }
}

export class MockProvider implements LocalInferenceProvider {
  private sessions = new Map<string, SessionState>()

  private state(sessionId: string): SessionState {
    let s = this.sessions.get(sessionId)
    if (!s) {
      s = { sheet: emptySheet(), pending: null, hasLab: false }
      this.sessions.set(sessionId, s)
    }
    return s
  }

  async intake(input: IntakeInput): Promise<IntakeResult> {
    await sleep(700)
    const sheet = makeSheet(input)
    this.sessions.set(input.session_id, { sheet, pending: null, hasLab: false })
    return {
      assistant_greeting: input.visit_type
        ? "Your Talk Sheet is drafted. While you wait, tell me more and I'll keep it up to date. You can also add a lab report with + File."
        : "Tell me in your own words what brings you in. I'll build your Talk Sheet as we talk.",
      talk_sheet: sheet,
    }
  }

  async chat(sessionId: string, message: string, onToken: (chunk: string) => void): Promise<string> {
    const s = this.state(sessionId)
    const idx = STARTER_PROMPTS.indexOf(message)
    let reply: string
    if (idx >= 0 && STARTERS[idx]) {
      reply = STARTERS[idx].reply
      s.pending = { kind: 'question', text: STARTERS[idx].question }
    } else {
      reply = FREE_REPLY
      const short = message.length > 44 ? message.slice(0, 41) + '...' : message
      s.pending = { kind: 'reminder', text: short }
    }
    await sleep(600)
    for (const part of reply.match(/\S+\s*/g) ?? []) {
      onToken(part)
      await sleep(30)
    }
    return reply
  }

  async syncSheet(sessionId: string): Promise<SheetUpdate> {
    const s = this.state(sessionId)
    await sleep(1200)
    const p = s.pending
    s.pending = null
    if (!p) return { talk_sheet: s.sheet, last_change_summary: '' }
    const sheet = s.sheet
    if (p.kind === 'question') {
      const q: Question = { id: 'c' + sheet.version, text: p.text, checked: false, is_new: true }
      s.sheet = { ...sheet, version: sheet.version + 1, questions: capQ(sheet.questions.concat([q])) }
      return { talk_sheet: s.sheet, last_change_summary: 'Added 1 question to your Talk Sheet' }
    }
    s.sheet = { ...sheet, version: sheet.version + 1, reminders: capR(sheet.reminders.concat([p.text])) }
    return { talk_sheet: s.sheet, last_change_summary: 'Added 1 reminder to your Talk Sheet' }
  }

  async upload(sessionId: string, _file: File): Promise<UploadResult> {
    const s = this.state(sessionId)
    await sleep(1500)
    if (s.hasLab) return { talk_sheet: s.sheet, last_change_summary: '', file_summary: '' }
    s.hasLab = true
    const sheet = s.sheet
    const labQuestions: Question[] = [
      { id: 'lab1', text: 'My TSH is slightly elevated at 4.85 mIU/L. Should we check fT3 and fT4?', checked: false, is_new: true },
      { id: 'lab2', text: 'My ferritin is low (11 ng/mL) even though hemoglobin is normal. Could this explain my fatigue?', checked: false, is_new: true },
    ]
    s.sheet = {
      ...sheet,
      version: sheet.version + 1,
      questions: capQ(labQuestions.concat(sheet.questions)),
      document_insights: [
        { marker: 'Ferritin: 11.0 ng/mL (low)', plain_english: 'Stored iron. Low reserves can cause tiredness.' },
        { marker: 'TSH: 4.85 mIU/L (slightly high)', plain_english: 'Thyroid control signal. Often followed up with fT3 and fT4.' },
      ].slice(0, 3),
      reminders: capR(sheet.reminders.concat(['Any iron or vitamin D supplements you take'])),
    }
    return {
      talk_sheet: s.sheet,
      last_change_summary: 'Added lab notes and 2 questions to your Talk Sheet',
      file_summary: FILE_SUMMARY,
    }
  }

  async wipe(sessionId: string): Promise<void> {
    this.sessions.delete(sessionId)
  }
}
