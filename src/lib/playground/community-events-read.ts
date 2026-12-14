// B-12's existing published-only wire projection. No RSVP or publication.
export type CommunityEvent = {
  id: string;
  title: string;
  summary: string;
  status: 'published';
  startsAt: string;
  endsAt: string;
  format: 'online' | 'in_world' | 'in_person';
  locationLabel: string;
  url: null;
};
const fields = ['id','title','summary','status','startsAt','endsAt','format','locationLabel','url'];
const stamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function bounded(value: unknown, limit: number, nonempty = false): value is string {
  return typeof value === 'string' && [...value].length <= limit && (!nonempty || value.trim().length > 0);
}
function timestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !stamp.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString() === value.slice(0,23)+'Z';
}
export function parseCommunityEvents(value: unknown): CommunityEvent[] {
  if (!Array.isArray(value) || value.length > 20) throw Error('Invalid community event response');
  const rows: CommunityEvent[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error('Invalid community event row');
    const r = item as Record<string, unknown>;
    if (Object.keys(r).length !== fields.length || fields.some(k => !Object.prototype.hasOwnProperty.call(r,k))
      || typeof r.id !== 'string' || !uuid.test(r.id) || ids.has(r.id)
      || !bounded(r.title,140,true) || !bounded(r.summary,400)
      || r.status !== 'published' || !timestamp(r.startsAt) || !timestamp(r.endsAt) || r.endsAt <= r.startsAt
      || (r.format !== 'online' && r.format !== 'in_world' && r.format !== 'in_person')
      || !bounded(r.locationLabel,80,true) || r.url !== null) throw Error('Invalid community event row');
    const previous = rows[rows.length-1];
    if (previous && (r.startsAt < previous.startsAt || (r.startsAt === previous.startsAt && r.id <= previous.id))) throw Error('Invalid event ordering');
    ids.add(r.id);
    rows.push({id:r.id,title:r.title,summary:r.summary,status:r.status,startsAt:r.startsAt,endsAt:r.endsAt,format:r.format,locationLabel:r.locationLabel,url:null});
  }
  return rows;
}
