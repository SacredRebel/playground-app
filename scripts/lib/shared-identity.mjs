// Server-only contract candidate. No HTTP endpoint, browser import, production issuer or storage.
import {randomBytes,createHash} from 'node:crypto';
const TTL=120000,FRESH=300000;
const digest=value=>createHash('sha256').update(value,'utf8').digest('hex');
const validString=v=>typeof v==='string'&&v.length>0&&v.length<=256;
const proof=(s,issuer,now)=>{
 if(!s||s.issuer!==issuer||s.active!==true||s.anonymous!==false||!validString(s.subject)||!validString(s.sessionId)||!Number.isSafeInteger(s.verifiedAt)||!Number.isSafeInteger(s.expiresAt)||s.verifiedAt>now||now-s.verifiedAt>FRESH||s.expiresAt<=now)throw Error('Fresh verified sessions required');
 return {subject:s.subject,sessionDigest:digest(s.sessionId)};
};
const same=(a,b)=>a.subject===b.subject&&a.sessionDigest===b.sessionDigest;
/**
 * verifySession is an injected trusted server-side issuer verifier, never client claims.
 * store.createChallenge, store.consumeAndLink, store.unlink must be durable atomic operations.
 * consumeAndLink must compare expected issuer subjects/session digests/expiry, atomically
 * consume the nonce, and enforce unique active links on both subjects. No memory fallback.
 * Only fixture storage is supplied by tests. No endpoint or production credentials exist.
 */
export function makeIdentityLinker({verifySession,store,clock=Date.now}){
 if(typeof verifySession!=='function'||!store||!['createChallenge','consumeAndLink','unlink'].every(k=>typeof store[k]==='function'))throw Error('Trusted verification and atomic store required');
 async function both(input){const now=clock();const [g,l]=await Promise.all([verifySession('playground',input.gameSession),verifySession('lemuria',input.lemuriaSession)]);return {game:proof(g,'playground',now),lemuria:proof(l,'lemuria',now)}}
 return {
  async prepare(input){
   const binding=await both(input),issuedAt=clock(),nonce=randomBytes(32).toString('base64url');
   await store.createChallenge({nonceDigest:digest(nonce),binding,issuedAt,expiresAt:issuedAt+TTL});
   return {nonce,expiresAt:issuedAt+TTL};
  },
  async confirm(input){
   if(input.consent!==true||input.consentVersion!=='shared-identity-v1'||typeof input.nonce!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(input.nonce))throw Error('Explicit consent and valid challenge required');
   const binding=await both(input);
   const linked=await store.consumeAndLink({nonceDigest:digest(input.nonce),binding,now:clock(),consentVersion:'shared-identity-v1'});
   if(linked!==true)throw Error('Challenge invalid, expired, used or conflicting');
   return {linked:true};
  },
  async unlink(input){
   if(input.confirm!==true)throw Error('Explicit unlink confirmation required');
   const binding=await both(input);
   if(await store.unlink({binding,now:clock()})!==true)throw Error('Link unavailable');
   return {linked:false};
  }
 };
}
export {same as sameVerifiedSession};
