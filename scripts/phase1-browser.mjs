import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir('artifacts/phase1', { recursive: true });
try {
  for (const [name, viewport] of Object.entries({ mobile: { width:390,height:844 }, desktop:{width:1440,height:900} })) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [label,route] of Object.entries({home:'/',settings:'/settings',wallet:'/wallet',trading:'/invest',projects:'/projects'})) {
      await page.goto('http://127.0.0.1:4173'+route, { waitUntil:'domcontentloaded' });
      if (label==='home') { await page.locator('canvas').first().waitFor({state:'visible',timeout:30000}); await page.waitForTimeout(1500); }
      if (label==='settings') { await page.getByRole('tab',{name:'Connections'}).click(); await page.getByRole('button',{name:'Remove legacy browser credentials'}).waitFor(); }
      if (label==='wallet'||label==='trading') await page.getByText('Demo Data',{exact:true}).first().waitFor();
      await page.screenshot({path:'artifacts/phase1/'+name+'-'+label+'.png'});
      if (errors.length) throw new Error(label+': '+errors.join('; '));
      console.log(name, label, 'rendered');
    }
    await page.close();
  }
} finally { await browser.close(); }
