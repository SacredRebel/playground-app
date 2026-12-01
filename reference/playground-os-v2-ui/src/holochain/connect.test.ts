import { describe, expect, it } from 'vitest'
import { connect, modeFrom } from './connect'

describe('modeFrom', () => {
  it('takes the mode from the query string first', () => {
    expect(modeFrom('?mode=mock', 'holochain')).toBe('mock')
    expect(modeFrom('?mode=holochain', 'mock')).toBe('holochain')
  })

  it('falls back to the build-time setting', () => {
    expect(modeFrom('', 'mock')).toBe('mock')
    expect(modeFrom('?other=1', 'holochain')).toBe('holochain')
  })

  it('treats anything else as auto', () => {
    expect(modeFrom('', undefined)).toBe('auto')
    expect(modeFrom('?mode=magic', undefined)).toBe('auto')
  })
})

describe('connect', () => {
  it('hands back the mock without looking for a conductor', async () => {
    const { client, fellBackBecause } = await connect('mock')

    expect(client.source).toBe('mock')
    expect(fellBackBecause).toBeNull()
    expect(await client.getAllNodes()).not.toHaveLength(0)
    await client.close()
  })

  it('falls back to the mock when no conductor answers, and says why', async () => {
    // There is no conductor in a test runner, so this is the real fallback path.
    const { client, fellBackBecause } = await connect('auto')

    expect(client.source).toBe('mock')
    expect(fellBackBecause).toBeTypeOf('string')
    await client.close()
  })

  it('refuses to pretend when the conductor was the point', async () => {
    await expect(connect('holochain')).rejects.toThrow()
  })
})
