// Films the real app: link wallet, do a mission, steward review, receipt on Solana, independent check.
// Disposable accounts and database. The chain is whatever PLAYGROUND_RECEIPT_NETWORK says, and the film says so.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
import {newWallet,fund,rpc} from './lib/solana-test.mjs';
const url=process.env.API_URL,app='http://127.0.0.1:8080',chain=process.env.SOLANA_TEST_RPC,network=process.env.PLAYGROUND_RECEIPT_NETWORK,out='artifacts/eternal/';
assert.equal(url,'http://127.0.0.1:54321','disposable only');assert.ok(['devnet','localnet'].includes(network));mkdirSync(out,{recursive:true});
const where=network==='devnet'?'Solana devnet':'a local Solana test validator',opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),check=r=>{if(r.error)throw Error(r.error.message);return r.data};
const wallet=newWallet(network==='devnet'?process.env.ETERNAL_DEVNET_KEY:undefined);
if(network==='localnet')await fund(chain,wallet.address,1e9);else assert.ok(process.env.ETERNAL_DEVNET_KEY&&(await rpc(chain,'getBalance',[wallet.address])).value>=5000,'The devnet test wallet '+wallet.address+' needs test SOL from https://faucet.solana.com');
async function account(name,role){const email=name+'-'+crypto.randomUUID().slice(0,6)+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;if(role)check(await service.from('roles').insert({user_id:u.id,role}));return {id:u.id,email}}
const member=await account('member'),steward=await account('steward','steward'),admin=await account('admin','admin'),mission='water-08';
const a=createClient(url,process.env.ANON_KEY,opts);check(await a.auth.verifyOtp({type:'email',token_hash:check(await service.auth.admin.generateLink({type:'magiclink',email:admin.email})).properties.hashed_token}));
check(await a.from('missions').update({status:'published',capacity:10,ends_at:'2099-01-01'}).eq('id',mission).eq('version',1));
const title=check(await service.from('missions').select('title').eq('id',mission).eq('version',1).single()).title;

