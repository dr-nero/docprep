import { useCallback, useMemo, useRef, useState } from 'react'
import { provider } from './provider'
import type { ChatItem, Session, SessionActions, SessionState } from './session'
import { DEFAULT_SPECIALTY, SPECIALTIES, VISIT_TYPES, matchSpecialty } from './specialties'
import type { TalkSheet } from './types'

const newSessionId = () => 'local-' + Math.random().toString(36).slice(2, 10)

const initial = (): SessionState => ({
  screen: 'landing', name: '', specialty: DEFAULT_SPECIALTY, otherSpecialty: '',
  visitType: VISIT_TYPES[0], symptoms: [], duration: '', worry: '', skipped: false, items: [], typing: false, syncing: false,
  sheet: null, sheetOpen: false, sheetUpdated: false, fileCount: 0, files: [], startersUsed: false,
})

let itemSeq = 0
const item = (kind: ChatItem['kind'], text: string): ChatItem => ({ id: 'm' + ++itemSeq, kind, text })

/** Takes the model's sheet but keeps what the patient ticked. */
function mergeSheet(old: TalkSheet | null, next: TalkSheet): TalkSheet {
  const checked = new Set((old?.questions ?? []).filter((q) => q.checked).map((q) => q.id))
  return { ...next, questions: next.questions.map((q) => ({ ...q, checked: q.checked || checked.has(q.id) })) }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function useSession(): Session {
  const [state, setState] = useState<SessionState>(initial)
  const stateRef = useRef(state)
  stateRef.current = state
  const sessionId = useRef(newSessionId())
  const pendingFiles = useRef<File[]>([])

  const patch = useCallback((p: Partial<SessionState> | ((s: SessionState) => Partial<SessionState>)) => {
    setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) }))
  }, [])

  const actions = useMemo<SessionActions>(() => {
    const fail = (id: string) => {
      if (id !== sessionId.current) return
      patch((s) => ({ typing: false, syncing: false, screen: s.sheet ? 'chat' : 'symptoms', items: s.sheet ? [...s.items, item('bot', 'Something went wrong on this device. Please try again.')] : s.items }))
    }

    const upload = async (file: File) => {
      const id = sessionId.current
      patch((s) => ({ items: [...s.items, item('file', file.name)], typing: true, startersUsed: true }))
      try {
        const res = await provider.upload(id, file)
        if (id !== sessionId.current) return
        patch((s) => ({
          typing: false, sheet: mergeSheet(s.sheet, res.talk_sheet), sheetUpdated: true,
          items: [...s.items, item('bot', res.file_summary), ...(res.last_change_summary ? [item('pill', res.last_change_summary)] : [])],
        }))
      } catch { fail(id) }
    }

    const intake = async (skipped: boolean) => {
      const id = sessionId.current
      const s = stateRef.current
      patch({ screen: 'building', skipped })
      try {
        const [res] = await Promise.all([
          provider.intake({
            session_id: id, specialty: s.otherSpecialty.trim() || s.specialty || DEFAULT_SPECIALTY,
            ...(skipped ? {} : { visit_type: s.visitType, symptoms: s.symptoms, duration: s.duration, worry: s.worry.trim() }),
          }),
          wait(900),
        ])
        if (id !== sessionId.current) return
        patch({ screen: 'chat', sheet: res.talk_sheet, sheetUpdated: true, items: [item('bot', res.assistant_greeting)] })
        const queued = pendingFiles.current
        pendingFiles.current = []
        for (const f of queued) await upload(f)
      } catch { fail(id) }
    }

    return {
      setName: (name) => patch({ name }),
      setOtherSpecialty: (text) => patch((s) => { const specialty = matchSpecialty(text); return { otherSpecialty: text, specialty, symptoms: specialty === s.specialty ? s.symptoms : [] } }),
      goTo: (screen) => patch({ screen }),
      setVisitType: (label) => patch({ visitType: label }),
      toggleSymptom: (label) => patch((s) => ({ symptoms: s.symptoms.includes(label) ? s.symptoms.filter((x) => x !== label) : [...s.symptoms, label] })),
      setDuration: (duration) => patch({ duration }),
      setWorry: (worry) => patch({ worry }),
      buildSheet: () => void intake(false),
      skipToChat: () => void intake(true),

      sendMessage: async (raw) => {
        const text = raw.trim()
        const s = stateRef.current
        if (!text || s.typing || s.syncing || s.screen !== 'chat') return
        const id = sessionId.current
        const reply = item('bot', '')
        patch((st) => ({ items: [...st.items, item('user', text)], typing: true, startersUsed: true }))
        try {
          let started = false
          const full = await provider.chat(id, text, (chunk) => {
            if (id !== sessionId.current) return
            started = true
            patch((st) => st.items.some((m) => m.id === reply.id)
              ? { items: st.items.map((m) => (m.id === reply.id ? { ...m, text: m.text + chunk } : m)) }
              : { typing: false, items: [...st.items, { ...reply, text: chunk }] })
          })
          if (id !== sessionId.current) return
          patch((st) => ({ typing: false, syncing: true, items: started ? st.items.map((m) => (m.id === reply.id ? { ...m, text: full } : m)) : [...st.items, { ...reply, text: full }] }))
          const res = await provider.syncSheet(id)
          if (id !== sessionId.current) return
          patch((st) => ({
            syncing: false, sheet: mergeSheet(st.sheet, res.talk_sheet), sheetUpdated: st.sheetUpdated || !!res.last_change_summary,
            items: res.last_change_summary ? [...st.items, item('pill', res.last_change_summary)] : st.items,
          }))
        } catch { fail(id) }
      },

      attachFile: (file) => {
        const s = stateRef.current
        const meta = { name: file.name, size: file.size, type: file.type }
        patch((st) => ({ fileCount: st.fileCount + 1, files: [...st.files, meta] }))
        if (s.screen === 'chat') void upload(file)
        else pendingFiles.current = [...pendingFiles.current, file]
      },

      removeFile: (index) => {
        if (stateRef.current.screen === 'chat' || stateRef.current.screen === 'building') return
        pendingFiles.current = pendingFiles.current.filter((_, i) => i !== index)
        patch((st) => ({ files: st.files.filter((_, i) => i !== index), fileCount: Math.max(0, st.fileCount - 1) }))
      },
      openSheet: () => patch({ sheetOpen: true, sheetUpdated: false }),
      closeSheet: () => patch((s) => ({ sheetOpen: false, sheet: s.sheet ? { ...s.sheet, questions: s.sheet.questions.map((q) => ({ ...q, is_new: false })) } : null })),
      toggleQuestion: (qid) => patch((s) => ({ sheet: s.sheet ? { ...s.sheet, questions: s.sheet.questions.map((q) => (q.id === qid ? { ...q, checked: !q.checked } : q)) } : null })),
      wipe: () => {
        const old = sessionId.current
        sessionId.current = newSessionId()
        pendingFiles.current = []
        void provider.wipe(old).catch(() => {})
        setState(initial())
      },
    }
  }, [patch])

  return {
    state, actions,
    specialtyLabel: state.otherSpecialty.trim() || state.specialty || DEFAULT_SPECIALTY,
    config: SPECIALTIES[state.specialty] ?? SPECIALTIES[DEFAULT_SPECIALTY],
    busy: state.typing || state.syncing,
  }
}
