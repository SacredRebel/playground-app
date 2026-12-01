import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir('artifacts/phase1', { recursive: true });
try {
  for (const [name, viewport] of Object.entries({ mobile: { width:390,height:844 }, desktop:{width:1440,height:900} })) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [label,route] of Object.entries({home:'/',settings:'/settings',wallet:'/wallet',trading:'/invest',projects:'/projects',account:'/account',missions:'/missions',pilot:'/missions/water-01',progress:'/progress',myMissions:'/my-missions',embed:'/embed/missions'})) {
      await page.goto('http://127.0.0.1:4173'+route, { waitUntil:'domcontentloaded' });
      if (label==='home') { await page.locator('canvas').first().waitFor({state:'visible',timeout:30000}); await page.waitForTimeout(1500); }
      if (label==='settings') { await page.getByRole('tab',{name:'Connections'}).click(); await page.getByRole('button',{name:'Remove legacy browser credentials'}).waitFor(); }
      if (label==='wallet') await page.getByText(/Solana devnet · test SOL only/).waitFor();
      if (label==='missions') await page.getByRole('heading',{name:'Regenerative missions'}).waitFor();
      if (label==='pilot') await page.getByRole('heading',{name:'Observe your watershed'}).waitFor();
      if (label==='account') await page.getByText(/Preview mode — accounts are not connected/).waitFor();
      if (label==='progress') await page.getByText(/Preview — no personal progress data available/).waitFor();
      if (label==='myMissions') await page.getByText(/Preview — no account progress/).waitFor();
      if (label==='embed') await page.getByText(/Draft preview — no active missions/).waitFor();
      if (label==='trading') await page.getByText('Demo Data',{exact:true}).first().waitFor();
      await page.screenshot({path:'artifacts/phase1/'+name+'-'+label+'.png'});
      if (errors.length) throw new Error(label+': '+errors.join('; '));
      console.log(name, label, 'rendered');
    }
    await page.close();
  }
} finally { await browser.close(); }
