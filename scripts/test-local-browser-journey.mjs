// Loopback-only authenticated integration; no real accounts, external mail or production data.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createClient} from '@supabase/supabase-js';
import {accountRow,signedIn} from './fixtures/account-ui.mjs';
const url=process.env.API_URL,app=process.env.PLAYGROUND_TEST_APP_URL||'http://127.0.0.1:8080';assert.match(app,/^http:\/\/127\.0\.0\.1:[0-9]+$/);assert.equal(url,'http://127.0.0.1:54321');
const options={auth:{persistSession:false,autoRefreshToken:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,options);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};
const photo=Buffer.from('/9j/4QAbRXhpZgAAUFJJVkFURV9HUFNfRklYVFVSRf/gABBKRklGAAEBAAABAAEAAP/bAEMACAYGBwYFCAcHBwkJCAoMFA0MCwsMGRITDxQdGh8eHRocHCAkLicgIiwjHBwoNyksMDE0NDQfJzk9ODI8LjM0Mv/bAEMBCQkJDAsMGA0NGDIhHCEyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMv/AABEIAAQABAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AKlFFFcx82f/2Q==','base64');
const users=[],nodes=[];
async function account(role){
 const email='journey-'+crypto.randomUUID()+'@example.com';
 const u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);
 if(role)check(await service.from('roles').insert({user_id:u.id,role}));
 return {id:u.id,email};
}

