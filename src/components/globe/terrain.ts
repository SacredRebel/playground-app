import { useSyncExternalStore } from 'react';
import type * as THREE from 'three';
import { EARTH_RADIUS } from './geo';
import { loadTile, tileX, tileY } from './closeImagery';
import { outlinePoints } from './CommunityOutlines';
import { extent } from './groundView';

// Real ground height for the drone view (round 5, C): the public Terrain Tiles (Mapzen, on AWS Open Data; no key, no
// account). Asked only for the community being viewed (never the visitor's location), without cookies or credentials.
// Two 2x2 blocks round the community: zoom 12 (about 30 m a pixel, the land itself) and zoom 10 (the hills around it).
// Heights in metres; the sea counts as 0 so the water stays flat.
export const TERRAIN_URL = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
export const TERRAIN_CREDIT = {
  short: 'Terrain: Mapzen',
  credit:
    'Terrain: Mapzen Terrain Tiles on AWS Open Data. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey; ' +
    'ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736; ' +
    'Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017; Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich; ' +
    'Canada terrain data contains information licensed under the Open Government Licence – Canada; Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers; ' +
    'Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration; Mexico terrain data source: INEGI, Continental relief, 2016; ' +
    'New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved); Norway terrain data © Kartverket; ' +
    'United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved.',
};
export const EXAGGERATION = 1; // true heights
export const DRONE_KM = 30; // the drone view (lean, relief) only within this distance of a community's lines
export const DRONE_TILT = Math.PI / 3; // a landing near a community leans 60° from straight down
const KM = 2124;
const PX = 512; // a 2x2 block of 256 px tiles

type Grid = { z: number; x0: number; y0: number; h: Float32Array };
let fine: Grid | null = null, wide: Grid | null = null, loadingFor = '';
let version = 0;
const listeners = new Set<() => void>();
const bump = () => { version++; listeners.forEach(l => l()); };
export const terrainVersion = () => version;
export const useTerrainVersion = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, () => version);

// Terrarium: height = R*256 + G + B/256 - 32768 metres.
export const decodeTerrarium = (r: number, g: number, b: number) => r * 256 + g + b / 256 - 32768;

async function grid(z: number, lat: number, lng: number): Promise<Grid | null> {
  const x0 = Math.round(tileX(lng, z)) - 1, y0 = Math.round(tileY(lat, z)) - 1;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PX;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const imgs = await Promise.all([0, 1].flatMap(j => [0, 1].map(i => loadTile(TERRAIN_URL(z, x0 + i, y0 + j)).then(img => img && ctx.drawImage(img, i * 256, j * 256)))));
  if (imgs.some(i => i === null)) return null; // a tile missing: no relief rather than a hole in it
  const d = ctx.getImageData(0, 0, PX, PX).data, h = new Float32Array(PX * PX);
  for (let i = 0; i < h.length; i++) h[i] = Math.max(0, decodeTerrarium(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]));
  return { z, x0, y0, h };
}

// Load the relief round a community (its middle). Only one community's at a time; asking again for it costs nothing.
export function loadTerrain(id: string, lat: number, lng: number) {
  if (loadingFor === id) return;
  loadingFor = id;
  Promise.all([grid(12, lat, lng), grid(10, lat, lng)]).then(([f, w]) => {
    if (loadingFor !== id) return;
    fine = f; wide = w;
    if (f || w) bump();
  });
}
export const terrainReady = () => !!(fine || wide);

function sample(g: Grid, lat: number, lng: number) {
  const px = (tileX(lng, g.z) - g.x0) * 256 - 0.5, py = (tileY(lat, g.z) - g.y0) * 256 - 0.5;
  if (px < 0 || py < 0 || px > PX - 1 || py > PX - 1) return null;
  const i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j, i1 = Math.min(i + 1, PX - 1), j1 = Math.min(j + 1, PX - 1);
  const a = g.h[j * PX + i], b = g.h[j * PX + i1], c = g.h[j1 * PX + i], d = g.h[j1 * PX + i1];
  // How far inside the block (0 at its edge, 1 from 32 px in): used to blend the two blocks and fade the outer one to the sea level.
  const inside = Math.min(1, Math.min(px, py, PX - 1 - px, PX - 1 - py) / 32);
  return { h: (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy, inside };
}

// Ground height in metres (0 where nothing is loaded): the fine block where it reaches, blended into the wide one,
// which slopes down to sea level at its own edge, so a picture never ends in a cliff.
export function heightAt(lat: number, lng: number) {
  const w = wide && sample(wide, lat, lng), f = fine && sample(fine, lat, lng);
  const hw = w ? w.h * w.inside : 0;
  return (f ? hw + (f.h - hw) * f.inside : hw) * EXAGGERATION;
}
// The same in globe units, from the Earth's middle.
export const groundRadius = (lat: number, lng: number) => EARTH_RADIUS + heightAt(lat, lng) / 1000 / KM;

// The middle of every community with recorded lines: the drone view (lean and relief) is offered only near one of these.
let middles: { id: string; lat: number; lng: number }[] | null = null;
export function droneNear(lat: number, lng: number) {
  middles ??= [...outlinePoints].map(([id, pts]) => ({ id, ...extent(pts) }));
  let best: { id: string; lat: number; lng: number } | null = null, bestKm = DRONE_KM;
  for (const m of middles) {
    const km = Math.hypot(m.lat - lat, (m.lng - lng) * Math.cos((lat * Math.PI) / 180)) * 111.2;
    if (km < bestKm) { bestKm = km; best = m; }
  }
  return best;
}

// Draws a mesh, line or points a little nearer the camera in depth only (its place on screen does not move): sharper
// pictures win over coarser ones under them, the property lines and lights over the ground they lie on.
// pull: the share of the distance to the camera.
export function depthPull<M extends THREE.Material>(m: M, pull: number) {
  const k = (1 - pull).toFixed(5);
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n  gl_Position = projectionMatrix * vec4(mvPosition.xyz * ${k}, 1.0);`); };
  m.customProgramCacheKey = () => 'pull' + k;
  m.needsUpdate = true;
  return m;
}
