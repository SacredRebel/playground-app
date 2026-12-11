import type {ReactNode} from 'react';
import {Glyph} from '../theme/Glyph';

// The house card: a round soft card with an optional emoji, title, hint and "demo" chip.
// `demo` marks numbers that are not the person's own.
export function Section({id, emoji, title, hint, demo, children}: {id?: string; emoji?: string; title: string; hint?: ReactNode; demo?: boolean; children: ReactNode}) {
  return (
    <section id={id} className="min-w-0 scroll-mt-24 space-y-3 rounded-3xl border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{emoji && <span aria-hidden className="mr-2"><Glyph e={emoji}/></span>}{title}</h2>
          {demo && <span className="rounded-full border border-dashed border-primary/70 px-2 py-0.5 text-xs text-primary">Demo data · not yours</span>}
        </div>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

// One line in a card list: a title, an optional detail under it, an optional value at the end.
export function Row({title, detail, end}: {title: ReactNode; detail?: ReactNode; end?: ReactNode}) {
  return (
    <li className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2">
      <span className="min-w-0"><span className="block font-medium">{title}</span>{detail && <span className="block text-xs text-muted-foreground">{detail}</span>}</span>
      {end && <span className="text-right text-sm">{end}</span>}
    </li>
  );
}
