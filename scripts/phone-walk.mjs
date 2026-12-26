// Scratch tool (branch duet/lab-P12): walk every page as a guest on a phone, measure, take pictures into the log.
import {chromium} from 'playwright';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const BASE=process.env.BASE,TAG=process.env.TAG||'before',W=+(process.env.W||375),H=+(process.env.H||812),phone=W<640;
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean),PART=process.env.PART||'pages';
const dir='/tmp/shots/';mkdirSync(dir,{recursive:true});
const pages={explore:'/explore',worlds:'/worlds',communities:'/communities',portal:'/portal',atlas:'/land-atlas',propose:'/community-applications',residences:'/explore/black-mountain',
 today:'/dashboard',room:'/home',character:'/avatar',practice:'/higher-self/practice',earned:'/progress',profile:'/account',connect:'/connect',privacy:'/privacy',settings:'/settings',
 wallet:'/wallet',assets:'/my-assets',trading:'/invest',missions:'/missions',mission:'/missions/water-01',mymissions:'/my-missions',pathways:'/pathways',challenges:'/challenges',
 builder:'/world-builder',assetbriefs:'/asset-studio',projects:'/projects',tools:'/create',fromtools:'/tools',overview:'/dashboard',zomes:'/zomes',help:'/help',guide:'/guide',steward:'/steward-review',notfound:'/nothing-here',
 globe:'/',node:'/node/lemuria',enter:'/enter/lemuria',style:'/style'};
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctxOpts={viewport:{width:W,height:H},deviceScaleFactor:phone?2:1,isMobile:phone,hasTouch:phone,reducedMotion:'reduce'};
const shot=async(page,name,opt={})=>{const f=dir+TAG+'-'+name+'.jpg';await page.screenshot({path:f,type:'jpeg',quality:opt.tall?55:68,scale:opt.tall||!phone?'css':'device',...opt.shot});const b=readFileSync(f).toString('base64');console.log('PICTURE '+TAG+'-'+name+'.jpg '+b)};
const measure=page=>page.evaluate(()=>{
 const W=innerWidth,H=innerHeight,box=document.getElementById('pg-scroll');
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0&&!e.closest('[hidden],[inert]')&&!e.closest('.sr-only')};
 const name=e=>((e.getAttribute('aria-label')||e.innerText||e.placeholder||e.id||e.tagName).trim().replace(/\s+/g,' ').slice(0,46)+' <'+e.tagName.toLowerCase()+'>');
 const ctl=[...document.querySelectorAll('a[href],button,summary,select,textarea,input:not([type=hidden]),[role=button],[role=tab],[role=switch]')].filter(vis);
 const small=ctl.filter(e=>{let r=e.getBoundingClientRect();if(/^(checkbox|radio)$/.test(e.type)){const l=e.closest('label');if(l)r=l.getBoundingClientRect()}const a=getComputedStyle(e,'::after');let h=r.height,w=r.width;if(a.content!=='none'&&a.position==='absolute'){h=Math.max(h,parseFloat(a.height)||0);w=Math.max(w,parseFloat(a.width)||0)}const inP=e.tagName==='A'&&e.closest('p,li')&&getComputedStyle(e).display==='inline';return !inP&&(h<43.5||w<43.5)}).map(e=>{const r=e.getBoundingClientRect();return name(e)+' '+Math.round(r.width)+'x'+Math.round(r.height)});
 const fields=ctl.filter(e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)&&!/^(checkbox|radio|range|color|file)$/.test(e.type)&&parseFloat(getComputedStyle(e).fontSize)<16).map(e=>name(e)+' '+getComputedStyle(e).fontSize);
 const scrolls=e=>{for(let p=e.parentElement;p&&p!==box;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll|hidden|clip)/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+1)return true}return false};
 const off=[...document.querySelectorAll('#pg-scroll *')].filter(e=>vis(e)&&(e.getBoundingClientRect().right>W+1.5||e.getBoundingClientRect().left<-1.5)&&!scrolls(e)).slice(0,8).map(e=>name(e)+' '+Math.round(e.getBoundingClientRect().left)+'..'+Math.round(e.getBoundingClientRect().right));
 const cut=[...document.querySelectorAll('#pg-scroll *')].filter(e=>vis(e)&&e.children.length===0&&(e.innerText||'').trim()&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).textOverflow==='ellipsis').map(e=>e.innerText.trim().slice(0,60));
 const words=root=>{const w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT);let all=0,first=0;while(w.nextNode()){const t=w.currentNode,p=t.parentElement;if(!p||!t.data.trim()||/SCRIPT|STYLE|OPTION/.test(p.tagName)||!vis(p))continue;const d=p.closest('details:not([open])');if(d&&!p.closest('summary'))continue;const n=t.data.trim().split(/\s+/).length,r=p.getBoundingClientRect();all+=n;if(r.top<H&&r.bottom>0)first+=n}return{all,first}};
 const nested=[...document.querySelectorAll('#pg-scroll *')].filter(e=>{const s=getComputedStyle(e);return /(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+4&&e.clientHeight>60&&vis(e)}).map(e=>name(e)+' '+e.clientHeight+'/'+e.scrollHeight);
 return {screens:box?+(box.scrollHeight/box.clientHeight).toFixed(1):null,view:box?box.clientHeight:null,words:words(document.body),controls:ctl.length,small,fields,off,cut,nested,path:location.pathname+location.hash};
});
const settle=async page=>{await page.waitForLoadState('networkidle',{timeout:9000}).catch(()=>{});await page.waitForTimeout(900)};
const tall=async(page,name,max=9000)=>{const h=await page.evaluate(()=>{const b=document.getElementById('pg-scroll');return b?b.scrollHeight-b.clientHeight:0});if(h<8)return;await page.setViewportSize({width:W,height:Math.min(max,H+h)});await page.waitForTimeout(350);await shot(page,name,{tall:true});await page.setViewportSize({width:W,height:H});await page.waitForTimeout(150)};
const openAll=async page=>{for(let n=0;n<4;n++){const c=await page.evaluate(()=>{let k=0;document.querySelectorAll('#pg-scroll details:not([open])').forEach(d=>{d.open=true;k++});document.querySelectorAll('#pg-scroll section[id] > h2 > button[aria-expanded=false]').forEach(b=>{b.click();k++});return k});if(!c)break;await page.waitForTimeout(700)}};
const fresh=async(seen=true)=>{const c=await browser.newContext(ctxOpts);if(seen)await c.addInitScript(()=>{try{localStorage.setItem('pg.intro','done')}catch{}});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message.slice(0,200)));return p};
if(PART==='pages'){
 for(const [n,path] of Object.entries(pages)){ if(ONLY.length&&!ONLY.includes(n))continue;
  const page=await fresh();
  try{await page.goto(BASE+path,{waitUntil:'domcontentloaded',timeout:40000});await settle(page);if(/^(globe|node|enter|room|builder|character|fromtools)$/.test(n))await page.waitForTimeout(4000);
   const m=await measure(page);await shot(page,n);if(!/^(globe|node|enter)$/.test(n))await tall(page,n+'-long',7000);
   await openAll(page);const o=await measure(page);
   console.log('MEASURE '+JSON.stringify({page:n,...m,errs:page.errs,open:{screens:o.screens,words:o.words.all,controls:o.controls,small:o.small,fields:o.fields,off:o.off,nested:o.nested}}));
   if(process.env.OPEN&&o.screens>m.screens+.3)await tall(page,n+'-open',12000);
  }catch(e){console.log('PROBLEM '+n+' '+String(e).slice(0,300))}
  await page.context().close();
 }
}
if(PART==='flow')await (await import('./phone-flow.mjs')).default({browser,BASE,shot,settle,fresh,tall,measure,n:+(process.env.N||0)});
await browser.close();
