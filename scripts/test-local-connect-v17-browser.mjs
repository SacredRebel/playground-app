// Recovered from archived PR #40 (676dfdca), extended for V17 recovery.
// Requires the reviewed V2 candidate in an isolated disposable local Supabase and
// an app started with the two existing Connect flags. Never run against hosted.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
import {accountRow,signedIn} from './fixtures/account-ui.mjs';
const url=process.env.API_URL,app='http://127.0.0.1:8080';
assert.equal(url,'http://127.0.0.1:54321');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY,'Local credentials required');
const opts={auth:{persistSession:false,autoRefreshToken:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),users=[];
const checked=r=>{assert.ok(!r.error,'Local Auth/database operation failed');return r.data;};
async function account(role){
 const email='social-v17-'+crypto.randomUUID()+'@example.com';
 const u=checked(await service.auth.admin.createUser({email,email_confirm:true})).user;
 users.push(u.id);
 if(role)checked(await service.from('roles').insert({user_id:u.id,role}));
 return {id:u.id,email};
}
async function signIn(page,user){
 const l=checked(await service.auth.admin.generateLink({type:'magiclink',email:user.email,options:{redirectTo:app+'/account'}}));
 const link=new URL(l.properties.action_link);
 assert.equal(link.origin,url);
 try{
  await page.goto(link.href,{waitUntil:'domcontentloaded'});
  await signedIn(page,user.email);
 }catch{throw Error('Local browser sign-in failed');}
}
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const shotDir='artifacts/journey/v17-social';
await mkdir(shotDir,{recursive:true});
const visible=async locator=>locator.waitFor({state:'visible',timeout:25000});
const absent=async locator=>locator.waitFor({state:'hidden',timeout:25000});
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const input=page=>page.getByRole('textbox',{name:'Private message'});
const log=page=>page.getByRole('log',{name:'Private conversation'});
const dm=page=>page.getByRole('button',{name:/Private conversation/});
const ready=page=>visible(page.locator('code').first());
const pause=page=>page.waitForTimeout(750);
const msg=(page,text)=>log(page).getByText(text,{exact:true});
const screenshot=(page,name)=>page.screenshot({path:shotDir+'/'+name+'.png',mask:[page.locator('code')]});
try{
 const a=await account(),b=await account(),steward=await account('steward');
 assert.equal(new Set([a.id,b.id,steward.id]).size,3);
 const ac=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const bc=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const sc=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const pa=await ac.newPage(),pb=await bc.newPage(),ps=await sc.newPage(),errors=[];
 for(const ctx of [ac,bc,sc])await ctx.route('**/*',route=>{
  const origin=new URL(route.request().url()).origin;
  return origin===url||origin===app?route.continue():route.abort();
 });
 for(const page of [pa,pb,ps])page.on('pageerror',()=>errors.push('Uncaught page error'));
 await Promise.all([signIn(pa,a),signIn(pb,b),signIn(ps,steward)]);
 await visible(accountRow(ps,'Role').getByText('steward',{exact:true}));
 await Promise.all([pa.goto(app+'/connect'),pb.goto(app+'/connect'),ps.goto(app+'/connect')]);
 await Promise.all([ready(pa),ready(pb),ready(ps)]);
 const code=await pb.locator('code').first().textContent();
 assert.match(code??'',/^[a-f0-9-]{36}$/);
 await pa.getByRole('textbox',{name:'Contact code'}).fill(code);
 await button(pa,'Request connection').click();
 await visible(button(pb,'Accept'));await button(pb,'Accept').click();
 await visible(button(pa,'Message'));await button(pa,'Message').click();
 await visible(input(pa));await pause(pa);

 // Two transport failures: before dispatch, then after a successful server commit.
 const beforeText='V17 disposable retry fixture',afterText='V17 disposable receipt fixture';
 const beforeIds=[],afterIds=[];let committed=false,transportFailure=false;
 await ac.route(url+'/rest/v1/rpc/playground_connect_action',async route=>{
  if(route.request().method()!=='POST')return route.continue();
  const body=route.request().postDataJSON();
  if(body?.p_action!=='send')return route.continue();
  const p=body.p_data;
  if(p?.text===beforeText){
   beforeIds.push(p.id);
   if(beforeIds.length===1)return route.abort('failed');
  }
  if(p?.text===afterText){
   afterIds.push(p.id);
   if(afterIds.length===1){
    try{
     const response=await route.fetch({maxRedirects:0});
     const result=await response.json();
     committed=response.ok()&&Array.isArray(result.messages)&&result.messages.some(m=>m.id===p.id&&m.mine&&m.text===p.text);
    }catch{transportFailure=true;}
    return route.abort('failed');
   }
  }
  return route.continue();
 });
 await input(pa).fill(beforeText);await button(pa,'Send').click();
 await visible(button(pa,'Retry message'));
 assert.equal(await input(pa).isDisabled(),true);
 await button(pa,'Retry message').click();
 await visible(msg(pa,beforeText));assert.equal(await msg(pa,beforeText).count(),1);
 assert.equal(beforeIds.length,2);assert.equal(beforeIds[0],beforeIds[1]);assert.match(beforeIds[0],/^[a-f0-9-]{36}$/);
 await visible(dm(pb));await dm(pb).click();await visible(msg(pb,beforeText));
 assert.equal(await msg(pb,beforeText).count(),1);
 await pause(pa);await input(pa).fill(afterText);await button(pa,'Send').click();
 await visible(msg(pa,afterText));await visible(msg(pb,afterText));
 assert.equal(committed,true);assert.equal(transportFailure,false);assert.equal(afterIds.length,1);
 assert.equal(await msg(pa,afterText).count(),1);assert.equal(await msg(pb,afterText).count(),1);
 await absent(button(pa,'Retry message'));
 assert.equal(await dm(ps).count(),0,'Steward must not see nonmember conversation');
 await screenshot(pa,'01-connect-desktop');await screenshot(pb,'02-connect-mobile');

 // Offline clears the private view; reconnect restores only authorized data.
 await ac.setOffline(true);await absent(log(pa));
 await ac.setOffline(false);await visible(msg(pa,afterText));
 await pause(pb);await button(pb,'Block').click();
 await absent(dm(pb));await absent(dm(pa));
 assert.equal(await pa.getByText(afterText,{exact:true}).count(),0);
 assert.equal(await pb.getByText(afterText,{exact:true}).count(),0);
 await screenshot(pb,'03-blocked-mobile');
 assert.deepEqual(errors,[]);
 await Promise.all([ac.close(),bc.close(),sc.close()]);
 console.log('PASS V17 independent local browsers, stable retry ID, committed-but-lost receipt, steward nonmember privacy, offline/reconnect and bilateral block');
}finally{
 await browser.close();
 for(const id of users)checked(await service.auth.admin.deleteUser(id));
}
