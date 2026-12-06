// B-09 candidate acceptance, invoked by the existing disposable CI gate after B-08.
// This is deliberately not an operator migration script. No hosted connection.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
assert.equal(process.env.GITHUB_ACTIONS,'true','CI only');
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'});
run(process.execPath,['--experimental-strip-types','--test','scripts/test-portable-character-contract.mjs']);
const directory='supabase/migrations';
const before=new Set(readdirSync(directory));
assert.ok(![...before].some(x=>x.endsWith('_portable_character.sql')),'B-09 candidate must not be pinned before workflow reconciliation');
const temp=mkdtempSync(join(tmpdir(),'playground-b09-'));
const state=join(temp,'legacy.json');
try{
  run(process.execPath,['scripts/test-local-portable-character-upgrade.mjs','seed',state]);
  run('supabase',['migration','new','portable_character']);
  const created=readdirSync(directory).filter(x=>!before.has(x));
  assert.equal(created.length,1);
  assert.match(created[0],/^[0-9]{14}_portable_character\.sql$/);
  copyFileSync('supabase/schema-drafts/portable-character.sql',join(directory,created[0]));
  console.log('B-09 generated disposable candidate:',created[0]);
  run('supabase',['migration','up','--local','--include-all']);
  run(process.execPath,['scripts/test-local-portable-character-upgrade.mjs','verify',state]);
  run(process.execPath,['scripts/test-local-portable-character.mjs']);
}finally{rmSync(temp,{recursive:true,force:true})}
