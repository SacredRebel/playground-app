import type {ReactNode} from 'react';

// Rule 2: looking is open to everyone (the globe, zooming in, what is there, the vision);
// taking part (missions, roles, a community dashboard, walking the map for missions) is for members after onboarding.
// shortcut: the lock is OFF during raw development so every page stays open for review; Paul says when it switches on (set MEMBERS_LOCK to true).
export const MEMBERS_LOCK = false;

export function MembersGate({member, joinPrompt, children}: {member: boolean; joinPrompt: ReactNode; children: ReactNode}) {
  return <>{!MEMBERS_LOCK || member ? children : joinPrompt}</>;
}
