import {backend} from './client';
export async function submitPrivateText(instanceId:string,revision:number,text:string){
 if(!backend)throw Error('Preview only');
 const trimmed=text.trim();
 if(trimmed.length<20||trimmed.length>10000)throw Error('Evidence must contain 20–10,000 characters.');
 const {data,error}=await backend.rpc('submit_text_evidence',{p_instance:instanceId,p_revision:revision,p_text:trimmed});
 if(error)throw error;return data;
}
