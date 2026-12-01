import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const out='artifacts/phase1';
await mkdir(out,{recursive:true});
try {
 for (const [name,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
  const page=await browser.newPage({viewport,acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/worlds',{waitUntil:'domcontentloaded'});
  await page.getByRole('link',{name:/Explore the living masterplan/}).click();
  await page.waitForURL('**/worlds/black-mountain');
  await page.getByRole('heading',{name:'Black Mountain Ranch',exact:true}).waitFor();
  await page.getByRole('button',{name:'Phase 2 · Expansion',exact:true}).click();
  await page.getByRole('heading',{name:'Majestic Studios and creative farms',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Phase 2 · Expansion',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Phase 1 · Foundation',exact:true}).click();
  assert.equal(await page.getByRole('heading',{name:'Majestic Studios and creative farms',exact:true}).count(),0);
  await page.getByRole('button',{name:'Explore pilot entities',exact:true}).click();
  await page.locator('#spatial-pilot-entities li').last().waitFor();
  assert.equal(await page.locator('#spatial-pilot-entities li').count(),6);
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export concept JSON',exact:true}).click();
  const download=await downloadPromise;
  const graph=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(graph.entities.length,6);
  assert.equal(graph.relationships.length,5);
  assert.ok(graph.entities.every(e=>e.geometry===null||e.geometry===undefined));
  assert.equal(graph.status,'proposed');
  assert.equal(graph.compliance,'not an HSML implementation or certification');
  await page.screenshot({path:out+'/'+name+'-masterplan-pilot.png'});
  const habitat=page.locator('article').filter({has:page.getByRole('heading',{name:'Wildlands and restoration',exact:true})});
  await habitat.getByRole('link',{name:'Observe your watershed',exact:true}).click();
  await page.waitForURL('**/missions/water-01?version=1&draft=1');
  await page.getByRole('heading',{name:'Observe your watershed',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:/Accept mission/}).count()>0&&await page.getByRole('button',{name:/Accept mission/}).isEnabled(),false);
  await page.getByRole('link',{name:'Explore Black Mountain masterplan',exact:true}).click();
  await page.waitForURL('**/worlds/black-mountain');
  await page.getByRole('heading',{name:'Black Mountain Ranch',exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log(name,'PASS: Worlds → phase selector → pilot export → mission details → masterplan; no live reward');
  await page.close();
 }
}finally{await browser.close();}
