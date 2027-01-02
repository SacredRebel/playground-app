import type {ReactNode} from 'react';
import {useNarrow} from '../../hooks/useNarrow';
import {Fold} from './Section';

// A long part of a page: on a phone it waits behind one line and opens in place; from a tablet up it stands open, as before.
export function PhoneFold({emoji, title, summary, open, children}: {emoji?: string; title: string; summary?: ReactNode; open?: boolean; children: ReactNode}) {
  return useNarrow() ? <Fold emoji={emoji} title={title} summary={summary} open={open}>{children}</Fold> : <>{children}</>;
}
