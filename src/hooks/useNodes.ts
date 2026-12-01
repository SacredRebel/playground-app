import { useState, useEffect } from 'react';
import { githubStorage } from '@/services/githubStorage';

export interface Node {
  id: string;
  name: string;
  lat: number;
  lng: number;
  url?: string;
  node_type?: string;
  description?: string;
}

// Bundled defaults so the globe always renders, even with no GitHub token.
// The canonical editable list lives in data/nodes.json in this repo.
const DEFAULT_NODES: Node[] = [
  { id: 'lemuria',        name: 'lemuria.life',    lat: -15.0, lng: 170.0,  node_type: 'external', url: 'https://lemuria.life',  description: 'Lemuria community world' },
  { id: 'quests',         name: 'quests',          lat: 52.0,  lng: -5.0,   node_type: 'internal', url: '/tools',    description: 'Quests and challenges' },
  { id: 'learn',          name: 'Learn To Play',   lat: 35.0,  lng: -100.0, node_type: 'internal', url: '/worlds',   description: 'Onboarding and tutorials' },
  { id: 'worlds',         name: 'worlds',          lat: 10.0,  lng: -150.0, node_type: 'internal', url: '/worlds',   description: 'Virtual worlds directory' },
  { id: 'marketmap',      name: 'Marketplace',     lat: 65.0,  lng: 20.0,   node_type: 'internal', url: '/invest',   description: 'Marketplace (demo)' },
  { id: 'createPlus',     name: 'create+',         lat: 35.0,  lng: 140.0,  node_type: 'internal', url: '/create',   description: 'Create and connect' },
  { id: 'playgroundMaps', name: 'Playground Maps', lat: -35.0, lng: 60.0,   node_type: 'internal', url: '/projects', description: 'Project mind maps' },
  { id: 'store',          name: 'Store',           lat: 25.0,  lng: 80.0,   node_type: 'internal', url: '/wallet',   description: 'Store and assets (demo)' },
  { id: 'dao01',          name: 'DAO Project 01',  lat: -55.0, lng: -70.0,  node_type: 'internal', url: '/zomes',    description: 'DAO community project' },
];

let cachedNodes: Node[] | null = null;

export default function useNodes(): Node[] {
  const [nodes, setNodes] = useState<Node[]>(cachedNodes || DEFAULT_NODES);

  useEffect(() => {
    if (cachedNodes || !githubStorage.isConfigured()) return;
    let cancelled = false;
    githubStorage
      .getFile('data/nodes.json')
      .then((file) => {
        if (!file || cancelled) return;
        const parsed = JSON.parse(file.content) as Node[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          cachedNodes = parsed;
          setNodes(parsed);
        }
      })
      .catch((e) => console.error('Failed to load data/nodes.json, using defaults:', e));
    return () => {
      cancelled = true;
    };
  }, []);

  return nodes;
}
