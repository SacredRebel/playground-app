// Executable regression for staging control flow. All filesystem/CLI/DB dependencies are mocked.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const src=readFileSync(new URL('./test-local-staged-backend-migration.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
for(const batch of ['b12','b13'])for(const mode of ['fresh','upgrade'])for(const scenario of ['candidate','pinned','duplicate','nonempty-cli','wrong-bytes','early-install','hosted','missing-startup','wrong-startup','non-ci','symlink']){
 test(batch+' '+mode+' '+scenario,()=>{
  const suffix=batch==='b12'?'community_events':'zome_consents',draft=batch==='b12'?'community-events':'zome-consents',dir='supabase/migrations',stage='/tmp/playground-'+batch,name='20261206180000_'+suffix+'.sql',p=dir+'/'+name;
  const files=new Map([['supabase/config.toml','project_id = "playground-app"'],['supabase/schema-drafts/'+draft+'.sql','reviewed bytes']]);
  const dirs=new Set([dir]);let installed=false,applies=0,seeds=0,verifies=0,gates=0;
  if(['pinned','duplicate','wrong-bytes','symlink'].includes(scenario))files.set(p,scenario==='wrong-bytes'?'bad':'reviewed bytes');
  if(scenario==='duplicate')files.set(dir+'/20261206180001_'+suffix+'.sql','reviewed bytes');
  const deps={
   existsSync:p=>files.has(p)||dirs.has(p),
   lstatSync:q=>{assert.ok(files.has(q),'missing '+q);return{isFile:()=>true,isSymbolicLink:()=>scenario==='symlink'&&q===p,size:files.get(q).length}},
   readFileSync:p=>{assert.ok(files.has(p),'missing '+p);return files.get(p)},
   readdirSync:p=>[...files.keys()].filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(k=>k.slice(p.length+1)),
   mkdirSync:p=>{assert.ok(!dirs.has(p));dirs.add(p)},
   copyFileSync:(a,b,flag)=>{assert.ok(!flag||!files.has(b));assert.ok(files.has(a));files.set(b,files.get(a))},
   constants:{COPYFILE_EXCL:1},
   writeFileSync:(p,x,o)=>{assert.ok(o?.flag!=='wx'||!files.has(p));files.set(p,x)},
   unlinkSync:p=>assert.ok(files.delete(p)),
   execFileSync:(cmd,args)=>{
    if(cmd==='supabase'&&args[1]==='new'){files.set(p,scenario==='nonempty-cli'?'wrong':'');return ''}
    if(cmd==='supabase'&&args[1]==='up'){assert.deepEqual(args,['migration','up','--local','--include-all']);assert.ok(files.has(p));applies++;installed=true;return ''}
    if(cmd==='docker')return installed?'1':'0';
    if(cmd==='node'){
     if(args[1]==='seed')seeds++;else if(args[1]==='verify')verifies++;else if(args[1]==='pinned')gates++;else assert.fail('unexpected node');
     return '';
    }
    assert.fail('unexpected command');
   },
   console:{log:()=>{}}
  };
  const go=action=>new Function('assert','process',...Object.keys(deps),src)(assert,{argv:['node','gate',batch,action,mode],env:{GITHUB_ACTIONS:scenario==='non-ci'?'false':'true',API_URL:scenario==='hosted'?'https://example.com':'http://127.0.0.1:54321'},execPath:'node'},...Object.values(deps));
  const execute=()=>{go('stage');installed=mode==='fresh';if(scenario==='wrong-startup')installed=!installed;if(scenario!=='missing-startup')go('startup');if(scenario==='early-install'&&mode==='upgrade')installed=true;go('accept')};
  const success=['candidate','pinned'].includes(scenario)||(scenario==='early-install'&&mode==='fresh');
  if(success){execute();assert.equal(gates,1);assert.equal(applies,mode==='upgrade'?1:0);assert.equal(seeds,applies);assert.equal(verifies,applies);}
  else{assert.throws(execute);assert.equal(gates,0);assert.equal(applies,0);}
 });
}
