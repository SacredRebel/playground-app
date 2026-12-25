import { chromium } from 'playwright';
import { mkdir,readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
// Pages keep second-rank tools in closed folds. Open them the way a person does, by their title line; `only` names one fold.
const openFolds=async(page,only)=>{const closed=page.locator('details:not([open]) > summary').filter(only?{hasText:only}:{});if(only)await closed.first().waitFor();for(let n=0;n<20&&await closed.count();n++)await closed.first().click();if(only)assert.equal(await closed.count(),0,only+' did not open')};
// P1: a page's small label waits behind its "i"; open it before reading the label.
// The page may still be arriving, so wait for its "i" instead of looking once.
const about=async page=>{const b=page.getByRole('button',{name:'More about this page'}).first();await b.waitFor();await b.click()};
const browser = await chromium.launch({ executablePath: process.env.PLAYGROUND_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir('artifacts/phase1', { recursive: true });
try {
  // Exercise actual Vite development transforms (including lovable-tagger), not a production preview.
  const dev=await createServer({mode:'development',server:{host:'127.0.0.1',port:4175,strictPort:true,open:false}});
  try {
    await dev.listen();
    for(const [name,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
      const page=await browser.newPage({viewport});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:4175/')&&r.status()>=500)errors.push('Dev response '+r.status()+': '+new URL(r.url()).pathname)});
      try{
        await page.goto('http://127.0.0.1:4175/projects',{waitUntil:'domcontentloaded'});
        await page.getByText('Sign in to create and reopen private projects. No wallet or token purchase is required.',{exact:true}).waitFor({timeout:60000});
        await page.getByRole('link',{name:'Sign in',exact:true}).filter({hasText:'Sign in'}).first().waitFor();
        assert.equal(await page.getByRole('button',{name:'New private project',exact:true}).count(),0);
        assert.equal(errors.length,0,errors.join('; '));
        await page.screenshot({path:'artifacts/phase1/'+name+'-dev-projects.png'});
        console.log('PASS actual Vite development /projects guest boundary',name);
      }finally{await page.close()}
    }
  }finally{await dev.close()}
  for (const [name, viewport] of Object.entries({ mobile: { width:390,height:844 }, desktop:{width:1440,height:900} })) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [label,route] of Object.entries({home:'/',dashboard:'/dashboard',connect:'/connect',assetStudio:'/asset-studio',worldBuilder:'/world-builder',settings:'/settings',wallet:'/wallet',trading:'/invest',projects:'/projects',zomes:'/zomes',account:'/account',privacy:'/privacy',avatar:'/avatar',higherSelf:'/higher-self',worldFrame:'/enter/lemuria',practice:'/higher-self/practice',missions:'/missions',pilot:'/missions/water-01',myMissions:'/my-missions',review:'/steward-review',progress:'/progress',challenges:'/challenges',challengeAdmin:'/challenge-admin',landAtlas:'/land-atlas',communities:'/communities',communityAdmin:'/community-admin',communityApplications:'/community-applications',help:'/help',worlds:'/worlds',legacyPortal:'/world-portal',legacySanctuary:'/worlds/lemurian-sanctuary',legacyGallery:'/worlds/gallery',legacyBmr:'/worlds/black-mountain',legacyFuture:'/worlds/future-earth',legacyBuilder:'/build-future-earth',legacySpatial:'/spatial',legacyDesign:'/community-design',legacyActivity:'/activity-studio',legacyPlay:'/play',legacyRegenerate:'/regenerate',embedGlobe:'/embed/globe',embedMissions:'/embed/missions'})) {
      // Host-shell test only; Worlds has its own real gameplay acceptance, not this fixture.
      if(label==='worldFrame')await page.route('https://worlds.lemuria.life/**',r=>r.fulfill({contentType:'text/html',body:"<title>World frame fixture</title><p id=\"input-state\" data-input-state=\"initial\">Frame shell test only</p><script>window.addEventListener('message',e=>{if(window.__ignoreWorldInput||e.origin!=='http://127.0.0.1:4173'||e.source!==parent||e.data?.protocol!=='playground.world-input.v1'||e.data?.kind!=='set')return;document.getElementById('input-state').dataset.inputState=e.data.paused?'paused':'resumed';parent.postMessage({...e.data,kind:'ack'},e.origin)});</script>"}));
      await page.goto('http://127.0.0.1:4173'+route, { waitUntil:'domcontentloaded' });
      if(label==='worldFrame'){
        const frame=page.locator('iframe[title="Lemuria Worlds"]');
        await frame.waitFor();const element=await frame.elementHandle();const initial=await frame.getAttribute('src');
        assert.match(initial,/^https:\/\/worlds\.lemuria\.life\/portal\/#character=/);
        await page.getByRole('navigation',{name:'Playground bar'}).getByRole('button',{name:'Phone',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Playground phone'});await dialog.waitFor();
        await dialog.getByText('Game confirmed movement is paused.',{exact:true}).waitFor();
        const child=page.frameLocator('iframe[title="Lemuria Worlds"]');await child.locator('[data-input-state="paused"]').waitFor();
        await dialog.getByRole('navigation',{name:'Phone apps'}).getByRole('button',{name:'Missions',exact:true}).click();
        assert.equal(await frame.getAttribute('tabindex'),'-1');
        assert.equal(await frame.getAttribute('src'),initial);
        assert.ok(await frame.evaluate((node,original)=>node===original,element));
        await dialog.getByRole('button',{name:'Close the phone'}).click();
        assert.equal(await frame.getAttribute('tabindex'),'0');
        await child.locator('[data-input-state="resumed"]').waitFor();
        const childPage=await element.contentFrame();assert.ok(childPage);await childPage.evaluate(()=>{window.__ignoreWorldInput=true});
        await page.getByRole('navigation',{name:'Playground bar'}).getByRole('button',{name:'Phone',exact:true}).click();
        await dialog.getByText('The game has not confirmed movement pause. Phone controls are available, but pause is unverified.',{exact:true}).waitFor();
        await dialog.getByRole('button',{name:'Close the phone'}).click();
        assert.equal(await frame.getAttribute('src'),initial);
        assert.ok(await frame.evaluate((node,original)=>node===original,element));
        await page.getByRole('navigation',{name:'Playground bar'}).getByRole('link',{name:'Home',exact:true}).click();
        await page.getByTestId('home-room').waitFor();
        await page.goto('http://127.0.0.1:4173/enter/lemuria');
        await frame.waitFor();
      }
      if(label==='home'){
        // First open on a device: the light, then the welcome in the page beside the globe. It can be left at once, and does not come back.
        const welcome=page.getByRole('region',{name:'Welcome to Playground'});await welcome.waitFor();
        await page.screenshot({path:'artifacts/phase1/'+name+'-onboarding.png'});
        await welcome.getByRole('button',{name:'Skip',exact:true}).or(welcome.getByRole('button',{name:'Continue as guest',exact:true})).first().click();
        await welcome.waitFor({state:'detached'});
        await page.reload({waitUntil:'domcontentloaded'});await page.locator('canvas').first().waitFor({state:'visible',timeout:30000});
        assert.equal(await welcome.count(),0,'the onboarding is shown once per device');
        console.log('PASS first-open onboarding: shown, skipped, not repeated',name);
      }
      if (label==='home') { await page.locator('canvas').first().waitFor({state:'visible',timeout:30000}); await page.waitForTimeout(1500);// Round 4.1 frame: from 640 px up the rail is the menu (the globe's menu button is phone-only).
const phone=viewport.width<640;if(phone)await page.getByRole('button',{name:'Open menu'}).click();const menu=phone?page.getByRole('region',{name:'Menu'}):page.getByRole('complementary',{name:'Playground'}).getByRole('navigation',{name:'Places'});await menu.waitFor();if(await menu.getByRole(phone?'heading':'link',phone?{level:3}:{}).count()>8)throw Error('Too many primary destinations');if(await menu.getByRole('link',{name:/Steward/}).count())throw Error('Steward leaked to guest menu');if(phone){await page.goBack();await menu.waitFor({state:'detached'});assert.equal(new URL(page.url()).pathname,'/','Back closes the menu and stays on the globe')}await page.goto('http://127.0.0.1:4173/node/lemuria',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:'Lemuria',exact:true}).first().waitFor();assert.equal(await page.getByRole('link',{name:'Enter Lemuria Worlds',exact:true}).getAttribute('href'),'/enter/lemuria');await page.keyboard.press('Escape');const perf=await page.evaluate(async()=>{const times=[];let last=performance.now();return await new Promise(resolve=>{const tick=(now)=>{times.push(now-last);last=now;if(times.length<90)requestAnimationFrame(tick);else{times.sort((a,b)=>a-b);resolve({frames:times.length,p50Ms:times[45],p95Ms:times[85],heapBytes:performance.memory?.usedJSHeapSize??null})}};requestAnimationFrame(tick)})});console.log('Globe synthetic viewport performance',name,JSON.stringify(perf)); }
      if(label==='connect'){await page.getByRole('heading',{name:'Connect',exact:true}).first().waitFor();await page.getByRole('heading',{name:'Private communication beta'}).first().waitFor();assert.equal(await page.getByRole('textbox',{name:'Private message'}).count(),0);}
      if(label==='assetStudio'){await page.getByRole('heading',{name:'Human & world asset studio'}).first().waitFor();await page.getByRole('button',{name:/Gathering space · modular colonnade/}).click();assert.match(await page.getByLabel('Asset production prompt').inputValue(),/sandstone colonnade/);await page.getByLabel('Source and license reviewed').check();await page.getByText(/1 \/ 7 self-reviewed/).waitFor();}
      if(label==='dashboard'){await about(page);await page.getByText(/Your Playground dashboard/).first().waitFor();await page.getByText('Local preview — accounts are not connected').waitFor();await page.getByRole('button',{name:/All of Playground/}).click();await page.getByRole('link',{name:/Connect inbox/}).waitFor();assert.equal(await page.getByRole('heading',{name:'Authorized review tools'}).count(),0);}
      if(label==='worldBuilder'){await page.getByRole('heading',{name:'World Builder'}).first().waitFor();await openFolds(page,'Save, reopen and starter layouts');await openFolds(page);await page.getByLabel('World name').fill('Browser garden');await page.getByRole('button',{name:'Save on this device'}).click();await page.getByText('Saved on this device.',{exact:true}).waitFor();await page.reload();await page.locator('#world-editor').waitFor();await openFolds(page);await page.getByText('Browser garden',{exact:true}).waitFor();await page.getByRole('button',{name:'Enter',exact:true}).first().click();await page.getByRole('heading',{name:'Explore Browser garden'}).first().waitFor();await page.getByRole('button',{name:'Move East'}).click();await page.getByRole('button',{name:'Return to editor'}).click();await page.locator('#world-editor').waitFor();await openFolds(page);const exportButton=page.getByRole('button',{name:'Export concept GLB'});await exportButton.waitFor({state:'visible'});let glb;try{[glb]=await Promise.all([page.waitForEvent('download'),exportButton.click(),page.getByText('Concept GLB exported; not construction geometry.',{exact:true}).waitFor()]);}catch(error){await page.screenshot({path:'artifacts/phase1/'+name+'-world-builder-export-failure.png'});const statuses=await page.getByRole('status').allTextContents();throw new Error('World Builder GLB export did not complete: '+statuses.join(' | '),{cause:error});}const path=await glb.path();const bytes=await readFile(path);assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);await page.getByRole('checkbox',{name:/I have rights to this model/}).check();await page.getByLabel('Import environment GLB').setInputFiles({name:'fixture.glb',mimeType:'model/gltf-binary',buffer:bytes});await page.getByText('Model imported for temple.',{exact:true}).waitFor({timeout:30000});await page.getByRole('button',{name:'Walk through this world'}).click();await page.getByRole('heading',{name:/Explore Example community layout/}).waitFor();await page.getByRole('button',{name:'Return to editor'}).click();await page.locator('#world-editor').waitFor();await openFolds(page);await page.getByRole('button',{name:'Remove imported asset'}).click();}
      if(label==='worldBuilder'){
        const started=Date.now();
        await page.getByRole('button',{name:'Start Personal home',exact:true}).click();await page.getByRole('alertdialog').getByRole('button',{name:'Start Personal home',exact:true}).click();
        const editor=page.locator('#world-editor');
        await editor.getByText('4 / 40 objects',{exact:true}).waitFor();
        const selected=editor.getByLabel('Selected asset');
        const assistant=page.getByRole('region',{name:'Ask & design'});
        const request=assistant.getByLabel('Design request');
        await assistant.getByRole('button',{name:'Describe selection'}).click();
        await assistant.getByText(/This is a local model, not surveyed land/).waitFor();
        assert.equal(await assistant.getByRole('button',{name:'Apply to draft'}).count(),0);
        const turn=editor.getByLabel('Turn (degrees)',{exact:true});
        const initialTurn=Number(await turn.inputValue()),targetTurn=initialTurn===45?60:45;
        await request.fill('rotate selected to '+targetTurn+' degrees');
        await assistant.getByRole('button',{name:'Preview request'}).click();
        await assistant.getByText(/Turn .* from .* to/).waitFor();
        await assistant.getByRole('heading',{name:'Compare before and after'}).first().waitFor();
        assert.equal(Number(await turn.inputValue()),initialTurn);
        await assistant.scrollIntoViewIfNeeded();
        await page.screenshot({path:'artifacts/phase1/'+name+'-v19-design-preview.png'});
        await assistant.getByRole('button',{name:'Apply to draft'}).click();
        assert.equal(Number(await turn.inputValue()),targetTurn);
        await editor.getByRole('button',{name:'Undo',exact:true}).click();
        assert.equal(Number(await turn.inputValue()),initialTurn);
        await request.fill('rotate selected to '+targetTurn+' degrees');
        await assistant.getByRole('button',{name:'Preview request'}).click();
        const previousSelection=await selected.inputValue();
        await selected.selectOption({index:1});
        if(await selected.inputValue()===previousSelection)await selected.selectOption({index:0});
        await assistant.getByText('Context changed. Preview the request again.').waitFor();
        assert.equal(await assistant.getByRole('button',{name:'Apply to draft'}).count(),0);
        await selected.selectOption(previousSelection);
        await request.fill('change roof material');
        await assistant.getByRole('button',{name:'Preview request'}).click();
        await assistant.getByText(/separate reviewed production tool/).waitFor();
        assert.equal(await assistant.getByRole('button',{name:'Apply to draft'}).count(),0);
        await assistant.getByRole('button',{name:'Discard preview'}).click();
        await assistant.getByRole('button',{name:'Prepare review brief'}).click();
        await assistant.getByRole('heading',{name:'Concept review brief'}).first().waitFor();
        assert.equal(await assistant.getByRole('button',{name:'Apply to draft'}).count(),0);
        assert.equal(await selected.locator('option').count(),4);
        console.log('V19 local design preview, explicit apply, undo, stale context and unsupported operation',name);

        await editor.getByRole('button',{name:'Duplicate object'}).click();
        assert.equal(await selected.locator('option').count(),5);
        await editor.getByRole('button',{name:'Undo',exact:true}).click();
        assert.equal(await selected.locator('option').count(),4);
        await editor.getByRole('button',{name:'Redo',exact:true}).click();
        assert.equal(await selected.locator('option').count(),5);
        await editor.getByRole('button',{name:'Remove selected asset'}).click();
        assert.equal(await selected.locator('option').count(),4);
        await editor.getByRole('button',{name:'Undo',exact:true}).click();
        assert.equal(await selected.locator('option').count(),5);
        await editor.getByLabel('Asset type').selectOption('garden');
        await editor.getByRole('button',{name:'Add asset',exact:true}).click();
        assert.equal(await selected.locator('option').count(),6);
        const move=editor.getByLabel('Left / right',{exact:true});
        await move.focus();await move.press('ArrowRight');
        assert.equal(Number(await move.inputValue()),1);
        await editor.getByLabel('Turn (degrees)',{exact:true}).press('ArrowRight');
        await editor.getByLabel('Size',{exact:true}).press('ArrowRight');
        await editor.getByLabel('World name').fill('V17 guided test');
        await editor.getByRole('button',{name:'Place on ground'}).click();
        assert.equal(await editor.getByRole('button',{name:'Place on ground'}).getAttribute('aria-pressed'),'true');
        await editor.getByRole('button',{name:'Cancel placement'}).click();
        const jsonDownload=page.waitForEvent('download');
        await editor.getByRole('button',{name:'Export layout JSON'}).click();
        const savedBytes=await readFile(await (await jsonDownload).path());
        const layout=JSON.parse(savedBytes.toString('utf8'));
        assert.equal(layout.status,'concept_only');assert.equal(layout.pieces.length,6);
        assert.deepEqual(layout.pieces.at(-1),{id:layout.pieces.at(-1).id,kind:'garden',x:1,z:0,rotation:15,scale:1.1});
        await editor.scrollIntoViewIfNeeded();
        await page.screenshot({path:'artifacts/phase1/'+name+'-v17-creator-edit.png'});
        await editor.getByRole('button',{name:'Preview on foot'}).click();
        const walk=page.getByRole('heading',{name:'Explore V17 guided test',exact:true}).locator('..');
        await walk.waitFor();
        const position=walk.getByRole('status');const before=await position.textContent();
        await walk.getByRole('button',{name:'Move East'}).click();
        assert.notEqual(await position.textContent(),before);
        await page.screenshot({path:'artifacts/phase1/'+name+'-v17-creator-walk.png'});
        await walk.getByRole('button',{name:'Return to editor'}).click();await page.locator('#world-editor').waitFor();await openFolds(page);
        const library=page.locator('#world-library');
        await library.getByRole('button',{name:'Save on this device'}).click();
        await library.getByText('Saved on this device.',{exact:true}).waitFor();
        await page.reload();await page.locator('#world-editor').waitFor();await openFolds(page);
        const row=library.getByText('V17 guided test',{exact:true}).locator('..');
        await row.getByRole('button',{name:'Edit',exact:true}).click();
        assert.equal(await editor.getByLabel('World name').inputValue(),'V17 guided test');
        assert.equal(await editor.getByLabel('Selected asset').locator('option').count(),6);
        const reexport=page.waitForEvent('download');await editor.getByRole('button',{name:'Export layout JSON'}).click();
        assert.deepEqual(JSON.parse((await readFile(await (await reexport).path())).toString('utf8')),layout);
        await editor.getByLabel('Import layout').setInputFiles({name:'copy.json',mimeType:'application/json',buffer:savedBytes});await page.getByRole('alertdialog').getByRole('button',{name:'Import',exact:true}).click();
        await editor.getByText('Concept layout imported as a new draft. Existing account copy is unchanged.',{exact:true}).waitFor();
        await editor.getByLabel('World name').fill('V17 imported copy');
        await library.getByRole('button',{name:'Save on this device'}).click();
        await library.getByText('V17 imported copy',{exact:true}).waitFor();
        await library.getByText('V17 guided test',{exact:true}).waitFor();
        console.log('V17 synthetic device creation, movement, reload, export and import copy',name,Date.now()-started,'ms; not a human timing');
      }
      if (label==='zomes') {
        await openFolds(page,'Earlier ideas');
        const tools=page.getByRole('region',{name:'Available creation tools'});
        await tools.getByRole('heading',{name:'MindForge · project tools',exact:true}).waitFor();
        await tools.getByRole('heading',{name:'Render · concept world tools',exact:true}).waitFor();
        assert.equal(await tools.getByRole('link',{name:'Open Projects',exact:true}).getAttribute('href'),'/projects');
        assert.equal(await tools.getByRole('link',{name:'Open World Builder',exact:true}).getAttribute('href'),'/world-builder');
        await page.getByText('These are roadmap examples, not live communities or installed apps.',{exact:true}).waitFor();
        assert.equal(await page.getByText(/^\d+ members$/).count(),0);
      }
      if (label==='settings') { await page.getByRole('tab',{name:'Connections'}).click(); await page.getByRole('button',{name:'Remove legacy browser credentials'}).waitFor(); }
      if (label==='account') { await about(page); await page.getByText('Your Playground identity').first().waitFor(); await page.getByText(/Preview mode — accounts are not connected/).waitFor(); }
      // Privacy, My missions and the land atlas live inside another page now: their old address opens that panel.
      if (label==='privacy') { const terms=page.getByRole('region',{name:/^Privacy and terms/});await terms.getByRole('heading',{name:'Your data'}).waitFor();await terms.getByRole('button',{name:'Draft · not approved terms'}).waitFor(); }
      if (label==='avatar') {await about(page);await page.getByText('Avatar Creation Studio').first().waitFor();}
      if (label==='higherSelf') { await page.getByRole('tab',{name:/Higher Self/}).click();await page.getByRole('heading',{name:'Create your Higher Self'}).first().waitFor(); await page.getByRole('tab',{name:/Name and card/}).click();await page.getByLabel('Character name').fill('Test explorer'); await page.getByRole('tab',{name:/Hair/}).click();await page.getByLabel('Hair style').selectOption('braids');await page.getByRole('tab',{name:/Face/}).click();await page.getByLabel('Ear shape').selectOption('human');await page.getByRole('tab',{name:/Outfit/}).click();await page.getByLabel('Clothing style').selectOption('steward');await page.getByRole('button',{name:'Save character'}).click(); await page.getByText('Saved on this device.').waitFor();await page.reload();assert.equal(await page.getByLabel('Hair style').inputValue(),'braids');assert.equal(await page.getByLabel('Clothing style').inputValue(),'steward'); if(process.env.TEST_STOCK_AVATARS==='1'){const manifest=JSON.parse(await readFile('src/character/data/stock-human-avatars.v1.json','utf8'));const item=manifest.assets[name==='mobile'?0:1];await page.route(item.url,async route=>{assert.equal(route.request().method(),'GET');assert.equal(route.request().headers().authorization,undefined);await route.fulfill({status:200,contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'http://127.0.0.1:4173'},body:await readFile('artifacts/phase1/stock-models/'+item.name)})});await page.getByRole('button',{name:item.label}).click();await page.getByRole('tab',{name:/Body/}).click();const importFold=page.locator('details').filter({has:page.locator('summary').getByText('Bring your own character',{exact:true})});assert.equal(await importFold.count(),1);assert.equal(await importFold.getAttribute('open'),null);await importFold.locator('summary').click();await importFold.getByText('Skinned rig detected',{exact:false}).waitFor({timeout:30000});await page.getByTestId('avatar-stage').locator('canvas').waitFor();await page.getByTestId('avatar-stage').scrollIntoViewIfNeeded();await page.screenshot({path:'artifacts/phase1/'+name+'-human-stock.png'});await page.getByRole('button',{name:'Walk',exact:true}).click();await page.getByRole('button',{name:'side',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Walk',exact:true}).getAttribute('aria-pressed'),'true');const pilotDownload=page.waitForEvent('download');await importFold.getByRole('button',{name:'Export animated pilot GLB'}).click();const pilotBytes=await readFile(await (await pilotDownload).path());assert.equal(pilotBytes.readUInt32LE(0),0x46546c67);assert.equal(pilotBytes.readUInt32LE(8),pilotBytes.length);await importFold.getByRole('button',{name:'Remove private model'}).click();} }
      if(label==='practice'){
        const practice=page.getByRole('region',{name:'Personal goals and daily practice'});
        const phoneFold=async()=>{if(viewport.width<640)await openFolds(page,'Personal goals')};
        await practice.waitFor();await phoneFold();
        await practice.getByLabel('Goal title').fill('Guest practice');
        await practice.getByRole('button',{name:'Save goal on device'}).click();
        await practice.getByText(/Nothing was uploaded/).waitFor();
        assert.equal(await practice.getByRole('button',{name:'Save goal to account'}).count(),0);
        await page.reload();await practice.waitFor();await phoneFold();
        await practice.getByRole('button',{name:'Guest practice · active'}).waitFor();
      }
      if (label==='missions') {await about(page);await page.getByText(/Regenerative missions/).first().waitFor();}
      if (label==='pilot') {await page.getByRole('heading',{name:'Observe your watershed'}).first().waitFor();const prep=page.getByRole('region',{name:'Mission preparation'});await prep.waitFor();assert.ok(await prep.getByRole('button',{name:'Download preparation packet'}).isDisabled());for(const check of await prep.getByRole('checkbox').all()) await check.check();const download=page.waitForEvent('download');await prep.getByRole('button',{name:'Download preparation packet'}).click();const packet=JSON.parse(await readFile(await (await download).path(),'utf8'));assert.equal(packet.status,'self_reported_preparation_only');assert.equal(packet.mission.id,'water-01');assert.equal(packet.verification,'independent_authorized_steward');}
      if(label==='myMissions') await page.getByRole('region',{name:/^My missions/}).getByText('Sign in to accept and submit published missions.',{exact:false}).waitFor();
      if(label==='progress'){await about(page);} if(label==='progress') await page.getByText('Your Higher Self evolution').first().waitFor();
      if(label==='embedGlobe'){await page.getByRole('heading',{name:'Community globe'}).first().waitFor();await page.locator('canvas').waitFor();} if(label==='embedMissions'){await page.getByText(/Regenerative missions/).first().waitFor();await page.getByText(/Draft preview — no active missions/).waitFor();}
      if(label==='landAtlas'){await page.getByRole('region',{name:/^Places and proposals/}).waitFor();await page.getByLabel('Select a research area').selectOption('europe');await page.getByRole('heading',{name:'Europe research region'}).first().waitFor();await page.getByRole('button',{name:'Communities',exact:true}).click();await page.getByLabel('Select a community').waitFor();}
      if(label==='help'){await about(page);} if(label==='help') await page.getByText('Playground help and safety').first().waitFor();
      if(label==='communityApplications'){await page.getByRole('heading',{name:'Propose a community'}).first().waitFor();await page.getByText('Preview only — private applications are not connected.').waitFor();if(await page.getByRole('button',{name:'Submit for review'}).count())throw Error('Preview application unexpectedly enabled');}
      if(label==='communities') await page.getByRole('heading',{name:'Regenerative communities'}).first().waitFor();
      if(label==='communityAdmin') await page.locator('[data-staff-only]').or(page.getByRole('heading',{name:'Community administration'})).first().waitFor();
      if(label==='challengeAdmin') await page.locator('[data-staff-only]').or(page.getByRole('heading',{name:'Challenge administration'})).first().waitFor();
      if(label==='challenges') {await about(page);await page.getByText('Teams & seasonal challenges').first().waitFor();}
      if(label==='review') await page.locator('[data-staff-only]').or(page.getByRole('heading',{name:'Steward review'})).first().waitFor();
      if(label==='wallet'){await page.getByRole('heading',{name:'Wallet',exact:true}).first().waitFor();await page.getByRole('button',{name:/Test network only/}).first().click();await page.getByText(/Solana devnet · test assets only/).waitFor();await page.getByRole('button',{name:'Connect a wallet'}).click();await page.getByText('Transfer / swap disabled').first().waitFor();if(await page.getByRole('button',{name:/Transfer|Send|Bridge/}).count())throw Error('Wallet action unexpectedly enabled');}
      if(label==='trading'){await page.getByRole('button',{name:'More about this page'}).first().click();await page.getByText(/Trading simulator/).first().waitFor();await page.getByRole('button',{name:/Practice only/}).first().click();await page.getByText(/Demo Data · deterministic/).waitFor();await openFolds(page,'Test budget check');await page.getByRole('button',{name:'Check simulated budget'}).click();await page.getByText('Simulation: fits available budget. No funds reserved.').waitFor();await page.getByLabel('Amount (USD)').fill('50');await page.getByRole('button',{name:'Review order'}).click();await page.getByText('Execute trade — disabled').first().waitFor();if(await page.getByRole('button',{name:/Execute trade/}).count())throw Error('Trade unexpectedly enabled');}
      if(label.startsWith('legacy')){await page.getByRole('heading',{name:'Lemuria',exact:true}).first().waitFor();assert.equal(new URL(page.url()).pathname,'/node/lemuria');assert.equal(await page.getByRole('link',{name:'Official site'}).getAttribute('href'),'https://lemuria.life');}
      const width=await page.evaluate(()=>document.documentElement.scrollWidth);if(['home','missions','pilot','account','higherSelf','myMissions','futureEarth','blackMountain'].includes(label))assert.ok(width<=viewport.width+1,label+' horizontal overflow');
      await page.screenshot({path:'artifacts/phase1/'+name+'-'+label+'.png'});
      if (errors.length) throw new Error(label+': '+errors.join('; '));
      console.log(name, label, 'rendered');
    }
    await page.close();
  }
} finally { await browser.close(); }
