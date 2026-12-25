import {createContext, Suspense, useContext, useEffect, useRef, useState, type ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import {Glyph} from '../theme/Glyph';

// One land, fewer pages (docs/tasks/START-HERE.md, 23 Dec). A page that used to stand alone now lives inside another
// as a panel. Inside a panel a page drops its own frame: no title row, no intro line, no second <main>.
const Embedded = createContext(false);
export const useEmbedded = () => useContext(Embedded);

// A panel that holds a page that moved here. It is closed until opened, so the host page stays as fast as before;
// the old address opens it (the route sends `/old` to `/host#id`) and brings it into view.
export function MovedHere({id, title, emoji, detail, children}: {id: string; title: string; emoji: string; detail: string; children: ReactNode}) {
  const {hash} = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (hash !== '#' + id) return;
    setOpen(true);
    const show = (behavior: ScrollBehavior) => box.current?.scrollIntoView({block: 'start', behavior});
    // The host page may still be filling in above this panel, which pushes it out of view: follow it for a moment,
    // and let go at once when the person scrolls, touches or types.
    const main = box.current?.closest('main');
    const watch = main && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => show('auto')) : null;
    const hands = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const;
    const stop = () => { window.clearTimeout(go); window.clearTimeout(end); watch?.disconnect(); hands.forEach(h => window.removeEventListener(h, stop)); };
    const go = window.setTimeout(() => { show('smooth'); if (main) watch?.observe(main); if (box.current) watch?.observe(box.current); }, 60);
    const end = window.setTimeout(stop, 4000);
    hands.forEach(h => window.addEventListener(h, stop, {passive: true}));
    return stop;
  }, [hash, id]);
  const panel = id + '-panel';
  return (
    <section ref={box} id={id} aria-labelledby={id + '-head'} className="scroll-mt-4 rounded-3xl border bg-card">
      <h2 id={id + '-head'} className="m-0">
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(o => !o)}
          className="flex min-h-14 max-sm:!min-h-14 w-full items-center gap-3 rounded-3xl px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]">
          <span aria-hidden className="text-xl text-[var(--pg-accent)]"><Glyph e={emoji}/></span>
          <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block truncate text-sm text-muted-foreground max-sm:font-normal max-sm:[font-family:Inter,sans-serif]">{detail}</span></span>
          <ChevronDown aria-hidden className={'h-5 w-5 shrink-0 transition-transform duration-150 motion-reduce:transition-none ' + (open ? 'rotate-180' : '')}/>
        </button>
      </h2>
      <div id={panel} hidden={!open} className="pg-in-place px-3 pb-3 sm:px-4 sm:pb-4">
        {open && <Embedded.Provider value={true}><Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Opening…</p>}>{children}</Suspense></Embedded.Provider>}
      </div>
    </section>
  );
}