const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),size={width:1280,height:720};
const allow=u=>['127.0.0.1','localhost','api.devnet.solana.com'].includes(new URL(u).hostname);
async function person(){const c=await browser.newContext({viewport:size,recordVideo:{dir:out+'raw',size},acceptDownloads:true});await c.route('**/*',r=>allow(r.request().url())?r.continue():r.abort());return c}
const mc=await person(),sc=await person();
// A real key behind the same Wallet Standard interface Phantom and Solflare use. It approves by itself.
await mc.exposeBinding('__testSign',(_s,bytes)=>[...wallet.sign(Uint8Array.from(bytes))]);
await mc.addInitScript(({address})=>{
 const chains=['solana:devnet'],publicKey=new Uint8Array(32),account={address,publicKey,chains,features:[]},sign=async b=>Uint8Array.from(await window.__testSign([...b]));
 const w={version:'1.0.0',name:'Test Wallet',icon:'data:image/svg+xml,',chains,accounts:[account],features:{
  'standard:connect':{version:'1.0.0',connect:async()=>({accounts:[account]})},
  'solana:signMessage':{version:'1.0.0',signMessage:async({message})=>[{signedMessage:message,signature:await sign(message)}]},
  'solana:signTransaction':{version:'1.0.0',signTransaction:async({transaction})=>{const t=Uint8Array.from(transaction);t.set(await sign(t.slice(65)),1);return [{signedTransaction:t}]}}}};
 const cb=api=>api.register(w);window.addEventListener('wallet-standard:app-ready',e=>cb(e.detail));window.dispatchEvent(new CustomEvent('wallet-standard:register-wallet',{detail:cb}));
},{address:wallet.address});
const errors=[],wait=(p,ms)=>p.waitForTimeout(ms);let shots=0;
async function say(p,t,ms=3200){await p.evaluate(t=>{let d=document.getElementById('film');if(!d){d=document.createElement('div');d.id='film';d.setAttribute('aria-hidden','true');d.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;max-width:980px;padding:12px 22px;border-radius:14px;background:#08110fee;color:#fff;font:600 21px/1.35 system-ui;text-align:center;pointer-events:none';document.body.append(d)}d.textContent=t},t);await wait(p,ms)}
const mid=l=>l.evaluate(e=>e.scrollIntoView({block:'center'}));
const shot=async(p,n)=>{await p.screenshot({path:out+String(++shots).padStart(2,'0')+'-'+n+'.png'})};
const card=async(p,h,lines,ms)=>{await p.setContent('<body style="margin:0;height:100vh;display:grid;place-content:center;gap:14px;background:#08110f;color:#eef7f1;font:24px/1.45 system-ui;padding:0 120px"><h1 style="font-size:50px;margin:0">'+h+'</h1>'+lines.map(l=>'<p style="margin:0">'+l+'</p>').join('')+'</body>');await wait(p,ms)};
async function signIn(p,u){const l=check(await service.auth.admin.generateLink({type:'magiclink',email:u.email,options:{redirectTo:app+'/account'}}));try{await p.goto(l.properties.action_link,{waitUntil:'domcontentloaded'});await p.getByText('Signed in as '+u.email,{exact:true}).waitFor({timeout:30000})}catch{throw Error('Local sign-in failed')}}
const segments=[],close=async(p,n)=>{const v=p.video();await p.close();renameSync(await v.path(),out+n+'.webm');segments.push(n)};
const open=async c=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return p};
let page;
try{
 page=await open(mc);await card(page,'Playground OS · Lemuria Life',['Community work, checked by a person, provable on Solana.','<span style="opacity:.7;font-size:19px">The running app, driven by an automated browser with test accounts and a test wallet. Chain: '+where+'.</span>'],5500);
 await signIn(page,member);await page.goto(app+'/wallet');await page.getByRole('button',{name:'Connect Test Wallet'}).waitFor();
 await say(page,'1. A member links a wallet by signing a message. No payment, no custody.');await page.getByRole('button',{name:'Connect Test Wallet'}).click();
 await page.getByText('Verified devnet wallet linked to your account.',{exact:false}).waitFor({timeout:30000});await page.getByText('Verified devnet wallet linked to your account.',{exact:false}).scrollIntoViewIfNeeded();await wait(page,2500);await shot(page,'wallet-linked');
 await page.goto(app+'/missions');await page.getByRole('link',{name:title,exact:false}).first().waitFor();await say(page,'2. They choose a regenerative mission and accept it.',2500);await page.getByRole('link',{name:title,exact:false}).first().click();
 await page.getByRole('button',{name:'Accept mission',exact:true}).waitFor();await say(page,'2. They choose a regenerative mission and accept it.',2500);await page.getByRole('button',{name:'Accept mission',exact:true}).click();
 await page.waitForURL(u=>u.pathname==='/my-missions');await page.getByRole('button',{name:'Submit private evidence'}).click();await say(page,'3. They describe what they did. Evidence stays private.',800);
 await mid(page.getByLabel('Evidence for '+mission));await page.getByLabel('Evidence for '+mission).pressSequentially('Test evidence: a one-page water checklist for our shared kitchen, tried by two housemates for a week.',{delay:22});await shot(page,'evidence');await page.getByRole('button',{name:'Submit for review'}).click();await page.getByText('submitted · revision 1',{exact:true}).waitFor({timeout:30000});await wait(page,1800);await close(page,'part-1');
 const instance=check(await service.from('mission_instances').select('id').eq('participant',member.id).eq('mission_id',mission).single());check(await a.rpc('assign_review',{p_instance:instance.id,p_reviewer:steward.id}));
 page=await open(sc);await signIn(page,steward);await page.goto(app+'/steward-review');await page.getByRole('button',{name:mission+' · submitted · revision 1'}).click();await say(page,'4. A different person, a steward, reviews the evidence.');
 await mid(page.getByLabel('Review reason'));await page.getByLabel('Review reason').pressSequentially('Clear, useful and within the mission criteria.',{delay:22});await page.getByRole('button',{name:'verified',exact:true}).click();await page.getByText('Saved.',{exact:true}).waitFor();await wait(page,1800);await shot(page,'steward-verified');await close(page,'part-2');
 page=await open(mc);await page.goto(app+'/progress');const box=page.locator('#receipts');await box.getByRole('checkbox').waitFor({timeout:30000});await say(page,'5. The member has verified XP. XP is never a token.',3000);
 await mid(box);await say(page,'6. They choose to record a receipt. Only a sealed code goes on chain.',3500);await shot(page,'before-receipt');await box.getByRole('checkbox').check();await box.getByRole('button',{name:'Record with Test Wallet'}).click();
 await say(page,'The app sends it to '+where+'. Playground then reads the chain itself before it accepts it.',500);await box.getByText(/✓ On chain/).waitFor({timeout:100000});await box.getByText('Recorded on Solana and checked by Playground.').waitFor();await say(page,'7. Final on '+where+'.',4000);await shot(page,'receipt-final');
 const dl=page.waitForEvent('download');await box.getByRole('button',{name:'Save proof file'}).click();await (await dl).saveAs(out+'film-proof.json');
 const proof=JSON.parse(readFileSync(out+'film-proof.json','utf8')),run=f=>{const args=['scripts/verify-contribution-receipt.mjs',f,'--issuer',proof.issuer,...(network==='devnet'?[]:['--rpc',chain])];let t;try{t=execFileSync('node',args,{encoding:'utf8'})}catch(e){t=e.stdout}return {cmd:'$ node '+args.join(' '),t}};
 const good=run(out+'film-proof.json');assert.equal(JSON.parse(good.t).valid,true,good.t);writeFileSync(out+'changed.json',JSON.stringify({...proof,xp:9999}));const bad=run(out+'changed.json');assert.equal(JSON.parse(bad.t).valid,false);
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
 await page.setContent('<body style="margin:0;background:#0b0f14;color:#d6e2ea;font:17px/1.5 ui-monospace,monospace;padding:34px"><p style="font:600 24px system-ui;color:#fff;margin:0 0 14px">8. Anyone can check it without Playground: only the proof file and a Solana node</p><pre style="white-space:pre-wrap;word-break:break-all;margin:0">'+esc(good.cmd)+'\n<span style="color:#7ee2a0">'+esc(good.t)+'</span>\n# the same file with the XP changed to 9999\n<span style="color:#ff9d8a">'+esc(bad.t)+'</span></pre></body>');await wait(page,9000);await shot(page,'independent-check');
 await card(page,'What you just saw',['Wallet link, mission, human review, on-chain receipt, independent check.','<span style="opacity:.75">Built before the sprint: accounts, missions, steward review, wallet link.</span>','<span style="opacity:.75">Built in the sprint: multi-wallet support, on-chain receipts, chain verification, public verifier.</span>','<span style="opacity:.75">Not on: tokens, payments, mainnet.</span>'],8000);await close(page,'part-3');
 // Off camera: the same receipt on a phone.
 page=await open(mc);await page.setViewportSize({width:390,height:844});await page.goto(app+'/progress');const small=page.locator('#receipts');await small.getByText(/✓ On chain/).waitFor({timeout:30000});await mid(small);await wait(page,600);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=391,'no sideways scroll on a phone');await page.screenshot({path:out+'phone-receipt.png'});await page.close();
 assert.deepEqual(errors,[],'uncaught browser errors');
 const tx=await rpc(chain,'getTransaction',[proof.signature,{commitment:'finalized',encoding:'jsonParsed',maxSupportedTransactionVersion:0}]);
 writeFileSync(out+'chain-record.json',JSON.stringify({network,genesis:await rpc(chain,'getGenesisHash'),commit:process.env.GITHUB_SHA,signature:proof.signature,transaction:tx},null,1));
 console.log('PASS filmed journey on '+network+' signature '+proof.signature+' slot '+tx.slot);
}catch(e){if(page&&!page.isClosed()){await page.screenshot({path:out+'failed.png'}).catch(()=>{});console.log('Page text: '+(await page.locator('body').innerText().catch(()=>'')).slice(-1200))}throw e}
finally{await mc.close();await sc.close();await browser.close()}
writeFileSync(out+'list.txt',segments.map(s=>"file '"+s+".webm'").join('\n'));
execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',out+'list.txt','-vf','fps=25,format=yuv420p','-c:v','libx264','-crf','25','-preset','medium','-movflags','+faststart',out+'demo-'+network+'.mp4']);
const secs=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',out+'demo-'+network+'.mp4'],{encoding:'utf8'}));console.log('Film '+secs.toFixed(1)+' s');assert.ok(secs<180,'must stay under three minutes');
