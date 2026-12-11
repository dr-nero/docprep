import { BackendProvider } from './BackendProvider'
import type { LocalInferenceProvider } from './LocalInferenceProvider'
import { MockProvider } from './MockProvider'

/** VITE_PROVIDER=backend talks to the local FastAPI server; anything else is the scripted mock. */
export const provider: LocalInferenceProvider =
  import.meta.env.VITE_PROVIDER === 'backend' ? new BackendProvider() : new MockProvider()

export const providerName: string = import.meta.env.VITE_PROVIDER === 'backend' ? 'backend' : 'mock'
