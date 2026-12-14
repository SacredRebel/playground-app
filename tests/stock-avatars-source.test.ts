import {afterEach,describe,expect,it,vi} from 'vitest';
import {downloadStockAvatar,localStockUrl,stockAvatars} from '../src/character/stock-avatars';

afterEach(()=>vi.unstubAllGlobals());

describe('stock body source order',()=>{
 it('serves from our own site first, then the pinned upstream URL',async()=>{
  const urls:string[]=[];
  vi.stubGlobal('fetch',vi.fn(async(u:string)=>{urls.push(u);return new Response(null,{status:404})}));
  await expect(downloadStockAvatar('aarav')).rejects.toThrow();
  const a=stockAvatars.find(x=>x.id==='aarav')!;
  expect(urls).toEqual([localStockUrl(a),a.url]);
  expect(localStockUrl(a)).toBe('/assets/stock-humans/aarav.glb');
 });
 it('does not fall back after an abort',async()=>{
  const ac=new AbortController();const urls:string[]=[];
  vi.stubGlobal('fetch',vi.fn(async(u:string)=>{urls.push(u);ac.abort();throw new DOMException('aborted','AbortError')}));
  await expect(downloadStockAvatar('ananya',ac.signal)).rejects.toThrow();
  expect(urls).toHaveLength(1);
 });
});
