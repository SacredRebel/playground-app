import {useEffect,useState} from 'react';
import {backend} from '../../lib/playground/client';
import {callSocialRpc} from '../../lib/playground/social-rpc';
import type {SocialSession} from '../../lib/playground/social-session';
import {parseCommunityEvents,type CommunityEvent} from '../../lib/playground/community-events-read';
import {Button} from '../ui/button';

type ReadState = {kind:'loading'} | {kind:'unavailable'} | {kind:'ready';events:CommunityEvent[]};
const formatNames = {online:'Online',in_world:'In world',in_person:'In person'} as const;
const dateFormat = new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});

export function CommunityEvents({nodeId,owner}:{nodeId:string;owner:SocialSession|null}) {
  const [state,setState]=useState<ReadState>({kind:'loading'});
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    let current:AbortController|null=null;
    if(!backend){setState({kind:'unavailable'});return;}
    async function load(){
      if(!active||current||!navigator.onLine)return;
      const controller=new AbortController();
      current=controller;
      const deadline=window.setTimeout(()=>controller.abort(),8000);
      try {
        const result=await callSocialRpc(owner,'community_events',{p_node:nodeId},controller.signal);
        if(controller.signal.aborted)throw Error('Event read unavailable');
        const events=parseCommunityEvents(result);
        if(active&&current===controller)setState({kind:'ready',events});
      } catch {if(active&&current===controller)setState({kind:'unavailable'});}
      finally {window.clearTimeout(deadline);if(current===controller)current=null;}
    }
    function offline(){current?.abort();current=null;setState({kind:'unavailable'});}
    function online(){void load();}
    setState({kind:navigator.onLine?'loading':'unavailable'});
    void load();
    const timer=window.setInterval(()=>void load(),15000);
    window.addEventListener('offline',offline);
    window.addEventListener('online',online);
    return()=>{active=false;current?.abort();window.clearInterval(timer);window.removeEventListener('offline',offline);window.removeEventListener('online',online);};
  },[nodeId,revision,owner]);
  return <section aria-label="Community events" className="space-y-2 border-t pt-3">
    <h3 className="font-semibold">Community events</h3>
    {state.kind==='loading'?<p role="status" className="text-sm">Checking published events…</p>:state.kind==='unavailable'?<p role="status" className="text-sm">Event discovery is unavailable. Try again later.</p>:state.events.length===0?<p role="status" className="text-sm text-muted-foreground">No published events available to you.</p>:<ul className="space-y-2">{state.events.map(event=><li key={event.id} className="rounded-lg border p-3 space-y-1"><h4 className="font-medium break-words">{event.title}</h4><p className="text-xs text-muted-foreground">{formatNames[event.format]} · {event.locationLabel}</p><p className="text-sm"><time dateTime={event.startsAt}>{dateFormat.format(new Date(event.startsAt))}</time> – <time dateTime={event.endsAt}>{dateFormat.format(new Date(event.endsAt))}</time> (your local time)</p>{event.summary&&<p className="text-sm whitespace-pre-wrap break-words">{event.summary}</p>}</li>)}</ul>}
    <Button size="sm" variant="outline" disabled={state.kind==='loading'} onClick={()=>{setState({kind:'loading'});setRevision(v=>v+1);}}>Refresh events</Button>
    <p className="text-xs text-muted-foreground">Published schedule only. No attendance, RSVP or land-access authorization is implied.</p>
  </section>;
}
