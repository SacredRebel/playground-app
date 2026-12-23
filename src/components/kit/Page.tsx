import type {ReactNode} from 'react';
import {usePageTitle} from '../frame/AppFrame';
import {Glyph} from '../theme/Glyph';

// The one Playground page, inside the app frame: the page's name goes up into the title row,
// the one-line purpose and the page's own actions stay here, then its sections fill the width.
export function PageIntro({eyebrow, title, purpose, emoji, children}: {eyebrow?: string; title: ReactNode; purpose: ReactNode; emoji?: string; children?: ReactNode}) {
  usePageTitle(title);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-3xl space-y-1">
        {eyebrow && <p className="text-xs uppercase tracking-[.2em] text-[var(--pg-accent)]">{emoji && <span aria-hidden className="mr-1.5 text-[var(--pg-accent)]"><Glyph e={emoji}/></span>}{eyebrow}</p>}
        <p className="text-sm text-muted-foreground">{purpose}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Page({children, ...intro}: {children: ReactNode} & Parameters<typeof PageIntro>[0]) {
  return (
    <main className="min-h-screen bg-background">
      <div className="space-y-5 px-4 py-5 sm:px-6 lg:px-8">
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
