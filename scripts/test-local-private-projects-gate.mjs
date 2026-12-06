// Temporary candidate CI continuation after existing contribution/XP acceptance.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readdirSync,copyFileSync,constants} from 'node:fs';
assert.equal(process.env.GITHUB_ACTIONS,'true','CI only');
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'});
run(process.execPath,['scripts/test-project-canvas-import-candidate.mjs']);
const dir='supabase/migrations',before=new Set(readdirSync(dir));
assert.ok(![...before].some(x=>x.endsWith('_private_projects.sql')),'candidate only; canonical workflow required after pin');
run('supabase',['migration','new','private_projects']);
const created=readdirSync(dir).filter(x=>!before.has(x));
assert.equal(created.length,1);assert.match(created[0],/^[0-9]{14}_private_projects\.sql$/);
copyFileSync('supabase/schema-drafts/private-projects.sql',dir+'/'+created[0]);
console.log('B-10 generated disposable candidate:',created[0]);
run('supabase',['migration','up','--local','--include-all']);
run(process.execPath,['scripts/test-local-private-projects.mjs']);
