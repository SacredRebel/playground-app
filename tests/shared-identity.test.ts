import {describe,it,expect} from 'vitest';
import {makeIdentityLinker,sameVerifiedSession} from '../scripts/lib/shared-identity.mjs';
// Test-only in-memory atomic semantics, NOT a production persistence implementation.
type Verified={subject:string;sessionDigest:string};
type Binding={game:Verified;lemuria:Verified};
type Challenge={nonceDigest:string;binding:Binding;issuedAt:number;expiresAt:number};
type Consume={nonceDigest:string;binding:Binding;now:number;consentVersion:string};
function fixture(){
 let now=1700000000000;
 const challenges=new Map<string,Challenge>(),links=new Map<string,string>(),revoked=new Set<string>();
 const verifySession=async(issuer:string,handle:string)=>{const [sub,sid]=handle.split(':');return {issuer,subject:sub,sessionId:sid,active:!revoked.has(sid),anonymous:false,verifiedAt:now,expiresAt:now+60000}};
 const store={
  async createChallenge(c:Challenge){challenges.set(c.nonceDigest,c)},
  async consumeAndLink(x:Consume){const c=challenges.get(x.nonceDigest);if(!c||c.expiresAt<=x.now||!sameVerifiedSession(c.binding.game,x.binding.game)||!sameVerifiedSession(c.binding.lemuria,x.binding.lemuria))return false;const g=x.binding.game.subject,l=x.binding.lemuria.subject;if(links.has(g)||Array.from(links.values()).includes(l))return false;challenges.delete(x.nonceDigest);links.set(g,l);return true},
  async unlink(x:{binding:Binding;now:number}){const g=x.binding.game.subject,l=x.binding.lemuria.subject;if(links.get(g)!==l)return false;links.delete(g);return true}
 };
 const api=makeIdentityLinker({verifySession,store,clock:()=>now});
 return {api,challenges,links,revoked,advance:(ms:number)=>{now+=ms}};
}
const sessions={gameSession:'g1:gs1',lemuriaSession:'l1:ls1'},consent={consent:true,consentVersion:'shared-identity-v1'};
describe('shared identity server-only contract (synthetic issuers)',()=>{
 it('links only with explicit consent, stores digest rather than raw nonce and denies replay',async()=>{const f=fixture(),c=await f.api.prepare(sessions);expect(f.challenges.has(c.nonce)).toBe(false);await expect(f.api.confirm({...sessions,...c,...consent,consent:false})).rejects.toThrow();await expect(f.api.confirm({...sessions,...c,...consent})).resolves.toEqual({linked:true});await expect(f.api.confirm({...sessions,...c,...consent})).rejects.toThrow();expect(f.links.get('g1')).toBe('l1')});
 it('denies wrong account, wrong session, revoked session and expired nonce',async()=>{const f=fixture(),c=await f.api.prepare(sessions);for(const s of [{...sessions,lemuriaSession:'l2:ls1'},{...sessions,gameSession:'g1:gs2'}])await expect(f.api.confirm({...s,...c,...consent})).rejects.toThrow();f.revoked.add('ls1');await expect(f.api.confirm({...sessions,...c,...consent})).rejects.toThrow();f.revoked.clear();f.advance(120001);await expect(f.api.confirm({...sessions,...c,...consent})).rejects.toThrow();expect(f.links.size).toBe(0)});
 it('concurrent confirmation produces one link and one-to-one mapping cannot be overwritten',async()=>{const f=fixture(),c=await f.api.prepare(sessions),results=await Promise.allSettled([f.api.confirm({...sessions,...c,...consent}),f.api.confirm({...sessions,...c,...consent})]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);const other={...sessions,gameSession:'g2:gs2'},d=await f.api.prepare(other);await expect(f.api.confirm({...other,...d,...consent})).rejects.toThrow();expect(f.links.size).toBe(1)});
 it('requires both verified subjects and explicit confirmation for unlink',async()=>{const f=fixture(),c=await f.api.prepare(sessions);await f.api.confirm({...sessions,...c,...consent});await expect(f.api.unlink({...sessions,confirm:false})).rejects.toThrow();await expect(f.api.unlink({...sessions,lemuriaSession:'l2:ls2',confirm:true})).rejects.toThrow();await expect(f.api.unlink({...sessions,confirm:true})).resolves.toEqual({linked:false});expect(f.links.size).toBe(0)});
 it('rejects anonymous, stale and wrong-issuer proof',async()=>{for(const changes of [{anonymous:true},{verifiedAt:0},{issuer:'wrong'}]){const f=fixture();const api=makeIdentityLinker({verifySession:async(issuer:string)=>({issuer,subject:'x',sessionId:'s',active:true,anonymous:false,verifiedAt:1700000000000,expiresAt:1700000001000,...changes}),store:{createChallenge:async()=>{},consumeAndLink:async()=>true,unlink:async()=>true},clock:()=>1700000000000});await expect(api.prepare(sessions)).rejects.toThrow()}});
});
