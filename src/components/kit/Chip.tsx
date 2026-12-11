import type {ReactNode} from 'react';

// Small honest labels. One look everywhere; the word says what the thing really is.
const LABEL = {preview: 'Preview', demo: 'Demo data', concept: 'Concept', proposal: 'Proposal', listed: 'Listed · not verified', verified: 'Verified', soon: 'Coming soon'} as const;
export type ChipKind = keyof typeof LABEL;

// A community's stage as a chip: a place listed from a public map stays "listed" until the backend verifies it.
export const stageKind = (n: {status: string; listed?: boolean}): ChipKind =>
  n.status === 'verified' ? 'verified' : n.listed ? 'listed' : n.status === 'proposal' ? 'proposal' : n.status === 'demo' ? 'demo' : 'concept';

export function Chip({kind, children}: {kind: ChipKind; children?: ReactNode}) {
  const dashed = kind === 'preview' || kind === 'demo' || kind === 'listed';
  const look = kind === 'verified' ? 'border-primary bg-primary text-primary-foreground' : dashed ? 'border-dashed border-primary/70 text-primary' : kind === 'soon' ? 'text-muted-foreground' : 'pg-hairline text-primary';
  return <span className={'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ' + look}>{children ?? LABEL[kind]}</span>;
}
