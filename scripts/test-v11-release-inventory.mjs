// Exercise the exact release gate source with synthetic filesystem, Git and database dependencies.
// No real database connection or hosted operation. Run with node --test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
const src=readFileSync(new URL('./test-local-v10-release-gate.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
const specs=[['personal_practice','personal-practice'],['interface_preferences','interface-preferences'],['community_ledger','community-ledger'],['portable_character','portable-character'],['private_projects','private-projects'],['world_drafts','world-drafts'],['integrator_social','social-world-b11-baseline','connect-network'],['social_world_b11_forward','social-world-b11-forward'],['community_events','community-events'],['zome_consents','zome-consents']];
const hash=s=>createHash('sha256').update(s).digest('hex');
const cases={
 exact:null,'extra-file':/exactly match committed migration inventory/,'missing-file':/exactly match committed migration inventory/,
 'modified-file':/migration size differs/,'same-size-tamper':/migration hash differs/,symlink:/nonregular migration/,
 'extra-history':/installed local history/,'missing-history':/installed local history/,'duplicate-history':/installed local history/,
 'draft-drift':/differs from reviewed draft/,'missing-required-pin':/exactly one reviewed migration/,
 hosted:/disposable only/,'wrong-mode':/fresh\|upgrade/,'non-ci':/CI only/
};
for(const mode of ['fresh','upgrade'])for(const [kind,expected] of Object.entries(cases)){
 test(mode+' '+kind,()=>{
  const dir='supabase/migrations',files=new Map([['supabase/config.toml',Buffer.from('project_id = "playground-app"')]]),entries=[];
  for(let i=0;i<specs.length;i++){
   const [suffix,...drafts]=specs[i],version='2026120618'+String(i).padStart(2,'0')+'00',name=version+'_'+suffix+'.sql',path=dir+'/'+name;
   for(const d of drafts)files.set('supabase/schema-drafts/'+d+'.sql',Buffer.from('SQL '+d+'\n'));
   const bytes=Buffer.concat(drafts.map(d=>files.get('supabase/schema-drafts/'+d+'.sql')));
   files.set(path,bytes);entries.push({version,path,bytes:bytes.length,sha256:hash(bytes)});
  }
  const chosen=entries[0],history=entries.map(e=>e.version);let lifecycle=0;
  if(kind==='extra-file')files.set(dir+'/20261206185900_unreviewed.sql',Buffer.from('SQL'));
  if(kind==='missing-file')files.delete(chosen.path);
  if(kind==='modified-file')files.set(chosen.path,Buffer.from('changed'));
  if(kind==='same-size-tamper')files.set(chosen.path,Buffer.from(files.get(chosen.path).toString().replace('SQL','BAD')));
  if(kind==='extra-history')history.push('20261206185900');
  if(kind==='missing-history')history.shift();
  if(kind==='duplicate-history')history.splice(1,0,history[0]);
  if(kind==='draft-drift')files.set('supabase/schema-drafts/personal-practice.sql',Buffer.from('different draft'));
  if(kind==='missing-required-pin'){files.delete(chosen.path);entries.shift();history.shift();}
  const process={env:{GITHUB_ACTIONS:kind==='non-ci'?'false':'true',API_URL:kind==='hosted'?'https://hosted.invalid':'http://127.0.0.1:54321'},argv:['node','gate',kind==='wrong-mode'?'other':mode],execPath:'node'};
  const deps={
   assert,process,Buffer,createHash,console:{log:()=>{}},
   inventory:(root,sha,project)=>{assert.equal(root,'.');assert.equal(sha,'a'.repeat(40));assert.equal(project,'prxxjicrzhfosqggqtup');return {migrations:entries}},
   readFileSync:(p,encoding)=>{assert.ok(files.has(p),'missing '+p);return encoding?files.get(p).toString(encoding):files.get(p)},
   readdirSync:p=>[...files.keys()].filter(k=>k.startsWith(p+'/')).map(k=>k.slice(p.length+1)),
   lstatSync:p=>{assert.ok(files.has(p));return{isFile:()=>true,isSymbolicLink:()=>kind==='symlink'&&p===chosen.path}},
   execFileSync:(cmd,args)=>{
    if(cmd==='git'){assert.deepEqual(args,['rev-parse','HEAD']);return 'a'.repeat(40)+'\n'}
    if(cmd==='docker'){assert.deepEqual(args.slice(0,10),['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc']);return args.at(-1).includes('order by version')?history.join('\n')+'\n':'1\n'}
    if(cmd==='node'){assert.deepEqual(args,['scripts/test-local-v10-account-lifecycle.mjs']);lifecycle++;return ''}
    assert.fail('unexpected command');
   }
  };
  const run=()=>new Function(...Object.keys(deps),src)(...Object.values(deps));
  if(expected){assert.throws(run,expected);assert.equal(lifecycle,0);}else{run();assert.equal(lifecycle,1);}
 });
}
