// B-10 pinned acceptance; canonical workflow separately establishes fresh/upgrade startup provenance.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
assert.equal(process.env.GITHUB_ACTIONS,'true','CI only');
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'});
assert.deepEqual(readdirSync('supabase/migrations').filter(x=>x.endsWith('_private_projects.sql')),['20261206173232_private_projects.sql']);
assert.deepEqual(readFileSync('supabase/migrations/20261206173232_private_projects.sql'),readFileSync('supabase/schema-drafts/private-projects.sql'),'pin differs from reviewed SQL');
const installed=execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',"select count(*) from supabase_migrations.schema_migrations where version='20261206173232'"],{encoding:'utf8'}).trim();
assert.equal(installed,'1','pinned B-10 must be installed');
run(process.execPath,['scripts/test-project-canvas-import-candidate.mjs']);
run(process.execPath,['scripts/test-local-private-projects.mjs']);
