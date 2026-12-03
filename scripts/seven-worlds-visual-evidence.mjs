// Browser-only evidence from the existing application; no new scenes or hosted writes.
import {chromium} from 'playwright';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const root='artifacts/seven-worlds-visual';
await mkdir(root,{recursive:true});
const worlds=JSON.parse(await readFile('src/data/seven-worlds.v1.json','utf8')).worlds;
const base=process.env.PLAYGROUND_PREVIEW_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{
 for(const [profile,options] of Object.entries({desktop:{viewport:{width:1440,height:900},deviceScaleFactor:1},mobile:{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}})){
  const context=await browser.newContext(options);
  for(const w of worlds){
   const page=await context.newPage(),errors=[],failed=[],row={world:w.id,profile,status:'failed'};
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
   try{
    await page.goto(base+'/worlds/gallery',{waitUntil:'domcontentloaded'});
    const start=Date.now();
    await page.locator('button[aria-pressed]').filter({hasText:w.title}).first().click();
    await page.getByText('World geometry loaded · '+w.title,{exact:true}).waitFor({timeout:45000});
    const canvas=page.locator('canvas').first();
    await canvas.waitFor({state:'visible'});
    row.loadMs=Date.now()-start;
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await canvas.screenshot({path:root+'/'+profile+'-'+w.id+'-wide.png'});
    const sample=async()=>canvas.evaluate(async el=>{
     const durations=[];let previous;
     await new Promise(resolve=>{const frame=now=>{if(previous!==undefined)durations.push(now-previous);previous=now;if(durations.length<90)requestAnimationFrame(frame);else resolve()};requestAnimationFrame(frame)});
     durations.sort((a,b)=>a-b);
     const sum=durations.reduce((a,b)=>a+b,0);
     const assets=performance.getEntriesByType('resource').filter(r=>/\.glb(?:$|\?)/.test(r.name)).map(r=>({url:r.name,transferBytes:r.transferSize,encodedBytes:r.encodedBodySize,ms:r.duration}));
     return{frames:durations.length,meanFps:1000*durations.length/sum,p50Ms:durations[44],p95Ms:durations[85],canvasWidth:el.width,canvasHeight:el.height,heapBytes:performance.memory?.usedJSHeapSize??null,assets};
    });
    row.wide=await sample();
    await page.getByRole('button',{name:'Closer camera',exact:true}).click();
    await page.waitForTimeout(700);
    await canvas.screenshot({path:root+'/'+profile+'-'+w.id+'-close.png'});
    row.close=await sample();
    if(w.id==='lemurian-sanctuary'){
     const download=page.waitForEvent('download',{timeout:15000});
     await page.getByRole('button',{name:'Capture world photo'}).click();
     const photo=await download;const bytes=await readFile(await photo.path());
     assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    }
    for(const mode of ['golden','dawn']){
     await page.getByRole('combobox',{name:'Time of day'}).selectOption(mode);
     await page.waitForTimeout(450);
     await canvas.screenshot({path:root+'/'+profile+'-'+w.id+'-'+mode+'.png'});
    }
    await page.getByRole('combobox',{name:'Time of day'}).selectOption('day');
    await page.locator('summary').filter({hasText:'Explorer journal'}).waitFor();
    await page.getByRole('combobox',{name:'Rendering quality'}).selectOption('battery');
    await page.waitForTimeout(400);
    row.battery=await sample();
    assert.ok(row.wide.canvasWidth>0&&row.wide.canvasHeight>0);
    assert.equal(await page.getByRole('alert').filter({hasText:'3D rendering is unavailable'}).count(),0);
    assert.equal(errors.length,0,errors.join('\n'));
    row.status='rendered';
   }catch(e){row.failure=String(e);await page.screenshot({path:root+'/'+profile+'-'+w.id+'-failure.png'}).catch(()=>{})}
   finally{row.errors=errors;row.failedRequests=failed;results.push(row);await writeFile(root+'/measurements.json',JSON.stringify({engine:'Chromium SwiftShader; emulated viewports, not physical GPU/device benchmarks',results},null,2));await page.close()}
  }
  const journal=await context.newPage();
  await journal.goto(base+'/worlds/gallery',{waitUntil:'domcontentloaded'});
  const summary=journal.locator('summary').filter({hasText:'Explorer journal'});
  await summary.waitFor();
  assert.match(await summary.innerText(),/7\/7 worlds/);
  await summary.click();
  await journal.getByRole('button',{name:'Clear local discoveries'}).click();
  assert.match(await summary.innerText(),/0\/7 worlds/);
  await journal.reload();
  await summary.waitFor();
  assert.match(await summary.innerText(),/0\/7 worlds/);
  await context.close();
 }
}finally{await browser.close()}
assert.equal(results.filter(r=>r.status==='rendered').length,14,'All fourteen viewport/world runs must render; inspect measurements and screenshots.');
