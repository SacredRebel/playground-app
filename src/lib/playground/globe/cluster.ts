// Screen-space clustering for globe nodes: greedy, in priority order, so the most important node
// leads its cluster and the bubble sits on a real place (no centroid drift while the globe turns).
export type ScreenPoint = {id: string; x: number; y: number; rank: number};
export type Cluster = {key: string; lead: string; ids: string[]; x: number; y: number};

// rx/ry: half the label's footprint, so two pills that would overlap merge (wide, short ellipse).
export function clusterByScreen(points: ScreenPoint[], rx = 42, ry = rx): Cluster[] {
  const order = [...points].sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
  const cell = Math.max(1, rx, ry), grid = new Map<string, Cluster[]>(), out: Cluster[] = [];
  for (const p of order) {
    const gx = Math.floor(p.x / cell), gy = Math.floor(p.y / cell);
    let home: Cluster | undefined;
    for (let dx = -1; dx <= 1 && !home; dx++) for (let dy = -1; dy <= 1 && !home; dy++)
      home = grid.get(`${gx + dx}:${gy + dy}`)?.find(c => ((c.x - p.x) / rx) ** 2 + ((c.y - p.y) / ry) ** 2 <= 1);
    if (home) { home.ids.push(p.id); continue; }
    const c = {key: p.id, lead: p.id, ids: [p.id], x: p.x, y: p.y};
    out.push(c); const k = `${gx}:${gy}`; grid.set(k, [...(grid.get(k) ?? []), c]);
  }
  return out;
}

// Changes only when membership changes, so React re-renders only then (positions are written directly).
export const clusterSignature = (cs: Cluster[]) => cs.map(c => c.lead + '+' + c.ids.length).join('|');
