import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,app='http://127.0.0.1:8080';assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),users=[];const check=r=>{if(r.error)throw Error(r.error.message);return r.data};
async function account(){const email='social-'+crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);assert.match(u.id,/^[a-f0-9-]{36}$/);return{id:u.id,email}}
async function signIn(page,user){const l=check(await service.auth.admin.generateLink({type:'magiclink',email:user.email,options:{redirectTo:app+'/account'}}));const link=new URL(l.properties.action_link);assert.ok(['127.0.0.1','localhost'].includes(link.hostname)&&link.port==='54321');try{await page.goto(link.href,{waitUntil:'domcontentloaded'});await page.getByText('Signed in as '+user.email,{exact:true}).waitFor({timeout:30000})}catch{throw Error('Local social browser login failed')}}
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});await mkdir('artifacts/journey',{recursive:true});
try{
 const a=await account(),b=await account();
 const ac=await browser.newContext({viewport:{width:1440,height:900}}),bc=await browser.newContext({viewport:{width:390,height:844}}),pa=await ac.newPage(),pb=await bc.newPage();
 for(const ctx of [ac,bc])await ctx.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 const errs=[];for(const p of [pa,pb])p.on('pageerror',e=>errs.push(e.message));
 await Promise.all([signIn(pa,a),signIn(pb,b)]);
 await pa.goto(app+'/connect');await pb.goto(app+'/connect');
 await pb.locator('code').first().waitFor({timeout:20000});const code=await pb.locator('code').first().textContent();assert.match(code??'',/^[a-f0-9-]{36}$/);
 await pa.locator('code').first().waitFor({timeout:20000});await pa.getByRole('textbox',{name:'Contact code'}).fill(code);await pa.getByRole('button',{name:'Request connection'}).click();await pb.getByRole('button',{name:'Accept',exact:true}).waitFor({timeout:20000});await pb.getByRole('button',{name:'Accept',exact:true}).click();
 await pa.getByRole('button',{name:'Message',exact:true}).waitFor({timeout:20000});await pa.getByRole('button',{name:'Message',exact:true}).click();await pa.getByRole('textbox',{name:'Private message'}).waitFor({timeout:20000});
 await pa.getByRole('textbox',{name:'Private message'}).fill('Private project collaboration');await pa.waitForTimeout(700);await pa.getByRole('button',{name:'Send',exact:true}).click();
 await pb.getByRole('button',{name:/Private conversation/}).waitFor({timeout:20000});await pb.getByRole('button',{name:/Private conversation/}).click();await pb.getByRole('log',{name:'Private conversation'}).getByText('Private project collaboration',{exact:true}).waitFor({timeout:20000});
 await pb.screenshot({path:'artifacts/journey/online-connect-mobile.png'});assert.deepEqual(errs,[]);await ac.close();await bc.close();console.log('PASS independent signed-in browsers, consented contact and private inbox');
}finally{await browser.close();for(const id of users)check(await service.auth.admin.deleteUser(id))}
