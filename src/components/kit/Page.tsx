import type {ReactNode} from 'react';
import {usePageTitle} from '../frame/AppFrame';
import {Glyph} from '../theme/Glyph';

// The one Playground page, inside the app frame: the page's name goes up into the title row,
// the one-line purpose and the page's own actions stay here, then its sections fill the width.
export function PageIntro({title, purpose, children}: {eyebrow?: string; title: ReactNode; purpose: ReactNode; emoji?: string; children?: ReactNode}) {
  usePageTitle(title);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="max-w-3xl text-sm text-muted-foreground">{purpose}</p>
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

// One empty state for every page: an emoji, what is missing, and what to do about it.
export function EmptyState({emoji, title, children}: {emoji: string; title: string; children?: ReactNode}) {
  return (
    <div className="rounded-3xl border border-dashed p-6 text-center">
      <p className="text-3xl" aria-hidden><Glyph e={emoji}/></p>
      <h3 className="mt-2 font-semibold">{title}</h3>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
