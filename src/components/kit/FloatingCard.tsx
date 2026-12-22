import * as Dialog from '@radix-ui/react-dialog';
import {useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode} from 'react';
import {X} from 'lucide-react';
import {DOCK} from './dock';

// A card that floats above the page (the globe stays alive behind it, and frames the place in the space left free).
// Wide screens: docked to the right edge, below the globe's search and filters; moved by dragging its grip or header (arrow keys on the grip move it too).
// Phones: a bottom sheet that first peeks (30% of the screen); drag the grip up to open it full, down to close it.
// Anything marked data-drag inside the card also drags it. Esc and the close button close it.
const SNAP = [DOCK.peek, 88];
// A move of the card from where it stood (left, top, its size): keep at least 80 px of it on screen, its grip never above the top.
export const clampMove = (dx: number, dy: number, r: {left: number; top: number; width: number; height: number}, vw: number, vh: number) => [
  Math.max(80 - r.width - r.left, Math.min(vw - 80 - r.left, dx)),
  Math.max(-r.top, Math.min(vh - 80 - r.top, dy)),
];
export const snapHeight = (h: number) => (h < 18 ? 0 : SNAP.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a)));

export function FloatingCard({narrow, onClose, className = '', style, children}: {narrow: boolean; onClose(): void; className?: string; style?: CSSProperties; children: ReactNode}) {
  const [offset, setOffset] = useState<[number, number]>([0, 0]);
  const [height, setHeight] = useState(SNAP[0]);
  const drag = useRef<{x: number; y: number; ox: number; oy: number; h: number; r: DOMRect} | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => { setOffset([0, 0]); setHeight(SNAP[0]); }, [narrow]);

  const start = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (!t.closest('[data-drag]') || (t.closest('a,button,input,select,textarea') && !t.closest('[data-grip]'))) return;
    drag.current = {x: e.clientX, y: e.clientY, ox: offset[0], oy: offset[1], h: height, r: card.current!.getBoundingClientRect()};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d) return;
    if (narrow) { setHeight(Math.max(10, Math.min(92, d.h - ((e.clientY - d.y) / innerHeight) * 100))); return; }
    const [dx, dy] = clampMove(e.clientX - d.x, e.clientY - d.y, d.r, innerWidth, innerHeight);
    setOffset([d.ox + dx, d.oy + dy]);
  };
  const end = () => {
    if (!drag.current) return; drag.current = null;
    if (narrow) { const s = snapHeight(height); if (s === 0) onClose(); else setHeight(s); }
  };
  const keys = (e: KeyboardEvent) => {
    const step = {ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24]}[e.key];
    if (!step) return; e.preventDefault();
    if (narrow) { setHeight(h => snapHeight(h + (step[1] < 0 ? 42 : -42)) || SNAP[0]); return; }
    const [dx, dy] = clampMove(step[0], step[1], card.current!.getBoundingClientRect(), innerWidth, innerHeight);
    setOffset(o => [o[0] + dx, o[1] + dy]);
  };

  const place: CSSProperties = narrow
    ? {height: height + 'dvh', transition: drag.current ? 'none' : 'height .25s ease'}
    : {transform: `translate(${offset[0]}px, ${offset[1]}px)`, right: DOCK.edge, top: DOCK.top, maxHeight: `min(calc(100dvh - ${DOCK.top + DOCK.bottom}px), 760px)`};
  return (
    <Dialog.Root open modal={false} onOpenChange={v => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Content ref={card} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
          // The globe behind stays usable: touching it never closes the card.
          onInteractOutside={e => e.preventDefault()}
          className={'pg-themed fixed z-[110] flex flex-col overflow-hidden p-0 outline-none ' + (narrow ? 'inset-x-0 bottom-0 rounded-t-[2rem] ' : 'w-[min(94vw,460px)] rounded-[2rem] ') + className}
          style={{...style, ...place}}>
          <div data-drag data-grip role="button" tabIndex={0} onKeyDown={keys} aria-label={narrow ? 'Drag to open or fold the card (arrow keys too)' : 'Drag to move the card (arrow keys too)'}
            className={'flex h-11 shrink-0 touch-none items-center justify-center ' + (narrow ? 'cursor-ns-resize' : 'cursor-grab active:cursor-grabbing')}>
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
