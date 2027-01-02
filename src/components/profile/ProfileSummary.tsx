import {Link} from 'react-router-dom';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {useVerifiedProgress} from '../../hooks/useVerifiedProgress';
import {useMyCommunities} from '../../hooks/useCommunityParticipation';
import {useHumanAvatar} from '../../contexts/HumanAvatarContext';
import {FINANCE_PAGES} from '../../lib/flags';
import {stockAvatars} from '../../character/stock-avatars';

export function Figure({skin,hair,outfit}:{skin:string;hair:string;outfit:string}){return <svg viewBox="0 0 60 80" className="h-24 w-20 shrink-0 drop-shadow-[0_0_12px_color-mix(in_srgb,var(--pg-accent)_35%,transparent)]" aria-hidden><circle cx="30" cy="40" r="29" fill="none" style={{stroke:'var(--pg-accent)'}} strokeWidth="1"/><path d="M14 74c2-18 8-24 16-24s14 6 16 24z" fill={outfit}/><circle cx="30" cy="30" r="10" fill={skin}/><path d="M20 29a10 10 0 0120 0c-3-4-17-4-20 0z" fill={hair}/></svg>}

// Read-only: avatar, communities, XP and assets. Anything not backed by the account is labelled.
export function ProfileSummary(){
 const {value,connected,signedIn}=useHigherSelf();const {model,body}=useHumanAvatar();
 const stock=stockAvatars.find(a=>a.id===(model?model.stockId:body));
 const {data:progress}=useVerifiedProgress();const memberships=useMyCommunities();
 const live=connected&&signedIn;
 const tile='rounded-xl border border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] p-3';
 return <section className="relative space-y-4 overflow-hidden rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[radial-gradient(ellipse_at_20%_0%,var(--pg-glow),var(--pg-card)_60%,var(--pg-bg))] p-5 text-[var(--pg-text)] shadow-[0_20px_60px_-25px_color-mix(in_srgb,var(--pg-bg)_90%,transparent)]" aria-labelledby="profile-summary">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="profile-summary" className="text-[11px] uppercase tracking-[.25em] text-[var(--pg-accent)]">Profile &amp; wallet</h2>{!live&&<span className="rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--pg-accent)]">Demo · not account data</span>}</div>
  <div className="flex items-center gap-4"><Figure skin={value.skin} hair={value.hair} outfit={value.outfit}/><div className="min-w-0"><p className="text-xl font-semibold">{value.name||'Unnamed traveller'}</p><p className="text-xs text-[color-mix(in_srgb,var(--pg-text)_70%,transparent)]">{stock?stock.label:model?model.name+' · this tab only':body==='figure'?'Simple figure':'No character chosen yet'}{live?'':' · saved on this device'}</p><Link className="inline-flex min-h-11 items-center text-xs text-[var(--pg-accent)] underline" to="/avatar">Change in Avatar System</Link></div></div>
  <dl className="grid gap-2 sm:grid-cols-3">
   <div className={tile}><dt className="text-[11px] uppercase tracking-wider text-[var(--pg-accent)]">Communities</dt><dd className="mt-1 text-sm">{live||memberships.data.length?(memberships.loading?'Loading…':memberships.data.length?`${memberships.data.map(m=>m.name).join(', ')}${memberships.data.some(m=>m.device)?' · this device only':''}${live?' · listed below':''}`:memberships.error?'Unavailable':'None yet'):'None · sign in to join a verified community'}</dd></div>
   <div className={tile}><dt className="text-[11px] uppercase tracking-wider text-[var(--pg-accent)]">Verified XP</dt><dd className="mt-1 text-sm">{progress?progress.verifiedXp+' · '+progress.rank:live?'Not available yet':'0 · no verified contributions'}</dd></div>
   <div className={tile}><dt className="text-[11px] uppercase tracking-wider text-[var(--pg-accent)]">Assets</dt><dd className="mt-1 text-sm">{FINANCE_PAGES?<Link className="inline-flex min-h-11 items-center text-[var(--pg-accent)] underline" to="/wallet">Devnet wallet · test assets only</Link>:'None · wallet is off on this site'}</dd></div>
  </dl>
  <p className="text-xs text-[color-mix(in_srgb,var(--pg-text)_60%,transparent)]">Read-only. No tokens, money or transfers happen here.</p>
 </section>
}
