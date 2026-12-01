import { describe, expect, it } from 'vitest'
import { atlasCommunityUrl, atlasUrlFrom, nodeDestination } from './atlas'

describe('the atlas seam address', () => {
  it('defaults to production when the env is unset or empty', () => {
    expect(atlasUrlFrom(undefined)).toBe('https://eco-village-map.vercel.app')
    expect(atlasUrlFrom('')).toBe('https://eco-village-map.vercel.app')
    expect(atlasUrlFrom('   ')).toBe('https://eco-village-map.vercel.app')
  })

  it('uses the override, without a trailing slash', () => {
    expect(atlasUrlFrom('https://atlas.example')).toBe('https://atlas.example')
    expect(atlasUrlFrom('https://atlas.example/')).toBe('https://atlas.example')
  })
})

describe('atlasCommunityUrl', () => {
  it('carries a known id and a full camera', () => {
    expect(
      atlasCommunityUrl('sulphur-mountain', {
        lng: -119.1553,
        lat: 34.4331,
        zoom: 12,
        bearing: 0,
        pitch: 45,
      }),
    ).toBe(
      'https://eco-village-map.vercel.app/?community=sulphur-mountain&cam=-119.1553,34.4331,12,0,45',
    )
  })

  it('omits cam entirely when any of the five numbers is not finite', () => {
    expect(
      atlasCommunityUrl('sulphur-mountain', {
        lng: -119.1553,
        lat: 34.4331,
        zoom: Number.NaN,
        bearing: 0,
        pitch: 45,
      }),
    ).toBe('https://eco-village-map.vercel.app/?community=sulphur-mountain')
  })

  it('omits cam when it is left out altogether', () => {
    expect(atlasCommunityUrl('sulphur-mountain')).toBe(
      'https://eco-village-map.vercel.app/?community=sulphur-mountain',
    )
  })
})

describe('nodeDestination', () => {
  it('routes through the atlas when the node carries a community id', () => {
    expect(
      nodeDestination({ atlas_community_id: 'sulphur-mountain', url: 'https://spatial-map.vercel.app' }),
    ).toBe('https://eco-village-map.vercel.app/?community=sulphur-mountain')
  })

  it('falls back to the node\'s own url when it carries no community id', () => {
    expect(nodeDestination({ atlas_community_id: null, url: 'https://lemuria.life' })).toBe(
      'https://lemuria.life',
    )
    expect(nodeDestination({ atlas_community_id: null, url: null })).toBeNull()
  })
})
