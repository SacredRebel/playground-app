/**
 * Latitude and longitude, placed on a sphere.
 *
 * The one piece of the globe that is arithmetic rather than scenery, so it is
 * the one piece that is unit-tested. Three.js is right-handed with +y up; a
 * point at 0°N 0°E sits on +z, and longitude runs east.
 */
import { Vector3 } from 'three'

export interface LatLng {
  lat: number
  lng: number
}

/** Where a marker at `lat`/`lng` sits on a sphere of this radius. */
export function latLngToVector3(lat: number, lng: number, radius: number): Vector3 {
  const polar = ((90 - lat) * Math.PI) / 180
  const azimuth = (lng * Math.PI) / 180
  return new Vector3(
    radius * Math.sin(polar) * Math.sin(azimuth),
    radius * Math.cos(polar),
    radius * Math.sin(polar) * Math.cos(azimuth),
  )
}

/** The inverse, for reading a position back off the globe. */
export function vector3ToLatLng(point: Vector3): LatLng {
  const radius = point.length()
  if (radius === 0) return { lat: 0, lng: 0 }
  return {
    lat: 90 - (Math.acos(point.y / radius) * 180) / Math.PI,
    lng: (Math.atan2(point.x, point.z) * 180) / Math.PI,
  }
}

/**
 * Is a point on the sphere facing the camera, or around the back?
 *
 * The labels are DOM elements drawn over the canvas, so the globe cannot hide
 * them the way it hides the markers themselves — without this, the label of a
 * node on the far side floats over the middle of the planet. A point faces the
 * camera when its outward normal and the direction to the camera agree.
 */
export function facesCamera(point: Vector3, camera: Vector3): boolean {
  const outward = point.clone().normalize()
  const toCamera = camera.clone().sub(point).normalize()
  return outward.dot(toCamera) > 0
}

/**
 * The turn from one angle to another, in radians, taking the short way round.
 *
 * Turning the globe to face a node is a subtraction until the node is at 179°
 * and the camera at −179°, where the naive answer is a 358° spin the long way
 * for a 2° trip.
 */
export function shortestTurn(from: number, to: number): number {
  const full = Math.PI * 2
  return ((((to - from) % full) + full + Math.PI) % full) - Math.PI
}

/** The rotation that brings a longitude round to face the camera. */
export function rotationFacing(lng: number): number {
  return (-lng * Math.PI) / 180
}
