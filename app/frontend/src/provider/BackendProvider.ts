import type { IntakeInput, IntakeResult, SheetUpdate, UploadResult } from '../types'
import type { LocalInferenceProvider } from './LocalInferenceProvider'

const base: string = import.meta.env.VITE_API_BASE ?? ''

async function check(res: Response, what: string): Promise<Response> {
  if (!res.ok) throw new Error(`${what} failed: ${res.status} ${res.statusText}`)
  return res
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  await check(res, path)
  return (await res.json()) as T
}

export class BackendProvider implements LocalInferenceProvider {
  intake(input: IntakeInput): Promise<IntakeResult> {
    return postJson<IntakeResult>('/api/intake', input)
  }

  async chat(sessionId: string, message: string, onToken: (chunk: string) => void): Promise<string> {
    const res = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, message }),
    })
    await check(res, '/api/chat')
    // Assumption to confirm with the backend: the stream is plain UTF-8 text, not SSE.
    if (!res.body) {
      const text = await res.text()
      onToken(text)
      return text
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let full = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      if (chunk) {
        full += chunk
        onToken(chunk)
      }
    }
    const rest = decoder.decode()
    if (rest) {
      full += rest
      onToken(rest)
    }
    return full
  }

  async upload(sessionId: string, file: File): Promise<UploadResult> {
    const form = new FormData()
    form.append('session_id', sessionId)
    form.append('file', file)
    const res = await fetch(base + '/api/upload', { method: 'POST', body: form })
    await check(res, '/api/upload')
    return (await res.json()) as UploadResult
  }

  syncSheet(sessionId: string): Promise<SheetUpdate> {
    return postJson<SheetUpdate>('/api/sheet/sync', { session_id: sessionId })
  }

  async wipe(sessionId: string): Promise<void> {
    const res = await fetch(`${base}/api/session/${encodeURIComponent(sessionId)}`, { method: 'DELETE' })
    await check(res, '/api/session')
  }
}
