import type {Kind} from '../../data/communities';
// Explore's views and the preset each old URL opens it with.
export type View = 'list' | 'map' | 'globe' | 'portal';
export function presetFor(pathname: string): {view: View; kind: Kind} {
  if (pathname.startsWith('/worlds')) return {view: 'list', kind: 'worlds'};
  if (pathname.startsWith('/portal')) return {view: 'portal', kind: 'all'};
  return {view: 'list', kind: 'all'};
}
// Equirectangular position (percent of the map's width and height) for a latitude and longitude.
export const mapPoint = (lat: number, lng: number) => ({x: ((lng + 180) / 360) * 100, y: ((90 - lat) / 180) * 100});
