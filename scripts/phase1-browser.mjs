import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir('artifacts/phase1', { recursive: true });
try {
  for (const [name, viewport] of Object.entries({ mobile: { width:390,height:844 }, desktop:{width:1440,height:900} })) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [label,route] of Object.entries({home:'/',settings:'/settings',wallet:'/wallet',trading:'/invest',projects:'/projects',account:'/account',privacy:'/privacy',avatar:'/avatar',higherSelf:'/higher-self',spatial:'/spatial',missions:'/missions',pilot:'/missions/water-01',myMissions:'/my-missions',review:'/steward-review',progress:'/progress',challenges:'/challenges',challengeAdmin:'/challenge-admin',landResearch:'/land-research',rewardAdmin:'/reward-admin',landAtlas:'/land-atlas',communities:'/communities',communityAdmin:'/community-admin',help:'/help',worlds:'/worlds',embedGlobe:'/embed/globe',embedMissions:'/embed/missions'})) {
      await page.goto('http://127.0.0.1:4173'+route, { waitUntil:'domcontentloaded' });
      if (label==='home') { await page.locator('canvas').first().waitFor({state:'visible',timeout:30000}); await page.waitForTimeout(1500);const perf=await page.evaluate(async()=>{const times=[];let last=performance.now();return await new Promise(resolve=>{const tick=(now)=>{times.push(now-last);last=now;if(times.length<90)requestAnimationFrame(tick);else{times.sort((a,b)=>a-b);resolve({frames:times.length,p50Ms:times[45],p95Ms:times[85],heapBytes:performance.memory?.usedJSHeapSize??null})}};requestAnimationFrame(tick)})});console.log('Globe synthetic viewport performance',name,JSON.stringify(perf)); }
      if (label==='settings') { await page.getByRole('tab',{name:'Connections'}).click(); await page.getByRole('button',{name:'Remove legacy browser credentials'}).waitFor(); }
      if (label==='account') { await page.getByRole('heading',{name:'Your Playground identity'}).waitFor(); await page.getByText(/Preview mode — accounts are not connected/).waitFor(); }
      if (label==='privacy') await page.getByRole('heading',{name:'Privacy & terms — draft'}).waitFor();
      if (label==='avatar') await page.getByRole('heading',{name:'Avatar Creation Studio'}).waitFor();
      if (label==='higherSelf') { await page.getByRole('heading',{name:'Create your Higher Self'}).waitFor(); await page.getByLabel('Character name').fill('Test explorer'); await page.getByRole('button',{name:'Save Higher Self'}).click(); await page.getByText('Saved on this device.').waitFor(); }
      if (label==='spatial') { await page.locator('canvas').first().waitFor({state:'visible'}); await page.getByRole('button',{name:'Move north'}).click(); await page.getByText('Position: 0, -1',{exact:true}).waitFor(); await page.getByText('Test explorer',{exact:true}).waitFor(); for(let i=0;i<4;i++)await page.getByRole('button',{name:'Move north'}).click(); for(let i=0;i<5;i++)await page.getByRole('button',{name:'Move west'}).click(); await page.getByText('Practice exploration: 1 of 4 portals discovered.').waitFor(); await page.getByRole('link',{name:'Enter Earth mission portal'}).click(); await page.getByLabel('Category').waitFor(); if(await page.getByLabel('Category').inputValue()!=='soil')throw Error('Portal category not applied'); await page.goto('http://127.0.0.1:4173/spatial'); await page.getByRole('heading',{name:'Higher Self · spatial journey'}).waitFor(); }
      if (label==='missions') await page.getByRole('heading',{name:'Regenerative missions'}).waitFor();
      if (label==='pilot') await page.getByRole('heading',{name:'Observe your watershed'}).waitFor();
      if(label==='myMissions') await page.getByRole('heading',{name:'My missions & contributions'}).waitFor();
      if(label==='progress') await page.getByRole('heading',{name:'Your Higher Self evolution'}).waitFor();
      if(label==='embedGlobe'){await page.getByRole('heading',{name:'Community globe'}).waitFor();await page.locator('canvas').waitFor();} if(label==='embedMissions'){await page.getByRole('heading',{name:'Regenerative missions'}).waitFor();await page.getByText(/Draft preview — no active missions/).waitFor();}
      if(label==='help')await page.getByRole('heading',{name:'Playground help and safety'}).waitFor();
      if(label==='landResearch'){await page.getByRole('heading',{name:'Confidential land research register'}).waitFor();await page.getByText(/Restricted administrator account/).waitFor();}
      if(label==='rewardAdmin'){await page.getByRole('heading',{name:'Devnet reward administration'}).waitFor();await page.getByText(/Restricted queue unavailable/).waitFor();}
      if(label==='landAtlas'){await page.getByRole('heading',{name:'Lemuria land discovery atlas'}).waitFor();await page.getByLabel('Select a research area').selectOption('europe');await page.getByRole('heading',{name:'Europe research region'}).waitFor();await page.getByRole('button',{name:'Communities',exact:true}).click();await page.getByLabel('Select a community').waitFor();}
      if(label==='communities') await page.getByRole('heading',{name:'Regenerative communities'}).waitFor();
      if(label==='communityAdmin') await page.getByRole('heading',{name:'Community administration'}).waitFor();
      if(label==='challengeAdmin') await page.getByRole('heading',{name:'Challenge administration'}).waitFor();
      if(label==='challenges') await page.getByRole('heading',{name:'Teams & seasonal challenges'}).waitFor();
      if(label==='review') await page.getByRole('heading',{name:'Steward review'}).waitFor();
      if(label==='wallet'){await page.getByRole('heading',{name:'Wallet',exact:true}).waitFor();await page.getByText(/Solana devnet · test assets only/).waitFor();if(!await page.getByRole('button',{name:'Transfer / swap disabled'}).isDisabled())throw Error('Wallet action unexpectedly enabled');}
      if(label==='trading'){await page.getByRole('heading',{name:'Trading simulator'}).waitFor();await page.getByText(/Demo Data · deterministic/).waitFor();await page.getByRole('button',{name:'Check simulated budget'}).click();await page.getByText('Simulation: fits available budget. No funds reserved.').waitFor();if(!await page.getByRole('button',{name:'Execute trade — disabled'}).isDisabled())throw Error('Trade unexpectedly enabled');}
      await page.screenshot({path:'artifacts/phase1/'+name+'-'+label+'.png'});
      if (errors.length) throw new Error(label+': '+errors.join('; '));
      console.log(name, label, 'rendered');
    }
    await page.close();
  }
} finally { await browser.close(); }
