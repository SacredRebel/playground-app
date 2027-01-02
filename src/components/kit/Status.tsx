import type {ReactNode} from 'react';
import {TriangleAlert} from 'lucide-react';
import {Button} from '../ui/button';
import {Skeleton} from '../ui/skeleton';
import {Link} from 'react-router-dom';
import {Note} from './Chip';

// The house's moments of waiting, failing and pretending, one look each (STANDARD.md §4).
// Empty lists use EmptyState from ./Page.

// The seed of life: the house ornament, also drawn by the start-up splash in index.html.
export function SeedOfLife({className = 'h-16 w-16'}: {className?: string}) {
  const petals = [0, 60, 120, 180, 240, 300].map(a => [60 + 20 * Math.cos(a * Math.PI / 180), 60 + 20 * Math.sin(a * Math.PI / 180)]);
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.2" className={className} aria-hidden>
      <circle cx="60" cy="60" r="20"/>
      {petals.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="20"/>)}
      <circle cx="60" cy="60" r="40" opacity=".5"/>
    </svg>
  );
}

// While a page's content loads: soft placeholder cards the size of the cards that are coming.
export function LoadingCards({count = 3, label = 'Loading…'}: {count?: number; label?: string}) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      <Skeleton className="h-4 w-2/3 max-w-sm rounded-full"/>
      {Array.from({length: count}, (_, i) => <Skeleton key={i} className={'w-full rounded-3xl ' + (i === 0 ? 'h-32' : 'h-24')}/>)}
    </div>
  );
}

// Full-screen 3D (globe, My space, worlds, maps) while it opens. Always worded "Opening <thing>…".
export function SceneLoader({what, inline}: {what: string; inline?: boolean}) {
  return (
    <div role="status" className={(inline ? 'absolute' : 'fixed z-40') + ' inset-0 grid place-items-center bg-[var(--pg-bg)] text-[var(--pg-accent)]'}>
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <SeedOfLife className="h-20 w-20 animate-pulse"/>
        <p className="pg-heading text-lg text-[var(--pg-text)]">Opening {what}…</p>
      </div>
    </div>
  );
}

// Something on the page failed: what did not work, what still works, and a way to try again.
// Never pass a raw server message as `title`; log it to the console instead.
export function ErrorNote({title, children, onRetry}: {title: string; children?: ReactNode; onRetry?: () => void}) {
  return (
    <div role="alert" className="space-y-3 rounded-3xl border border-destructive/60 bg-card p-5">
      <div>
        <p className="font-semibold"><TriangleAlert aria-hidden className="mr-2 inline h-[1.1em] w-[1.1em] align-[-.15em] text-destructive"/>{title}</p>
        {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
      </div>
      {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

// Something is shown as a preview because the real service is not connected yet: the preview chip, its words one tap off.
export function PreviewNote({what, children}: {what: string; children?: ReactNode}) {
  return (
    <div className="flex flex-wrap items-start gap-2 text-sm">
      <Note kind="preview">Preview — {what} is not connected yet.</Note>
      {children}
    </div>
  );
}

// Signed out on a page that is yours once you sign in: what the page will hold, and one way in.
export function SignedOut({what, children}: {what: string; children?: ReactNode}) {
  return (
    <div className="space-y-3 rounded-3xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] p-5 text-center">
      <SeedOfLife className="mx-auto h-12 w-12 text-[var(--pg-accent)]"/>
      <p className="font-semibold">Sign in to see {what}</p>
      {children && <div className="text-sm text-muted-foreground">{children}</div>}
      <Button asChild className="min-h-11"><Link to="/account">Sign in</Link></Button>
    </div>
  );
}
