import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {higherSelfClipNames,readPilotGlb} from '../src/lib/playground/avatar-pilot.mjs';
const dir='artifacts/phase1/higher-self-v4';
const manifest=JSON.parse(await readFile('src/data/stock-human-avatars.v1.json','utf8'));
const higherSelf=JSON.parse(await readFile('src/data/higher-self-avatars.v1.json','utf8'));
// Higher Self bodies are served by the app itself (same origin); stock bodies are routed to checked local bytes.
const items=[...higherSelf.assets.map(a=>({...a,sameOrigin:true})),...manifest.assets];
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir(dir,{recursive:true});const results=[];
try{
 for(const [device,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
  for(const item of items){
   const context=await browser.newContext({viewport,acceptDownloads:true});
   const page=await context.newPage(),errors=[],unexpected=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{const url=route.request().url();if(!item.sameOrigin&&url===item.url){assert.equal(route.request().method(),'GET');assert.equal(route.request().headers().authorization,undefined);return route.fulfill({status:200,contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'http://127.0.0.1:4173'},body:await readFile('artifacts/phase1/stock-models/'+item.name)})}if(url.startsWith('http://127.0.0.1:4173/')||url.startsWith('blob:')||url.startsWith('data:'))return route.continue();unexpected.push(url);return route.abort()});
   try{
    await page.goto('http://127.0.0.1:4173/higher-self',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:item.label,exact:true}).click();
    await page.getByText(/Skinned rig detected · 13 animation clips/).waitFor({timeout:45000});
    const canvas=page.locator('canvas').first();await canvas.waitFor();
    const views=page.getByRole('group',{name:'Character reference views'});
    for(const view of ['front','side','back','perspective']){await views.getByRole('button',{name:view,exact:true}).click();await page.waitForTimeout(350);await canvas.screenshot({path:dir+'/'+device+'-'+item.id+'-'+view+'.png'})}
    const actions=page.getByRole('group',{name:'Preview pilot animation'});
    assert.equal(await actions.getByRole('button').count(),higherSelfClipNames.length);
    for(const clip of higherSelfClipNames){await actions.getByRole('button',{name:clip,exact:true}).click();await page.waitForTimeout(450);assert.equal(await actions.getByRole('button',{name:clip,exact:true}).getAttribute('aria-pressed'),'true');if(['Walk','Run','Sit','Meditation','Speak','Gesture','Listen','HeartGreeting'].includes(clip))await canvas.screenshot({path:dir+'/'+device+'-'+item.id+'-'+clip+'.png'})}
    await actions.getByRole('button',{name:'Idle',exact:true}).click();
    await page.getByLabel('Height (m)',{exact:true}).fill('1.9');
    await page.getByLabel('Smile expression',{exact:true}).fill('0.2');
    await page.getByLabel(/I choose to export these generic stock settings/).check();
    const presetDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Save portable stock preset',exact:true}).click();const preset=await presetDownload;const bytes=await readFile(await preset.path());const p=JSON.parse(bytes.toString());assert.equal(p.stockId,item.id);assert.equal(p.height,1.9);assert.equal(p.smile,.2);
    await page.getByRole('button',{name:'Reset stock appearance',exact:true}).click();await page.getByLabel('Load stock preset').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:bytes});await page.getByText('Stock preset loaded.',{exact:true}).waitFor();assert.equal(await page.getByLabel('Height (m)',{exact:true}).inputValue(),'1.9');
    const glbDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Export animated pilot GLB',exact:true}).click();const glb=await glbDownload;const glbBytes=await readFile(await glb.path());const {doc}=readPilotGlb(glbBytes);assert.deepEqual(doc.animations.map(c=>c.name),higherSelfClipNames);
    const perf=await page.evaluate(async()=>{const frames=[];let last=performance.now();return await new Promise(resolve=>{function tick(now){frames.push(now-last);last=now;if(frames.length<90)requestAnimationFrame(tick);else{const sorted=frames.slice(10).sort((a,b)=>a-b);resolve({samples:sorted.length,p50Ms:sorted[Math.floor(sorted.length*.5)],p95Ms:sorted[Math.floor(sorted.length*.95)],canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height],heapBytes:performance.memory?.usedJSHeapSize??null})}}requestAnimationFrame(tick)})});
    assert.ok(Number.isFinite(perf.p50Ms)&&perf.p50Ms>0);assert.ok(perf.canvas.every(n=>n>0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=viewport.width+1);
    const consent=page.getByLabel(/I have permission to use these references/);await consent.check();
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2VQAAAAASUVORK5CYII=','base64');
    await page.getByLabel('front private reference').setInputFiles({name:'non-personal-fixture.png',mimeType:'image/png',buffer:png});await page.getByAltText('front private reference').waitFor();
    await page.getByLabel(/I have reviewed the loaded model/).check();await page.getByText('Comparison accepted in this tab. No model or photos shared.',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Delete all references',exact:true}).click();assert.equal(await page.getByAltText('front private reference').count(),0);
    await page.getByRole('link',{name:'Enter the spatial world',exact:true}).click();await page.getByText('Human 3D model active',{exact:true}).waitFor();await page.getByRole('button',{name:'Move north',exact:true}).click();await page.getByText('Position: 0, -1',{exact:true}).waitFor();await page.locator('canvas').first().screenshot({path:dir+'/'+device+'-'+item.id+'-world.png'});
    assert.deepEqual(errors,[]);results.push({device,stockId:item.id,clips:higherSelfClipNames,bytes:glbBytes.length,performance:perf,blockedExternalRequests:unexpected.length,renderer:'Chromium SwiftShader synthetic viewport; not physical smartphone or headset'});
   }finally{await context.close()}
  }
 }
}finally{await browser.close();await writeFile(dir+'/browser-performance.json',JSON.stringify(results,null,2))}
assert.equal(results.length,4);
console.log(JSON.stringify(results));
