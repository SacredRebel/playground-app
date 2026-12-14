export const scopeKeys=(owner)=>{
 const id=owner===null?"guest":owner;
 if(id!=="guest"&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error("Invalid account scope");
 if(owner!==null&&id==="guest")throw Error("Invalid account scope");
 const world=owner===null?"preview":id;
 return {character:"playground-character-v1:"+id,theme:"playground-interface-theme:"+id,worlds:"playground-world-library-v1:"+world,legacyWorlds:"lemuria-world-library-v1:"+world,contribution:"lemuria-contribution-preferences-v1:"+world};
};
export const safePreferences=(value)=>{
 if(!value||typeof value!=="object"||Array.isArray(value))return {};
 const out={};
 for(const k of ["showConnections","autoRotate","reducedMotion","highContrast","backgroundEffects","voiceEnabled","priceAlerts","portfolioUpdates","newAssets"])if(typeof value[k]==="boolean")out[k]=value[k];
 for(const [k,min,max] of [["globeRotationSpeed",0.1,3],["nodeSize",1,10],["micSensitivity",0,10]])if(typeof value[k]==="number"&&Number.isFinite(value[k])&&value[k]>=min&&value[k]<=max)out[k]=value[k];
 for(const [k,options] of [["renderQuality",["low","medium","high"]],["voiceLanguage",["en-US","en-GB","es-ES","fr-FR","de-DE"]],["aiPersonality",["friendly","professional","creative","technical"]]])if(options.includes(value[k]))out[k]=value[k];
 return out;
};
export const removeKeys=(store,keys)=>{
 const failed=[];
 for(const key of keys){try{store.removeItem(key)}catch{failed.push(key)}}
 return failed.length===0;
};
export const readJSON=(store,key)=>{
 try{const raw=store.getItem(key);return raw===null?undefined:JSON.parse(raw)}catch{return undefined}
};

export const sharedKeys=["app-settings","theme"];

export const ownProfileExport=(owner,profile)=>{
 if(owner===null||!profile||profile.id!==owner)return {};
 const out={};
 if(typeof profile.display_name==="string")out.displayName=profile.display_name;
 if(typeof profile.region==="string")out.region=profile.region;
 if(typeof profile.public_opt_in==="boolean")out.publicOptIn=profile.public_opt_in;
 return out;
};
