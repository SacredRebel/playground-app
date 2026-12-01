// Operator-only; dry run unless explicitly enabled. No scheduled or hosted cleanup is authorized by this file.
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,local=url==='http://127.0.0.1:54321';
if(!local&&process.env.CONFIRM_PLAYGROUND_PROJECT_URL!==url)throw Error('Confirm the dedicated Playground project; never Lemuria production');
if(!url||!process.env.SERVICE_ROLE_KEY)throw Error('Server-only URL and service credential required');
const db=createClient(url,process.env.SERVICE_ROLE_KEY,{auth:{persistSession:false}}),bucket=db.storage.from('playground-evidence');
const remove=process.argv.includes('--execute');let offset=0,objects=[];
while(true){const r=await bucket.list('',{limit:100,offset,sortBy:{column:'name',order:'asc'}});if(r.error)throw r.error;objects.push(...r.data);if(r.data.length<100)break;offset+=100}
let n=0;for(const object of objects){if(!/^[0-9a-f-]{36}[.]jpg$/.test(object.name)||!object.created_at||Date.now()-Date.parse(object.created_at)<86400000)continue;const r=await db.from('evidence_photos').select('evidence_id,evidence_text(body)').eq('object_path',object.name).maybeSingle();if(r.error)throw r.error;if(!r.data||r.data.evidence_text?.body===null){n++;if(remove){const d=await bucket.remove([object.name]);if(d.error)throw d.error}}}
console.log(remove?'Removed eligible private objects:':'Dry run eligible objects:',n);
