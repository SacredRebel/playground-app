import type {ComponentProps} from 'react';
import {Page} from '../kit/Page';

// The Me pages: the shared page; the frame's title row carries the Me tabs.
export function MePage({children,...intro}:ComponentProps<typeof Page>){
 return <Page {...intro}><div className="pg-me space-y-5">{children}</div></Page>
}
