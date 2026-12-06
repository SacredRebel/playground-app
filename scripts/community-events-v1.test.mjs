#!/usr/bin/env node
// MB-06 preflight. Only targets disposable loopback Supabase. No fixtures are created here.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {makeRpcTransport} from './community-events-http.mjs';

const fields = ['id','title','summary','status','startsAt','endsAt','format','locationLabel','url'];
const formats = ['online','in_world','in_person'];
function timestamp(value) {
  assert.equal(typeof value,'string');
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  assert.ok(m,'Expected timezone-bearing ISO timestamp');
  const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]);
  const leap=year%4===0&&(year%100!==0||year%400===0);
  assert.ok(month>=1&&month<=12&&day>=1&&day<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1],'Invalid calendar date');
  assert.ok(Number(m[4])<24&&Number(m[5])<60&&Number(m[6])<60,'Invalid clock time');
  const ms=Date.parse(value);assert.ok(Number.isFinite(ms),'Invalid timestamp');
  return BigInt(ms)*1000n+BigInt((m[7]??'').padEnd(6,'0').slice(3));
}
const cmp = (a,b) => {const x=timestamp(a.startsAt),y=timestamp(b.startsAt);return x<y?-1:x>y?1:a.id<b.id?-1:a.id>b.id?1:0;};
function checkRows(rows, {now=Date.now(), expectedIds, limit=20, routeApproved=false}={}) {
  assert.ok(Array.isArray(rows), 'RPC must return bare array');
  assert.ok(rows.length<=limit, 'bounded response');
  for(const e of rows) {
    assert.ok(e&&typeof e==='object'&&!Array.isArray(e),'Expected event object');
    assert.deepEqual(Object.keys(e).sort(), [...fields].sort(), 'allowlisted public fields only; no attendee counts or identity');
    assert.equal(typeof e.id,'string');
    assert.match(e.id,/^[A-Za-z0-9_-]{1,64}$/);
    assert.ok(typeof e.title==='string' && e.title.trim() && Array.from(e.title).length<=140);
    assert.ok(typeof e.summary==='string' && Array.from(e.summary).length<=400);
    assert.equal(e.status,'published');
    const start=timestamp(e.startsAt),end=timestamp(e.endsAt);
    assert.ok(end>start,'Event duration must be positive');
    assert.ok(end>BigInt(now)*1000n,'ended event must not appear');
    assert.ok(formats.includes(e.format));
    assert.ok(typeof e.locationLabel==='string' && e.locationLabel.length<=80);
    if(!routeApproved) assert.equal(e.url,null,'no dead detail route');
    else assert.ok(e.url===null || e.url===`/events/${e.id}`);
  }
  assert.equal(new Set(rows.map(e=>e.id)).size, rows.length,'unique event IDs');
  assert.deepEqual(rows,[...rows].sort(cmp),'deterministic start/id order');
  if(expectedIds) assert.deepEqual(rows.map(e=>e.id),expectedIds);
}
function localBase(value) {
  assert.ok(value, 'Set MB06_SUPABASE_URL to the disposable loopback HTTP endpoint');
  let base; try { base = new URL(value); } catch { assert.fail('Invalid MB06_SUPABASE_URL'); }
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname) && base.protocol==='http:' && !base.username && !base.password && base.pathname==='/' && !base.search && !base.hash,'Disposable loopback HTTP only');
  return base;
}
function jwtClaims(token, role) {
  assert.ok(typeof token==='string' && token.split('.').length===3, `Missing or invalid local ${role} JWT`);
  let claims; try { claims=JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')); } catch { assert.fail(`Invalid local ${role} JWT claims`); }
  assert.equal(claims?.role, role==='anon'?'anon':'authenticated', `Unexpected role for ${role}`);
  if(role!=='anon') assert.match(claims.sub??'', /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Account subject required');
  return claims;
}
const required=['verified','unverified','noConsent','noOptIn','proposal','empty','other','unknown','restricted'];
function validateFixture(fixture) {
  const roles=['anon','member','outsider','revoked'];
  assert.ok(fixture?.nodes && typeof fixture.nodes==='object');
  assert.deepEqual(Object.keys(fixture.nodes).sort(),[...required].sort(),'Exact named fixture nodes required');
  const ids=[];
  for(const kind of required) {
    const n=fixture.nodes[kind]; assert.ok(n,`Missing ${kind} fixture`);
    assert.match(n.id??'',/^[a-z0-9-]{1,80}$/); ids.push(n.id);
    for(const role of roles) {
      const expected=n.expected?.[role]; assert.ok(Array.isArray(expected),`Missing ${kind}/${role} expected IDs`);
      assert.ok(expected.length<=20 && new Set(expected).size===expected.length && expected.every(id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(id)),`Invalid ${kind}/${role} expected IDs`);
      if(['unverified','noConsent','noOptIn','proposal','empty','unknown'].includes(kind)) assert.equal(expected.length,0,`${kind} must be empty`);
    }
  }
  assert.equal(new Set(ids).size,ids.length,'Distinct node fixtures required');
  const v=fixture.nodes.verified.expected;
  assert.equal(v.anon.length,20,'Verified public fixture must exercise the 20-row cap');
  assert.ok(fixture.nodes.other.expected.anon.length>0,'Other verified node needs a positive control');
  const restricted=fixture.nodes.restricted.expected;
  assert.ok(restricted.member.length>0,'Member-only fixture must have positive control');
  for(const role of ['anon','outsider','revoked']) assert.equal(restricted[role].length,0,'Restricted records must not leak');
  const eventNodes=new Map();
  for(const [kind,n] of Object.entries(fixture.nodes)) for(const role of roles) for(const id of n.expected[role]) {
    assert.ok(!eventNodes.has(id)||eventNodes.get(id)===kind,'Cross-node fixtures must be disjoint across all roles');
    eventNodes.set(id,kind);
  }
}
const self = process.argv.includes('--self-test');
if(self) {
  // Synthetic payloads, not records or database acceptance.
  const now=Date.parse('2030-01-01T00:00:00Z');
  const sample={id:'fixture-a',title:'Test fixture only',summary:'',status:'published',startsAt:'2029-12-31T23:00:00Z',endsAt:'2030-01-01T01:00:00Z',format:'online',locationLabel:'Online',url:null};
  test('valid active/upcoming rows and empty array',()=>{checkRows([sample,{...sample,id:'fixture-b',startsAt:'2030-01-01T00:30:00Z'}],{now});checkRows([],{now});});
  for(const [name,patch] of Object.entries({draft:{status:'draft'},cancelled:{status:'cancelled'},ended:{endsAt:'2030-01-01T00:00:00Z'},extraPrivateField:{attendeeCount:4},invalidFormat:{format:'unknown'},deadRoute:{url:'/events/fixture-a'},badDate:{startsAt:'not-a-date'},oversizeTitle:{title:'x'.repeat(141)}})) test(`reject ${name}`,()=>assert.throws(()=>checkRows([{...sample,...patch}],{now})));
  test('Unicode code-point limits match PostgreSQL char_length',()=>{checkRows([{...sample,title:'🌱'.repeat(140),summary:'🌍'.repeat(400)}],{now});for(const patch of [{title:'🌱'.repeat(141)},{summary:'🌍'.repeat(401)},{title:'\u00a0\u3000'}])assert.throws(()=>checkRows([{...sample,...patch}],{now}));});
  test('reject duplicate IDs and unstable ordering',()=>{assert.throws(()=>checkRows([sample,sample],{now}));assert.throws(()=>checkRows([{...sample,id:'fixture-z'},sample],{now}));});
  test('reject non-array and >20 rows',()=>{assert.throws(()=>checkRows({events:[]},{now}));assert.throws(()=>checkRows(Array.from({length:21},(_,i)=>({...sample,id:`fixture-${String(i).padStart(2,'0')}`})),{now}));});
  test('loopback-only configuration rejects missing, hosted and credential-bearing URLs',()=>{for(const bad of [undefined,'bad','https://localhost','http://localhost.evil.test','http://user:pass@localhost','http://127.0.0.1/extra']) assert.throws(()=>localBase(bad)); assert.equal(localBase('http://127.0.0.1:54321').port,'54321');});
  test('role check rejects service-role tokens and missing authenticated subjects',()=>{const token=claims=>`e30.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.test`; assert.throws(()=>jwtClaims(token({role:'service_role'}),'anon')); assert.throws(()=>jwtClaims(token({role:'authenticated'}),'member')); assert.equal(jwtClaims(token({role:'anon'}),'anon').role,'anon');});
  test('fixture checker rejects vacuous acceptance and nonempty forbidden nodes',()=>{const fixture={nodes:Object.fromEntries(required.map(k=>[k,{id:`test-${k.toLowerCase()}`,expected:{anon:[],member:[],outsider:[],revoked:[]}}]))}; assert.throws(()=>validateFixture(fixture)); fixture.nodes.verified.expected.anon=Array.from({length:20},(_,i)=>`event-${i}`); fixture.nodes.other.expected.anon=['other-event']; fixture.nodes.restricted.expected.member=['restricted-event']; validateFixture(fixture); fixture.nodes.proposal.expected.member=['private']; assert.throws(()=>validateFixture(fixture));});
  test('reject numeric IDs, impossible dates and timezone-free timestamps',()=>{for(const patch of [{id:123},{startsAt:'2029-02-30T23:00:00Z'},{startsAt:'2029-12-31T23:00:00'},{startsAt:'2029-12-31T24:00:00Z'}])assert.throws(()=>checkRows([{...sample,...patch}],{now}));});
  test('reject zero-duration event and mismatched approved route',()=>{assert.throws(()=>checkRows([{...sample,endsAt:sample.startsAt}],{now}));assert.throws(()=>checkRows([{...sample,url:'/events/other'}],{now,routeApproved:true}));});
  test('microsecond ordering and positive sub-millisecond duration preserved',()=>{const a={...sample,id:'fixture-z',startsAt:'2029-12-31T23:00:00.000001Z'},b={...sample,id:'fixture-a',startsAt:'2029-12-31T23:00:00.000002Z'};checkRows([a,b],{now});assert.throws(()=>checkRows([b,a],{now}));checkRows([{...sample,startsAt:'2030-01-01T00:00:00.000001Z',endsAt:'2030-01-01T00:00:00.000002Z'}],{now});});
  test('restricted fixture needs a genuine positive control and denies outsiders',()=>{const f={nodes:Object.fromEntries(required.map(k=>[k,{id:`test-${k.toLowerCase()}`,expected:{anon:[],member:[],outsider:[],revoked:[]}}]))};f.nodes.verified.expected.anon=Array.from({length:20},(_,i)=>`event-${i}`);f.nodes.other.expected.anon=['other-event'];assert.throws(()=>validateFixture(f));f.nodes.restricted.expected.member=['restricted-event'];validateFixture(f);f.nodes.restricted.expected.outsider=['restricted-event'];assert.throws(()=>validateFixture(f));});
} else {
  const base=localBase(process.env.MB06_SUPABASE_URL);
  const key=process.env.MB06_ANON_KEY; assert.ok(key,'Set a local public key');
  const fixture=JSON.parse(await readFile(process.env.MB06_FIXTURES??'', 'utf8'));
  const tokens={anon:key,member:process.env.MB06_MEMBER_JWT,outsider:process.env.MB06_OUTSIDER_JWT,revoked:process.env.MB06_REVOKED_JWT};
  for(const [role,token] of Object.entries(tokens)) assert.ok(token,`Missing local ${role} credential`);
  assert.ok(new Set(Object.values(tokens)).size===4,'Use independent role credentials');
  const claims=Object.fromEntries(Object.entries(tokens).map(([role,token])=>[role,jwtClaims(token,role)]));
  assert.equal(new Set([claims.member.sub,claims.outsider.sub,claims.revoked.sub]).size,3,'Member, outsider and revoked must be independent accounts');
  validateFixture(fixture);
  const {rpc,runAdapter}=makeRpcTransport({base,key,tokens});
  // The fixture manifest must name isolated synthetic nodes and exact expected ordered IDs.
  // Expected keys: verified, unverified, noConsent, noOptIn, proposal, empty, other, unknown, restricted.

  for(const [kind,n] of Object.entries(fixture.nodes)) for(const role of Object.keys(tokens)) test(`${kind}: ${role}`,async()=>{
    assert.ok(Array.isArray(n.expected?.[role]),'Explicit expected IDs required');
    const args={p_node:n.id}; const rows=await rpc('community_events',args,role);
    checkRows(rows,{expectedIds:n.expected[role],routeApproved:fixture.routeApproved===true});
    assert.deepEqual(await rpc('community_events',args,role),rows,'same fixed fixture must produce same response');
  });
  // Pagination, mutation and RSVP are not yet canonical. Require an owner-reviewed adapter.
  // It must execute real HTTP calls and assert database outcomes, not supply precomputed results.
  test('approved pagination, permissions and attendance acceptance',async()=>{
    assert.ok(process.env.MB06_ACCEPTANCE_ADAPTER,'Missing owner-approved integration adapter; acceptance incomplete');
    const adapter=await import(pathToFileURL(resolve(process.env.MB06_ACCEPTANCE_ADAPTER)).href);
    await runAdapter(adapter,{pagination:2,unauthorizedWrites:1,duplicateRsvp:2,capacityRace:2,cancelledAndExpiredRsvp:2,revocation:1},{fixture,checkRows,assert});
  });
}
