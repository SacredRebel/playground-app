// QA-only real-build two-origin extension of the canonical disposable participant/steward journey.
// No fixture renderer, synthetic ACK, hosted credentials or publication. Owner must run exact-head builds.
function verifyCard(card, expectedBody) {
 if(!card||Object.keys(card).sort().join(',')!=='body,colors,items,outfit,v'||card.v!==1||card.body!==expectedBody)throw Error('Unexpected appearance card');
 if(!card.colors||Object.keys(card.colors).sort().join(',')!=='eyes,hair,outfit,skin')throw Error('Unexpected color fields');
 for(const key of ['hair','outfit','skin'])if(typeof card.colors[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(card.colors[key]))throw Error('Invalid color');
 if(card.colors.eyes!==null&&!/^#[0-9a-f]{6}$/i.test(card.colors.eyes))throw Error('Invalid eye color');
 const validId=x=>typeof x==='string'&&/^[a-z0-9-]{1,64}$/.test(x);
 if(card.outfit!==null&&!validId(card.outfit)||!Array.isArray(card.items)||card.items.length>32||!card.items.every(validId))throw Error('Invalid equipment');
}

function safeAssetPath(raw) {
 const p=decodeURIComponent(raw);
 if(!p.startsWith('/')||p.includes('\\')||p.includes('\0')||p.split('/').some(x=>x==='..'||x==='.'))throw Error('Unsafe asset path');
 return p.slice(1);
}

function replaceExactly(source, anchor, replacement) {
 const first=source.indexOf(anchor);
 if(first<0||source.indexOf(anchor,first+anchor.length)>=0)throw Error('Canonical journey changed: inspect anchor before applying');
 return source.slice(0,first)+replacement+source.slice(first+anchor.length);
}

import assert from 'node:assert/strict';
import {readFile,realpath,stat,writeFile,unlink,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const HOST='https://playground.example', WORLD='https://lemuria-worlds.vercel.app';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.bin':'application/octet-stream','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.ktx2':'image/ktx2'};
const stockRoot='https://raw.githubusercontent.com/927tanmay/react-ai-voice-avatar/fc1398c2f8ba600c3676a5277684ed4f3e2731d7/assets/avatars/';
export async function installBuiltOrigins(context){
 if(process.env.API_URL!=='http://127.0.0.1:54321')throw Error('Disposable database only');
 for(const [origin,key] of [[HOST,'PG_DIST'],[WORLD,'WORLDS_DIST']]){
  if(!process.env[key])throw Error('Missing '+key);
  const root=await realpath(process.env[key]);
  const index=resolve(root,'index.html');assert.ok((await stat(index)).isFile());
  await context.route(origin+'/**',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==origin||!['GET','HEAD'].includes(route.request().method()))return route.abort();
   try{
    const rel=safeAssetPath(u.pathname);
    let file=resolve(root,rel||'index.html');
    if(!file.startsWith(root+sep))throw Error('outside build');
    let info=await stat(file).catch(()=>null);
    if(!info?.isFile()){
     if(extname(rel))return route.fulfill({status:404,body:'Missing build asset'});
     file=index;
    }
    file=await realpath(file);
    if(!file.startsWith(root+sep))throw Error('outside build');
    await route.fulfill({status:200,contentType:mime[extname(file)]??'application/octet-stream',path:file});
   }catch{return route.abort()}
  });
 }
 // Only the two existing integrity-checked stock model URLs may use external network.
 for(const body of ['aarav','ananya'])await context.route(stockRoot+body+'.glb',r=>r.continue());
}
export async function chooseAccountCharacter(page,device,consented=true){
 const body=device==='mobile'?'ananya':'aarav';
 const button=page.getByRole('button',{name:device==='mobile'?'Human character B':'Human character A',exact:true}).first();
 await button.click();await page.waitForFunction(label=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()===label&&b.getAttribute('aria-pressed')==='true'),device==='mobile'?'Human character B':'Human character A',{timeout:90000});
 const consent=page.getByRole('checkbox',{name:/Save my stock body/});
 if(consented)await consent.check();return body;
}
export async function runWorldLeg(page,{body,missionId,missionVersion=1,device}){
 assert.equal(new URL(page.url()).origin,HOST);
 await page.goto(HOST+'/node/lemuria');
 await page.getByRole('link',{name:'Enter Lemuria Worlds',exact:true}).click();
 const iframe=page.locator('iframe[title="Lemuria Worlds"]');await iframe.waitFor({timeout:60000});
 const src=new URL(await iframe.getAttribute('src'));
 assert.equal(src.origin,WORLD);assert.equal(src.search,'');assert.match(src.hash,/^#character=[A-Za-z0-9_-]+$/);
 verifyCard(JSON.parse(Buffer.from(src.hash.slice(11),'base64url').toString('utf8')),body);
 if(missionId)await page.getByText('Your account character came with you; your name and account stay in Playground.',{exact:false}).waitFor({timeout:15000});
 else await page.getByText('Character body handoff is a preview; sign-in and full appearance are separate.',{exact:false}).waitFor({timeout:15000});
 const frame=await (await iframe.elementHandle()).contentFrame();assert.ok(frame);
 const entry=frame.getByRole('textbox',{name:'Starter character name'});
 await entry.waitFor({timeout:60000});await entry.fill('Disposable explorer');
 await frame.getByRole('button',{name:'Enter Lemuria',exact:true}).click();
 const canvas=frame.locator('.world-hud-canvas canvas');
 const avatar=body==='ananya'?'lemurian-linen-feminine.glb':'lemurian-linen-masculine.glb';
 await frame.waitForFunction(name=>document.querySelector('.world-hud-canvas canvas')?.dataset.renderedAvatar===name,avatar,{timeout:90000});
 const position=()=>canvas.evaluate(c=>[Number(c.dataset.renderedX),Number(c.dataset.renderedZ)]);
 const move=frame.getByRole('button',{name:'HUD: Move north'});
 const start=await position();assert.ok(start.every(Number.isFinite));
 await move.click();await frame.waitForFunction(p=>{const c=document.querySelector('.world-hud-canvas canvas');return Math.hypot(Number(c?.dataset.renderedX)-p[0],Number(c?.dataset.renderedZ)-p[1])>.1},start,{timeout:20000});
 const bar=page.getByRole('navigation',{name:'Playground bar'});
 await bar.getByRole('button',{name:'Phone',exact:true}).click();
 const phone=page.getByRole('dialog',{name:'Playground phone'});
 await phone.getByText('Game confirmed movement is paused.',{exact:true}).waitFor({timeout:15000});
 await frame.waitForFunction(()=>document.querySelector('[data-world-input]')?.dataset.worldInput==='paused');
 assert.ok(await move.isDisabled());
 const stopped=await position();
 await frame.evaluate(()=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'w',bubbles:true}));document.querySelector('button[aria-label="HUD: Move north"]')?.click()});
 // This is an observation window after the actual ACK, not a readiness sleep.
 await frame.evaluate(()=>new Promise(r=>{const t=performance.now();const tick=()=>performance.now()-t>=500?r():requestAnimationFrame(tick);requestAnimationFrame(tick)}));
 const still=await position();assert.ok(Math.hypot(still[0]-stopped[0],still[1]-stopped[1])<.06,'World moved during confirmed pause');
 await phone.getByRole('navigation',{name:'Phone apps'}).getByRole('button',{name:'Missions',exact:true}).click();
 if(missionId){
 const missionLink=phone.getByRole('link',{name:missionId,exact:true});await missionLink.waitFor({timeout:30000});
 const target=new URL(await missionLink.getAttribute('href'),HOST);assert.equal(target.origin,HOST);assert.equal(target.pathname,'/missions/'+missionId);assert.equal(Number(target.searchParams.get('version')||1),missionVersion);
 // Open the actual mission route from the actual host phone; no mock mission response.
 const popupPromise=page.waitForEvent('popup');await missionLink.click();const popup=await popupPromise;
 try{await popup.waitForURL(u=>u.origin===HOST&&u.pathname===target.pathname);await popup.getByRole('heading',{name:'Evidence (private)',exact:true}).waitFor({timeout:30000})}finally{await popup.close()}
 }else{await phone.getByText('Sign in to see the missions you accepted.',{exact:true}).waitFor();}
 await page.screenshot({path:'artifacts/journey/'+device+'-world-phone-paused.png'});
 await phone.getByRole('button',{name:'Close the phone'}).click();
 await frame.waitForFunction(()=>document.querySelector('[data-world-input]')?.dataset.worldInput==='ready');
 assert.equal(await move.isDisabled(),false);const resumed=await position();await move.click();
 await frame.waitForFunction(p=>{const c=document.querySelector('.world-hud-canvas canvas');return Math.hypot(Number(c?.dataset.renderedX)-p[0],Number(c?.dataset.renderedZ)-p[1])>.1},resumed,{timeout:20000});
 await bar.getByRole('link',{name:'Home',exact:true}).click();await page.getByTestId('home-room').waitFor();
 assert.equal(new URL(page.url()).pathname,'/home');
}
export async function assertHomeProgress(page,xp,device){
 await page.goto(HOST+'/home');await page.getByTestId('home-room').waitFor();
 await page.getByRole('button',{name:/^Phone(?: P)?$/}).click();
 const phone=page.getByRole('dialog',{name:'Playground phone'});
 await phone.getByText(new RegExp(' · '+xp+' XP · streak')).waitFor({timeout:30000});
 await page.screenshot({path:'artifacts/journey/'+device+'-verified-home-phone.png'});
 await phone.getByRole('button',{name:'Close the phone'}).click();
}
export async function assertGuestAndAccountIsolation(page,device){
 await page.goto(HOST+'/account');await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await page.getByRole('button',{name:'Send sign-in link',exact:true}).waitFor();
 await page.goto(HOST+'/home');await page.getByTestId('home-room').waitFor();
 await page.getByRole('button',{name:/^Phone(?: P)?$/}).click();
 const phone=page.getByRole('dialog',{name:'Playground phone'});
 await phone.getByText('Nothing to show yet',{exact:true}).waitFor();
 await phone.getByRole('button',{name:'Close the phone'}).click();
 await page.goto(HOST+'/avatar');
 const body=await chooseAccountCharacter(page,device==='mobile'?'desktop':'mobile',false);
 await runWorldLeg(page,{body,missionId:null,device:device+'-guest'});
}
function extendCanonical(source){
 const add="import {installBuiltOrigins,chooseAccountCharacter,runWorldLeg,assertHomeProgress,assertGuestAndAccountIsolation} from './check-real-ecosystem-journey.mjs';\n";
 source=replaceExactly(source,"const url=process.env.API_URL,app=process.env.PLAYGROUND_TEST_APP_URL||'http://127.0.0.1:8080';assert.match(app,/^http:\\/\\/127\\.0\\.0\\.1:[0-9]+$/);",add+"const url=process.env.API_URL,app='https://playground.example';");
 source=replaceExactly(source,"  for(const pg of [page,review])","  await installBuiltOrigins(context);await installBuiltOrigins(staffContext);\n  for(const pg of [page,review])");
 source=replaceExactly(source,"  await page.getByLabel('Character name').fill('Local explorer');","  const body=await chooseAccountCharacter(page,device);\n  await page.getByLabel('Character name').fill('Local explorer');");
 source=replaceExactly(source,"await page.getByText('Higher Self saved to your account.').waitFor();","await page.getByText('Higher Self and character saved to your account.',{exact:true}).waitFor();");
 source=replaceExactly(source,"  assert.equal(check(await service.from('higher_selves').select('name').eq('user_id',participant.id).single()).name,'Local explorer');","  assert.equal(check(await service.from('higher_selves').select('name,stock_body').eq('user_id',participant.id).single()).stock_body,body);\n  assert.equal(check(await service.from('higher_selves').select('name').eq('user_id',participant.id).single()).name,'Local explorer');");
 source=replaceExactly(source,"  const missionRpc='**/rest/v1/rpc/my_missions';","  await runWorldLeg(page,{body,missionId,missionVersion:mission.version,device});\n  const missionRpc='**/rest/v1/rpc/my_missions';");
 source=replaceExactly(source,"  assert.equal(check(await service.from('verified_contributions').select('instance_id').eq('participant',participant.id)).length,1);","  await assertHomeProgress(page,mission.xp,device);\n  assert.equal(check(await service.from('verified_contributions').select('instance_id').eq('participant',participant.id)).length,1);");
 source=replaceExactly(source,"  assert.equal(errors.length,0,'Unexpected uncaught browser error');","  await assertGuestAndAccountIsolation(page,device);\n  const other=await account();await signIn(page,other);await assertHomeProgress(page,0,device+'-other-account');\n  assert.equal(check(await service.from('higher_selves').select('stock_body').eq('user_id',other.id).maybeSingle())?.stock_body??null,null);\n  assert.equal(errors.length,0,'Unexpected uncaught browser error');");
 return source;
}
async function main(){
 assert.equal(process.env.API_URL,'http://127.0.0.1:54321','Disposable DB only');
 assert.ok(process.env.PG_DIST&&process.env.WORLDS_DIST,'Supply both actual application build directories');
 // The disposable Auth configuration must explicitly allow HOST/account; do not alter hosted redirects.
 const canonical=resolve('scripts/test-local-browser-journey.mjs');
 const tmp=resolve('scripts/.real-ecosystem-'+process.pid+'.mjs');
 const generated=extendCanonical(await readFile(canonical,'utf8'));
 await writeFile(tmp,generated,{flag:'wx'});
 try{await import(pathToFileURL(tmp).href)}finally{await unlink(tmp)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.includes('--check-patch')){
  const source=await readFile('scripts/test-local-browser-journey.mjs','utf8');
  const generated=extendCanonical(source);assert.ok(generated.includes('await runWorldLeg('));assert.ok(generated.includes('await assertHomeProgress('));console.log('Canonical browser extension anchors verified; runtime not executed.');
 }else await main();
}
