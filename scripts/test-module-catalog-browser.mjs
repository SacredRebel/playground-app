// Run against the existing Vite preview: node scripts/test-module-catalog-browser.mjs
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base=process.env.PLAYGROUND_TEST_URL||'http://127.0.0.1:4173';
const output='artifacts/module-catalog';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
 for(const [name,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
  const context=await browser.newContext({viewport});
  try{
   const page=await context.newPage();
   await page.goto(base+'/zomes');
   await page.getByRole('heading',{name:'Module directory'}).waitFor();
   await page.getByText('6 of 6 planned modules').waitFor();
   assert.equal(await page.getByText(/\d+ members/).count(),0);
   await page.getByRole('textbox',{name:'Search zomes and apps'}).fill('SPATIAL design');
   await page.getByText('1 of 6 planned modules').waitFor();
   await page.getByRole('heading',{name:'Render',exact:true}).waitFor();
   assert.equal(await page.getByRole('heading',{name:'MindForge',exact:true}).count(),0);
   await page.getByRole('textbox',{name:'Search zomes and apps'}).fill('nonexistent-zz');
   await page.getByRole('heading',{name:'No zome matches'}).waitFor();
   await page.getByRole('button',{name:'Clear search'}).click();
   await page.getByText('6 of 6 planned modules').waitFor();
   await page.screenshot({path:output+'/'+name+'-zomes.png',fullPage:true});
   await page.getByRole('link',{name:'Browse creator tools'}).click();
   const section=page.locator('#tools');
   await section.getByRole('heading',{name:'Creator tools',exact:true}).waitFor();
   await section.getByRole('button',{name:'Open workspaces'}).click();
   assert.equal(new URL(page.url()).hash,'#tools');
   assert.equal(new URL(page.url()).searchParams.get('tools'),'workspace');
   await section.getByText('4 results',{exact:true}).waitFor();
   await page.reload();
   await section.getByText('4 results',{exact:true}).waitFor();
   await section.getByRole('textbox',{name:'Search creator tools'}).fill('asset');
   await section.getByRole('link',{name:'Open asset studio',exact:true}).waitFor();
   await section.getByRole('button',{name:'Clear search'}).click();
   await section.getByRole('button',{name:'Planned',exact:true}).click();
   await section.getByText('14 results',{exact:true}).waitFor();
   assert.equal(await section.getByRole('link').count(),0);
   await section.getByRole('button',{name:'All tools'}).click();
   await section.getByText('18 results',{exact:true}).waitFor();
   await page.screenshot({path:output+'/'+name+'-tools.png',fullPage:true});
   await section.getByRole('link',{name:'Open asset studio',exact:true}).click();
   await page.getByRole('heading',{name:'Human & world asset studio'}).waitFor();
   console.log(name+': module search, capability filters, restoration and route passed');
  }finally{await context.close()}
 }
}finally{await browser.close()}
