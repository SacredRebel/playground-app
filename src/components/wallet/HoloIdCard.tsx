import {useRef, type PointerEvent} from 'react';
import {Figure} from '../profile/ProfileSummary';
import {NAME_KEY} from '../onboarding/DreamIntro';
import {useIdentity} from '../../contexts/IdentityContext';
import {useHigherSelf} from '../../hooks/useHigherSelf';

const GUEST_ID_KEY = 'pg.guestId';

// A short, stable Playground ID: the first 8 hex characters of the account (or guest) id, as PG-XXXX-XXXX.
export function shortId(id: string) {
  const hex = id.replace(/[^0-9a-f]/gi, '').toUpperCase().padEnd(8, '0');
  return `PG-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

function guestId() {
  try {
    let id = localStorage.getItem(GUEST_ID_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(GUEST_ID_KEY, id); }
    return id;
  } catch { return '00000000'; } // private mode: no stable id to keep
}

function guestName() { try { return localStorage.getItem(NAME_KEY); } catch { return null; } }

// Transform/opacity only; tilt follows a mouse, a slow shimmer runs on touch screens; all still under reduced motion.
const css = `
.pg-holo{transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .25s ease-out;will-change:transform}
.pg-holo-glare{transform:translate3d(var(--gx,0%),var(--gy,0%),0);transition:transform .25s ease-out,opacity .25s;opacity:var(--go,.35)}
.pg-holo-band{transform:translateX(-120%);opacity:0}
@media (hover:none){.pg-holo-band{animation:pg-holo-shimmer 7s ease-in-out infinite}}
@keyframes pg-holo-shimmer{0%,35%{transform:translateX(-120%);opacity:0}50%{opacity:.55}70%,100%{transform:translateX(120%);opacity:0}}
@media (prefers-reduced-motion:reduce){.pg-holo,.pg-holo-glare{transform:none!important;transition:none}.pg-holo-band{animation:none}}
`;

export function HoloIdCard({balance}: {balance: string | null}) {
  const {session, profile} = useIdentity();
  const {value} = useHigherSelf();
  const ref = useRef<HTMLDivElement>(null), frame = useRef(0);
  const name = session ? profile?.display_name || 'Guest' : guestName() || 'Guest';
  const id = shortId(session?.user.id ?? guestId());

  function tilt(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const s = ref.current?.style; if (!s) return;
      s.setProperty('--ry', `${x * 14}deg`); s.setProperty('--rx', `${-y * 14}deg`);
      s.setProperty('--gx', `${x * 50}%`); s.setProperty('--gy', `${y * 50}%`); s.setProperty('--go', '.6');
    });
  }
  function rest() {
    cancelAnimationFrame(frame.current);
    const s = ref.current?.style; if (!s) return;
    for (const k of ['--rx', '--ry', '--gx', '--gy', '--go']) s.removeProperty(k);
  }

  return (
    <section aria-label="Your Playground ID card" className="w-full max-w-[420px]">
      <style>{css}</style>
      <div ref={ref} onPointerMove={tilt} onPointerLeave={rest}
        className="pg-holo relative aspect-[1.586/1] w-full overflow-hidden rounded-3xl border border-white/20 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--pg-accent)_30%,#0b1020),#0b1020_55%,color-mix(in_srgb,var(--pg-accent)_18%,#0b1020))] text-white shadow-[0_18px_50px_-20px_color-mix(in_srgb,var(--pg-accent)_60%,transparent)]">
        {/* foil */}
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-30 mix-blend-screen bg-[conic-gradient(from_200deg_at_70%_30%,#ff7ad9,#7af0ff,#b6ff7a,#ffe27a,#ff7ad9)]"/>
        {/* soft highlight that follows the pointer */}
        <div aria-hidden className="pg-holo-glare pointer-events-none absolute -inset-1/2 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,.45),transparent_35%)]"/>
        {/* idle shimmer band (touch screens) */}
        <div aria-hidden className="pg-holo-band pointer-events-none absolute inset-y-0 left-0 w-full bg-[linear-gradient(105deg,transparent_35%,rgba(255,255,255,.5)_50%,transparent_65%)]"/>
        <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold tracking-[.2em] uppercase">Playground</p>
            <p className="rounded-full border border-white/40 px-2 py-0.5 text-sm">Test network only</p>
          </div>
          <div className="flex min-w-0 items-end gap-3">
            <Figure skin={value.skin} hair={value.hair} outfit={value.outfit}/>
            <div className="min-w-0 space-y-1 pb-1">
              <p className="truncate text-lg font-semibold sm:text-xl">{name}</p>
              <p className="text-sm text-white/75">Playground ID <span className="font-mono text-white">{id}</span></p>
              <p className="truncate text-sm text-white/75">{balance !== null ? `${balance} devnet SOL` : 'Test network'}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
