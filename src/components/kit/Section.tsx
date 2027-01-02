import {useId, type HTMLAttributes, type ReactNode} from 'react';
import {ChevronDown, ChevronRight} from 'lucide-react';
import {Link} from 'react-router-dom';
import {Glyph} from '../theme/Glyph';
import {Note} from './Chip';

// The plain round card every block on a page stands on.
export function Card({className = '', children, ...rest}: HTMLAttributes<HTMLElement>) {
  return <section className={'min-w-0 rounded-3xl border bg-card p-4 sm:p-5 ' + className} {...rest}>{children}</section>;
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
// Used so a long page opens on its main thing, never a wall. On a phone a long line is cut at two rows until the fold is open.
// `flat`: a row inside a FoldGroup, which draws the card.
export function Fold({id, emoji, title, summary, count, open, flat, children}: {id?: string; emoji?: string; title: string; summary?: ReactNode; count?: number; open?: boolean; flat?: boolean; children: ReactNode}) {
  return (
    <details id={id} open={open || undefined} className={'group min-w-0 scroll-mt-24 ' + (flat ? '' : 'rounded-3xl border bg-card')}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-3xl px-4 py-2 sm:px-5 sm:py-3 outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] [&::-webkit-details-marker]:hidden">
        {emoji && <span aria-hidden className="text-xl text-[var(--pg-accent)]"><Glyph e={emoji}/></span>}
        <span className="min-w-0 flex-1"><span className="pg-heading block">{title}</span>{summary && <span className="block text-sm text-muted-foreground max-sm:line-clamp-2 max-sm:leading-snug max-sm:group-open:line-clamp-none">{summary}</span>}</span>
        {count != null && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums">{count}</span>}
        <span aria-hidden className="text-lg text-muted-foreground transition-transform duration-200 group-open:rotate-180"><ChevronDown className="h-5 w-5"/></span>
      </summary>
      <div className="min-w-0 space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">{children}</div>
    </details>
  );
}

// Several closed sections of one kind under one heading: one quiet dashed card, a thin line between the rows.
export function FoldGroup({title, children}: {title: string; children: ReactNode}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="px-1 text-lg font-semibold">{title}</h2>
      <div className="divide-y divide-[color-mix(in_srgb,var(--pg-text)_10%,transparent)] rounded-3xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)]">{children}</div>
    </section>
  );
}

// Every not-ready item on a page, together in one closed group.
export function PlannedFold({count, children}: {count?: number; children: ReactNode}) {
  return <Fold emoji="🗓️" title="Planned" summary="Not working yet. Shown so you can see what is coming." count={count}>{children}</Fold>;
}

// Settings like a phone's: grouped rows, the current value on the right, each row opening in place under itself.
export function RowGroup({label, note, children}: {label: string; note?: ReactNode; children: ReactNode}) {
  return (
    <section aria-label={label} className="space-y-1.5">
      <h3 className="px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</h3>
      <ul className="divide-y overflow-hidden rounded-3xl border bg-card">{children}</ul>
      {note && <p className="px-4 text-xs text-muted-foreground">{note}</p>}
    </section>
  );
}

// One row: a label and its value. With children it opens in place; with `to` it is a link; with neither it only shows.
export function SettingRow({label, value, to, children, open}: {label: ReactNode; value?: ReactNode; to?: string; children?: ReactNode; open?: boolean}) {
  const line = <><span className="min-w-0 flex-1 font-medium">{label}</span>{value != null && <span className="max-w-[55%] truncate text-right text-sm text-muted-foreground">{value}</span>}</>;
  if (to) return <li><Link to={to} className="flex min-h-12 items-center gap-3 px-4 py-2 outline-none transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pg-accent)]">{line}<ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground"/></Link></li>;
  if (!children) return <li className="flex min-h-12 items-center gap-3 px-4 py-2">{line}</li>;
  return (
    <li>
      <details open={open || undefined} className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-2 outline-none transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pg-accent)] [&::-webkit-details-marker]:hidden">
          {line}<ChevronDown aria-hidden className="h-4 w-4 shrink-0 -rotate-90 text-muted-foreground transition-transform duration-150 group-open:rotate-0 motion-reduce:transition-none"/>
        </summary>
        <div className="space-y-3 px-4 pb-4">{children}</div>
      </details>
    </li>
  );
}
