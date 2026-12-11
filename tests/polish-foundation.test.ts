import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {menu} from '../src/lib/playground/navigation';

// The polish foundation (round 1): start-up splash, pages on demand, the style page kept out of the menu.
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

describe('polish foundation',()=>{
  it('draws the start-up splash inside #root, so React replaces it when the app is ready',()=>{
    expect(read('index.html')).toMatch(/<div id="root"><div id="pg-splash"/);
  });
  it('loads every page on demand',()=>{
    const app=read('src/App.tsx');
    expect(app).not.toMatch(/^import \w+ from ["']\.\/pages\//m);
    expect(app).toMatch(/lazy\(\(\) => import\('\.\/pages\/Home'\)\)/);
  });
  it('keeps /style out of the menu',()=>{
    for(const role of [null,'admin'])for(const finance of [false,true])
      expect(menu(role,finance).flatMap(g=>g.items).map(i=>i.path)).not.toContain('/style');
  });
});
