// CI-only stage/restore of one additive backend migration. No hosted commands.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,constants,existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
const specs={
 b12:{suffix:'community_events',draft:'community-events',fixture:'community-events-upgrade',gate:'community-events-gate'},
 b13:{suffix:'zome_consents',draft:'zome-consents',fixture:'zome-consents-upgrade',gate:'zome-consents-gate'}
};
const [batch,action,mode,...extra]=process.argv.slice(2);
assert.ok(Object.hasOwn(specs,batch)&&['stage','startup','accept'].includes(action)&&['fresh','upgrade'].includes(mode)&&!extra.length,'b12|b13 stage|startup|accept fresh|upgrade');
assert.equal(process.env.GITHUB_ACTIONS,'true','CI only');
assert.match(readFileSync('supabase/config.toml','utf8'),/^project_id = "playground-app"$/m);
const spec=specs[batch],dir='supabase/migrations',draft='supabase/schema-drafts/'+spec.draft+'.sql',stage='/tmp/playground-'+batch;
const namePattern=new RegExp('^[0-9]{14}_'+spec.suffix+'[.]sql$');
const names=()=>readdirSync(dir).filter(x=>x.endsWith('_'+spec.suffix+'.sql'));
function regular(path){const stat=lstatSync(path);assert.ok(stat.isFile()&&!stat.isSymbolicLink(),'regular file required: '+path);return stat;}
function match(path){regular(path);assert.deepEqual(readFileSync(path),readFileSync(draft),'migration differs from reviewed draft');}
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'});
const installed=name=>execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',"select count(*) from supabase_migrations.schema_migrations where version='"+name.slice(0,14)+"'"],{encoding:'utf8'}).trim();
regular(draft);
if(action==='stage'){
 // Stage before stack startup. migration new only creates a local file; never apply here.
 assert.ok(!existsSync(stage),'staging directory already exists');
 let files=names();assert.ok(files.length<=1,'duplicate migration');
 if(!files.length){
  const before=new Set(readdirSync(dir));
  run('supabase',['migration','new',spec.suffix]);
  const added=readdirSync(dir).filter(x=>!before.has(x));
  assert.equal(added.length,1);assert.match(added[0],namePattern);
  const target=dir+'/'+added[0];
  assert.equal(regular(target).size,0,'CLI target must be empty');
  copyFileSync(draft,target);
  files=names();
 }
 assert.equal(files.length,1);const name=files[0];assert.match(name,namePattern);match(dir+'/'+name);
 mkdirSync(stage,{mode:0o700});
 copyFileSync(dir+'/'+name,stage+'/'+name,constants.COPYFILE_EXCL);match(stage+'/'+name);
 writeFileSync(stage+'/state.json',JSON.stringify({mode,name}),{flag:'wx',mode:0o600});
 if(mode==='upgrade')unlinkSync(dir+'/'+name);
 console.log(batch+' staged '+name+' for '+mode);
}else{
 assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
 const state=JSON.parse(readFileSync(stage+'/state.json','utf8'));
 assert.equal(state.mode,mode);assert.match(state.name,namePattern);const name=state.name;
 match(stage+'/'+name);
 if(action==='startup'){
  const count=installed(name);
  assert.equal(count,mode==='fresh'?'1':'0',batch+' startup provenance');
  assert.deepEqual(names(),mode==='fresh'?[name]:[]);
  if(mode==='fresh')match(dir+'/'+name);
  writeFileSync(stage+'/startup.json',JSON.stringify({mode,name,count}),{flag:'wx',mode:0o600});
  console.log(batch+' initial installed count: '+count);
 }else{
  assert.deepEqual(JSON.parse(readFileSync(stage+'/startup.json','utf8')),{mode,name,count:mode==='fresh'?'1':'0'});
  if(mode==='upgrade'){
   assert.equal(installed(name),'0','upgrade must not be applied early');assert.deepEqual(names(),[]);
   const fixture='scripts/test-local-'+spec.fixture+'.mjs',statePath='/tmp/'+batch+'-legacy.json';
   run(process.execPath,[fixture,'seed',statePath]);
   copyFileSync(stage+'/'+name,dir+'/'+name,constants.COPYFILE_EXCL);match(dir+'/'+name);
   run('supabase',['migration','up','--local','--include-all']);
   run(process.execPath,[fixture,'verify',statePath]);
  }
  assert.equal(installed(name),'1');assert.deepEqual(names(),[name]);match(dir+'/'+name);
  run(process.execPath,['scripts/test-local-'+spec.gate+'.mjs','pinned']);
  console.log('PASS '+batch+' staged '+mode+' acceptance');
 }
}
