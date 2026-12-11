import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {useIdentity} from '../../contexts/IdentityContext';
import {isStaff} from '../../lib/playground/navigation';
import {LoadingCards} from '../kit/Status';

// Steward pages: only a steward or an admin sees them. Everyone else gets an honest card.
// The role comes from the backend; preview mode has no role, so preview shows the card too.
export function StaffOnly({children}:{children:ReactNode}){
 const {role,loading,session}=useIdentity();
 if(loading)return <div className="px-4 py-5 sm:px-6 lg:px-8"><LoadingCards/></div>;
 if(isStaff(role))return <>{children}</>;
 return (
  <main className="px-4 py-5 sm:px-6 lg:px-8">
   <section className="max-w-xl space-y-3 rounded-3xl border bg-card p-6" data-staff-only>
    <h2 className="text-xl font-semibold">Staff only</h2>
    <p className="text-muted-foreground">This page is for Playground stewards. {session?'Your account does not have the steward role.':'Sign in with a steward account to open it.'}</p>
    <div className="flex flex-wrap gap-3 text-sm">
     {!session&&<Link className="inline-flex min-h-11 items-center underline" to="/account">Sign in</Link>}
     <Link className="inline-flex min-h-11 items-center underline" to="/missions">Missions</Link>
     <Link className="inline-flex min-h-11 items-center underline" to="/">World</Link>
    </div>
   </section>
  </main>
 );
}
