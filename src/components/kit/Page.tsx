import {useEffect, useId, useRef, useState, type ReactNode} from 'react';
import {Info} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import {usePageTitle} from '../frame/AppFrame';
import {placeOf} from '../../lib/playground/navigation';
import {Glyph} from '../theme/Glyph';
import {useEmbedded} from './Moved';
import {useNarrow} from '../../hooks/useNarrow';

// The one Playground page, inside the app frame. The page's name goes up into the title row (one header for every page);
// here stays one short line of purpose, and an "i" that opens the small label and the whole purpose in place.
// The page's own actions sit at the end of that line; then the page's sections fill the width.
// `note` is the page's honest label (a Note chip: test network, practice only, draft). It always shows, at the start of the line.
export function PageIntro({eyebrow, title, purpose, emoji, note, children}: {eyebrow?: string; title: ReactNode; purpose: ReactNode; emoji?: string; note?: ReactNode; children?: ReactNode}) {
  const embedded = useEmbedded();
  usePageTitle(embedded ? null : title);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const line = useRef<HTMLParagraphElement>(null);
  const id = useId();
  // On a tab, the title row shows the place and the tab the page; a title of the page's own is kept here, behind the "i".
  const {tab} = placeOf(useLocation().pathname);
  const ownTitle = tab && title !== tab.label ? title : null;
  // The "i" shows when there is more to read than the one line: the small label, or a purpose cut at the edge.
  useEffect(() => {
    const el = line.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => { if (el.clientWidth) setCut(el.scrollWidth > el.clientWidth + 1); };
    const watch = new ResizeObserver(measure);
    watch.observe(el); measure();
    return () => watch.disconnect();
  }, [purpose]);
  // On a phone the line under the tabs is one whole sentence, never one cut in the middle; with a note it is only the note.
  // The rest is behind the "i".
  const narrow = useNarrow();
  const short = narrow && typeof purpose === 'string' ? purpose.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? purpose : purpose;
  const more = Boolean(eyebrow || ownTitle) || cut || short !== purpose || Boolean(narrow && note);
  if (embedded) return children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {/* Screen readers (and page checks) still meet the page's own title as a heading. */}
      {ownTitle && <h2 className="sr-only">{ownTitle}</h2>}
      <div className="min-w-0 max-w-3xl flex-1 basis-60">
        <div className={'flex min-h-11 gap-x-2 gap-y-1 ' + (narrow && note ? 'items-start [&>:first-child]:pt-2.5' : 'flex-wrap items-center')}>
          {note && <div className={narrow ? 'min-w-0' : 'max-w-full shrink-0'}>{note}</div>}
          <div className={'flex min-w-0 items-center gap-1 ' + (narrow && note ? 'shrink-0' : 'flex-1 basis-40')}>
          <p ref={line} className={'min-w-0 text-sm text-muted-foreground ' + (open || (narrow && note) ? 'hidden' : 'max-sm:line-clamp-2 max-sm:leading-snug sm:truncate')}>{short}</p>
          {more && <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls={id} aria-label={open ? 'Show less about this page' : 'More about this page'}
            className={'grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors duration-150 hover:text-[var(--pg-accent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] ' + (open ? '-ml-2 text-[var(--pg-accent)]' : '')}>
            <Info className="h-[18px] w-[18px]" aria-hidden/>
          </button>}
          </div>
        </div>
        <div id={id} hidden={!open} className="pg-in-place space-y-1 pb-1">
          {eyebrow && <p className="text-xs uppercase tracking-[.2em] text-[var(--pg-accent)]">{emoji && <span aria-hidden className="mr-1.5"><Glyph e={emoji}/></span>}{eyebrow}</p>}
          {ownTitle && <p aria-hidden className="pg-heading text-base font-semibold text-[var(--pg-text)]">{ownTitle}</p>}
          <p className="text-sm text-muted-foreground">{purpose}</p>
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Page({children, ...intro}: {children: ReactNode} & Parameters<typeof PageIntro>[0]) {
  if (useEmbedded()) return <div className="space-y-4"><PageIntro {...intro}/>{children}</div>;
  return (
    <main className="min-h-screen bg-background">
      <div className="space-y-4 px-4 pb-5 pt-2 sm:space-y-5 sm:px-6 sm:pt-3 lg:px-8">
        <PageIntro {...intro}/>
        {children}
      </div>
    </main>
  );
}

// One empty state for every page: an icon, what is missing, and what to do about it.
export function EmptyState({emoji, title, children}: {emoji: string; title: string; children?: ReactNode}) {
  return (
    <div className="rounded-3xl border border-dashed p-6 text-center">
      <p className="text-3xl text-[var(--pg-accent)]" aria-hidden><Glyph e={emoji}/></p>
      <h3 className="mt-2 font-semibold">{title}</h3>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

// The outer shell of a page that does not use <Page>: the page's own <main>, or a plain block when it sits in a panel.
export function PageShell({className = 'space-y-4 px-4 pb-5 pt-2 sm:px-6 sm:pt-3 lg:px-8', children}: {className?: string; children: ReactNode}) {
  if (useEmbedded()) return <div className="space-y-4">{children}</div>;
  return <main className="min-h-screen bg-background"><div className={className}>{children}</div></main>;
}
