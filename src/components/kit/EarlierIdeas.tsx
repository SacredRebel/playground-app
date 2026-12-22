import type {ReactNode} from 'react';

// A calm closed fold for content from earlier versions of Playground. Nothing is deleted: it moves in here.
export function EarlierIdeas({children}: {children: ReactNode}) {
  return (
    <details className="group min-w-0 rounded-3xl border border-dashed bg-card/60">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-3 outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-semibold">Earlier ideas · archive</span>
          <span className="block text-sm text-muted-foreground">Kept from earlier versions of Playground. Paul decides what stays.</span>
        </span>
        <span aria-hidden className="text-lg text-muted-foreground transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="min-w-0 space-y-4 px-5 pb-5">{children}</div>
    </details>
  );
}
