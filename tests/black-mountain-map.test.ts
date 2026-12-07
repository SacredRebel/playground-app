import {describe,it,expect} from 'vitest';
import {communityRegistry,BLACK_MOUNTAIN_MAP_URL} from '../src/data/communities';
describe('Black Mountain map link',()=>{
 it('is on the Lemuria and Black Mountain Ranch cards',()=>{
  for(const id of ['lemuria','black-mountain-ranch'])expect(communityRegistry.find(n=>n.id===id)?.mapUrl).toBe(BLACK_MOUNTAIN_MAP_URL);
  expect(BLACK_MOUNTAIN_MAP_URL.startsWith('https://')).toBe(true);
 });
});
