// Reads sign-in emails from the disposable stack's own mail catcher (Mailpit). Loopback only; links are never printed.
import assert from 'node:assert/strict';
const base=(process.env.MAILPIT_URL||process.env.INBUCKET_URL||'http://127.0.0.1:54324').replace(/\/$/,'');
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/,'local mail catcher only');
const json=async path=>{const r=await fetch(base+path);assert.ok(r.ok,'mail catcher answered '+r.status);return r.json()};
export async function signInLink(email,seen=new Set()){
 for(let i=0;i<40;i++){
  const found=(await json('/api/v1/search?query='+encodeURIComponent('to:"'+email+'"'))).messages.find(m=>!seen.has(m.ID));
  if(found){
   seen.add(found.ID);const m=await json('/api/v1/message/'+found.ID);
   const href=/href="([^"]*\/auth\/v1\/verify[^"]*)"/.exec(m.HTML)?.[1]?.replace(/&amp;/g,'&');
   assert.ok(href,'email has a sign-in link');const link=new URL(href);
   assert.ok(['127.0.0.1','localhost'].includes(link.hostname));
   return {href:link.href,token_hash:link.searchParams.get('token'),type:link.searchParams.get('type')};
  }
  await new Promise(r=>setTimeout(r,250));
 }
 throw Error('No sign-in email arrived');
}
