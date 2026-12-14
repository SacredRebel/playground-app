import {options,normalizeStyle,type AvatarStyle,type StyleKey} from '../../character/avatar-style';
const labels:Record<StyleKey,string>={hairStyle:'Hair style',faceShape:'Face shape',ears:'Ear shape',eyeColor:'Eye color',build:'Body build',clothing:'Clothing style',accessory:'Accessories'};
// Honest notes: which choices reach the realistic humans today (only eye colour does).
const notes:Partial<Record<StyleKey,string>>={hairStyle:'Not on real humans yet.',faceShape:'Not on real humans yet.',ears:'Not on real humans yet.',build:'Not on real humans yet.',clothing:'Not on real humans yet. Temple attire is saved but not drawn yet.',accessory:'Saved with your character. Not drawn yet.'};
// `keys` picks the fields for one tab of the creator; without it, every field and the reset show.
export function AvatarStyleControls({value,onChange,keys,reset=!keys}:{value?:AvatarStyle;onChange:(v:AvatarStyle)=>void;keys?:StyleKey[];reset?:boolean}){
 const style=normalizeStyle(value);
 const shown=keys??(Object.keys(options) as StyleKey[]);
 return <div className="space-y-3">
  {shown.length>0&&<div className="grid gap-3">{shown.map(k=><label key={k} className="block text-sm font-medium">{labels[k]}<select className="mt-1 block min-h-11 w-full rounded-lg border bg-background px-3 text-sm" value={style[k]} onChange={e=>onChange(normalizeStyle({...style,[k]:e.target.value}))}>{options[k].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>{notes[k]&&<small className="mt-1 block font-normal text-muted-foreground">{notes[k]}</small>}</label>)}</div>}
  {reset&&<><button type="button" className="min-h-11 text-sm underline" onClick={()=>onChange(normalizeStyle(null))}>Reset appearance options</button><p className="text-xs text-muted-foreground">Extended styling stays on this device; name, colors and path use the existing account service when connected.</p></>}
 </div>
}
