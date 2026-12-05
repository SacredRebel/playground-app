import {describe,it,expect} from 'vitest';
import {catalogFilter,hardwareCatalog,searchCatalog,softwareCatalog,statusLabel,zomeCatalog} from '../src/lib/playground/module-catalog.mjs';
import appSource from '../src/App.tsx?raw';
const all=[...zomeCatalog,...softwareCatalog,...hardwareCatalog];
describe('module and creator capability catalog',()=>{
 it('has globally unique stable identifiers',()=>expect(new Set(all.map(x=>x.id)).size).toBe(all.length));
 it('never claims a zome is an installed workspace',()=>expect(zomeCatalog.every(x=>x.state==='planned')).toBe(true));
 it('does not report fictitious membership or balances',()=>expect(all.every(x=>!('members' in x)&&!('balance' in x))).toBe(true));
 it('marks every hardware integration as planned and actionless',()=>expect(hardwareCatalog.every(x=>x.state==='planned'&&x.links.length===0)).toBe(true));
 it('only links to actual declared internal routes',()=>{for(const x of all)for(const l of x.links)expect(appSource).toContain('path="'+l.to+'"')});
 it('does not offer an active project persistence action',()=>expect(softwareCatalog.find(x=>x.id==='project-maps')?.links).toEqual([]));
 it('gives every open workspace a destination',()=>expect(softwareCatalog.filter(x=>x.state==='workspace').every(x=>x.links.length>0)).toBe(true));
 it('normalizes case and whitespace across words',()=>expect(searchCatalog(zomeCatalog,'  SPATIAL    design ').map(x=>x.id)).toEqual(['render']));
 it('returns no matches for unknown text',()=>expect(searchCatalog(zomeCatalog,'missing-zz')).toEqual([]));
 it('shows all entries for empty queries',()=>expect(searchCatalog(zomeCatalog,'   ')).toEqual(zomeCatalog));
 it('combines text with capability filter',()=>expect(searchCatalog(softwareCatalog,'world','workspace').map(x=>x.id)).toEqual(['world-builder']));
 it('uses a safe default for invalid restored filter values',()=>{expect(catalogFilter('bad')).toBe('all');expect(catalogFilter(null)).toBe('all');expect(catalogFilter('planned')).toBe('planned');expect(catalogFilter('workspace')).toBe('workspace')});
 it('does not label planned items as available',()=>expect(statusLabel('planned')).toBe('Planned'));
});
