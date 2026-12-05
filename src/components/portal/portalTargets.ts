import type {Node} from '../../hooks/useNodes';
import {LEMURIA_WORLDS_URL} from '../../data/communities';

// What the portal may honestly offer for a community: where to go, and whether joining is open.
export function portalTargets(node: Node, category: string) {
  const missions = '/missions?' + new URLSearchParams(category ? {category} : {region: node.region}).toString();
  const world = node.worldsUrl ?? (node.id === 'lemuria' ? LEMURIA_WORLDS_URL : undefined);
  const joinOpen = node.status === 'verified' && (node.node_type === 'community' || node.node_type === 'network');
  return {card: '/node/' + encodeURIComponent(node.id), missions, world, joinOpen};
}

// Top-level communities first by how real they are; demo cards last.
const rank = {verified: 0, proposal: 1, concept: 2, demo: 3} as const;
export function portalCommunities(nodes: Node[]) {
  return nodes.filter(n => !(n as {parent?: string}).parent).sort((a, b) => rank[a.status] - rank[b.status]);
}

// Readiness is not proof of entry; the selected default community counts consistently with the radio UI.
export function portalProgress(hasCharacter:boolean,hasCommunity:boolean,hasPurpose:boolean):[boolean,boolean,boolean,boolean]{
 return [hasCharacter,hasCommunity,hasPurpose,false];
}
