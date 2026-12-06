// Real HTTP exchange with a synthetic local server; not Supabase or database acceptance.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {test} from 'node:test';
import {makeRpcTransport} from './community-events-http.mjs';
const calls=[];
const server=createServer(async(req,res)=>{
  const chunks=[];for await(const c of req) chunks.push(c);
  calls.push({path:req.url,method:req.method,auth:req.headers.authorization,key:req.headers.apikey,body:JSON.parse(Buffer.concat(chunks).toString())});
  const name=req.url.split('/').at(-1);
  if(name==='redirect'){res.writeHead(302,{location:'/rest/v1/rpc/ok'});res.end();return;}
  if(name==='slow'){setTimeout(()=>{res.writeHead(200,{'Content-Type':'application/json'});res.end('[]');},150).unref();return;}
  if(name==='nonjson'){res.writeHead(502);res.end('bad gateway');return;}
  if(name==='empty'){res.writeHead(204);res.end();return;}
  const denied=name==='deny';res.writeHead(denied?403:200,{'Content-Type':'application/json'});res.end(JSON.stringify(denied?{code:'42501'}:[]));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}`;
const make=(timeoutMs=5000)=>makeRpcTransport({base,key:'synthetic-public-key',tokens:{member:'synthetic-member-token',anon:'synthetic-anon-token'},timeoutMs});
const t=make();
try {
  await test('actual HTTP request has exact path, arguments, role and public key',async()=>{assert.deepEqual(await t.rpc('community_events',{p_node:'fixture'},'member'),[]);assert.deepEqual(calls.at(-1),{path:'/rest/v1/rpc/community_events',method:'POST',auth:'Bearer synthetic-member-token',key:'synthetic-public-key',body:{p_node:'fixture'}});});
  await test('exact authorization denial status and SQL code retained',async()=>await t.expectRpcError('deny',{},'member',{status:403,code:'42501'}));
  await test('wrong denial reason fails acceptance',async()=>await assert.rejects(t.expectRpcError('deny',{},'member',{status:403,code:'wrong'})));
  await test('success cannot pass as denied',async()=>await assert.rejects(t.expectRpcError('ok',{},'member',{status:403,code:'42501'})));
  await test('normal read does not swallow an HTTP denial',async()=>await assert.rejects(t.rpc('deny',{},'member'),/HTTP 403/));
  await test('empty 204 supported for approved write RPCs',async()=>assert.equal(await t.rpc('empty',{},'member'),null));
  await test('non-JSON gateway failure is explicit',async()=>await assert.rejects(t.rpc('nonjson',{},'member'),/non-JSON HTTP 502/));
  await test('redirect cannot silently forward credentials',async()=>{const before=calls.length;await assert.rejects(t.rpc('redirect',{},'member'));assert.equal(calls.length,before+1);});
  await test('path injection, unknown role and invalid body rejected before HTTP',async()=>{const before=calls.length;for(const args of [['../ok',{},'member'],['ok',{},'service_role'],['ok',[],'member']])await assert.rejects(t.rpc(...args));assert.equal(calls.length,before);});
  await test('request timeout bounds unavailable service',async()=>await assert.rejects(make(20).rpc('slow',{},'member'),e=>e.name==='TimeoutError'));
  await test('adapter with no real HTTP calls fails',async()=>await assert.rejects(t.runAdapter({pagination:async()=>{}},{pagination:2},{}),/actual RPC requests/));
  await test('adapter with insufficient calls fails',async()=>await assert.rejects(t.runAdapter({pagination:async({rpc})=>rpc('ok',{},'member')},{pagination:2},{}),/actual RPC requests/));
  await test('adapter with sufficient actual requests passes activity gate',async()=>await t.runAdapter({pagination:async({rpc})=>{await rpc('ok',{},'member');await rpc('ok',{},'member');}},{pagination:2},{}));
  await test('hosted and credential-bearing target rejected',()=>{for(const base of ['https://example.test','http://user:pass@127.0.0.1','http://localhost.example.test'])assert.throws(()=>makeRpcTransport({base,key:'x',tokens:{}}));});
} finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
