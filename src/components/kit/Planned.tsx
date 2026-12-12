import type {ReactNode} from 'react';
// A feature that is on the page but not working yet: its name and a "Planned" tag, never a dead button.
export function Planned({children, reason, className = ''}: {children: ReactNode; reason?: string; className?: string}) {
  return <span title={reason} className={'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-4 py-1.5 text-sm text-muted-foreground ' + className}>
    <span>{children}</span><span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide">Planned</span>
  </span>;
}
