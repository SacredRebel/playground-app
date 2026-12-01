import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import {
  facesCamera,
  latLngToVector3,
  rotationFacing,
  shortestTurn,
  vector3ToLatLng,
} from './coords'

const CLOSE = 6 // decimal places

describe('latLngToVector3', () => {
  it('puts 0°N 0°E on the +z axis', () => {
    const point = latLngToVector3(0, 0, 1)
    expect(point.x).toBeCloseTo(0, CLOSE)
    expect(point.y).toBeCloseTo(0, CLOSE)
    expect(point.z).toBeCloseTo(1, CLOSE)
  })

  it('runs longitude east', () => {
    expect(latLngToVector3(0, 90, 1).x).toBeCloseTo(1, CLOSE)
    expect(latLngToVector3(0, -90, 1).x).toBeCloseTo(-1, CLOSE)
    expect(latLngToVector3(0, 180, 1).z).toBeCloseTo(-1, CLOSE)
  })

  it('puts the poles on the +y and -y axes', () => {
    expect(latLngToVector3(90, 0, 1).y).toBeCloseTo(1, CLOSE)
    expect(latLngToVector3(-90, 0, 1).y).toBeCloseTo(-1, CLOSE)
  })

  it('keeps every point on the sphere', () => {
    for (const lat of [-90, -45, -12.5, 0, 34.4331, 66, 90]) {
      for (const lng of [-180, -119.1553, -60, 0, 25, 170, 180]) {
        expect(latLngToVector3(lat, lng, 2.5).length()).toBeCloseTo(2.5, CLOSE)
      }
    }
  })

  it('comes back to where it started', () => {
    for (const [lat, lng] of [
      [34.4331, -119.1553], // Sulphur Mountain
      [-15, 170], // lemuria.life
      [0, 0],
      [-55, -70],
      [65, 20],
    ] as const) {
      const round = vector3ToLatLng(latLngToVector3(lat, lng, 3))
      expect(round.lat).toBeCloseTo(lat, 4)
      expect(round.lng).toBeCloseTo(lng, 4)
    }
  })

  it('does not divide by zero at the centre', () => {
    expect(vector3ToLatLng(new Vector3(0, 0, 0))).toEqual({ lat: 0, lng: 0 })
  })
})

describe('facesCamera', () => {
  const camera = new Vector3(0, 0, 3)

  it('sees the side turned towards it', () => {
    expect(facesCamera(latLngToVector3(0, 0, 1), camera)).toBe(true)
    expect(facesCamera(latLngToVector3(45, 30, 1), camera)).toBe(true)
  })

  it('does not see the far side', () => {
    expect(facesCamera(latLngToVector3(0, 180, 1), camera)).toBe(false)
    expect(facesCamera(latLngToVector3(0, 135, 1), camera)).toBe(false)
  })

  it('treats the exact horizon as hidden', () => {
    // At 90° east the outward normal is perpendicular to the line of sight.
    expect(facesCamera(latLngToVector3(0, 90, 1), camera)).toBe(false)
  })
})

describe('turning the globe to a node', () => {
  it('takes the short way round', () => {
    expect(shortestTurn(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2, CLOSE)
    expect(shortestTurn(Math.PI / 2, 0)).toBeCloseTo(-Math.PI / 2, CLOSE)
    // 179° to -179° is a 2° step, not a 358° one.
    expect(shortestTurn(rad(179), rad(-179))).toBeCloseTo(rad(2), 5)
    expect(shortestTurn(rad(-179), rad(179))).toBeCloseTo(rad(-2), 5)
  })

  it('ignores whole turns already made', () => {
    expect(shortestTurn(Math.PI * 6, 0)).toBeCloseTo(0, CLOSE)
  })

  it('brings the chosen longitude round to the camera', () => {
    for (const lng of [-180, -119.1553, 0, 60, 170]) {
      const turned = latLngToVector3(0, lng, 1).applyAxisAngle(
        new Vector3(0, 1, 0),
        rotationFacing(lng),
      )
      expect(turned.z).toBeCloseTo(1, 5)
      expect(turned.x).toBeCloseTo(0, 5)
    }
  })
})

function rad(degrees: number): number {
  return (degrees * Math.PI) / 180
}
