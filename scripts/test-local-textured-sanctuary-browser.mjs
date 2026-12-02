// Exact textured sanctuary browser acceptance. Disposable loopback only; no hosted accounts.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,app=process.env.PLAYGROUND_TEST_APP_URL||'http://127.0.0.1:8080';
assert.equal(url,'http://127.0.0.1:54321');assert.match(app,/^http:\/\/127\.0\.0\.1:[0-9]+$/);
const service=createClient(url,process.env.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const ids=[],contexts=[];const check=r=>{if(r.error)throw Error('Local fixture operation failed');return r.data};
const room='sanctuary-circle-v02';
function sql(query){execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-c',query],{stdio:'pipe'})}
async function account(alias,approved){const email='landscape-'+crypto.randomUUID()+'@example.com';const u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;assert.match(u.id,/^[0-9a-f-]{36}$/i);ids.push(u.id);if(approved)sql("insert into playground_private.world_room_members(room,user_id,alias) values('"+room+"','"+u.id+"','"+alias+"')");return {email,id:u.id,alias}}
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function signIn(u,viewport){const ctx=await browser.newContext({viewport});contexts.push(ctx);await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());const page=await ctx.newPage();const link=new URL(check(await service.auth.admin.generateLink({type:'magiclink',email:u.email,options:{redirectTo:app+'/account'}})).properties.action_link);assert.ok(['127.0.0.1','localhost'].includes(link.hostname));assert.equal(link.port,'54321');await page.goto(link.href,{waitUntil:'domcontentloaded'});await page.getByText('Signed in as '+u.email,{exact:true}).waitFor({timeout:30000});await page.getByLabel('Display name').fill(u.alias);await page.getByRole('button',{name:'Save profile'}).click();await page.getByText('Profile saved.',{exact:true}).waitFor();await page.reload();await page.getByText('Signed in as '+u.email,{exact:true}).waitFor();await page.waitForFunction(name=>document.querySelector('#display-name')?.value===name,u.alias);await page.goto(app+'/worlds/lemurian-sanctuary',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:'Lemurian Sanctuary',exact:true}).waitFor();await page.locator('canvas').first().waitFor({state:'visible'});await page.getByRole('button',{name:'Join approved sanctuary gathering'}).click();return page}
try{const a=await account('Landscape Alpha',true),b=await account('Landscape Beta',true),o=await account('Landscape Outsider',false);
 const pa=await signIn(a,{width:1440,height:900}),pb=await signIn(b,{width:390,height:844});
 const status=p=>p.getByLabel('Sanctuary online status');for(const p of [pa,pb])await status(p).getByText('Authorized online beta · server-validated room',{exact:true}).waitFor({timeout:30000});
 const peers=p=>p.getByRole('list',{name:'Sanctuary gathering travelers'});
 await peers(pa).getByText(/Landscape Beta/).waitFor({timeout:20000});await peers(pb).getByText(/Landscape Alpha/).waitFor({timeout:20000});
 await pa.getByRole('button',{name:'Move east'}).click();await peers(pb).getByText('Landscape Alpha · position 0.80, 0.00',{exact:true}).waitFor({timeout:20000});
 await pa.getByRole('textbox',{name:'World message'}).fill('Textured sanctuary fixture');await pa.getByRole('button',{name:'Send message',exact:true}).click();await pb.getByRole('log',{name:'World conversation'}).getByText('Textured sanctuary fixture',{exact:true}).waitFor({timeout:20000});
 const po=await signIn(o,{width:390,height:844});await status(po).getByText('Online room unavailable — access or network check required',{exact:true}).waitFor({timeout:20000});assert.equal(await peers(po).count(),0);assert.ok(await po.getByRole('textbox',{name:'World message'}).isDisabled());
 await po.context().close();contexts.splice(contexts.indexOf(po.context()),1);
 mkdirSync('artifacts/journey',{recursive:true});await pa.screenshot({path:'artifacts/journey/textured-sanctuary-desktop.png',fullPage:true});await pb.screenshot({path:'artifacts/journey/textured-sanctuary-mobile.png',fullPage:true});
 await pb.getByRole('button',{name:'Leave social room'}).click();await peers(pa).getByText(/Landscape Beta/).waitFor({state:'detached',timeout:20000});console.log('PASS profile persistence, two authorized landscape browser sessions, movement, chat, outsider denial and leave');
}finally{for(const ctx of contexts)await ctx.close().catch(()=>{});await browser.close();for(const id of ids)check(await service.auth.admin.deleteUser(id))}
