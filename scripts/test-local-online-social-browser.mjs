import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,app=process.env.PLAYGROUND_TEST_APP_URL||'http://127.0.0.1:8080';assert.match(app,/^http:\/\/127\.0\.0\.1:[0-9]+$/);assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),users=[];const check=r=>{if(r.error)throw Error(r.error.message);return r.data};
const sql=s=>execFileSync('docker',['exec','-i','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:s});
async function account(){const email='social-'+crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);assert.match(u.id,/^[a-f0-9-]{36}$/);return{id:u.id,email}}
async function signIn(page,user){const l=check(await service.auth.admin.generateLink({type:'magiclink',email:user.email,options:{redirectTo:app+'/account'}}));const link=new URL(l.properties.action_link);assert.ok(['127.0.0.1','localhost'].includes(link.hostname)&&link.port==='54321');try{await page.goto(link.href,{waitUntil:'domcontentloaded'});await page.getByText('Signed in as '+user.email,{exact:true}).waitFor({timeout:30000})}catch{throw Error('Local social browser login failed')}}
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});await mkdir('artifacts/journey',{recursive:true});
try{
 const a=await account(),b=await account();sql("insert into playground_private.world_room_members(room,user_id,alias) values ('lemuria-sanctuary','"+a.id+"','Social A'),('lemuria-sanctuary','"+b.id+"','Social B')");
 const ac=await browser.newContext({viewport:{width:1440,height:900}}),bc=await browser.newContext({viewport:{width:390,height:844}}),pa=await ac.newPage(),pb=await bc.newPage();
 for(const ctx of [ac,bc])await ctx.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 const errs=[];for(const p of [pa,pb])p.on('pageerror',e=>errs.push(e.message));
 await Promise.all([signIn(pa,a),signIn(pb,b)]);
 const panel=p=>p.getByRole('complementary',{name:'World social controls'});
 for(const p of [pa,pb]){await p.goto(app+'/world-portal');await p.getByRole('button',{name:'Enter Lemuria',exact:true}).click();await p.getByRole('button',{name:'Join multiplayer world',exact:true}).click()}
 for(const p of [pa,pb])await panel(p).getByText('1 travelers',{exact:true}).waitFor({timeout:30000});
 await pb.getByRole('button',{name:'Move east'}).click();await pb.getByText(/position 1, 0/).waitFor({timeout:20000});
 await panel(pa).getByRole('button',{name:'People',exact:true}).click();await panel(pa).getByText(/1.0 world units/).waitFor({timeout:20000});await panel(pa).getByRole('button',{name:'Chat',exact:true}).click();
 // Poll requests can occupy the transport briefly; retry only the unacknowledged send.
 await pa.getByRole('textbox',{name:'World message'}).fill('Independent browser sanctuary');
 for(let i=0;i<6;i++){await pa.getByRole('button',{name:'Send message'}).click();if(await pa.getByRole('textbox',{name:'World message'}).inputValue()==='')break;await pa.waitForTimeout(350)}
 await pb.getByRole('log').getByText('Independent browser sanctuary',{exact:true}).waitFor({timeout:20000});
 await pa.screenshot({path:'artifacts/journey/online-sanctuary-desktop.png'});await pb.screenshot({path:'artifacts/journey/online-sanctuary-mobile.png'});
 await pb.getByRole('button',{name:'Leave social room'}).click();await panel(pa).getByText('0 travelers',{exact:true}).waitFor({timeout:20000});
 await pa.goto(app+'/connect');await pb.goto(app+'/connect');
 await pb.locator('code').first().waitFor({timeout:20000});const code=await pb.locator('code').first().textContent();assert.match(code??'',/^[a-f0-9-]{36}$/);
 await pa.locator('code').first().waitFor({timeout:20000});await pa.getByRole('textbox',{name:'Contact code'}).fill(code);await pa.getByRole('button',{name:'Request connection'}).click();await pb.getByRole('button',{name:'Accept',exact:true}).waitFor({timeout:20000});await pb.getByRole('button',{name:'Accept',exact:true}).click();
 await pa.getByRole('button',{name:'Message',exact:true}).waitFor({timeout:20000});await pa.getByRole('button',{name:'Message',exact:true}).click();
 await pa.getByRole('textbox',{name:'Private message'}).fill('Private project collaboration');await pa.waitForTimeout(700);await pa.getByRole('button',{name:'Send',exact:true}).click();
 await pb.getByRole('button',{name:/Private conversation/}).waitFor({timeout:20000});await pb.getByRole('button',{name:/Private conversation/}).click();await pb.getByRole('log',{name:'Private conversation'}).getByText('Private project collaboration',{exact:true}).waitFor({timeout:20000});
 await pb.screenshot({path:'artifacts/journey/online-connect-mobile.png'});assert.deepEqual(errs,[]);await ac.close();await bc.close();console.log('PASS independent signed-in browsers, online room presence/movement/chat/departure and private inbox');
}finally{await browser.close();for(const id of users)check(await service.auth.admin.deleteUser(id))}
