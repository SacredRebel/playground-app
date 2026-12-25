// The phone's own back button closes what is open (the menu, a place's card, a mission's details) before it leaves the page.
// Opening adds one entry to the browser's history: the same address, marked with an id. Back takes that entry off, and
// what was open closes. Closing it by its X takes the entry off again, so no dead press is left behind.
// The entry keeps the router's own state (its key, and its place in the row plus one), so the router reads it as the same page.
type HistoryLike = Pick<History, 'state' | 'pushState' | 'replaceState' | 'back'>;
type Open = {id: string; close(): void};
const MARK = 'pgOpen';

export function backCloser(history: HistoryLike, later: (run: () => void) => void, newId: () => string) {
  const open: Open[] = [];
  let leaving: string | null = null;
  const mark = () => (history.state as Record<string, unknown> | null)?.[MARK] as string | undefined;

  // Something opened. The returned function is called when it closes, however it closes.
  function add(close: () => void): () => void {
    const id = newId();
    const state = (history.state ?? {}) as Record<string, unknown>;
    // One thing closed and the next opened in the same moment (another card in a list): it takes over the entry.
    if (leaving && mark() === leaving) history.replaceState({...state, [MARK]: id}, '');
    else history.pushState({...state, idx: (Number(state.idx) || 0) + 1, [MARK]: id}, '');
    leaving = null;
    open.push({id, close});
    return () => {
      const at = open.findIndex(o => o.id === id);
      if (at < 0) return; // Back closed it already
      open.splice(at, 1);
      if (mark() !== id) return; // a link took the person on; nothing to take off here
      leaving = id;
      later(() => { if (leaving !== id) return; leaving = null; if (mark() === id) history.back(); });
    };
  }

  // The person went back (or forward): close whatever stood above the entry they are on now.
  function moved() {
    const now = mark(), at = open.findIndex(o => o.id === now);
    const closing = open.splice(at + 1).reverse();
    closing.forEach(o => o.close());
    // An entry whose card is long gone (the person followed a link out of it, then came back): step over it.
    if (now && at < 0) history.back();
  }

  // After a reload nothing is open any more, so the entry the person is on loses its mark.
  function start() {
    if (!mark()) return;
    const state = {...(history.state as Record<string, unknown>)};
    delete state[MARK];
    history.replaceState(state, '');
  }
  return {add, moved, start};
}
