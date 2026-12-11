import {describe,expect,it} from 'vitest';
import outlines from '../src/data/community-outlines.json';
import {communityRegistry} from '../src/data/communities';
import {stageKind} from '../src/components/kit/Chip';

// Round 2 (globe and community card): the property lines are real and belong to the places they are drawn for.
const km=(a:[number,number],b:{lat:number;lng:number})=>{const r=Math.PI/180,h=Math.sin((b.lat-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(h));};

describe('community outlines',()=>{
  it('only outlines places in the registry, every line near its own place',()=>{
    for(const p of outlines.properties){
      const node=communityRegistry.find(n=>n.id===p.id);
      expect(node,p.id).toBeDefined();
      expect(p.lines.length).toBeGreaterThan(0);
      for(const line of p.lines){expect(line.length).toBeGreaterThanOrEqual(2);for(const pt of line)expect(km(pt as [number,number],node!)).toBeLessThan(12);}
    }
  });
  it('records where the lines come from',()=>{
    expect(outlines.source).toContain('SacredRebel/EcoVillage-map');
    expect(outlines.commit).toMatch(/^[0-9a-f]{40}$/);
    for(const id of outlines.hide as string[])expect(outlines.properties.some(p=>p.id===id),id).toBe(true);
  });
});

describe('stage chip',()=>{
  it('never shows a listed or proposed place as verified',()=>{
    expect(stageKind({status:'concept',listed:true})).toBe('listed');
    expect(stageKind({status:'proposal'})).toBe('proposal');
    expect(stageKind({status:'verified',listed:true})).toBe('verified');
    expect(stageKind({status:'demo'})).toBe('demo');
    expect(stageKind({status:'concept'})).toBe('concept');
  });
});
