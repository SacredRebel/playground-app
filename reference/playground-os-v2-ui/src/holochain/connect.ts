/**
 * Which client the app runs on, decided once at start-up.
 *
 * - `holochain` — talk to the conductor, and fail loudly if there is none.
 * - `mock` — the in-memory DHT, for a browser with nothing behind it.
 * - `auto` — try the conductor, fall back to the mock (the default).
 *
 * Set it with `VITE_HC_MODE` at build time, or `?mode=mock` in the URL when you
 * want to show somebody the globe without starting anything.
 */
import type { PlaygroundClient } from './client'
import { createMockClient } from './mock'

export type Mode = 'auto' | 'mock' | 'holochain'

export interface Connection {
  client: PlaygroundClient
  /** Why we ended up on the mock, when we did. Shown in the badge. */
  fellBackBecause: string | null
}

export function modeFrom(search: string, env: string | undefined): Mode {
  const asked = new URLSearchParams(search).get('mode') ?? env
  return asked === 'mock' || asked === 'holochain' ? asked : 'auto'
}

export async function connect(mode: Mode): Promise<Connection> {
  if (mode === 'mock') {
    return { client: createMockClient(), fellBackBecause: null }
  }

  try {
    // Loaded here, not at the top, so mock mode never fetches the websocket client.
    const { connectHolochain } = await import('./holochain')
    return { client: await connectHolochain(), fellBackBecause: null }
  } catch (cause) {
    if (mode === 'holochain') throw cause
    const why = cause instanceof Error ? cause.message : String(cause)
    return { client: createMockClient(), fellBackBecause: why }
  }
}
