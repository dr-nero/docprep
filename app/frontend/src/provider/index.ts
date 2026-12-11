import { BackendProvider } from './BackendProvider'
import type { LocalInferenceProvider } from './LocalInferenceProvider'
import { MockProvider } from './MockProvider'

/**
 * Which provider: ?provider=mock or ?provider=backend in the URL wins, then the build setting
 * VITE_PROVIDER, then the scripted mock.
 */
const fromUrl = new URLSearchParams(window.location.search).get('provider')
const choice = fromUrl === 'mock' || fromUrl === 'backend' ? fromUrl : import.meta.env.VITE_PROVIDER

export const providerName: 'mock' | 'backend' = choice === 'backend' ? 'backend' : 'mock'

export const provider: LocalInferenceProvider = providerName === 'backend' ? new BackendProvider() : new MockProvider()
