// A light, top-down concept plan of a World Builder layout: no 3D context, works without a graphics card.
import type {Draft,Kind} from '../../lib/playground/world-builder';

const fill:Record<Kind,string>={home:'#c9ac85',garden:'#6f9a68',water:'#6ab7b2',temple:'#e3d3b0',learning:'#b9a27c'};
const name:Record<Kind,string>={home:'living space',garden:'planting',water:'water',temple:'gathering or courtyard',learning:'studio'};

export function ConceptPlan({layout,label}:{layout:Draft;label:string}){
 const kinds=[...new Set(layout.pieces.map(p=>p.kind))];
 return <figure className="space-y-2">
  <svg viewBox="-17 -17 34 34" role="img" aria-label={label+': '+layout.pieces.length+' concept elements — '+kinds.map(k=>name[k]).join(', ')} className="aspect-square w-full rounded-3xl bg-[color-mix(in_srgb,#7d9a72_35%,var(--pg-card))]">
   <defs><radialGradient id="plan-light" cx="50%" cy="30%" r="80%"><stop offset="0%" stopColor="#fff6dc" stopOpacity=".28"/><stop offset="100%" stopColor="#000" stopOpacity="0"/></radialGradient></defs>
   <rect x="-17" y="-17" width="34" height="34" fill="url(#plan-light)"/>
   {[-10,-5,0,5,10].map(v=><g key={v} stroke="#ffffff" strokeOpacity=".08" strokeWidth=".06"><line x1={v} y1="-16" x2={v} y2="16"/><line x1="-16" y1={v} x2="16" y2={v}/></g>)}
   {layout.pieces.map(p=>{const s=1.5*p.scale;return <g key={p.id} transform={`translate(${p.x} ${p.z}) rotate(${p.rotation})`}>
    {p.kind==='water'?<ellipse rx={s*1.05} ry={s*.8} fill={fill.water} stroke="#e8fbf8" strokeOpacity=".5" strokeWidth=".12"/>
     :p.kind==='garden'?<g>{[-1,0,1].map(i=><circle key={i} cx={i*s*.62} cy={0} r={s*.42} fill={fill.garden} stroke="#2f4a2f" strokeOpacity=".4" strokeWidth=".1"/>)}</g>
     :p.kind==='temple'?<circle r={s*.95} fill="none" stroke={fill.temple} strokeWidth=".35" strokeDasharray=".6 .35"/>
     :<rect x={-s} y={-s*.75} width={s*2} height={s*1.5} rx={s*.55} fill={fill[p.kind]} stroke="#5a4630" strokeOpacity=".55" strokeWidth=".14"/>}
   </g>})}
  </svg>
  <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">{kinds.map(k=><span key={k} className="inline-flex items-center gap-1"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{background:fill[k]}}/>{name[k]}</span>)}<span>· concept plan, not to scale</span></figcaption>
 </figure>;
}
