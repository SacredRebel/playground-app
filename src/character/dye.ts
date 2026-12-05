// Live colour dye for the stock humans: one mask sample per pixel, new colours are uniform changes only.
import {Color,DataTexture,Mesh,NoColorSpace,TextureLoader,Vector3,type Material,type Object3D,type Texture} from 'three';
import meta from './masks/dye.json';
import {defaultStyle} from './avatar-style';
import {naturalColors,type CharacterLook} from './types';
import aaravHead from './masks/aarav-head.png';
import aaravBody from './masks/aarav-body.png';
import ananyaHead from './masks/ananya-head.png';
import ananyaBody from './masks/ananya-body.png';

const maskUrls:Record<string,string>={'aarav-head':aaravHead,'aarav-body':aaravBody,'ananya-head':ananyaHead,'ananya-body':ananyaBody};
type Part='head'|'body'|'opacity';
type Uniforms={pgMask:{value:Texture};pgR:{value:Color};pgG:{value:Color};pgB:{value:Color};pgOn:{value:Vector3};pgMean:{value:Vector3}};
export type Dye={apply:(look:CharacterLook)=>void;dispose:()=>void};

// Which of the person's colours each mask channel takes, per material part. null = untouched.
export function dyeChannels(part:Part,look:CharacterLook):[string|null,string|null,string|null]{
 const pick=(value:string,natural:string)=>value.toLowerCase()===natural?null:value;
 const skin=pick(look.skin,naturalColors.skin),hair=pick(look.hair,naturalColors.hair);
 if(part==='opacity')return [null,hair,null];
 if(part==='head')return [skin,hair,pick(look.style?.eyeColor??defaultStyle.eyeColor,defaultStyle.eyeColor)];
 return [skin,null,pick(look.outfit,naturalColors.outfit)];
}

function patch(material:Material,uniforms:Uniforms){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform sampler2D pgMask;uniform vec3 pgR,pgG,pgB,pgOn,pgMean;')
   .replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
{ vec3 m=texture2D(pgMask,vMapUv).rgb*pgOn; float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
  diffuseColor.rgb=mix(diffuseColor.rgb,pgR*pow(clamp(l/pgMean.r,0.,2.2),.65),m.r);
  diffuseColor.rgb=mix(diffuseColor.rgb,pgG*clamp(l/pgMean.g,0.,2.2),m.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,pgB*clamp(l/pgMean.b,0.,2.2),m.b); }
#endif`);
 };
 material.customProgramCacheKey=()=>'pg-dye';
 material.needsUpdate=true;
}

// Call once on a freshly loaded stock scene. Cloned bodies share its materials, so they follow.
export async function createDye(scene:Object3D):Promise<Dye>{
 const loader=new TextureLoader(),owned:Texture[]=[],targets:{part:Part;uniforms:Uniforms}[]=[];
 const materials=new Set<Material>();
 scene.traverse(o=>{if(o instanceof Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)});
 for(const material of materials){
  const info=(meta as Record<string,{mask:string;mean:number[]}>)[material.name];
  if(!info)continue;
  let mask:Texture;
  if(info.mask==='hair'){mask=new DataTexture(new Uint8Array([0,255,0,255]),1,1);mask.needsUpdate=true}
  else mask=await loader.loadAsync(maskUrls[info.mask]);
  mask.flipY=false;mask.colorSpace=NoColorSpace;owned.push(mask);
  const uniforms:Uniforms={pgMask:{value:mask},pgR:{value:new Color()},pgG:{value:new Color()},pgB:{value:new Color()},pgOn:{value:new Vector3()},pgMean:{value:new Vector3(...info.mean.map(v=>v||1))}};
  patch(material,uniforms);
  targets.push({part:material.name.split('_')[1] as Part,uniforms});
 }
 return {
  apply(look){for(const {part,uniforms} of targets){const colors=dyeChannels(part,look);[uniforms.pgR,uniforms.pgG,uniforms.pgB].forEach((u,i)=>{if(colors[i])u.value.set(colors[i]!)});uniforms.pgOn.value.set(colors[0]?1:0,colors[1]?1:0,colors[2]?1:0)}},
  dispose(){owned.forEach(t=>t.dispose())},
 };
}
