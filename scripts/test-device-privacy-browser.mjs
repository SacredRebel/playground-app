// Disposable preview origin only. Never target production; fixtures are synthetic.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const base=process.env.PLAYGROUND_TEST_URL||'http://127.0.0.1:4173';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Use an isolated local preview.');
const output='artifacts/device-privacy';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const other='playground-character-v1:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const guest='playground-character-v1:guest';
try{
 for(const [label,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
  const context=await browser.newContext({viewport,acceptDownloads:true});
  try{
   const page=await context.newPage();
   await page.goto(base+'/settings?tab=data');
   await page.evaluate(({other,guest})=>{
    localStorage.setItem(other,JSON.stringify({version:1,body:'ananya'}));
    localStorage.setItem(guest,JSON.stringify({version:1,body:'aarav'}));
    localStorage.setItem('unrelated-test-record','preserve');
    localStorage.setItem('playground-avatars','[]');
    localStorage.setItem('playground-interface-theme:guest',JSON.stringify({activeId:'forest',custom:[]}));
    localStorage.setItem('app-settings',JSON.stringify({nodeSize:5,email:'shared@example.test',username:'Shared'}));
   },{other,guest});
   await page.reload();
   await page.getByRole('button',{name:'Export my data (JSON)'}).waitFor();
   const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export my data (JSON)'}).click()]);
   const payload=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(payload.scope,'guest-device');assert.equal(payload.account,null);
   assert.equal(payload.device[guest].body,'aarav');assert.equal(payload.device[other],undefined);
   assert.deepEqual(payload.device['app-settings'],{nodeSize:5});
   assert.equal(payload.device['playground-avatars'],undefined);assert.equal(payload.device['unrelated-test-record'],undefined);
   await page.screenshot({path:output+'/'+label+'-privacy.png',fullPage:true});
   const remove=page.getByRole('button',{name:'Remove selected device records'});
   assert.equal(await remove.isEnabled(),false);
   await page.locator('#delete-device').fill('delete');assert.equal(await remove.isEnabled(),false);
   await page.locator('#delete-device').fill('DELETE');assert.equal(await remove.isEnabled(),true);
   await Promise.all([page.waitForEvent('load'),remove.click()]);
   await page.getByRole('button',{name:'Export my data (JSON)'}).waitFor();
   const after=await page.evaluate(({other,guest})=>({other:localStorage.getItem(other),guest:localStorage.getItem(guest),unrelated:localStorage.getItem('unrelated-test-record'),avatars:localStorage.getItem('playground-avatars'),theme:localStorage.getItem('playground-interface-theme:guest'),settings:localStorage.getItem('app-settings')}),{other,guest});
   assert.equal(after.guest,null);assert.equal(after.theme,null);assert.ok(after.other);assert.equal(after.unrelated,'preserve');assert.equal(after.avatars,'[]');assert.ok(after.settings);
   await page.getByRole('button',{name:'Reset shared browser preferences'}).click();
   await page.getByRole('button',{name:'Cancel reset'}).click();
   assert.ok(await page.evaluate(()=>localStorage.getItem('app-settings')));
   await page.getByRole('button',{name:'Reset shared browser preferences'}).click();
   await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Confirm reset of shared preferences'}).click()]);
   assert.equal(await page.evaluate(()=>localStorage.getItem('app-settings')),null);
   assert.ok(await page.evaluate(key=>localStorage.getItem(key),other));
   await page.screenshot({path:output+'/'+label+'-after.png',fullPage:true});
   console.log(label+': guest export, confirmation and scoped deletion passed');
  }finally{await context.close()}
 }
}finally{await browser.close()}
