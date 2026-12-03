// Operator-triggered, read-only smoke; never touches the Lemuria website or private data.
import assert from 'node:assert/strict';
const root=process.env.PLAYGROUND_PUBLIC_ORIGIN;
assert.ok(['https://app.lemuria.life','https://playground.lemuria.life'].includes(root),'Set approved Playground domain only');
async function get(path){const r=await fetch(root+path,{redirect:'manual',signal:AbortSignal.timeout(10000)});assert.equal(r.status,200,path+' unavailable');return r}
const home=await get('/');assert.match(await home.text(),/Lemuria Playground/);
const health=await get('/api/health');assert.match(health.headers.get('cache-control')||'',/no-store/);assert.deepEqual(await health.json(),{status:'public-backend-reachable',schemaVersion:1,backend:'reachable',finance:'disabled',scope:'public-read-only'});
const catalog=await get('/api/playground-public'),data=await catalog.json();assert.equal(data.schemaVersion,1);assert.equal(data.mode,'published');assert.ok(Array.isArray(data.missions)&&data.missions.length<=6&&data.missions.every(m=>m.status==='published'));assert.ok(data.verifiedContributions===null||Number.isSafeInteger(data.verifiedContributions)&&data.verifiedContributions>=10);
const foreign=await fetch(root+'/api/playground-public',{headers:{origin:'https://example.invalid'},redirect:'manual',signal:AbortSignal.timeout(10000)});assert.equal(foreign.status,403);
for(const path of ['/embed/globe','/embed/missions']){const r=await get(path);const csp=r.headers.get('content-security-policy')||'';assert.match(csp,/frame-ancestors https:\/\/lemuria\.life https:\/\/www\.lemuria\.life/);assert.ok(!csp.includes('*'))}
assert.match(home.headers.get('content-security-policy')||'',/frame-ancestors 'none'/);
// PWA installation and service-worker checks are a separate gate after owner approves rewrite exclusions.
const icon=await get('/assets/playground-icon.svg');assert.match(icon.headers.get('content-type')||'',/image\/svg\+xml/);
console.log('PASS approved-domain public health, catalog privacy shape, CORS, embed CSP and public icon. PWA gate remains separate. No Auth, private storage, backup or settlement certification.');
