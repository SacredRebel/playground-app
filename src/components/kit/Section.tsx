import type {HTMLAttributes, ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
import {Glyph} from '../theme/Glyph';
import {Note} from './Chip';

// The plain round card every block on a page stands on.
export function Card({className = '', children, ...rest}: HTMLAttributes<HTMLElement>) {
  return <section className={'min-w-0 rounded-3xl border bg-card p-5 ' + className} {...rest}>{children}</section>;
}

// The house section: a card with an optional icon, title, hint and "demo" chip.
// `demo` marks numbers that are not the person's own.
export function Section({id, emoji, title, hint, demo, children}: {id?: string; emoji?: string; title: string; hint?: ReactNode; demo?: boolean; children: ReactNode}) {
  return (
    <Card id={id} className="scroll-mt-24 space-y-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{emoji && <span aria-hidden className="mr-2 text-[var(--pg-accent)]"><Glyph e={emoji}/></span>}{title}</h2>
          {demo && <Note kind="demo" label="Demo data · not yours">These numbers are an example. They are not yours and not live.</Note>}
        </div>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </Card>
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

// A section that starts closed: its title, one line saying what is inside and how many, then the content.
// Used so a long page opens on its main thing, never a wall.
export function Fold({id, emoji, title, summary, count, open, children}: {id?: string; emoji?: string; title: string; summary?: ReactNode; count?: number; open?: boolean; children: ReactNode}) {
  return (
    <details id={id} open={open || undefined} className="group min-w-0 scroll-mt-24 rounded-3xl border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-3xl px-5 py-3 outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] [&::-webkit-details-marker]:hidden">
        {emoji && <span aria-hidden className="text-xl text-[var(--pg-accent)]"><Glyph e={emoji}/></span>}
        <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span>{summary && <span className="block text-sm text-muted-foreground">{summary}</span>}</span>
        {count != null && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums">{count}</span>}
        <span aria-hidden className="text-lg text-muted-foreground transition-transform duration-200 group-open:rotate-180"><ChevronDown className="h-5 w-5"/></span>
      </summary>
      <div className="min-w-0 space-y-4 px-5 pb-5">{children}</div>
    </details>
  );
}

// Every not-ready item on a page, together in one closed group.
export function PlannedFold({count, children}: {count?: number; children: ReactNode}) {
  return <Fold emoji="🗓️" title="Planned" summary="Not working yet. Shown so you can see what is coming." count={count}>{children}</Fold>;
}
