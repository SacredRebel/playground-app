import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {matchPath} from 'react-router-dom';
import {menu,PLACES,placeOf,placesFor,footerLinks} from '../src/lib/playground/navigation';
import {quickLinks} from '../src/lib/playground/member-dashboard';

// Every route App.tsx declares, read from its source (the single list, arrays of aliases included).
const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
const routes=[...new Set([...app.matchAll(/path="([^"]+)"/g)].map(m=>m[1]).concat(...[...app.matchAll(/\{\[((?:"[^"]+",?\s*)+)\]\.map\(path/g)].map(m=>[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]))))].filter(p=>p!=='*');
// The old addresses that only forward to /node/lemuria (their target is checked as a route of its own).
const forwards=[...app.matchAll(/\{\[((?:"[^"]+",?\s*)+)\]\.map\(path => <Route key=\{path\} path=\{path\} element=\{<Navigate/g)].flatMap(m=>[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]));
const lands=(target:string)=>{const path=target.split(/[?#]/)[0];return routes.some(r=>matchPath({path:r,end:true},path))};

describe('the frame: places, tabs and every address',()=>{
 it('reads the routes from App.tsx',()=>{expect(routes.length).toBeGreaterThan(40);expect(routes).toContain('/missions/:id');expect(routes).toContain('/regenerate')});
 it('sends every menu, tab, rail and footer target to a real route',()=>{
  const targets=[...PLACES.flatMap(p=>[p.to,...p.tabs.map(t=>t.to)]),...footerLinks.map(f=>f.path),...[null,'participant','steward'].flatMap(r=>[false,true].flatMap(f=>menu(r,f).flatMap(g=>g.items.map(i=>i.path))))];
  for(const t of targets)expect(lands(t),t).toBe(true);
  for(const f of [false,true])for(const t of quickLinks(f).map(q=>q.path))expect(lands(t),t).toBe(true);
 });
 it('gives every route a place or a name, never "Page not found"',()=>{
  expect(forwards).toContain('/regenerate');expect(lands('/node/lemuria')).toBe(true);
  for(const r of routes){if(r.startsWith('/enter/')||forwards.includes(r))continue;expect(placeOf(r.replace(/:id|:communityId/,'x').replace('/*','/x')).name,r).not.toBe('Page not found')}
  expect(placeOf('/no-such-page').name).toBe('Page not found');
 });
 // One land, fewer pages (23 Dec): twelve pages became panels; their old addresses sit under the tab that now holds them.
 it('puts each page under the place the plan says',()=>{
  const at=(p:string)=>{const o=placeOf(p);return [o.place?.id,o.tab?.label]};
  expect(at('/dashboard')).toEqual(['me','Overview']);expect(at('/higher-self/practice')).toEqual(['me','Higher Self']);expect(at('/higher-self')).toEqual(['me','Higher Self']);
  expect(at('/avatar')).toEqual(['me','Character']);expect(at('/home')).toEqual(['me','My room']);
  expect(at('/account')).toEqual(['me','Profile']);expect(at('/progress')).toEqual(['me','Earned']);expect(at('/wallet')).toEqual(['wallet','Wallet']);expect(at('/my-assets')).toEqual(['wallet','Assets']);expect(at('/invest')).toEqual(['wallet','Practice trading']);
  expect(at('/settings')).toEqual(['me','Settings']);expect(at('/missions/abc')).toEqual(['missions','Library']);
  expect(at('/my-missions')).toEqual(['missions','Library']);expect(at('/guide')).toEqual([undefined,undefined]);expect(at('/pathways')).toEqual(['missions','Library']);expect(at('/team/t1')).toEqual(['missions','Teams & seasons']);
  expect(at('/world-builder')).toEqual(['studio','World']);expect(at('/asset-studio')).toEqual(['studio','World']);expect(at('/zomes')).toEqual(['studio','Tools']);expect(at('/connect')).toEqual(['me','Profile']);expect(at('/privacy')).toEqual(['me','Profile']);expect(at('/land-atlas')).toEqual(['world','Explore']);expect(at('/community-applications')).toEqual(['world','Explore']);
  for(const p of ['/explore','/worlds','/communities','/portal'])expect(at(p),p).toEqual(['world','Explore']);expect(at('/create')).toEqual(['studio','Tools']);expect(at('/projects')).toEqual(['studio','Projects']);
  expect(at('/steward-review')).toEqual(['steward',undefined]);expect(at('/mission-editor')).toEqual(['steward',undefined]);expect(at('/node/lemuria')).toEqual(['world',undefined]);
 });
 it('has one entry per place, one name per page, Steward for staff only, every destination of Paul\'s old menu',()=>{
  for(const role of [null,'participant','steward','admin'])for(const finance of [false,true]){
   const items=menu(role,finance).flatMap(g=>g.items);
   expect(new Set(items.map(i=>i.path)).size).toBe(items.length);
   expect(new Set(items.map(i=>i.label+i.detail)).size).toBe(items.length);
   expect(items.some(i=>i.path.includes('#'))).toBe(false);
   // Paul's old menu, every destination still there (round 4.2: nothing is removed).
   for(const p of ['/','/home','/worlds','/communities','/connect','/asset-studio','/land-atlas','/community-applications','/explore/black-mountain','/pathways','/dashboard','/avatar','/missions','/explore','/world-builder','/create','/projects','/zomes','/settings','/guide'])expect(items.some(i=>i.path===p),p).toBe(true);
   expect(items.some(i=>i.path==='/wallet')).toBe(finance);expect(items.some(i=>i.path==='/my-assets')).toBe(finance);
   const staff=role==='steward'||role==='admin';
   expect(placesFor(role).map(p=>p.label)).toEqual(['Globe','You','Wallet','Missions','Studio',...(staff?['Steward']:[])]);
  }
 });
});
