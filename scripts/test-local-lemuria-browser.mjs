// The Lemuria join in a real browser: guest → email link → member → reload → sign out → sign in again.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
import {signInLink} from './fixtures/local-mail.mjs';
import {signedIn} from './fixtures/account-ui.mjs';
const url=process.env.API_URL,app='http://127.0.0.1:8080';assert.equal(url,'http://127.0.0.1:54321');
const service=createClient(url,process.env.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const emails=[],seen=new Set();await mkdir('artifacts/journey',{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const userId=async email=>ok(await service.auth.admin.listUsers({perPage:1000})).users.find(u=>u.email===email)?.id;
const rows=async id=>ok(await service.from('community_memberships').select('node_id').eq('user_id',id));

try{
 for(const [device,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1440,height:900}]]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  await context.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  page.on('pageerror',e=>errors.push(e.message));
  const shot=label=>page.screenshot({path:'artifacts/journey/'+device+'-l63-'+label+'.png'});
  const joinBox=page.locator('#join');
  // The email form, the message in the local mail catcher and the link are all real; the link is never printed.
  const send=async email=>{await page.getByLabel('Email',{exact:true}).fill(email);await page.getByRole('button',{name:'Send sign-in link',exact:true}).click()};
  const viaEmail=async email=>{await page.waitForTimeout(1100);await send(email);await page.getByText('Check your email for a sign-in link.',{exact:true}).waitFor();const l=await signInLink(email,seen);try{await page.goto(l.href,{waitUntil:'domcontentloaded'})}catch{throw Error('Sign-in link navigation failed')}return l};
  const signOut=async()=>{await page.goto(app+'/account');await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByRole('button',{name:'Send sign-in link'}).waitFor()};
  const email='l63-ui-'+crypto.randomUUID()+'@example.com',other='l63-ui-'+crypto.randomUUID()+'@example.com';emails.push(email,other);

  await page.goto(app+'/node/lemuria#join');
  // Wait for the actual route and ready sign-in form, not unrelated pending page loads.
  await Promise.all([
   page.waitForURL(u=>u.origin===app&&u.pathname==='/account'&&u.searchParams.get('next')==='join-lemuria',{waitUntil:'commit'}),
   joinBox.getByRole('link',{name:'Sign in to join',exact:true}).click({noWaitAfter:true}),
  ]);
  try{
   await page.getByRole('button',{name:'Send sign-in link',exact:true}).waitFor();
  }catch(error){
   // Guest-only screenshot, no auth links/tokens or credentials; report readiness without logging URL queries or text.
   const state=await page.evaluate(()=>({pathname:location.pathname,ready:document.readyState,hasRoot:!!document.getElementById('root'),headings:document.querySelectorAll('h1').length,forms:document.forms.length,canvases:document.querySelectorAll('canvas').length})).catch(()=>({unavailable:true}));
   console.log('Guest Join form did not become ready',JSON.stringify({device,state,pageErrorCount:errors.length}));
   await page.screenshot({path:'artifacts/journey/'+device+'-l63-join-form-failure.png',timeout:10000}).catch(()=>{});
   throw error;
  }
  // Hosted refuses unknown addresses while creation is off. Only this one answer is simulated.
  await page.route('**/auth/v1/otp**',r=>r.fulfill({status:422,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({code:422,error_code:'otp_disabled',msg:'Signups not allowed for otp'})}));
  await send(email);await page.getByText(/^New accounts are by invitation right now\./).waitFor();await shot('01-invite-only');
  await page.unroute('**/auth/v1/otp**');
  const first=await viaEmail(email);
  await joinBox.getByRole('button',{name:'Join Lemuria',exact:true}).waitFor({timeout:30000});
  assert.equal(new URL(page.url()).pathname,'/node/lemuria','the guest returns to the join step');
  const id=await userId(email);assert.ok(id);assert.deepEqual(await rows(id),[]);
  await joinBox.getByRole('checkbox').check();await joinBox.getByRole('button',{name:'Join Lemuria',exact:true}).click();
  await joinBox.getByText(/^Joined · on your Playground account\./).waitFor();await shot('02-joined');
  assert.deepEqual(await rows(id),[{node_id:'lemuria'}]);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('playground-lemuria-membership')).length),0,'nothing device-only');
  await page.reload();await joinBox.getByText(/^Joined · on your Playground account\./).waitFor();

  await signOut();
  try{await page.goto(first.href,{waitUntil:'domcontentloaded'})}catch{throw Error('Used-link navigation failed')}
  await page.getByText(/^That sign-in link has expired or was already used\./).waitFor();await shot('03-used-link');
  await page.goto(app+'/account');await viaEmail(other);await signedIn(page,other);
  const otherId=await userId(other);assert.ok(otherId&&otherId!==id);assert.deepEqual(await rows(otherId),[]);
  await page.getByText('You have not joined a verified community yet.',{exact:true}).waitFor();await shot('04-other-account');
  await signOut();
  await viaEmail(email);await signedIn(page,email);
  await page.goto(app+'/node/lemuria#join');await joinBox.getByText(/^Joined · on your Playground account\./).waitFor();await shot('05-member-after-login');
  await joinBox.getByRole('button',{name:'Leave Lemuria',exact:true}).click();await joinBox.getByRole('button',{name:'Join Lemuria',exact:true}).waitFor();
  assert.deepEqual(await rows(id),[]);assert.deepEqual(errors,[]);
  await context.close();console.log('PASS Lemuria browser membership',device);
 }
}finally{await browser.close();for(const e of emails){const id=await userId(e);if(id)await service.auth.admin.deleteUser(id)}}
