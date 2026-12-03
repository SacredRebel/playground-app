import {useEffect,useState} from 'react';
import {Button} from '../ui/button';
import {comfortPresets,readComfort,writeComfort,type ComfortSettings} from '../../lib/playground/xr-comfort';

const storage=()=>{try{return typeof window==='undefined'?null:window.localStorage}catch{return null}};
export function useComfortSettings(){
 const [comfort,setComfort]=useState<ComfortSettings>(()=>readComfort(storage()));
 useEffect(()=>{writeComfort(storage(),comfort)},[comfort]);
 return [comfort,setComfort] as const;
}

/** Headset comfort options. Settings are read when a VR session starts; change them before entering. */
export function ComfortSettingsPanel({value,onChange,disabled=false}:{value:ComfortSettings;onChange:(c:ComfortSettings)=>void;disabled?:boolean}){
 const set=<K extends keyof ComfortSettings>(k:K,v:ComfortSettings[K])=>onChange({...value,[k]:v});
 return <fieldset className="rounded-lg border p-3 space-y-2" disabled={disabled} aria-describedby="comfort-help">
  <legend className="px-1 text-sm font-semibold">Headset comfort</legend>
  <div className="flex flex-wrap gap-2" role="group" aria-label="Comfort presets">
   {(Object.keys(comfortPresets) as (keyof typeof comfortPresets)[]).map(k=>{const on=JSON.stringify(comfortPresets[k])===JSON.stringify(value);return <Button key={k} type="button" size="sm" variant={on?'default':'outline'} aria-pressed={on} onClick={()=>onChange(comfortPresets[k])}>{k==='gentle'?'Gentle':k==='standard'?'Standard':'Experienced'}</Button>})}
  </div>
  <label className="block text-sm">Turning <select value={value.turn} onChange={e=>set('turn',e.target.value==='smooth'?'smooth':e.target.value==='off'?'off':'snap')}>
   <option value="snap">Snap turn (recommended)</option><option value="smooth">Smooth turn</option><option value="off">Physical turning only</option>
  </select></label>
  {value.turn==='snap'&&<label className="block text-sm">Snap angle <select value={value.snapDegrees} onChange={e=>{const v=Number(e.target.value);set('snapDegrees',v===15?15:v===45?45:30)}}>
   <option value={15}>15°</option><option value={30}>30°</option><option value={45}>45°</option>
  </select></label>}
  <label className="flex gap-2 text-sm"><input type="checkbox" checked={value.smoothMove} onChange={e=>set('smoothMove',e.target.checked)}/>Slow thumbstick walking (teleport always available)</label>
  <label className="flex gap-2 text-sm"><input type="checkbox" checked={value.vignette} onChange={e=>set('vignette',e.target.checked)}/>Comfort vignette while moving or turning with the stick</label>
  <label className="flex gap-2 text-sm"><input type="checkbox" checked={value.seated} onChange={e=>set('seated',e.target.checked)}/>Seated play (raises your view by 45 cm)</label>
  <p id="comfort-help" className="text-xs text-muted-foreground">Left stick walks, right stick turns, right stick press re-centres, trigger or pinch teleports. Applied when you enter VR; saved on this device only.</p>
 </fieldset>;
}
