// Everything Playground keeps in this browser, without anything that could sign someone in or spend a provider key.
export function deviceData(store: Pick<Storage, 'length' | 'key' | 'getItem'>) {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (!k || /token|-key|^sb-|secret/i.test(k)) continue;
    const raw = store.getItem(k);
    try { data[k] = JSON.parse(raw ?? 'null'); } catch { data[k] = raw; }
  }
  return data;
}
