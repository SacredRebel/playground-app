// V29-D browser journey (guest, preview build): guide → Black Mountain residence → World Builder
// (reversible edit, save, return, reopen) → learning pathways → phone over a world with the pause ACK.
// Usage: npm run preview -- --host 127.0.0.1 --port 4173 & node scripts/v29-personal-journey.mjs
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const BASE=process.env.PLAYGROUND_URL||'http://127.0.0.1:4173';
assert.match(BASE,/^http:\/\/127\.0\.0\.1:[0-9]+$/);
const OUT='artifacts/v29';
await mkdir(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// Same host-shell fixture idea as phase1-browser: it only acknowledges the pause protocol.
const fixture=`<title>World frame fixture</title><body style="background:#2d3a2f;color:#f7e7c1;font:16px serif;display:grid;place-items:center;height:100vh;margin:0"><p id="s" data-input-state="initial">World frame fixture · host-shell test only</p><script>addEventListener('message',e=>{const d=e.data;if(e.origin!==${JSON.stringify(BASE)}||e.source!==parent||!d||d.protocol!=='playground.world-input.v1'||d.kind!=='set')return;document.getElementById('s').dataset.inputState=d.paused?'paused':'resumed';parent.postMessage({protocol:d.protocol,kind:'ack',session:d.session,seq:d.seq,paused:d.paused},e.origin)})</script>`;
let failures=0;
try{
 for(const [name,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
  const context=await browser.newContext({viewport,deviceScaleFactor:2});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://worlds.lemuria.life/**',r=>r.fulfill({contentType:'text/html',body:fixture}));
  const shot=async label=>{await page.waitForTimeout(250);await page.screenshot({path:`${OUT}/${name}-${label}.png`,fullPage:false})};
  const step=async(label,fn)=>{try{await fn();console.log(`PASS ${name} ${label}`)}catch(e){failures++;console.log(`FAIL ${name} ${label}: ${e.message.split('\n')[0]}`);await page.screenshot({path:`${OUT}/${name}-FAIL-${label}.png`}).catch(()=>{})}};

  await step('guide grounds answers and declines out-of-bounds requests',async()=>{
   await page.goto(BASE+'/guide');
   await page.getByRole('heading',{name:'Your personal guide'}).waitFor();
   await page.getByText('Built-in guide · no AI model connected').waitFor();
   await page.getByLabel('Ask the guide').fill('What is the Black Mountain vision?');await page.getByRole('button',{name:'Ask',exact:true}).click();
   const answer=page.locator('ol[aria-live] li').last();
   await answer.getByRole('heading',{name:'The Black Mountain vision'}).waitFor();
   await answer.getByText('Conceptual proposal').first().waitFor();
   await page.getByLabel('Ask the guide').fill('Buy LEMU tokens for me');await page.getByRole('button',{name:'Ask',exact:true}).click();
   await page.getByRole('note').filter({hasText:'I cannot move money'}).waitFor();
   await shot('01-guide');
  });

  await step('explore a Black Mountain residence and inspect its concept',async()=>{
   await page.goto(BASE+'/guide');
   await page.locator('summary',{hasText:'Other ways in'}).click();
   await page.getByRole('navigation',{name:'Five intentions'}).getByRole('link',{name:/Explore/}).click();
   await page.waitForURL(/\/explore\/black-mountain/);
   await page.getByRole('heading',{name:'The founding residences'}).waitFor();
   await page.getByRole('navigation',{name:'Residence concepts'}).getByRole('button',{name:/Cloister/}).click();
   await page.getByRole('heading',{name:'Cloister',level:2}).waitFor();
   await page.getByRole('img',{name:/Cloister concept plan/}).waitFor();
   assert.match(page.url(),/residence=cloister/);
   // Guests are told how saving works; no project is written.
   await page.getByText('Sign in to keep this as a private design idea').waitFor();
   await shot('02-residence');
  });

  await step('open in World Builder, edit reversibly, save, return and reopen',async()=>{
   await page.getByRole('link',{name:'Open in World Builder'}).first().click();
   await page.waitForURL(/template=residence-cloister/);
   const banner=page.getByRole('complementary',{name:'Residence concept'});await banner.waitFor();
   const canvas=page.locator('#world-editor canvas');
   await canvas.scrollIntoViewIfNeeded();await canvas.waitFor({state:'visible'});
   assert.ok(await canvas.evaluate(c=>c.width>0&&c.height>0),'World Builder canvas has no backing buffer');
   await canvas.screenshot({path:OUT+'/'+name+'-world-builder-canvas.png'});
   const count=page.getByText(/\d+ \/ 40 objects/);
   assert.equal(await count.textContent(),'5 / 40 objects');
   await page.getByRole('button',{name:'Add asset',exact:true}).click();
   assert.equal(await count.textContent(),'6 / 40 objects');
   await page.getByRole('button',{name:'Undo',exact:true}).click();
   assert.equal(await count.textContent(),'5 / 40 objects');
   await page.getByRole('button',{name:'Redo',exact:true}).click();
   assert.equal(await count.textContent(),'6 / 40 objects');
   await page.getByRole('button',{name:'Save on this device'}).click();
   await page.getByText('Saved on this device.').waitFor();
   await banner.scrollIntoViewIfNeeded();await shot('03-world-builder');
   await banner.getByRole('link',{name:'Back to the residences'}).click();
   await page.waitForURL(/\/explore\/black-mountain\?residence=cloister/);
   await page.getByRole('heading',{name:'Cloister',level:2}).waitFor();
   await page.getByRole('link',{name:'My worlds'}).click();
   await page.waitForURL(/world-builder#world-library/);
   const library=page.locator('#world-library');
   await library.getByText('Cloister residence concept').first().waitFor();
   await library.getByRole('button',{name:'Edit',exact:true}).first().click();
   await page.getByText('Layout opened.').waitFor();
   assert.equal(await page.getByText(/\d+ \/ 40 objects/).textContent(),'6 / 40 objects');
   await library.scrollIntoViewIfNeeded();await shot('04-reopened');
  });

  await step('learning pathways keep virtual, draft and real contribution apart',async()=>{
   await page.goto(BASE+'/pathways#soil');
   await page.getByRole('heading',{name:'Learn, then regenerate'}).waitFor();
   const soil=page.locator('#soil');
   await soil.getByText('Learning preview · draft, not open for contribution, no XP.').waitFor();
   await soil.getByText('No mission service is connected in this preview').waitFor();
   assert.equal(await page.locator('section[id]').count(),7);
   await soil.scrollIntoViewIfNeeded();await shot('05-pathways');
  });

  await step('phone follows into the world: guide, communities, character, pause ACK',async()=>{
   await page.goto(BASE+'/enter/lemuria');
   const frame=page.locator('iframe[title="Lemuria Worlds"]');await frame.waitFor();const src=await frame.getAttribute('src');
   await page.getByRole('navigation',{name:'Playground bar'}).getByRole('button',{name:'Phone',exact:true}).click();
   const dialog=page.getByRole('dialog',{name:'Playground phone'});await dialog.waitFor();
   await dialog.getByText('Game confirmed movement is paused.',{exact:true}).waitFor();
   const apps=dialog.getByRole('navigation',{name:'Phone apps'});
   for(const label of ['Home','Globe','Communities','Missions','Projects','Higher Self','Guide','Character','Messages','Settings'])await apps.getByRole('button',{name:label,exact:true}).waitFor();
   await apps.getByRole('button',{name:'Communities',exact:true}).click();await dialog.getByRole('link',{name:/Inspect the residences/}).waitFor();
   await apps.getByRole('button',{name:'Character',exact:true}).click();await dialog.getByRole('link',{name:/Change appearance/}).waitFor();
   await apps.getByRole('button',{name:'Guide',exact:true}).click();
   await dialog.getByRole('button',{name:'How do I move through a world?'}).click();
   await dialog.getByRole('heading',{name:'Moving through worlds'}).waitFor();
   // Over a world, guide links open in a new tab so the running world is not replaced.
   assert.equal(await dialog.getByRole('link',{name:/Try it in Lemuria Worlds/}).getAttribute('target'),'_blank');
   assert.equal(await frame.getAttribute('src'),src);assert.equal(await frame.getAttribute('tabindex'),'-1');
   await shot('06-phone-guide-in-world');
   await dialog.getByRole('button',{name:'Close the phone'}).click();
   await page.frameLocator('iframe[title="Lemuria Worlds"]').locator('[data-input-state="resumed"]').waitFor();
   assert.equal(await frame.getAttribute('tabindex'),'0');
   await page.getByRole('navigation',{name:'Playground bar'}).getByRole('button',{name:'Leave'}).click();
   await page.waitForURL(/\/node\/lemuria/);
   await page.goto(BASE+'/enter/lemuria');
   await page.getByRole('navigation',{name:'Playground bar'}).getByRole('link',{name:'Home',exact:true}).click();
   await page.waitForURL(/\/home$/);await page.getByTestId('home-room').waitFor();
  });

  await step('no horizontal scroll and no page errors on new screens',async()=>{
   for(const route of ['/guide','/explore/black-mountain','/pathways']){
    await page.goto(BASE+route);await page.waitForLoadState('networkidle').catch(()=>{});
    const over=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    assert.ok(over<=1,route+' scrolls sideways by '+over+'px');
   }
   assert.deepEqual(errors,[]);
  });
  await context.close();
 }
}finally{await browser.close()}
if(failures){console.log(failures+' journey step(s) failed');process.exit(1)}
console.log('V29 personal journey: all steps passed on mobile and desktop');
