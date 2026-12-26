// One of the standing people as a picture that breathes: the same small picture as before, drawn row by row a few times a second.
// Nothing more is downloaded (the 4-5 MB human still loads only once it is chosen). With motion off it is the plain picture.
import {useEffect,useRef,useState} from 'react';
import {idleLife,rowAt} from '../../character/idle-life';
import {useInterfaceTheme} from '../theme/InterfaceTheme';

const TAU=Math.PI*2,W=480,H=640;
// Only the part of the picture that holds the person is drawn, in rows of 8, 15 times a second: a breath is slow, and a
// computer without a graphics card pays for every pixel.
const LEFT=140,WIDE=205,TOP=32,BOTTOM=632,ROW=8,FRAME=1000/15;
// Where the eyes are in each picture: middle of the left and right eye, and the row of plain cheek a closing lid is taken from.
const EYES:Record<string,{y:number;x:[number,number];skin:number}>={aarav:{y:92,x:[230.5,251],skin:97},ananya:{y:98,x:[232,251.5],skin:102.5}};

function draw(g:CanvasRenderingContext2D,img:HTMLImageElement,id:string,seconds:number,from:number){
 const life=idleLife(seconds,from);
 g.clearRect(0,0,W,H);
 for(let y=TOP;y<BOTTOM;y+=ROW){
  const r=rowAt(y,life),next=rowAt(y+ROW,life),at=W/2+(LEFT-W/2)*r.wide+r.dx;
  // One pixel over the next row, so no line of light shows between two rows.
  g.drawImage(img,LEFT,y,WIDE,ROW+1,at,y+r.dy,WIDE*r.wide,ROW+next.dy-r.dy+1);
 }
 const eyes=EYES[id];
 if(!eyes||!life.lid)return;
 const r=rowAt(eyes.y,life),y=eyes.y+r.dy,low=y-2.6+5.2*life.lid;
 for(const at of eyes.x){
  const x=at+r.dx;
  g.save();g.beginPath();g.ellipse(x,y,5.6,2.6,0,0,TAU);g.clip();
  g.drawImage(img,at-6,eyes.skin,12,2,x-6,y-3,12,low-y+3);
  g.fillStyle='rgba(50,22,8,.15)';g.fillRect(x-6,y-3,12,low-y+3);g.restore();
  // The lashes, where the lid ends.
  g.strokeStyle='rgba(40,20,12,.65)';g.lineWidth=.75;g.beginPath();g.ellipse(x,low-2.2,5,2.2,0,.35,Math.PI-.35);g.stroke();
 }
}

export function LivingPortrait({id,src,from,className}:{id:string;src:string;from:number;className:string}){
 const {ambient}=useInterfaceTheme();const canvas=useRef<HTMLCanvasElement>(null);const [img,setImg]=useState<HTMLImageElement|null>(null);
 useEffect(()=>{
  const el=canvas.current,g=el?.getContext('2d');if(!img||!el||!g||!ambient)return;
  let frame=0,last=-Infinity,seen=true;
  const watch=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([e])=>{seen=e.isIntersecting});watch?.observe(el);
  const tick=(now:number)=>{frame=requestAnimationFrame(tick);if(!seen||now-last<FRAME)return;last=now;draw(g,img,id,now/1000,from)};
  draw(g,img,id,performance.now()/1000,from);frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);watch?.disconnect()};
 },[img,ambient,id,from]);
 const alive=ambient&&img;
 return <>
  <img src={src} alt="" hidden={Boolean(alive)} onLoad={e=>setImg(e.currentTarget)} className={className}/>
  {alive&&<canvas ref={canvas} width={W} height={H} data-living-portrait={id} className={className}/>}
 </>;
}
