import {describe, it, expect} from 'vitest';
import {backCloser} from '../src/lib/playground/back-close';

// A browser's history in small: a row of entries and where the person is. Going back is told on the next flush, as browsers do.
function browser() {
  const row: unknown[] = [{idx: 0, key: 'a'}];
  let at = 0, jobs: (() => void)[] = [], n = 0;
  const history = {
    get state() { return row[at]; },
    pushState(s: unknown) { row.splice(at + 1); row.push(s); at++; },
    replaceState(s: unknown) { row[at] = s; },
    back() { jobs.push(() => { if (at > 0) { at--; closer.moved(); } }); },
  };
  const closer = backCloser(history as never, run => jobs.push(run), () => 'id' + ++n);
  const flush = () => { while (jobs.length) { const now = jobs; jobs = []; now.forEach(j => j()); } };
  return {closer, history, flush, where: () => at, length: () => row.length, back: () => { history.back(); flush(); }, visit: (key: string) => history.pushState({idx: (row[at] as {idx: number}).idx + 1, key}), replace: (key: string) => history.replaceState({idx: (row[at] as {idx: number}).idx, key})};
}

describe("the phone's back button", () => {
  it('closes what is open and stays on the page', () => {
    const b = browser(); let open = true;
    const gone = b.closer.add(() => { open = false; });
    expect(b.history.state).toMatchObject({idx: 1, key: 'a'});
    b.back(); gone(); b.flush();
    expect(open).toBe(false); expect(b.where()).toBe(0);
  });
  it('leaves no dead press when the X closed it', () => {
    const b = browser(); b.visit('b');
    const gone = b.closer.add(() => {});
    gone(); b.flush();
    expect(b.where()).toBe(1); expect(b.history.state).toEqual({idx: 1, key: 'b'});
  });
  it('closes one thing at a time when two are open', () => {
    const b = browser(); const closed: string[] = [];
    b.closer.add(() => closed.push('list')); b.closer.add(() => closed.push('card'));
    b.back(); expect(closed).toEqual(['card']);
    b.back(); expect(closed).toEqual(['card', 'list']); expect(b.where()).toBe(0);
  });
  it('hands the entry on when one card closes as the next opens', () => {
    const b = browser(); let second = true;
    const gone = b.closer.add(() => {}); gone(); b.closer.add(() => { second = false; }); b.flush();
    expect(b.length()).toBe(2); expect(second).toBe(true);
    b.back(); expect(second).toBe(false); expect(b.where()).toBe(0);
  });
  it('a menu link takes the entry, so Back returns to the page before', () => {
    const b = browser(); const gone = b.closer.add(() => {});
    b.replace('wallet'); gone(); b.flush();
    expect(b.history.state).toEqual({idx: 1, key: 'wallet'});
    b.back(); expect(b.history.state).toEqual({idx: 0, key: 'a'});
  });
  it('steps over the entry of a card that a link led out of', () => {
    const b = browser(); b.visit('b'); const gone = b.closer.add(() => {});
    b.visit('c'); gone(); b.flush(); expect(b.where()).toBe(3);
    b.back(); expect(b.where()).toBe(1); expect(b.history.state).toEqual({idx: 1, key: 'b'});
  });
  it('forgets the mark after a reload', () => {
    const b = browser(); b.closer.add(() => {}); b.closer.start();
    expect(b.history.state).toEqual({idx: 1, key: 'a'});
  });
});
