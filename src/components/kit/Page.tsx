import type {ReactNode} from 'react';
import {PageHeader} from '../PageHeader';
import {Glyph} from '../theme/Glyph';

// The one Playground page: the night-gold shell (colours from the person's theme), the top bar,
// one heading pattern (eyebrow, h1, one-line purpose) and the page's own sections below.
const WIDTH = {md: 'max-w-3xl', lg: 'max-w-5xl', xl: 'max-w-6xl', full: 'max-w-7xl'} as const;

export function PageIntro({eyebrow, title, purpose, emoji, children}: {eyebrow: string; title: ReactNode; purpose: ReactNode; emoji?: string; children?: ReactNode}) {
  return (
    <header className="relative overflow-hidden rounded-[2rem] bg-card p-6 sm:p-9">
      <p className="text-xs uppercase tracking-[.2em] text-primary/80">{emoji && <span aria-hidden className="mr-1.5"><Glyph e={emoji}/></span>}{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{purpose}</p>
      {children && <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Page({width = 'xl', children, ...intro}: {width?: keyof typeof WIDTH; children: ReactNode} & Parameters<typeof PageIntro>[0]) {
  return (
    <main className="min-h-screen bg-background">
      <PageHeader/>
      <div className={'mx-auto space-y-5 px-4 pb-10 pt-24 ' + WIDTH[width]}>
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