async function signIn(page,user){
 const l=check(await service.auth.admin.generateLink({type:'magiclink',email:user.email,options:{redirectTo:app+'/account'}}));
 const link=new URL(l.properties.action_link);assert.ok(['127.0.0.1','localhost'].includes(link.hostname));assert.equal(link.port,'54321');
 // Never print the magic link/token or attach browser traces.
 try{await page.goto(link.href,{waitUntil:'domcontentloaded'});await signedIn(page,user.email)}catch{throw Error('Local browser magic-link sign-in failed')}
 const role=accountRow(page,'Role');
 await role.getByText(/^(participant|steward)$/).waitFor();
 assert.equal(await role.count(),1,'exactly one account role row');
 assert.equal(check(await service.from('profiles').select('id,public_opt_in').eq('id',user.id).single()).public_opt_in,false);
}
// U-07 clusters globe markers, so a synthetic regional pin need not be a standalone button.
// Exercise the supported Explore directory and real shared community card without bypassing UI or auth.
async function openCommunity(page,device){
 const name='Local journey fixture '+device;
 await page.goto(app+'/explore?view=list&kind=all');
 await page.getByText('Published community directory',{exact:true}).waitFor({timeout:30000});
 await page.getByRole('textbox',{name:'Search communities'}).fill(name);
 const card=page.getByRole('article').filter({has:page.getByRole('heading',{name,exact:true})});
 await card.getByText('Verified',{exact:true}).waitFor();
 // P3: a card has one button, "Open", and its details open in place, under it.
 await card.getByRole('button',{name:/^Open\b/}).click({timeout:30000});
 const dialog=page.getByRole('region',{name:name+' card'});
 await dialog.getByRole('heading',{name,exact:true}).waitFor();
 await dialog.getByText('Verified',{exact:true}).waitFor();
}
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts/journey',{recursive:true});
try{
 const admin=await account('admin'),steward=await account('steward');
 const l=check(await service.auth.admin.generateLink({type:'magiclink',email:admin.email}));const a=createClient(url,process.env.ANON_KEY,options);check(await a.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token}));
 for(const [device,viewport,missionId] of [['mobile',{width:390,height:844},'education-03'],['desktop',{width:1440,height:900},'technology-01']]){
  const participant=await account(),node='journey-'+device;
  const mission=check(await service.from('missions').select('id,version,title,xp').eq('id',missionId).eq('version',1).single());
  check(await a.from('missions').update({status:'published',capacity:10,ends_at:'2099-01-01'}).eq('id',missionId).eq('version',1));
  check(await service.from('nodes').insert({id:node,name:'Local journey fixture '+device,description:'Synthetic test community. No real-world access.',region:device==='mobile'?'south-america':'north-america',status:'verified',source_url:'https://example.com',consent_confirmed:true,verification_confirmed:true,public_opt_in:true,node_type:'community'}));nodes.push(node);
  check(await a.rpc('set_community_mission',{p_node:node,p_mission:missionId,p_version:1,p_link:true}));
  const context=await browser.newContext({viewport,reducedMotion:'reduce'}),staffContext=await browser.newContext({viewport});const page=await context.newPage(),review=await staffContext.newPage(),errors=[];
  // Block unrelated third-party requests; local auth/API/asset server only.
  for(const ctx of [context,staffContext])await ctx.route('**/*',route=>{const u=new URL(route.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)?route.continue():route.abort()});
  for(const pg of [page,review])pg.on('pageerror',e=>errors.push(e.message));
  const shot=async(pg,label)=>{const width=await pg.evaluate(()=>document.documentElement.scrollWidth);assert.ok(width<=viewport.width+1,'Horizontal overflow: '+label);await pg.screenshot({path:'artifacts/journey/'+device+'-'+label+'.png'})};
  await signIn(page,participant);await shot(page,'01-account');await page.getByRole('link',{name:'Create your Higher Self'}).click();
  await page.getByRole('tab',{name:'Name and card',exact:true}).click();await page.getByLabel('Character name').fill('Local explorer');await page.getByRole('button',{name:'Save character',exact:true}).click();await page.getByText('Higher Self saved to your account. Your body choice stays on this device.',{exact:true}).waitFor();await shot(page,'02-avatar');
  assert.equal(check(await service.from('higher_selves').select('name').eq('user_id',participant.id).single()).name,'Local explorer');
  // B-06 uses the authenticated local backend only after explicit account actions.
  await page.goto(app+'/higher-self/practice');
  const practice=page.getByRole('region',{name:'Personal goals and daily practice'});
  // PhoneFold uses native collapsed details below 640px. Exercise its actual visible summary,
  // rather than forcing hidden fields or changing the responsive app behavior.
  const openPracticeEditor=async(title,field)=>{
    const input=practice.getByLabel(field,{exact:true});
    await practice.waitFor();
    if(device==='mobile'){
      const summary=practice.locator('summary').filter({has:page.getByText(title,{exact:true})});
      await summary.waitFor();assert.equal(await summary.count(),1);
      const panel=summary.locator('..');
      if(await panel.getAttribute('open')===null)await summary.click();
      assert.notEqual(await panel.getAttribute('open'),null,'Phone practice editor must be expanded by its summary');
    }
    await input.waitFor({state:'visible'});
  };
  await openPracticeEditor('Personal goals','Goal title');
  await practice.getByLabel('Goal title').fill('Read for ten minutes');
  await practice.getByRole('button',{name:'Save goal on device'}).click();
  await practice.getByText('Personal practice saved on this device. Nothing was uploaded.').waitFor();
  assert.equal(check(await service.from('personal_goals').select('goal_id').eq('user_id',participant.id)).length,0);
  await openPracticeEditor('Daily check-in','Practice minutes');
  await practice.getByLabel('Practice minutes').fill('10');
  await practice.getByLabel('Practice completed').check();
  await practice.getByLabel('Private reflection (optional)').fill('Synthetic local test');
  await practice.getByRole('button',{name:'Save check-in on device'}).click();
  assert.equal(check(await service.from('personal_practice_checkins').select('practice_date').eq('user_id',participant.id)).length,0);
  await page.reload();
  await openPracticeEditor('Personal goals','Goal title');
  await openPracticeEditor('Daily check-in','Practice minutes');
  await practice.getByRole('button',{name:'Read for ten minutes · active'}).click();
  assert.equal(await practice.getByLabel('Practice minutes').inputValue(),'10');
  await practice.getByRole('button',{name:'Save goal to account'}).click();
  await practice.getByText('Goal saved to your private account.').waitFor();
  await practice.getByRole('button',{name:'Save check-in to account'}).click();
  await practice.getByText('Daily practice saved to your private account.').waitFor();
  assert.equal(check(await service.from('personal_goals').select('title').eq('user_id',participant.id).single()).title,'Read for ten minutes');
  assert.equal(check(await service.from('personal_practice_checkins').select('minutes').eq('user_id',participant.id).single()).minutes,10);
  page.once('dialog',d=>d.accept());
  await practice.getByRole('button',{name:'Clear device practice'}).click();
  await practice.getByRole('button',{name:'Load account practice (replace editor)'}).click();
  await practice.getByRole('button',{name:'Read for ten minutes · active'}).waitFor();
  assert.equal(await practice.getByLabel('Practice minutes').inputValue(),'10');
  await shot(page,'02-personal-practice');
  // Private project workspace, actual disposable Auth and B-10 service, no external requests.
  const projectName='Local private project '+device, editedName=projectName+' revised', cancelledName='Cancelled project '+device;
  await page.goto(app+'/guide');
  await page.locator('summary',{hasText:'Other ways in'}).click();
  await page.getByRole('link',{name:'Plan a private project',exact:true}).click();
  await page.waitForURL(u=>u.origin===app&&u.pathname==='/projects');
  await page.getByRole('button',{name:'New private project',exact:true}).click();
  await page.getByLabel('Project name').fill(cancelledName);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'New private project',exact:true}).click();
  await page.getByLabel('Project name').fill(projectName);
  await page.getByLabel('Description',{exact:true}).fill('Synthetic private workspace test.');
  await page.getByRole('button',{name:'Create project',exact:true}).click();
  await page.getByRole('button',{name:'Open saved project',exact:true}).click();
  await page.getByRole('heading',{name:projectName,exact:true}).waitFor();
  const beforeProject=check(await service.from('project_records_v1').select('id,revision').eq('owner_id',participant.id).eq('title',projectName).single());
  assert.equal(check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id).eq('title',cancelledName)).length,0);
  await page.reload();
  await page.getByRole('button',{name:projectName,exact:true}).click();
  await page.getByRole('heading',{name:projectName,exact:true}).waitFor();
  await page.getByRole('button',{name:'Edit details',exact:true}).click();
  await page.getByLabel('Project name').fill(editedName);
  // Let the real authorized request commit, but simulate losing its response.
  const saveRpc='**/rest/v1/rpc/save_project_v1';
  const loseResponse=async route=>{const response=await route.fetch();assert.ok(response.ok(),'Fixture write must commit before losing response');await route.abort('failed')};
  await page.route(saveRpc,loseResponse);
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await page.getByText('Service unavailable. Reload before retrying; a write may already have completed.',{exact:true}).waitFor();
  await page.unroute(saveRpc,loseResponse);
  assert.ok(await page.getByRole('button',{name:'Save changes',exact:true}).isDisabled());
  await page.getByRole('button',{name:'Check saved record',exact:true}).click();
  await page.getByRole('button',{name:'Open current record',exact:true}).waitFor();
  await page.getByRole('button',{name:'Return and reload',exact:true}).click();
  await page.getByRole('heading',{name:editedName,exact:true}).waitFor();
  const afterProject=check(await service.from('project_records_v1').select('id,revision,title').eq('owner_id',participant.id).eq('id',beforeProject.id).single());
  assert.equal(afterProject.revision,beforeProject.revision+1);assert.equal(afterProject.title,editedName);
  await shot(page,'02-private-project-recovered');
  // Real B-10 task creation; retry the exact same UUID/payload after a committed lost response.
  let taskName='Plan the next step '+device;
  const taskComposer=page.getByRole('region',{name:'Create a private task'});
  await taskComposer.getByLabel('Describe your project goal').fill(taskName+'\nReview the outcome');
  await taskComposer.getByRole('button',{name:'Draft task suggestions'}).click();
  await taskComposer.getByRole('button',{name:'Use suggestion 1',exact:true}).click();
  assert.equal(await taskComposer.getByLabel('Task title').inputValue(),taskName);
  assert.equal(check(await service.from('project_tasks_v1').select('id').eq('project_id',beforeProject.id)).length,0);
  await taskComposer.getByLabel('Task description').fill('Review the private project plan.');
  const taskRpc='**/rest/v1/rpc/save_project_task_v1';
  await page.route(taskRpc,loseResponse);
  await taskComposer.getByRole('button',{name:'Save task',exact:true}).click();
  await taskComposer.getByText('Service unavailable. Reload before retrying; a write may already have completed.',{exact:true}).waitFor();
  await page.unroute(taskRpc,loseResponse);
  assert.ok(await taskComposer.getByRole('button',{name:'Save task',exact:true}).isDisabled());
  await taskComposer.getByRole('button',{name:'Retry same task request',exact:true}).click();
  await taskComposer.getByText('Task saved to your private account.',{exact:true}).waitFor();
  const taskRows=check(await service.from('project_tasks_v1').select('id,title,revision').eq('project_id',beforeProject.id));
  assert.equal(taskRows.length,1);assert.equal(taskRows[0].title,taskName);assert.equal(taskRows[0].revision,0);
  // Scope to the persisted title and revision, not the button removed in edit mode.
  const taskRow=page.getByRole('listitem').filter({has:page.getByText(taskName,{exact:true})}).filter({has:page.getByText('Active · Task revision 0',{exact:true})});
  await taskRow.getByRole('button',{name:'Edit task',exact:true}).waitFor();
  assert.equal(await taskRow.count(),1);
  try{
    await taskRow.getByRole('button',{name:'Edit task',exact:true}).click();
    const editTitle=taskRow.getByLabel('Edit task title',{exact:true});
    await editTitle.waitFor();
    assert.equal(await editTitle.inputValue(),taskName);
    assert.equal(await taskRow.getByRole('button',{name:'Edit task',exact:true}).count(),0);
    await shot(page,'14-task-edit-open');
    taskName+=' revised';
    await editTitle.fill(taskName);
    await taskRow.getByRole('button',{name:'Save task changes',exact:true}).click();
  }catch(error){await shot(page,'14-task-edit-failed');throw error}
  const revisedTask=page.getByRole('listitem').filter({has:page.getByText(taskName,{exact:true})});
  await revisedTask.getByText('Active · Task revision 1',{exact:true}).waitFor();
  const taskAfter=check(await service.from('project_tasks_v1').select('id,title,revision').eq('project_id',beforeProject.id).single());
  assert.equal(taskAfter.id,taskRows[0].id);assert.equal(taskAfter.title,taskName);assert.equal(taskAfter.revision,1);
  const journal=page.getByRole('region',{name:'Write a private journal entry'});
  // Controlled textarea text may change the label's text content; the accessible textbox name is stable.
  const journalInput=journal.getByRole('textbox',{name:'Journal entry',exact:true});
  const journalText='Private planning note '+device;
  // Journal rows are append-only (no revision column). Capture the actual submitted UUID,
  // assert one immutable row and unchanged parent revision, and distinguish composer from readback.
  const readJournal=async()=>check(await service.from('project_logs_v1').select('id,project_id,task_id,body,created_at').eq('project_id',beforeProject.id));
  assert.deepEqual(await readJournal(),[]);
  await journalInput.waitFor();assert.equal(await journalInput.count(),1);
  await journalInput.fill(journalText);
  const [journalRequest]=await Promise.all([
    page.waitForRequest(req=>req.method()==='POST'&&new URL(req.url()).pathname==='/rest/v1/rpc/append_project_log_v1'),
    journal.getByRole('button',{name:'Save journal entry',exact:true}).click()
  ]);
  const journalPayload=journalRequest.postDataJSON();
  assert.match(journalPayload.p_id,/^[0-9a-f-]{36}$/i);
  assert.equal(journalPayload.p_project,beforeProject.id);assert.equal(journalPayload.p_task,null);assert.equal(journalPayload.p_body,journalText);
  await journal.getByText('Journal entry saved to your private account.',{exact:true}).waitFor();
  const journalRows=await readJournal();assert.equal(journalRows.length,1);
  const journalSaved=journalRows[0];
  assert.equal(journalSaved.id,journalPayload.p_id);assert.equal(journalSaved.project_id,beforeProject.id);
  assert.equal(journalSaved.task_id,null);assert.equal(journalSaved.body,journalText);assert.ok(journalSaved.created_at);
  assert.deepEqual(check(await service.from('project_records_v1').select('id,revision,title').eq('id',beforeProject.id).single()),afterProject);
  const savedJournal=page.getByRole('heading',{name:'Project journal',exact:true}).locator('..');
  const journalReadback=savedJournal.getByRole('listitem').getByText(journalText,{exact:true});
  try{
    await page.getByText(taskName,{exact:true}).waitFor();
    await journalReadback.waitFor();
    assert.equal(await savedJournal.getByRole('listitem').count(),1);
    assert.equal(await journalReadback.count(),1);
    assert.equal(await journalInput.count(),1);
    assert.equal(await journalInput.inputValue(),journalText);
    assert.ok(await journalInput.isDisabled());
    await shot(page,'14-private-task-and-journal');
    await journal.getByRole('button',{name:'Add another journal entry',exact:true}).click();
    assert.equal(await journalInput.inputValue(),'');
    assert.ok(await journalInput.isEnabled());
    assert.equal(await journalReadback.count(),1);
    assert.deepEqual(await readJournal(),[journalSaved]);
  }catch(error){await shot(page,'14-journal-readback-failed');throw error}
  console.log('PASS immutable journal identity, exactly one saved row, unchanged project revision and composer reset',device,JSON.stringify({id:journalSaved.id,project_id:journalSaved.project_id,count:journalRows.length,project_revision:afterProject.revision}));
  console.log('PASS private task lost-response replay, exact-one task, journal append and visible readback',device);
  await page.getByRole('button',{name:'All private projects',exact:true}).click();
  await page.getByRole('button',{name:editedName,exact:true}).waitFor();
  assert.equal(check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id)).length,1);
  console.log('PASS private workspace cancel, create, reload, lost-response recovery and exactly one revision',device);
   // Real local create commits; response is lost; same tab reload must recover the existing record.
   const ideaName='Design idea · Cloister residence';
   await page.goto(app+'/explore/black-mountain?residence=cloister');
   await page.getByLabel(/Your design idea/).fill('Synthetic private design note');
   await page.route(saveRpc,loseResponse);
   await page.getByRole('button',{name:'Save private design idea',exact:true}).click();
   await page.getByRole('alert').filter({hasText:'Check Projects before trying again'}).waitFor();
   await page.unroute(saveRpc,loseResponse);
   const idea=check(await service.from('project_records_v1').select('id,revision').eq('owner_id',participant.id).eq('title',ideaName).single());
   assert.equal(idea.revision,0);
   await page.reload();
   await page.getByRole('button',{name:'Save private design idea',exact:true}).click();
   await page.getByText('Saved privately to your Projects as “'+ideaName+'”.',{exact:true}).waitFor();
   await page.getByRole('link',{name:'Open Projects',exact:true}).first().click();
   await page.getByRole('button',{name:ideaName,exact:true}).click();
   await page.getByRole('heading',{name:ideaName,exact:true}).waitFor();
   await page.getByText(/My note: Synthetic private design note/).waitFor();
   assert.equal(check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id)).length,2);
   assert.equal(check(await service.from('project_records_v1').select('revision').eq('id',idea.id).single()).revision,0);
   await shot(page,'02-residence-recovered');
   const baseCount=check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id)).length;
  // User-mediated spatial proposal file; no cross-origin access, no new table.
  const spatial={schema:1,kind:'local-design-proposal',authority:'proposal',property:'black-mountain',source_generated:'2026-12-08',source_sha256:'a'.repeat(64),scenario:'phase-1',object:{id:'estate-1',type:'estate_home',scenario:'phase-1'},object_scope:'snapshot-only; not a permanent registry reference',idea:'Compare courtyard options',created_at:'2026-12-08T21:00:00.000Z',status:'unsubmitted'};
  // The import control is on the private-project list, not the residence detail.
  await page.getByRole('button',{name:'All private projects',exact:true}).click();
  await page.getByRole('heading',{name:'Bring a local design proposal',exact:true}).waitFor();
  const file=page.getByLabel('Local proposal JSON',{exact:true});
  assert.equal(await file.count(),1);
  const upload=record=>file.setInputFiles({name:'proposal.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
  await upload({...spatial,authority:'verified'});await page.getByRole('alert').filter({hasText:'Nothing was saved.'}).waitFor();
  await upload(spatial);await page.getByText(/Source SHA-256 \(file supplied; NOT independently verified\)/).waitFor();
  assert.equal(check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id)).length,baseCount);
  await page.getByRole('button',{name:'Use proposal in new private project'}).click();
  assert.equal(await page.getByLabel('Project name').inputValue(),'Design proposal — black-mountain');
  assert.match(await page.getByLabel('Description',{exact:true}).inputValue(),/Compare courtyard options/);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id)).length,baseCount);
  await upload(spatial);await page.getByRole('button',{name:'Use proposal in new private project'}).click();
  await page.getByRole('button',{name:'Create project',exact:true}).click();
  await page.getByRole('button',{name:'Open saved project',exact:true}).click();
  await page.getByRole('heading',{name:'Design proposal — black-mountain',exact:true}).waitFor();
  await shot(page,'02-spatial-proposal-saved');
  await page.reload();await page.getByRole('button',{name:'Design proposal — black-mountain',exact:true}).click();
  await page.getByRole('heading',{name:'Design proposal — black-mountain',exact:true}).waitFor();
  await page.getByText(/Compare courtyard options/).waitFor();
  assert.equal(check(await service.from('project_records_v1').select('id').eq('owner_id',participant.id)).length,baseCount+1);
  const savedProposal=check(await service.from('project_records_v1').select('id,revision,title,description').eq('owner_id',participant.id).eq('title','Design proposal — black-mountain').single());
  assert.equal(savedProposal.revision,0);
  assert.match(savedProposal.description,/Compare courtyard options/);
  assert.match(savedProposal.description,/NOT independently verified/);
  assert.match(savedProposal.description,/conceptual only/);
  console.log('PASS local spatial proposal preview, cancel, explicit save and reopen',device);


  await openCommunity(page,device);
  await page.getByRole('button',{name:'Join community',exact:true}).click();await page.getByText('Joined · private account membership only.').waitFor();await shot(page,'03-community');
  await page.getByRole('link',{name:mission.title,exact:false}).click();
  await page.getByRole('button',{name:'Accept mission',exact:true}).click();
  // The current app frame uses the place title "Missions" and selected tab "Mine".
  // Check the real destination AND the accepted instance, not a stale page-title string.
  try{
    await page.waitForURL(url=>url.origin===app&&url.pathname==='/my-missions');
    await page.getByRole('heading',{name:'Missions',level:1,exact:true}).waitFor();
    const mine=page.getByRole('navigation',{name:'Missions tabs'}).getByRole('link',{name:'Mine',exact:true});
    await mine.waitFor();assert.equal(await mine.getAttribute('aria-current'),'page');
    const accepted=page.getByRole('article').filter({has:page.getByRole('heading',{name:missionId+' · v1',exact:true})});
    await accepted.getByText('accepted · revision 0',{exact:true}).waitFor();
    await accepted.getByRole('button',{name:'Submit private evidence',exact:true}).waitFor();
    const acceptedRow=check(await service.from('mission_instances').select('id,state,revision').eq('participant',participant.id).eq('mission_id',missionId).eq('version',1).single());
    assert.equal(acceptedRow.state,'accepted');assert.equal(acceptedRow.revision,0);
    await shot(page,'03-mission-accepted');
    console.log('PASS authenticated mission acceptance, canonical instance and Mine tab',device);
  }catch(error){await shot(page,'mission-acceptance-failed');throw error}
  const missionRpc='**/rest/v1/rpc/my_missions';
  const outage=route=>route.abort('failed');
  await page.route(missionRpc,outage);
  await page.goto(app+'/dashboard');
  await page.getByText('Your missions are unavailable right now. No mission status has been confirmed.').waitFor();
  await page.unroute(missionRpc,outage);
  await page.getByRole('button',{name:'Retry active missions'}).click();
  await page.getByRole('link',{name:missionId,exact:true}).waitFor();
  await page.goto(app+'/my-missions');
  await page.getByRole('button',{name:'Submit private evidence'}).click();await page.getByLabel('Evidence for '+missionId).fill('Local synthetic evidence for '+missionId+' on '+device+', demonstrating the consented test mission only. No personal or location information.');
  await page.getByLabel(/Optional JPEG evidence/).setInputFiles({name:'fixture.jpg',mimeType:'image/jpeg',buffer:photo});await shot(page,'04-evidence');await page.getByRole('button',{name:'Submit for review'}).click();
  try{await page.getByText('submitted · revision 1',{exact:true}).waitFor({timeout:30000})}catch{await shot(page,'submission-failed');const alert=await page.getByRole('alert').allTextContents();throw Error('Synthetic submission did not reach submitted: '+alert.join(' ').slice(0,300))};await shot(page,'05-submitted');
  const instance=check(await service.from('mission_instances').select('id').eq('participant',participant.id).eq('mission_id',missionId).single());
  check(await a.rpc('assign_review',{p_instance:instance.id,p_reviewer:steward.id}));
  await signIn(review,steward);await review.goto(app+'/steward-review');await review.getByRole('button',{name:missionId+' · submitted · revision 1'}).click();await review.getByRole('button',{name:'View private photo, if attached'}).click();await review.getByRole('img',{name:'Private submitted evidence'}).waitFor();await shot(review,'06-steward-evidence');await review.getByLabel('Review reason').fill('Independent synthetic fixture review; criteria satisfied.');await review.getByRole('button',{name:'verified',exact:true}).click();await review.getByText('Saved.',{exact:true}).waitFor();await shot(review,'07-approved');
  // Verify canonical total on both surfaces, with the explicit verified-XP label.
  const verifiedLabel=new RegExp(' · '+mission.xp+' verified XP$');
  await page.goto(app+'/dashboard');
  await page.getByRole('link',{name:'Evolve',exact:true}).click();
  await page.getByText(/First Step/).waitFor();
  await page.getByText(verifiedLabel).first().waitFor();
  const paths=page.getByRole('region',{name:'Your evolution paths'});
  for(const name of ['Learning','Creativity','Regeneration','Community','Personal practice','Exploration'])await paths.getByRole('heading',{name,exact:true}).waitFor();
  await shot(page,'08-progress');
  await page.reload();
  await page.getByText(verifiedLabel).first().waitFor();
  await page.goto(app+'/account');
  // Scope membership to the profile's actual list, not the duplicated rail tooltip.
  const memberships=page.getByRole('heading',{name:'My communities',exact:true}).locator('..');
  const memberName='Local journey fixture '+device;
  // The name link is inside p > div; Leave is a sibling of that inner div.
  const memberRow=memberships.locator(':scope > div').filter({has:page.getByRole('link',{name:memberName,exact:true})});
  await memberRow.getByRole('link',{name:memberName,exact:true}).waitFor();
  assert.equal(await memberRow.count(),1,'exactly one membership row');
  const leave=memberRow.getByRole('button',{name:'Leave',exact:true});
  assert.equal(await leave.count(),1,'exactly one Leave button in membership row');
  await leave.waitFor();
  await page.getByText(verifiedLabel).first().waitFor();await shot(page,'09-profile');
  // Open the existing holographic phone from the home room.
  await page.goto(app+'/home');await page.getByTestId('home-room').waitFor();
  await page.keyboard.press('p');
  const phone=page.getByRole('dialog',{name:'Playground phone'});
  // V29-D (6300337) labels the phone's evolve app "Higher Self"; the screen and its assertions are unchanged.
  await phone.getByRole('button',{name:'Higher Self',exact:true}).click();
  assert.equal(await phone.getByRole('button',{name:'Higher Self',exact:true}).getAttribute('aria-pressed'),'true');
  for(const name of ['Virtual gameplay','Private personal development','Independently verified contributions'])await phone.getByRole('heading',{name,exact:true}).waitFor();
  await phone.getByText(mission.xp+' verified XP · 1 verified mission',{exact:true}).waitFor();
  await shot(page,'09-evolve-phone');
  await phone.getByRole('button',{name:'Close the phone'}).click();
  await phone.waitFor({state:'hidden'});
  console.log('PASS V17 six paths, exact reviewed XP after reload and holographic phone',device);
  await openCommunity(page,device);await page.getByText('Your mission status: verified',{exact:true}).waitFor();await shot(page,'10-community-progress');
  assert.equal(check(await service.from('verified_contributions').select('instance_id').eq('participant',participant.id)).length,1);
  // The same browser must not retain the prior account's XP or private practice after logout.
  await page.goto(app+'/account');
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByRole('button',{name:'Send sign-in link'}).waitFor();
  await page.goto(app+'/progress');
  await page.getByRole('link',{name:'Sign in',exact:true}).first().waitFor();
  assert.equal(await page.getByText(verifiedLabel).count(),0);
  const other=await account();
  await signIn(page,other);
   await page.goto(app+'/projects');
   await page.getByRole('button',{name:'New private project',exact:true}).waitFor();
   await page.getByText('Nothing saved yet.',{exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:editedName,exact:true}).count(),0);
   assert.equal(await page.getByRole('button',{name:ideaName,exact:true}).count(),0);
   assert.equal(await page.getByRole('button',{name:'Design proposal — black-mountain',exact:true}).count(),0);
   const otherLink=check(await service.auth.admin.generateLink({type:'magiclink',email:other.email}));
   const otherClient=createClient(url,process.env.ANON_KEY,options);
   const otherSession=check(await otherClient.auth.verifyOtp({type:'email',token_hash:otherLink.properties.hashed_token}));
   assert.equal(otherSession.user.id,other.id);
   for(const [id,revision] of [[beforeProject.id,afterProject.revision],[idea.id,idea.revision],[savedProposal.id,savedProposal.revision]]){
    assert.deepEqual(check(await otherClient.from('project_records_v1').select('id').eq('id',id)),[]);
    const denied=await otherClient.rpc('save_project_v1',{p_id:id,p_expected:revision,p_title:'Forbidden synthetic edit',p_description:'',p_archive:false});
    assert.ok(denied.error,'Foreign project RPC must reject');
   }
  assert.deepEqual(check(await otherClient.from('project_tasks_v1').select('id').eq('project_id',beforeProject.id)),[]);
  assert.deepEqual(check(await otherClient.from('project_logs_v1').select('id').eq('project_id',beforeProject.id)),[]);
   const deniedTask=await otherClient.rpc('save_project_task_v1',{p_project:beforeProject.id,p_id:taskAfter.id,p_expected:taskAfter.revision,p_title:'Forbidden synthetic task edit',p_description:'',p_archive:false});
   assert.ok(deniedTask.error,'Foreign task RPC must reject');
   const deniedLog=await otherClient.rpc('append_project_log_v1',{p_project:beforeProject.id,p_task:null,p_id:crypto.randomUUID(),p_body:'Forbidden synthetic journal entry'});
   assert.ok(deniedLog.error,'Foreign journal RPC must reject');
   assert.deepEqual(check(await service.from('project_tasks_v1').select('id,title,revision').eq('project_id',beforeProject.id).single()),taskAfter);
   assert.deepEqual(await readJournal(),[journalSaved]);
   const unchanged=check(await service.from('project_records_v1').select('id,revision,title').eq('id',beforeProject.id).single());
   assert.deepEqual(unchanged,afterProject);
   const unchangedIdea=check(await service.from('project_records_v1').select('id,revision,title').eq('id',idea.id).single());
   assert.equal(unchangedIdea.revision,idea.revision);assert.equal(unchangedIdea.title,ideaName);
   assert.deepEqual(check(await service.from('project_records_v1').select('id,revision,title,description').eq('id',savedProposal.id).single()),savedProposal);
   await shot(page,'12-project-isolation');
  await page.goto(app+'/progress');
  await page.getByText(/Seed · 0 verified XP$/).waitFor();
  assert.equal(await page.getByText(verifiedLabel).count(),0);
  await page.goto(app+'/higher-self/practice');
  await openPracticeEditor('Personal goals','Goal title');
  assert.equal(await practice.getByRole('button',{name:'Read for ten minutes · active'}).count(),0);
  await page.goto(app+'/account');
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByRole('button',{name:'Send sign-in link'}).waitFor();
  await signIn(page,participant);
  await page.goto(app+'/progress');await page.getByText(verifiedLabel).first().waitFor();
  assert.equal(check(await service.from('verified_contributions').select('instance_id').eq('participant',participant.id)).length,1);
  await shot(page,'11-reloaded-own-progress');
   await page.goto(app+'/projects');
   await page.getByRole('button',{name:editedName,exact:true}).click();
   await page.getByRole('heading',{name:editedName,exact:true}).waitFor();
   await page.getByRole('button',{name:'All private projects',exact:true}).click();
   await page.getByRole('button',{name:ideaName,exact:true}).click();
   await page.getByRole('heading',{name:ideaName,exact:true}).waitFor();
   const restored=check(await service.from('project_records_v1').select('id,revision,title').eq('owner_id',participant.id));
   assert.equal(restored.length,baseCount+1);
   assert.equal(restored.find(p=>p.id===savedProposal.id)?.revision,savedProposal.revision);
   await page.getByRole('button',{name:'All private projects',exact:true}).click();
   await page.getByRole('button',{name:savedProposal.title,exact:true}).click();
   await page.getByRole('heading',{name:savedProposal.title,exact:true}).waitFor();
   await page.getByText(/Compare courtyard options/).waitFor();
   assert.deepEqual(check(await service.from('project_records_v1').select('id,revision,title,description').eq('id',savedProposal.id).single()),savedProposal);
   await shot(page,'13-proposal-owner-reopen');
   assert.equal(restored.find(p=>p.id===beforeProject.id)?.revision,afterProject.revision);
   assert.equal(restored.find(p=>p.id===idea.id)?.revision,0);
   await shot(page,'13-project-owner-reopen');
   await page.getByRole('button',{name:'All private projects',exact:true}).click();
   await page.getByRole('button',{name:editedName,exact:true}).click();
   await page.getByRole('heading',{name:editedName,exact:true}).waitFor();
   await page.getByText(taskName,{exact:true}).waitFor();
   await journalReadback.waitFor();
   assert.equal(await savedJournal.getByRole('listitem').count(),1);
   assert.equal(await journalReadback.count(),1);
   assert.deepEqual(await readJournal(),[journalSaved]);
  // Archive and restore through the same owner RPC; archived records remain readable.
  await page.getByRole('button',{name:'Edit details',exact:true}).click();
  await page.getByRole('checkbox',{name:'Archive project',exact:true}).check();
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await page.getByRole('button',{name:'Open saved project',exact:true}).click();
  await page.getByText('Archived · Revision '+(afterProject.revision+1),{exact:true}).waitFor();
  assert.equal(await page.getByRole('region',{name:'Create a private task'}).count(),0);
  await page.getByRole('button',{name:'Edit details',exact:true}).click();
  await page.getByRole('checkbox',{name:'Archive project',exact:true}).uncheck();
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await page.getByRole('button',{name:'Open saved project',exact:true}).click();
  await page.getByText('Active · Revision '+(afterProject.revision+2),{exact:true}).waitFor();
  await page.getByRole('region',{name:'Create a private task'}).waitFor();
  const archiveRestored=check(await service.from('project_records_v1').select('revision,archived_at').eq('id',beforeProject.id).single());
  assert.equal(archiveRestored.archived_at,null);assert.equal(archiveRestored.revision,afterProject.revision+2);
  await shot(page,'15-restored-private-project');
   // Archive and restore the same task through its existing editor.
   for(const [archiveTask,expectedRevision] of [[true,2],[false,3]]){
     const row=page.getByRole('listitem').filter({has:page.getByText(taskName,{exact:true})});
     await row.getByRole('button',{name:'Edit task',exact:true}).waitFor();
     assert.equal(await row.count(),1);
     await row.getByRole('button',{name:'Edit task',exact:true}).click();
     await row.getByRole('checkbox',{name:'Archive task',exact:true}).setChecked(archiveTask);
     await row.getByRole('button',{name:'Save task changes',exact:true}).click();
     await row.getByText((archiveTask?'Archived':'Active')+' · Task revision '+expectedRevision,{exact:true}).waitFor();
     const stored=check(await service.from('project_tasks_v1').select('id,title,revision,archived_at').eq('project_id',beforeProject.id).single());
     assert.equal(stored.id,taskAfter.id);assert.equal(stored.title,taskName);assert.equal(stored.revision,expectedRevision);
     assert.equal(Boolean(stored.archived_at),archiveTask);
   }
   assert.deepEqual(await readJournal(),[journalSaved]);
   await shot(page,'16-restored-private-task');
   console.log('PASS residence interrupted create and reload; foreign reads/writes denied; owner records restored',device);
  console.log('PASS V17 same-browser logout, second account zero XP, private practice isolation and original-account recovery',device);
  assert.equal(errors.length,0,'Unexpected uncaught browser error');await context.close();await staffContext.close();console.log('PASS authenticated participant/steward browser journey',device);
 }
}finally{await browser.close();/* Disposable database is discarded by the existing CI cleanup. */}
