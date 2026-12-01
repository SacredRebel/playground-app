/**
 * "Ask the Mind" — P1's visible result. One question, one reply, through `bridge/`'s
 * `/v1/mind/complete` (`docs/contracts/mind-gateway.md`). Nothing here is saved or
 * planned yet — no session memory (P3), no brain citation (P2), no ledger write ever.
 */
import { useState } from 'react'
import { MIND_GATEWAY_URL, mindRequestBody, parseMindReply } from '../mindGateway'

type Status = 'idle' | 'asking' | 'answered' | 'failed'

export function MindPanel() {
  const [question, setQuestion] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [reply, setReply] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const ask = async () => {
    const trimmed = question.trim()
    if (trimmed === '') return
    setStatus('asking')
    setProblem(null)
    try {
      const response = await fetch(MIND_GATEWAY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mindRequestBody(trimmed)),
      })
      const result = parseMindReply(response.status, await response.json().catch(() => null))
      if (!result.ok) throw new Error(result.reason)
      setReply(result.text)
      setStatus('answered')
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : String(cause))
      setStatus('failed')
    }
  }

  return (
    <section className="mind-panel">
      <h2>Ask the Mind</h2>
      <p className="mind-note">
        P1 — a local model only, through <code>bridge/</code>. Nothing here is saved or
        planned yet.
      </p>
      <textarea
        className="mind-input"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder="put a small cabin here…"
        rows={2}
        disabled={status === 'asking'}
      />
      <button
        type="button"
        className="mind-ask"
        onClick={() => void ask()}
        disabled={status === 'asking' || question.trim() === ''}
      >
        {status === 'asking' ? 'Asking…' : 'Ask'}
      </button>
      {status === 'answered' && reply !== null && <p className="mind-reply">{reply}</p>}
      {status === 'failed' && problem !== null && (
        <p className="mind-problem">
          {problem} — is <code>bridge/</code> running, with <code>AI_BASE_URL</code> and{' '}
          <code>AI_MODEL</code> set?
        </p>
      )}
    </section>
  )
}
