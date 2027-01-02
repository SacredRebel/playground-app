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

// A home's small picture on its card: the same plan, framed close, its pieces drawn larger, with roofs, footpaths,
// the lines of the land and the shade each piece throws. Nothing is added that the plan does not hold.
const PICTURE=1.45;
export function PlanPicture({layout,className=''}:{layout:Draft;className?:string}){
 const id=useId();
 const pieces=layout.pieces.map(p=>({...p,scale:p.scale*PICTURE})),half=(p:Draft['pieces'][number])=>1.6*p.scale+.5;
 const x0=Math.min(...pieces.map(p=>p.x-half(p))),x1=Math.max(...pieces.map(p=>p.x+half(p))),y0=Math.min(...pieces.map(p=>p.z-half(p))),y1=Math.max(...pieces.map(p=>p.z+half(p)));
 const cx=(x0+x1)/2,cy=(y0+y1)/2,w=Math.max(x1-x0,(y1-y0)*1.5),h=w/1.5,at=h*.62;
 const tilt=pieces.reduce((n,p)=>n+p.x*3+p.z*5,0)%40;
 return <svg viewBox={[cx-w/2,cy-h/2,w,h].join(' ')} preserveAspectRatio="xMidYMid slice" aria-hidden className={'bg-[color-mix(in_srgb,#7d9a72_52%,var(--pg-card))] '+className}>
  <defs><radialGradient id={id} cx="28%" cy="8%" r="105%"><stop offset="0%" stopColor="#fff3cf" stopOpacity=".5"/><stop offset="60%" stopColor="#fff3cf" stopOpacity="0"/><stop offset="100%" stopColor="#1d3326" stopOpacity=".3"/></radialGradient></defs>
  <rect x={cx-w} y={cy-h} width={w*2} height={h*2} fill={`url(#${id})`}/>
  {/* the lie of the land */}
  <g fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth=".1" transform={`rotate(${tilt} ${cx} ${cy})`}>{[.25,.42,.6,.8,1.02,1.26].map(k=><path key={k} d={`M${cx-w} ${cy+h*(k-.35)}q${w*.5} ${-at*(1.1-k*.5)} ${w} ${-at*.1}t${w} ${at*.1}`}/>)}</g>
  {/* footpaths from every piece to the middle of the home */}
  <g fill="none" stroke="#f3e6c4" strokeOpacity=".75" strokeWidth=".5" strokeLinecap="round">{pieces.map(p=><path key={p.id} d={`M${p.x} ${p.z}Q${p.x*.35+cx*.65} ${p.z} ${cx} ${cy}`}/>)}</g>
  <g opacity=".28" transform="translate(.5 .65)" style={{filter:'brightness(0)'}}><Pieces layout={{...layout,pieces}}/></g>
  <Pieces layout={{...layout,pieces}}/>
  {pieces.map(p=>{const s=1.5*p.scale;return p.kind==='home'||p.kind==='learning'?<g key={p.id} transform={`translate(${p.x} ${p.z}) rotate(${p.rotation})`}><path d={`M${-s*.62} 0H${s*.62}M${-s*.62} 0L${-s*.86} ${-s*.5}M${-s*.62} 0L${-s*.86} ${s*.5}M${s*.62} 0L${s*.86} ${-s*.5}M${s*.62} 0L${s*.86} ${s*.5}`} stroke="#5a4630" strokeOpacity=".5" strokeWidth=".13" strokeLinecap="round"/><rect x={-s} y={-s*.75} width={s*2} height={s*.75} rx={s*.5} fill="#fff6dc" fillOpacity=".2"/></g>
   :p.kind==='water'?<ellipse key={p.id} cx={p.x-s*.2} cy={p.z-s*.2} rx={s*.5} ry={s*.22} fill="#fff" fillOpacity=".3"/>:null})}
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
