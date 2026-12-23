// Disposable loopback browser only. Synthetic accounts, no emails, external requests or hosted writes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,app=process.env.PLAYGROUND_TEST_APP_URL||'http://127.0.0.1:8080';assert.match(app,/^http:\/\/127\.0\.0\.1:[0-9]+$/);assert.equal(url,'http://127.0.0.1:54321');
const options={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,options);
const check=r=>{if(r.error)throw Error('Synthetic fixture operation failed');return r.data};const users=[];
async function account(role){const email='application-'+crypto.randomUUID()+'@example.com';const u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);if(role)check(await service.from('roles').insert({user_id:u.id,role}));return {id:u.id,email}}
async function signIn(page,u){const l=check(await service.auth.admin.generateLink({type:'magiclink',email:u.email,options:{redirectTo:app+'/account'}}));const link=new URL(l.properties.action_link);assert.ok(['127.0.0.1','localhost'].includes(link.hostname));assert.equal(link.port,'54321');try{await page.goto(link.href,{waitUntil:'domcontentloaded'});await page.getByText('Signed in as '+u.email,{exact:true}).waitFor({timeout:30000})}catch{throw Error('Synthetic sign-in failed')}}
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined});
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const a=await account(),b=await account(),admin=await account('admin'),name='Private browser fixture '+crypto.randomUUID();
  const contexts=await Promise.all([0,1,2].map(()=>browser.newContext({viewport})));
  try{
   for(const c of contexts)await c.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
   const [page,other,review]=await Promise.all(contexts.map(c=>c.newPage()));
   await signIn(page,a);await page.goto(app+'/community-applications');await page.getByRole('heading',{name:'Private application',exact:true}).waitFor();
   const submit=page.getByRole('button',{name:'Submit for review'});
   await page.getByRole('button',{name:'Next'}).waitFor();await page.getByLabel('Working project name').fill(name);await page.getByLabel('Broad region').selectOption('north-america');await page.getByLabel('Participation type').selectOption('community-founder');await page.getByRole('button',{name:'Next'}).click();await page.getByLabel('Regenerative vision').fill('Synthetic browser proposal, no personal data or actual land claim.');
   await page.getByRole('button',{name:'Next'}).click();assert.ok(await submit.isDisabled(),'Submit waits for consent');await page.getByRole('checkbox',{name:/I consent to private application review/}).check();await submit.click();
   await page.getByText('Application received for private review.').waitFor();const own=page.getByRole('article').filter({hasText:name});await own.getByText(/pending/).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=viewport.width+1);
   await signIn(other,b);await other.goto(app+'/community-applications');await other.getByText('No applications yet.').waitFor();assert.equal(await other.getByText(name,{exact:true}).count(),0);
   await signIn(review,admin);await review.goto(app+'/community-applications');await review.getByRole('heading',{name:'Private review queue'}).waitFor();const item=review.getByRole('article').filter({hasText:name});await item.getByRole('button',{name:'Accept for diligence'}).click();await item.getByText(/accepted for review/).waitFor();
   await page.reload();await page.getByRole('article').filter({hasText:name}).getByText(/accepted for review/).waitFor();
   assert.equal(check(await service.from('community_applications').select('status').eq('applicant',a.id).single()).status,'accepted_for_review');
   const anon=createClient(url,process.env.ANON_KEY,options);assert.ok(!JSON.stringify(check(await anon.rpc('public_nodes'))).includes(name));
   console.log('PASS private application browser consent, cross-user isolation, admin diligence, applicant status and no public node',viewport.width);
  }finally{for(const c of contexts)await c.close()}
 }
}finally{await browser.close();for(const id of users)check(await service.auth.admin.deleteUser(id))}
