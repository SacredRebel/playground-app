// Disposable-loopback transport for the B-12 acceptance harness. No privileged keys.
import assert from 'node:assert/strict';
export function makeRpcTransport({base,key,tokens,timeoutMs=5000}) {
  const url=new URL(base);
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.protocol==='http:'&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash,'Loopback HTTP only');
  assert.ok(Number.isInteger(timeoutMs)&&timeoutMs>=1&&timeoutMs<=30000,'Invalid timeout');
  let calls=0;
  async function callRpc(name,body,role) {
    assert.ok(typeof name==='string'&&/^[a-z][a-z0-9_]{0,62}$/.test(name),'Invalid RPC name');
    assert.ok(Object.hasOwn(tokens,role)&&typeof tokens[role]==='string'&&tokens[role],'Unknown RPC role');
    assert.ok(body&&typeof body==='object'&&!Array.isArray(body),'RPC arguments must be an object');
    calls++;
    const r=await fetch(new URL(`/rest/v1/rpc/${name}`,url),{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeoutMs),headers:{apikey:key,Authorization:`Bearer ${tokens[role]}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
    let data;
    if(r.status===204) data=null;
    else {try {data=await r.json();} catch {throw Error(`${name} returned non-JSON HTTP ${r.status}`);}}
    return {ok:r.ok,status:r.status,data};
  }
  async function rpc(name,body,role) {
    const result=await callRpc(name,body,role);
    assert.ok(result.ok,`${name} returned HTTP ${result.status}`);
    return result.data;
  }
  async function expectRpcError(name,body,role,{status,code}) {
    assert.ok(Number.isInteger(status)&&status>=400&&status<=599&&typeof code==='string'&&code,'Expected exact error status and code');
    const result=await callRpc(name,body,role);
    assert.equal(result.ok,false,'Expected denial, not success');
    assert.equal(result.status,status);assert.equal(result.data?.code,code);
  }
  async function runAdapter(adapter,minimumCalls,context) {
    for(const [name,min] of Object.entries(minimumCalls)) {
      assert.equal(typeof adapter[name],'function',`Missing ${name} acceptance`);
      const before=calls;
      await adapter[name]({...context,rpc,callRpc,expectRpcError});
      assert.ok(calls-before>=min,`${name}: expected at least ${min} actual RPC requests`);
    }
  }
  return {rpc,callRpc,expectRpcError,runAdapter};
}
