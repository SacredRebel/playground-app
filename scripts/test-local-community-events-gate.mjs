// B-12 disposable candidate/pinned acceptance. Never link or connect to hosted.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,lstatSync,readFileSync,readdirSync} from 'node:fs';
assert.equal(process.env.GITHUB_ACTIONS,'true','CI only');
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
assert.match(readFileSync('supabase/config.toml','utf8'),/^project_id = "playground-app"$/m);
const [mode='candidate',...extra]=process.argv.slice(2);
assert.ok(['candidate','pinned'].includes(mode)&&!extra.length,'candidate|pinned');
const directory='supabase/migrations',draft='supabase/schema-drafts/community-events.sql';
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'});
const names=()=>readdirSync(directory).filter(x=>x.endsWith('_community_events.sql'));
for(const args of [["scripts/community-events-v1.test.mjs","--self-test"],["scripts/community-events-http.test.mjs"]])run(process.execPath,args);
if(mode==='candidate'){
 const before=new Set(readdirSync(directory));
 assert.deepEqual(names(),[],'candidate must not duplicate a pinned migration');
 run('supabase',['migration','new','community_events']);
 const created=readdirSync(directory).filter(x=>!before.has(x));
 assert.equal(created.length,1);assert.match(created[0],/^[0-9]{14}_community_events\.sql$/);
 const target=directory+'/'+created[0];
 const stat=lstatSync(target);
 assert.ok(stat.isFile()&&!stat.isSymbolicLink()&&stat.size===0,'CLI must create one empty regular migration file');
 // Supabase CLI already creates the empty file; COPYFILE_EXCL would reject it.
 copyFileSync(draft,target);
 assert.deepEqual(readFileSync(target),readFileSync(draft),'candidate bytes differ from reviewed draft');
 console.log('B-12 generated disposable candidate:',created[0]);
 run('supabase',['migration','up','--local','--include-all']);
}
const pinned=names();assert.equal(pinned.length,1);
assert.match(pinned[0],/^[0-9]{14}_community_events\.sql$/);
assert.deepEqual(readFileSync(directory+'/'+pinned[0]),readFileSync(draft),'reviewed SQL differs from migration');
const version=pinned[0].slice(0,14);
const installed=execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',"select count(*) from supabase_migrations.schema_migrations where version='"+version+"'"],{encoding:'utf8'}).trim();
assert.equal(installed,'1','exact migration must be installed');
run(process.execPath,['scripts/test-local-community-events.mjs']);
console.log('PASS B-12 '+mode+' disposable acceptance; startup provenance must be established by canonical workflow');
