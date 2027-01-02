import {useId, useState, type ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';

// Small honest labels. One look everywhere; the word says what the thing really is.
const LABEL = {preview: 'Preview', demo: 'Demo data', concept: 'Concept', proposal: 'Proposal', listed: 'Listed · not verified', verified: 'Verified', soon: 'Coming soon', test: 'Test network only', draft: 'Draft'} as const;
export type ChipKind = keyof typeof LABEL;

// A community's stage as a chip: a place listed from a public map stays "listed" until the backend verifies it.
export const stageKind = (n: {status: string; listed?: boolean}): ChipKind =>
  n.status === 'verified' ? 'verified' : n.listed ? 'listed' : n.status === 'proposal' ? 'proposal' : n.status === 'demo' ? 'demo' : 'concept';

const look = (kind: ChipKind) => {
  const dashed = kind === 'preview' || kind === 'demo' || kind === 'listed' || kind === 'test' || kind === 'draft';
  return kind === 'verified' ? 'border-primary bg-primary text-primary-foreground' : dashed ? 'border-dashed border-primary/70 text-primary' : kind === 'soon' ? 'text-muted-foreground' : 'pg-hairline text-primary';
};

export function Chip({kind, children}: {kind: ChipKind; children?: ReactNode}) {
  return <span className={'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ' + look(kind)}>{children ?? LABEL[kind]}</span>;
}

// The one look for a page's honest notes ("Test network only", "Demo preview", "Concept"): a small chip that
// opens its full text in place, right under it. The note is never hidden away: the chip always shows, the words are one tap off.
export function Note({kind, label, children, className = ''}: {kind: ChipKind; label?: ReactNode; children: ReactNode; className?: string}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className={'inline-block max-w-full align-middle ' + className}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}
        className={'relative inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs outline-none transition-colors duration-150 after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[""] hover:bg-[color-mix(in_srgb,var(--pg-accent)_10%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] ' + look(kind)}>
        <span className="truncate">{label ?? LABEL[kind]}</span><ChevronDown aria-hidden className={'h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none ' + (open ? 'rotate-180' : '')}/>
      </button>
      <span id={id} role="note" hidden={!open} className={(open ? 'block' : 'hidden') + ' pg-in-place mt-2 max-w-prose rounded-2xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-3 py-2 text-sm text-[var(--pg-text)]'}>{children}</span>
    </span>
  );
}
