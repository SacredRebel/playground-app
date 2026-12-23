// The personal guide panel: used on /guide and inside the phone, over Home and over worlds.
// The conversation lives in memory only and is dropped when the account changes or the panel closes:
// nothing is stored on the device or sent to a provider.
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {useIdentity} from '../../contexts/IdentityContext';
import {askGuide,basisLabel,guideContext,GUIDE_MODE,isSafeAction,type Basis,type GuideAnswer,type GuideEntry} from '../../lib/playground/guide';

const ring='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]';
const tone:Record<Basis,string>={
 verified:'border-[color-mix(in_srgb,#5fbf8f_55%,transparent)] text-[color-mix(in_srgb,#5fbf8f_40%,var(--pg-text))]',
 concept:'border-[color-mix(in_srgb,var(--pg-accent)_60%,transparent)] text-[color-mix(in_srgb,var(--pg-accent)_80%,var(--pg-text))]',
 suggestion:'border-[color-mix(in_srgb,#8fb3e0_55%,transparent)] text-[color-mix(in_srgb,#8fb3e0_40%,var(--pg-text))]',
};
export function BasisBadge({basis}:{basis:Basis}){
 return <span className={'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide '+tone[basis]}>{basisLabel[basis]}</span>;
}

function Entry({e,inWorld}:{e:GuideEntry;inWorld:boolean}){
 return <article className="space-y-2 rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] p-4">
  <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold" style={{fontFamily:'var(--pg-heading-font)'}}>{e.title}</h3><BasisBadge basis={e.basis}/></div>
  <p className="text-sm leading-relaxed">{e.body}</p>
  <p className="text-xs text-muted-foreground">Source: {e.source}</p>
  <div className="flex flex-wrap gap-2">{e.actions.filter(a=>isSafeAction(a.to)).map(a=><Link key={a.to} to={a.to} target={inWorld?'_blank':undefined} rel={inWorld?'noopener noreferrer':undefined} className={'inline-flex min-h-11 items-center rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-4 text-sm hover:bg-[color-mix(in_srgb,var(--pg-accent)_14%,transparent)] '+ring}>{a.label}{inWorld?' ↗':''}</Link>)}</div>
 </article>;
}

type Turn={id:number;question:string;answer:GuideAnswer};

function Conversation({compact,inWorld}:{compact:boolean;inWorld:boolean}){
 const {pathname}=useLocation();
 const context=guideContext(pathname);
 const [turns,setTurns]=useState<Turn[]>([]),[text,setText]=useState('');
 const next=useRef(0),end=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(turns.length)end.current?.scrollIntoView({block:'nearest'})},[turns]);
 const ask=(question:string)=>{
  const q=question.trim();if(!q)return;
  setTurns(t=>[...t.slice(-9),{id:++next.current,question:q,answer:askGuide(q,pathname)}]);setText('');
 };
 const submit=(e:FormEvent)=>{e.preventDefault();ask(text)};
 const mode=<p className="rounded-2xl bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)] px-4 py-2 text-xs text-muted-foreground"><strong className="font-medium text-foreground">{GUIDE_MODE.label}.</strong> {GUIDE_MODE.detail}</p>;
 const here=!turns.length&&<div className="space-y-3"><h3 className="text-sm font-medium text-muted-foreground">Here, on this page</h3><div className={compact?'space-y-3':'grid gap-3 lg:grid-cols-2'}>{context.entries.slice(0,compact?1:2).map(e=><Entry key={e.id} e={e} inWorld={inWorld}/>)}</div></div>;
 const answers=<><ol className="space-y-4" aria-live="polite">{turns.map(t=><li key={t.id} className="space-y-2">
   <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)] px-4 py-2 text-sm"><span className="sr-only">You asked: </span>{t.question}</p>
   {t.answer.kind==='boundary'&&<p role="note" className="rounded-2xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)] px-4 py-2 text-sm">{t.answer.reason}</p>}
   {t.answer.kind==='unknown'&&<p className="text-sm text-muted-foreground">I do not have approved information that answers this. Here is what I can help with on this page — or try one of the suggestions below.</p>}
   {t.answer.entries.map(e=><Entry key={e.id} e={e} inWorld={inWorld}/>)}
  </li>)}</ol>
  <div ref={end}/></>;
 const starters=<div className="flex flex-wrap gap-2" aria-label="Suggested questions">{context.questions.map(q=><button key={q} type="button" onClick={()=>ask(q)} className={'min-h-11 rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] px-3 text-left text-sm hover:bg-[color-mix(in_srgb,var(--pg-accent)_12%,transparent)] '+ring}>{q}</button>)}</div>;
 const askBox=<form onSubmit={submit} className="flex max-w-3xl gap-2">
   <label className="sr-only" htmlFor="guide-question">Ask the guide</label>
   <input id="guide-question" value={text} maxLength={500} onChange={e=>setText(e.target.value)} placeholder="Ask about Playground, worlds or a pathway" autoComplete="off" className={'min-h-11 min-w-0 flex-1 rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-transparent px-4 text-sm '+ring}/>
   <button type="submit" disabled={!text.trim()} className={'min-h-11 rounded-full bg-[var(--pg-fill)] px-5 text-sm font-medium text-[var(--pg-on-accent)] disabled:opacity-50 '+ring}>Ask</button>
  </form>;
 // On the page, asking comes first; in the phone the box stays under the conversation, like a chat.
 return <section aria-label="Personal guide" className="space-y-4">
  {compact?<>{mode}{here}{answers}{starters}{askBox}</>:<>{askBox}{starters}{mode}{answers}{here}</>}
  {turns.length>0&&<button type="button" onClick={()=>setTurns([])} className={'min-h-11 text-sm underline '+ring}>Clear this conversation</button>}
 </section>;
}

// Keyed by account, so a sign-in, sign-out or account switch starts a fresh, empty conversation.
export function PersonalGuide({compact=false,inWorld=false}:{compact?:boolean;inWorld?:boolean}){
 const {session}=useIdentity();
 return <Conversation key={session?.user.id??'guest'} compact={compact} inWorld={inWorld}/>;
}
