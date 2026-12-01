//! Pure domain validation candidate for the future quests integrity zome.
//! Not a Holochain zome; cannot prove distributed uniqueness or authorization.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State { Accepted, Submitted, NeedsChanges, Verified, Rejected, Appealed }
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action { Submit, RequestChanges, Verify, Reject, Appeal }
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Role { Participant, AssignedSteward, IndependentAppealSteward }
#[derive(Debug, PartialEq, Eq)]
pub enum Error { StaleRevision, Forbidden, InvalidTransition, RevisionOverflow }
pub fn transition(state:State, revision:u32, expected:u32, action:Action, role:Role, is_owner:bool)->Result<(State,u32),Error>{
 if revision!=expected{return Err(Error::StaleRevision)}
 if matches!(action,Action::Submit|Action::Appeal) {
  if role!=Role::Participant || !is_owner{return Err(Error::Forbidden)}
 }else if is_owner || (state==State::Appealed && role!=Role::IndependentAppealSteward) || (state!=State::Appealed && role!=Role::AssignedSteward){return Err(Error::Forbidden)}
 let next=match (state,action){
  (State::Accepted|State::NeedsChanges,Action::Submit)=>State::Submitted,
  (State::Submitted|State::Appealed,Action::Verify)=>State::Verified,
  (State::Submitted|State::Appealed,Action::RequestChanges)=>State::NeedsChanges,
  (State::Submitted|State::Appealed,Action::Reject)=>State::Rejected,
  (State::Rejected,Action::Appeal)=>State::Appealed,
  _=>return Err(Error::InvalidTransition)
 };
 Ok((next,revision.checked_add(1).ok_or(Error::RevisionOverflow)?))
}
#[cfg(test)] mod tests { use super::*;
 #[test] fn lifecycle(){let (s,r)=transition(State::Accepted,0,0,Action::Submit,Role::Participant,true).unwrap();let(s,r)=transition(s,r,r,Action::Reject,Role::AssignedSteward,false).unwrap();let(s,r)=transition(s,r,r,Action::Appeal,Role::Participant,true).unwrap();assert_eq!(transition(s,r,r,Action::Verify,Role::IndependentAppealSteward,false),Ok((State::Verified,4)))}
 #[test] fn guards(){assert_eq!(transition(State::Submitted,1,0,Action::Verify,Role::AssignedSteward,false),Err(Error::StaleRevision));assert_eq!(transition(State::Submitted,1,1,Action::Verify,Role::AssignedSteward,true),Err(Error::Forbidden));assert_eq!(transition(State::Appealed,2,2,Action::Verify,Role::AssignedSteward,false),Err(Error::Forbidden));assert_eq!(transition(State::Verified,2,2,Action::Verify,Role::AssignedSteward,false),Err(Error::InvalidTransition))}
}
