// A light, top-down concept plan of a World Builder layout: no 3D context, works without a graphics card.
import {useId} from 'react';
import type {Draft,Kind} from '../../lib/playground/world-builder';

const fill:Record<Kind,string>={home:'#c9ac85',garden:'#6f9a68',water:'#6ab7b2',temple:'#e3d3b0',learning:'#b9a27c'};
const name:Record<Kind,string>={home:'living space',garden:'planting',water:'water',temple:'gathering or courtyard',learning:'studio'};

// The pieces of a plan, drawn once for the large plan and the small picture.
function Pieces({layout}:{layout:Draft}){
 return <>{layout.pieces.map(p=>{const s=1.5*p.scale;return <g key={p.id} transform={`translate(${p.x} ${p.z}) rotate(${p.rotation})`}>
    {p.kind==='water'?<ellipse rx={s*1.05} ry={s*.8} fill={fill.water} stroke="#e8fbf8" strokeOpacity=".5" strokeWidth=".12"/>
     :p.kind==='garden'?<g>{[-1,0,1].map(i=><circle key={i} cx={i*s*.62} cy={0} r={s*.42} fill={fill.garden} stroke="#2f4a2f" strokeOpacity=".4" strokeWidth=".1"/>)}</g>
     :p.kind==='temple'?<circle r={s*.95} fill="none" stroke={fill.temple} strokeWidth=".35" strokeDasharray=".6 .35"/>
     :<rect x={-s} y={-s*.75} width={s*2} height={s*1.5} rx={s*.55} fill={fill[p.kind]} stroke="#5a4630" strokeOpacity=".55" strokeWidth=".14"/>}
   </g>})}</>;
}

// A home's small picture on its card: the same plan, framed close around its pieces, with soft land lines and shadows.
export function PlanPicture({layout,className=''}:{layout:Draft;className?:string}){
 const id=useId();
 const half=(p:Draft['pieces'][number])=>1.6*p.scale+1.4;
 const x0=Math.min(...layout.pieces.map(p=>p.x-half(p))),x1=Math.max(...layout.pieces.map(p=>p.x+half(p))),y0=Math.min(...layout.pieces.map(p=>p.z-half(p))),y1=Math.max(...layout.pieces.map(p=>p.z+half(p)));
 const cx=(x0+x1)/2,cy=(y0+y1)/2,w=Math.max(x1-x0,(y1-y0)*1.5),h=w/1.5;
 return <svg viewBox={[cx-w/2,cy-h/2,w,h].join(' ')} preserveAspectRatio="xMidYMid slice" aria-hidden className={'bg-[color-mix(in_srgb,#7d9a72_38%,var(--pg-card))] '+className}>
  <defs><radialGradient id={id} cx="35%" cy="15%" r="95%"><stop offset="0%" stopColor="#fff6dc" stopOpacity=".34"/><stop offset="70%" stopColor="#000" stopOpacity="0"/><stop offset="100%" stopColor="#000" stopOpacity=".18"/></radialGradient></defs>
  <g fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth=".09">{[5,8,11,14,17,20].map((r,i)=><ellipse key={r} cx={cx-w*.32} cy={cy+h*.5} rx={r*1.35} ry={r} transform={`rotate(${-12+i*3} ${cx} ${cy})`}/>)}</g>
  <rect x={cx-w} y={cy-h} width={w*2} height={h*2} fill={`url(#${id})`}/>
  <g opacity=".22" transform="translate(.35 .45)" style={{filter:'brightness(0)'}}><Pieces layout={layout}/></g>
  <Pieces layout={layout}/>
 </svg>;
}

export function ConceptPlan({layout,label}:{layout:Draft;label:string}){
 const kinds=[...new Set(layout.pieces.map(p=>p.kind))];
 return <figure className="space-y-2">
  <svg viewBox="-17 -17 34 34" role="img" aria-label={label+': '+layout.pieces.length+' concept elements — '+kinds.map(k=>name[k]).join(', ')} className="aspect-square w-full rounded-3xl bg-[color-mix(in_srgb,#7d9a72_35%,var(--pg-card))]">
   <defs><radialGradient id="plan-light" cx="50%" cy="30%" r="80%"><stop offset="0%" stopColor="#fff6dc" stopOpacity=".28"/><stop offset="100%" stopColor="#000" stopOpacity="0"/></radialGradient></defs>
   <rect x="-17" y="-17" width="34" height="34" fill="url(#plan-light)"/>
   {[-10,-5,0,5,10].map(v=><g key={v} stroke="#ffffff" strokeOpacity=".08" strokeWidth=".06"><line x1={v} y1="-16" x2={v} y2="16"/><line x1="-16" y1={v} x2="16" y2={v}/></g>)}
   <Pieces layout={layout}/>
  </svg>
  <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">{kinds.map(k=><span key={k} className="inline-flex items-center gap-1"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{background:fill[k]}}/>{name[k]}</span>)}<span>· concept plan, not to scale</span></figcaption>
 </figure>;
}
