import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';

// One land, fewer pages (docs/tasks/START-HERE.md): a page that moved keeps its old address, and the address opens
// the panel that holds it in its new home.
const read=(f:string)=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const app=read('App.tsx');
const hosts:Record<string,string>={'/explore':'pages/Explore.tsx','/account':'pages/Account.tsx','/missions':'pages/Missions.tsx','/help':'pages/Help.tsx','/world-builder':'pages/WorldBuilder.tsx','/create':'pages/Create.tsx','/steward-review':'pages/StewardReview.tsx'};
const moved=[...app.matchAll(/<Route path="([^"]+)" element=\{<MovedTo to="([^"]+)" hash="([^"]+)" \/>\} \/>/g)].map(m=>({from:m[1],to:m[2],hash:m[3]}));

describe('pages that moved into another page',()=>{
 it('forwards all twelve old addresses',()=>{
  expect(moved.map(m=>m.from).sort()).toEqual(['/asset-studio','/challenge-admin','/community-admin','/community-applications','/connect','/guide','/land-atlas','/mission-editor','/my-missions','/pathways','/privacy','/zomes']);
 });
 it('opens a panel that exists in the new home',()=>{
  for(const m of moved){const host=hosts[m.to];expect(host,m.from).toBeTruthy();expect(read(host),m.from).toContain(`<MovedHere id="${m.hash}"`)}
 });
 it('keeps every moved page file (nothing is deleted)',()=>{
  for(const f of ['LandAtlas','CommunityApplications','Privacy','Connect','MyMissions','Pathways','Guide','AssetStudio','Zomes','MissionEditor','CommunityAdmin','ChallengeAdmin'])expect(read('pages/'+f+'.tsx').length,f).toBeGreaterThan(100);
 });
 it('keeps the staff pages behind the staff check',()=>{expect(app).toMatch(/path="\/steward-review" element=\{<StaffOnly>/)});
});
