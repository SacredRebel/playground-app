/**
 * The client side of `docs/contracts/mind-gateway.md` — request/reply shapes and the
 * pure parts of talking to `bridge/`'s `/v1/mind/complete`. The network call itself
 * lives in `ui/src/ui/MindPanel.tsx`; this module is what's testable without a server.
 */

/** Build-time override: `VITE_MIND_GATEWAY_URL`. Empty or unset → the bridge's own default port. */
export const MIND_GATEWAY_URL =
  mindGatewayUrlFrom(import.meta.env['VITE_MIND_GATEWAY_URL']) ??
  'http://127.0.0.1:8790/v1/mind/complete'

export function mindGatewayUrlFrom(env: string | undefined): string | null {
  const trimmed = env?.trim()
  return trimmed === undefined || trimmed.length === 0 ? null : trimmed
}

export interface MindRequestBody {
  job: 'chat' | 'plan' | 'vision'
  messages: Array<{ role: 'user'; content: string }>
}

/** A single, unhistoried question — session memory (P3) isn't wired up yet. */
export function mindRequestBody(question: string): MindRequestBody {
  return { job: 'chat', messages: [{ role: 'user', content: question }] }
}

export type MindResult = { ok: true; text: string } | { ok: false; reason: string }

/** The gateway's own reply shape, or its error shape — never a silent empty string. */
export function parseMindReply(status: number, body: unknown): MindResult {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, reason: `the gateway answered ${status} with no readable body` }
  }
  const record = body as Record<string, unknown>
  if (status >= 200 && status < 300 && typeof record['text'] === 'string') {
    return { ok: true, text: record['text'] }
  }
  const reason = typeof record['error'] === 'string' ? record['error'] : `the gateway answered ${status}`
  return { ok: false, reason }
}
