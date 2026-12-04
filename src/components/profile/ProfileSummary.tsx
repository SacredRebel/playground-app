import {Link} from 'react-router-dom';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {useVerifiedProgress} from '../../hooks/useVerifiedProgress';
import {useMyCommunities} from '../../hooks/useCommunityParticipation';
import {useHumanAvatar} from '../../contexts/HumanAvatarContext';
import {FINANCE_PAGES} from '../../lib/flags';

export function Figure({skin,hair,outfit}:{skin:string;hair:string;outfit:string}){return <svg viewBox="0 0 60 80" className="h-24 w-20 shrink-0 drop-shadow-[0_0_12px_rgba(216,179,106,.35)]" aria-hidden><circle cx="30" cy="40" r="29" fill="none" stroke="#D8B36A" strokeWidth="1"/><path d="M14 74c2-18 8-24 16-24s14 6 16 24z" fill={outfit}/><circle cx="30" cy="30" r="10" fill={skin}/><path d="M20 29a10 10 0 0120 0c-3-4-17-4-20 0z" fill={hair}/></svg>}

// Read-only: avatar, communities, XP and assets. Anything not backed by the account is labelled.
export function ProfileSummary(){
 const {value,connected,signedIn}=useHigherSelf();const {model}=useHumanAvatar();
 const {data:progress}=useVerifiedProgress();const memberships=useMyCommunities();
 const live=connected&&signedIn;
 const tile='rounded-xl border border-[#EACC88]/20 bg-white/[.04] p-3';
 return <section className="relative space-y-4 overflow-hidden rounded-3xl border border-[#EACC88]/35 bg-[radial-gradient(ellipse_at_20%_0%,#2a3658,#121a30_60%,#0a0f1d)] p-5 text-[#F7E7C1] shadow-[0_20px_60px_-25px_rgba(10,15,29,.9)]" aria-labelledby="profile-summary">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="profile-summary" className="text-[11px] uppercase tracking-[.25em] text-[#EACC88]">Profile &amp; wallet</h2>{!live&&<span className="rounded-full border border-[#EACC88]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#EACC88]">Demo · not account data</span>}</div>
  <div className="flex items-center gap-4"><Figure skin={value.skin} hair={value.hair} outfit={value.outfit}/><div className="min-w-0"><p className="text-xl font-semibold">{value.name||'Unnamed traveller'}</p><p className="text-xs text-[#F7E7C1]/70">{model?model.name+' · this tab only':'Built-in character'}{live?'':' · saved on this device'}</p><Link className="text-xs text-[#EACC88] underline" to="/avatar">Change in Avatar System</Link></div></div>
  <dl className="grid gap-2 sm:grid-cols-3">
   {/* A count only: the membership list further down the page names them (no duplicate text). */}<div className={tile}><dt className="text-[10px] uppercase tracking-wider text-[#EACC88]/80">Communities</dt><dd className="mt-1 text-sm">{live?(memberships.loading?'Loading…':memberships.error?'Unavailable':memberships.data.length?`${memberships.data.length} ${memberships.data.length===1?'community':'communities'} · listed below`:'None yet'):'None · sign in to join a verified community'}</dd></div>
   <div className={tile}><dt className="text-[10px] uppercase tracking-wider text-[#EACC88]/80">Verified XP</dt><dd className="mt-1 text-sm">{progress?progress.verifiedXp+' · '+progress.rank:live?'Not available yet':'0 · no verified contributions'}</dd></div>
   <div className={tile}><dt className="text-[10px] uppercase tracking-wider text-[#EACC88]/80">Assets</dt><dd className="mt-1 text-sm">{FINANCE_PAGES?<Link className="text-[#EACC88] underline" to="/wallet">Devnet wallet · test assets only</Link>:'None · wallet is off on this site'}</dd></div>
  </dl>
  <p className="text-xs text-[#F7E7C1]/60">Read-only. No tokens, money or transfers happen here.</p>
 </section>
}
