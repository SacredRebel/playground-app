// UI-only recommendations. No writes, guessed progress, or access grants.
export type NextAction = {to:string;label:string;reason:string};
export type NextActionInput = {
 signedIn:boolean; connected:boolean; characterLoading:boolean; characterError:boolean;
 characterNamed:boolean; activeMissionCount:number|null; missionsUnavailable:boolean;
 membershipsLoading:boolean; membershipsUnavailable:boolean; membershipCount:number;
};
export function chooseNextAction(s:NextActionInput):NextAction {
 if(!s.signedIn)return {to:'/enter/lemuria',label:'Explore a world',reason:'Explore as a guest. No account or wallet required.'};
 if(!s.connected)return {to:'/explore',label:'Explore communities',reason:'Account services are unavailable; you can still browse.'};
 if(s.missionsUnavailable)return {to:'/my-missions',label:'Check your missions',reason:'Your mission status could not be confirmed.'};
 if(s.activeMissionCount!==null&&s.activeMissionCount>0)return {to:'/my-missions',label:'Continue your missions',reason:'You have missions awaiting your attention.'};
 if(s.characterError)return {to:'/avatar',label:'Check your character',reason:'Your character could not be loaded.'};
 if(s.characterLoading||s.activeMissionCount===null)return {to:'/explore',label:'Explore communities',reason:'Your personal information is still loading.'};
 if(!s.characterNamed)return {to:'/avatar',label:'Create your character',reason:'Make your experience your own when you are ready.'};
 if(s.membershipsUnavailable||s.membershipsLoading)return {to:'/explore',label:'Explore communities',reason:'Your membership status is not confirmed yet.'};
 if(s.membershipCount===0)return {to:'/explore',label:'Find a community',reason:'Discover a community that shares your interests.'};
 return {to:'/missions',label:'Find a mission',reason:'Choose a meaningful action to contribute.'};
}
