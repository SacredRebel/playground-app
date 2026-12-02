import {useMemo,useEffect} from 'react';
import {CanvasTexture,SRGBColorSpace} from 'three';
export function XRLabel({text,position}:{text:string;position:[number,number,number]}){
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');if(ctx){ctx.fillStyle='#153c34';ctx.fillRect(0,0,512,96);ctx.fillStyle='#f4e4bd';ctx.font='bold 30px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.slice(0,48),256,48,480)}const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t},[text]);useEffect(()=>()=>texture.dispose(),[texture]);
 return <sprite position={position} scale={[1.7,.32,1]}><spriteMaterial map={texture} transparent depthTest toneMapped={false}/></sprite>;
}
