import {useEffect,useState} from 'react';
import {approvedComponents} from '../lib/playground/world-components';
import {importWorldAsset,disposeAsset,type ImportedAsset} from '../lib/playground/world-asset';
import type {Kind} from '../lib/playground/world-builder';
type Models=Record<string,ImportedAsset>;
type State={models:Models;status:'idle'|'loading'|'ready'|'error'};
export function useApprovedComponents(needed:boolean){
 const [state,setState]=useState<State>({models:{},status:'idle'});
 const [attempt,setAttempt]=useState(0),[requested,setRequested]=useState(false);
 useEffect(()=>{if(needed)setRequested(true)},[needed]);
 useEffect(()=>{if(!requested)return;
  const abort=new AbortController();let live=true;const loaded:Models={};
  setState({models:{},status:'loading'});
  async function run(){try{
   for(const a of approvedComponents){
    const response=await fetch('/worlds/component-kit/'+a.file,{signal:abort.signal,credentials:'same-origin',redirect:'error'});
    if(!response.ok)throw Error('Component unavailable: '+a.id);
    const asset=await importWorldAsset(new File([await response.blob()],a.file,{type:'model/gltf-binary'}),a.kind as Kind,true);
    if(!live){disposeAsset(asset.root);return}
    loaded[a.id]=asset;
    if(asset.vertices!==a.vertices)throw Error('Component vertex count mismatch');
   }
   if(live)setState({models:{...loaded},status:'ready'});
  }catch{for(const asset of Object.values(loaded))disposeAsset(asset.root);for(const id of Object.keys(loaded))delete loaded[id];if(live)setState({models:{},status:'error'})}}
  void run();
  return()=>{live=false;abort.abort();for(const asset of Object.values(loaded))disposeAsset(asset.root);for(const id of Object.keys(loaded))delete loaded[id]};
 },[requested,attempt]);
 return {...state,retry:()=>setAttempt(n=>n+1)};
}
