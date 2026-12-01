import { describe, expect, it } from 'vitest'
import { mindGatewayUrlFrom, mindRequestBody, parseMindReply } from './mindGateway'

describe('the mind gateway address', () => {
  it('is null when the env is unset or empty, so the caller can fall back', () => {
    expect(mindGatewayUrlFrom(undefined)).toBeNull()
    expect(mindGatewayUrlFrom('')).toBeNull()
    expect(mindGatewayUrlFrom('   ')).toBeNull()
  })

  it('uses the override when one is given', () => {
    expect(mindGatewayUrlFrom('http://localhost:9999/v1/mind/complete')).toBe(
      'http://localhost:9999/v1/mind/complete',
    )
  })
})

describe('mindRequestBody', () => {
  it('wraps a question as one chat message, per the contract', () => {
    expect(mindRequestBody('put a small cabin here')).toEqual({
      job: 'chat',
      messages: [{ role: 'user', content: 'put a small cabin here' }],
    })
  })
})

describe('parseMindReply', () => {
  it('reads text on a 200 with the contract shape', () => {
    expect(parseMindReply(200, { text: 'hello', citations: [] })).toEqual({
      ok: true,
      text: 'hello',
    })
  })

  it('reads the error field on a 4xx/5xx', () => {
    expect(parseMindReply(400, { error: 'a request needs at least one message' })).toEqual({
      ok: false,
      reason: 'a request needs at least one message',
    })
  })

  it('falls back to a generic reason when the body has no error field', () => {
    expect(parseMindReply(502, {})).toEqual({ ok: false, reason: 'the gateway answered 502' })
  })

  it('falls back when the body is not even an object', () => {
    expect(parseMindReply(500, null)).toEqual({
      ok: false,
      reason: 'the gateway answered 500 with no readable body',
    })
  })

  it('never reports ok on a 200 missing text, even if some other field is present', () => {
    expect(parseMindReply(200, { citations: [] })).toEqual({
      ok: false,
      reason: 'the gateway answered 200',
    })
  })
})
