import {useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode} from 'react';
import {X} from 'lucide-react';
import {DOCK} from './dock';
import {useBackClose} from '../../hooks/useBackClose';

// Details that open in the page instead of a pop-up: a named region that takes the focus, closes with Esc or its button,
// and hands the focus back to what opened it. Nothing behind it is covered by a veil or locked. On a phone the back button
// closes it too; `back={false}` leaves Back alone (a card that is the page itself, like /node/lemuria).
export function InPlace({label, onClose, closeLabel = 'Close', closeClassName = 'right-3 top-3', className = '', style, back = true, children, ...rest}: {label: string; onClose(): void; closeLabel?: string; closeClassName?: string; className?: string; back?: boolean; style?: CSSProperties; children: ReactNode; 'data-side-panel'?: boolean}) {
  const box = useRef<HTMLElement>(null), close = useRef(onClose);
  close.current = onClose;
  const [ownEntry] = useState(back);
  useBackClose(ownEntry, onClose);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = box.current;
    el?.focus({preventScroll: true}); el?.scrollIntoView({block: 'nearest'});
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="alertdialog"]')) close.current(); };
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); if (before?.isConnected && (!document.activeElement || document.activeElement === document.body || el?.contains(document.activeElement))) before.focus({preventScroll: true}); };
  }, []);
  return (
    <section ref={box} role="region" aria-label={label} tabIndex={-1} style={style} className={'outline-none ' + className} {...rest}>
      <button type="button" onClick={onClose} aria-label={closeLabel} className={'absolute z-10 grid h-11 w-11 place-items-center rounded-full ' + closeClassName + ' hover:bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]'}><X className="h-5 w-5" aria-hidden/></button>
      {children}
    </section>
  );
}

// The same, beside a live scene (the globe). Wide screens: a column on the page's right edge; the scene's own controls move over.
// Phones: the lower part of the page, above the bottom bar; tap or drag the grip (or use the arrow keys) to open it full or fold it
// away. `grow` counts up when something inside was chosen that needs the room (a tab), and opens it full.
const SNAP = [DOCK.peek, 88];
export const snapHeight = (h: number) => (h < 18 ? 0 : SNAP.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a)));

export function SidePanel({label, narrow, onClose, back, grow = 0, className = '', children}: {label: string; narrow: boolean; onClose(): void; back?: boolean; grow?: number; className?: string; children: ReactNode}) {
  const [height, setHeight] = useState(SNAP[0]);
  const drag = useRef<{y: number; h: number; moved?: boolean} | null>(null);
  useEffect(() => { if (grow) setHeight(SNAP[1]); }, [grow]);
  const start = (e: PointerEvent<HTMLDivElement>) => { drag.current = {y: e.clientY, h: height}; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent<HTMLDivElement>) => { const d = drag.current; if (d && Math.abs(e.clientY - d.y) > 6) d.moved = true; if (d?.moved) setHeight(Math.max(10, Math.min(92, d.h - ((e.clientY - d.y) / (document.getElementById('pg-scroll')?.clientHeight ?? innerHeight)) * 100))); };
  const end = () => { if (!drag.current) return; const tap = !drag.current.moved; drag.current = null; if (tap) { setHeight(h => (h > SNAP[0] ? SNAP[0] : SNAP[1])); return; } const s = snapHeight(height); if (s === 0) onClose(); else setHeight(s); };
  const keys = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setHeight(h => (h > SNAP[0] ? SNAP[0] : SNAP[1])); return; } if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); setHeight(h => snapHeight(h + (e.key === 'ArrowUp' ? 42 : -42)) || SNAP[0]); };
  return (
    <InPlace label={label} onClose={onClose} back={back} closeClassName={narrow ? 'right-3 top-2' : undefined} data-side-panel
      style={narrow ? {height: height + '%', minHeight: drag.current ? undefined : DOCK.peekMin, transition: drag.current ? 'none' : 'height var(--pg-panel) var(--pg-ease)'} : undefined}
      className={'fixed z-[55] flex flex-col overflow-hidden ' + (narrow ? 'pg-in-place inset-x-0 bottom-0 rounded-t-3xl border-t ' : 'pg-in-side inset-y-0 right-0 w-[min(460px,55%)] border-l ') + className}>
      {narrow && <div data-grip role="button" tabIndex={0} aria-label="Open or fold the card (tap, drag or arrow keys)" aria-expanded={height > SNAP[0]} onKeyDown={keys} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        className="relative flex h-6 shrink-0 cursor-ns-resize touch-none items-center justify-center after:absolute after:inset-x-14 after:-bottom-3 after:-top-2 after:content-['']"><span className="h-1.5 w-12 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_28%,transparent)]" aria-hidden/></div>}
      <div className={'min-h-0 flex-1 overflow-y-auto overscroll-contain ' + (narrow ? 'px-4 pb-6' : 'px-6 pb-8 pt-6')}>{children}</div>
    </InPlace>
  );
}
