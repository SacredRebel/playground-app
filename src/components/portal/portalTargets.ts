import type {Node} from '../../hooks/useNodes';
import {worldFor} from '../../lib/playground/worlds';
import {LEMURIA_WORLDS_URL} from '../../data/communities';

// Only HTTPS external destinations without embedded credentials are offered.
function externalWorld(value: string | undefined): string | undefined {
  if (!value || !/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

// What the portal may honestly offer for a community: where to go, and whether joining is open.
export function portalTargets(node: Node, category: string) {
  const query = new URLSearchParams(category ? {category} : node.online || node.region === 'online' ? {} : {region: node.region});
  const missions = '/missions' + (query.size ? '?' + query.toString() : '');
  const embedded = worldFor(node.id);
  const world = embedded ? LEMURIA_WORLDS_URL : externalWorld(node.worldsUrl);
  const joinOpen = node.status === 'verified' && (node.node_type === 'community' || node.node_type === 'network');
  return {card: '/node/' + encodeURIComponent(node.id), missions, world, frame:embedded?'/enter/'+encodeURIComponent(embedded.id):undefined, joinOpen};
}

// Top-level communities first by how real they are; demo cards last.
const rank = {verified: 0, proposal: 1, concept: 2, demo: 3} as const;
export function portalCommunities(nodes: Node[]) {
  return nodes.filter(n => !n.parent && (!n.node_type || ['community','network','online'].includes(n.node_type))).sort((a, b) => rank[a.status] - rank[b.status]);
}

// The displayed default selection counts; readiness alone cannot prove world entry.
export function portalProgress(character:boolean,community:boolean,purpose:boolean):[boolean,boolean,boolean,boolean]{return [character,community,purpose,false]}
