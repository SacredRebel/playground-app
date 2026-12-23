import {useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode} from 'react';
import {X} from 'lucide-react';
import {DOCK} from './dock';

// Details that open in the page instead of a pop-up: a named region that takes the focus, closes with Esc or its button,
// and hands the focus back to what opened it. Nothing behind it is covered by a veil or locked.
export function InPlace({label, onClose, closeLabel = 'Close', className = '', style, children, ...rest}: {label: string; onClose(): void; closeLabel?: string; className?: string; style?: CSSProperties; children: ReactNode; 'data-side-panel'?: boolean}) {
  const box = useRef<HTMLElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = box.current;
    el?.focus({preventScroll: true}); el?.scrollIntoView({block: 'nearest'});
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="alertdialog"]')) close.current(); };
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); if (before?.isConnected && (!document.activeElement || document.activeElement === document.body || el?.contains(document.activeElement))) before.focus({preventScroll: true}); };
  }, []);
  return (
    <section ref={box} role="region" aria-label={label} tabIndex={-1} style={style} className={'outline-none ' + className} {...rest}>
      <button type="button" onClick={onClose} aria-label={closeLabel} className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full hover:bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]"><X className="h-5 w-5" aria-hidden/></button>
      {children}
    </section>
  );
}

// The same, beside a live scene (the globe). Wide screens: a column on the page's right edge; the scene's own controls move over.
// Phones: the lower part of the page, above the bottom bar; drag the grip (or use the arrow keys) to open it full or fold it away.
const SNAP = [DOCK.peek, 88];
export const snapHeight = (h: number) => (h < 18 ? 0 : SNAP.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a)));

export function SidePanel({label, narrow, onClose, className = '', children}: {label: string; narrow: boolean; onClose(): void; className?: string; children: ReactNode}) {
  const [height, setHeight] = useState(SNAP[0]);
  const drag = useRef<{y: number; h: number} | null>(null);
  const start = (e: PointerEvent<HTMLDivElement>) => { drag.current = {y: e.clientY, h: height}; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent<HTMLDivElement>) => { const d = drag.current; if (d) setHeight(Math.max(10, Math.min(92, d.h - ((e.clientY - d.y) / (document.getElementById('pg-scroll')?.clientHeight ?? innerHeight)) * 100))); };
  const end = () => { if (!drag.current) return; drag.current = null; const s = snapHeight(height); if (s === 0) onClose(); else setHeight(s); };
  const keys = (e: KeyboardEvent) => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); setHeight(h => snapHeight(h + (e.key === 'ArrowUp' ? 42 : -42)) || SNAP[0]); };
  return (
    <InPlace label={label} onClose={onClose} data-side-panel
      style={narrow ? {height: height + '%', transition: drag.current ? 'none' : 'height var(--pg-panel) var(--pg-ease)'} : undefined}
      className={'fixed z-[55] flex flex-col overflow-hidden ' + (narrow ? 'pg-in-place inset-x-0 bottom-0 rounded-t-3xl border-t ' : 'pg-in-side inset-y-0 right-0 w-[min(460px,55%)] border-l ') + className}>
      {narrow && <div data-grip role="button" tabIndex={0} aria-label="Drag to open or fold the card (arrow keys too)" onKeyDown={keys} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        className="flex h-11 shrink-0 cursor-ns-resize touch-none items-center justify-center"><span className="h-1.5 w-12 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_28%,transparent)]" aria-hidden/></div>}
      <div className={'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-8 ' + (narrow ? '' : 'pt-6')}>{children}</div>
    </InPlace>
  );
}
