import type {ComponentProps} from 'react';
import {Link} from 'react-router-dom';
import {Page} from '../kit/Page';

// The Me pages: the shared page; the frame's title row carries the Me tabs (Character, Higher Self, Evolution, Profile & ID).
const more='inline-flex min-h-11 items-center hover:underline';
export function MePage({children,...intro}:ComponentProps<typeof Page>){
 return <Page {...intro}>
  <div className="pg-me space-y-5">{children}</div>
  <p className="flex flex-wrap gap-x-5 text-xs text-muted-foreground [.pg-panel_&]:hidden"><Link className={more} to="/my-missions">My missions</Link><Link className={more} to="/connect">Connect</Link></p>
 </Page>
}
