import * as Dialog from '@radix-ui/react-dialog';
import {useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode} from 'react';
import {X} from 'lucide-react';

// A card that floats above the page (the globe stays alive behind it).
// Wide screens: in the middle, starting below the globe's search and filters, moved by dragging its grip or header (arrow keys on the grip move it too).
// Phones: a bottom sheet; drag the grip up to open it full, down to fold it, far down to close it.
// Anything marked data-drag inside the card also drags it. Esc and the close button close it.
const SNAP = [46, 88];
export const clampOffset = (dx: number, dy: number, w: number, h: number, vw: number, vh: number) => {
  // Keep at least 80 px of the card on screen on every side.
  const mx = Math.max(0, (vw + w) / 2 - 80), my = Math.max(0, (vh + h) / 2 - 80);
  return [Math.max(-mx, Math.min(mx, dx)), Math.max(-my, Math.min(my, dy))];
};
export const snapHeight = (h: number) => (h < 28 ? 0 : SNAP.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a)));

export function FloatingCard({narrow, onClose, className = '', style, children}: {narrow: boolean; onClose(): void; className?: string; style?: CSSProperties; children: ReactNode}) {
  const [offset, setOffset] = useState<[number, number]>([0, 0]);
  const [height, setHeight] = useState(SNAP[0]);
  const drag = useRef<{x: number; y: number; ox: number; oy: number; h: number} | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => { setOffset([0, 0]); setHeight(SNAP[0]); }, [narrow]);

  const start = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (!t.closest('[data-drag]') || (t.closest('a,button,input,select,textarea') && !t.closest('[data-grip]'))) return;
    drag.current = {x: e.clientX, y: e.clientY, ox: offset[0], oy: offset[1], h: height};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d) return;
    if (narrow) { setHeight(Math.max(10, Math.min(92, d.h - ((e.clientY - d.y) / innerHeight) * 100))); return; }
    const r = card.current!.getBoundingClientRect();
    setOffset(clampOffset(d.ox + e.clientX - d.x, d.oy + e.clientY - d.y, r.width, r.height, innerWidth, innerHeight) as [number, number]);
  };
  const end = () => {
    if (!drag.current) return; drag.current = null;
    if (narrow) { const s = snapHeight(height); if (s === 0) onClose(); else setHeight(s); }
  };
  const keys = (e: KeyboardEvent) => {
    const step = {ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24]}[e.key];
    if (!step) return; e.preventDefault();
    if (narrow) { setHeight(h => snapHeight(h + (step[1] < 0 ? 42 : -42)) || SNAP[0]); return; }
    const r = card.current!.getBoundingClientRect();
    setOffset(o => clampOffset(o[0] + step[0], o[1] + step[1], r.width, r.height, innerWidth, innerHeight) as [number, number]);
  };

  const place: CSSProperties = narrow
    ? {height: height + 'dvh', transition: drag.current ? 'none' : 'height .25s ease'}
    : {transform: `translate(calc(-50% + ${offset[0]}px), calc(-50% + ${offset[1]}px))`};
  return (
    <Dialog.Root open modal={false} onOpenChange={v => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Content ref={card} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
          // The globe behind stays usable: touching it never closes the card.
          onInteractOutside={e => e.preventDefault()}
          className={'pg-themed fixed z-[110] flex flex-col overflow-hidden p-0 outline-none ' + (narrow ? 'inset-x-0 bottom-0 rounded-t-[2rem] ' : 'left-1/2 top-[calc(50%+5.5rem)] max-h-[min(calc(100dvh-13rem),760px)] w-[min(94vw,460px)] rounded-[2rem] ') + className}
          style={{...style, ...place}}>
          <div data-drag data-grip role="button" tabIndex={0} onKeyDown={keys} aria-label={narrow ? 'Drag to open or fold the card (arrow keys too)' : 'Drag to move the card (arrow keys too)'}
            className={'flex h-8 shrink-0 touch-none items-center justify-center ' + (narrow ? 'cursor-ns-resize' : 'cursor-grab active:cursor-grabbing')}>
            <span className="h-1.5 w-12 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_28%,transparent)]" aria-hidden />
          </div>
          <Dialog.Close aria-label="Close" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full opacity-80 transition hover:opacity-100">
            <X className="h-5 w-5" aria-hidden />
          </Dialog.Close>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
