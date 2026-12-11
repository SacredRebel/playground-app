import type {ReactNode} from 'react';

// Small honest labels. One look everywhere; the word says what the thing really is.
const LABEL = {preview: 'Preview', demo: 'Demo data', concept: 'Concept', proposal: 'Proposal', soon: 'Coming soon'} as const;
export type ChipKind = keyof typeof LABEL;

export function Chip({kind, children}: {kind: ChipKind; children?: ReactNode}) {
  const dashed = kind === 'preview' || kind === 'demo';
  return (
    <span className={'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs ' + (dashed ? 'border-dashed border-primary/70 text-primary' : kind === 'soon' ? 'text-muted-foreground' : 'pg-hairline text-primary')}>
      {children ?? LABEL[kind]}
    </span>
  );
}
