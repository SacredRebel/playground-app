import type {ReactNode} from 'react';
import {Fold} from './Section';

// A calm closed fold for content from earlier versions of Playground. Nothing is deleted: it moves in here.
export function EarlierIdeas({children}: {children: ReactNode}) {
  return <Fold emoji="📚" title="Earlier ideas · archive" summary="Kept from earlier versions of Playground. Paul decides what stays.">{children}</Fold>;
}
