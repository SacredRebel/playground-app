// Evidence run: a real browser signs in by email, plays through the shipped save engine, is cut off mid-save, signs out,
// signs in again and resumes; then a second device continues. The game itself lives in lemuria-worlds, so play is
// driven through the module it will copy. Writes artifacts/journey/l63-resume-evidence.json (no tokens, no emails).
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
import {signInLink} from './fixtures/local-mail.mjs';
const url=process.env.API_URL,app='http://127.0.0.1:8080';assert.equal(url,'http://127.0.0.1:54321');
const service=createClient(url,process.env.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data},seen=new Set(),evidence=[];
const email='l63-play-'+crypto.randomUUID()+'@example.com';let uid;
await mkdir('artifacts/journey',{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const note=(step,data)=>{evidence.push({step,at:new Date().toISOString(),...data});console.log('PASS',step)};
async function device(viewport){
 const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage();
 await context.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 return {page,context};
}
async function signIn(page){
 await page.goto(app+'/account');await page.waitForTimeout(1100);await page.getByLabel('Email',{exact:true}).fill(email);await page.getByRole('button',{name:'Send sign-in link',exact:true}).click();
 await page.getByText('Check your email for a sign-in link.',{exact:true}).waitFor();const l=await signInLink(email,seen);
 try{await page.goto(l.href,{waitUntil:'domcontentloaded'})}catch{throw Error('Sign-in link navigation failed')}
 await page.getByText('Signed in as '+email,{exact:true}).waitFor({timeout:30000});
}
const signOut=async page=>{await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByRole('button',{name:'Send sign-in link'}).waitFor()};
// Uses the app's own signed-in client; `play` lists positions and rooms, as the game would report them.
const run=(page,play,close=true)=>page.evaluate(async({play,close})=>{
 const g=await import('/src/lib/playground/game-save.ts'),{backend}=await import('/src/lib/playground/client.ts');
 const user=async()=>(await backend.auth.getSession()).data.session?.user.id??null,owner=await user();if(!owner)return {signedOut:true};
 const sync=g.createGameSync({owner,rpc:(n,a)=>backend.rpc(n,a),storage:localStorage,deviceId:g.deviceId(localStorage),currentUser:user,quietMs:1e6,maxMs:1e6});
 const resumed=await sync.open();
 for(const p of play){const s=structuredClone(resumed?.saves.find(x=>x.slot==='auto')?.save??g.newGame('village'));s.position={x:p.x,y:0,z:p.z};s.orientation={heading:p.heading,pitch:0};s.progress.places['farm-stand']={entered:true,rooms:p.rooms};s.progress.garden.north=2;s.progress.activities.garden={round:3,attempts:4};if(!sync.update(s))throw Error('refused')}
 let allSaved=null;if(close)allSaved=await sync.close();else{await sync.flush();sync.stop()}
 return {resumed,allSaved,state:sync.status.state,left:Object.keys(localStorage).filter(k=>k.startsWith('lemuria:game-sync')).length};
},{play,close});
const auto=r=>r.resumed?.saves.find(s=>s.slot==='auto');
try{
 const one=await device({width:1440,height:900});await signIn(one.page);
 uid=ok(await service.auth.admin.listUsers({perPage:1000})).users.find(u=>u.email===email).id;
 const row=async()=>ok(await service.from('lemuria_game_saves_v1').select('revision,save').eq('owner_id',uid).eq('slot','auto').maybeSingle());
 const saved=await run(one.page,[{x:1,z:2,heading:0,rooms:['Living hall']},{x:4.5,z:-2,heading:90,rooms:['Living hall','Kitchen']}]);
 assert.equal(saved.allSaved,true);assert.equal(saved.left,0);let r=await row();assert.equal(r.revision,0);assert.equal(r.save.position.x,4.5);
 note('played and saved to the account',{revision:r.revision,save:r.save});
 // The server receives and commits the save; the browser never hears back, and the tab is reloaded.
 await one.page.route('**/rest/v1/rpc/lemuria_save_game_v1',async route=>{await route.fetch();await route.abort('connectionreset')},{times:1});
 const cut=await run(one.page,[{x:6,z:-4,heading:180,rooms:['Living hall','Kitchen','Porch']}],false);assert.equal(cut.state,'offline');assert.equal(cut.left,1);
 await one.page.reload();await one.page.getByText('Signed in as '+email,{exact:true}).waitFor({timeout:30000});
 const healed=await run(one.page,[]);assert.equal(auto(healed).revision,1,'committed exactly once');assert.equal(auto(healed).save.position.x,6);assert.equal(healed.left,0);
 note('interrupted save recovered once after reload',{revision:auto(healed).revision,position:auto(healed).save.position});
 await one.page.screenshot({path:'artifacts/journey/l63-resume-01-signed-in.png'});
 await signOut(one.page);assert.deepEqual(await run(one.page,[]),{signedOut:true});await one.page.screenshot({path:'artifacts/journey/l63-resume-02-signed-out.png'});
 note('signed out; the journey is not readable',{});
 await signIn(one.page);const back=await run(one.page,[]);r=await row();
 assert.deepEqual(auto(back).save,r.save);assert.deepEqual(auto(back).save.progress.places['farm-stand'].rooms,['Living hall','Kitchen','Porch']);
 note('signed in again and resumed the same place and progress',{revision:auto(back).revision,save:auto(back).save});await one.page.screenshot({path:'artifacts/journey/l63-resume-03-signed-in-again.png'});
 const two=await device({width:390,height:844});await signIn(two.page);const cont=await run(two.page,[{x:-3,z:7,heading:45,rooms:['Living hall','Kitchen','Porch','Loft']}]);
 assert.equal(auto(cont).save.position.x,6,'phone starts where the desktop stopped');assert.equal(cont.allSaved,true);
 const home=await run(one.page,[]);assert.equal(auto(home).save.position.x,-3);assert.ok(auto(home).save.progress.places['farm-stand'].rooms.includes('Loft'));assert.notEqual(auto(home).deviceId,auto(back).deviceId);
 await two.page.screenshot({path:'artifacts/journey/l63-resume-04-phone.png'});note('phone continued, desktop picked it up',{revision:auto(home).revision,save:auto(home).save});
 await writeFile('artifacts/journey/l63-resume-evidence.json',JSON.stringify({commit:process.env.GITHUB_SHA??null,run:process.env.GITHUB_RUN_ID??null,stack:'disposable local Supabase, not hosted',steps:evidence},null,1));
}finally{await browser.close();if(uid)await service.auth.admin.deleteUser(uid)}
