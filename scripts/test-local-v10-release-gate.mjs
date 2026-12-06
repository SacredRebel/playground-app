// Final local release gate, only after reviewed B-10 through B-13 pins have landed.
// No schema writes, no hosted operations; the lifecycle fixture uses disposable test records.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inventory} from './migration-inventory.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true','CI only');
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
assert.match(readFileSync('supabase/config.toml','utf8'),/^project_id = "playground-app"$/m);
const mode=process.argv[2];
assert.ok(['fresh','upgrade'].includes(mode)&&process.argv.length===3,'fresh|upgrade');
const migrations='supabase/migrations';
const names=readdirSync(migrations);
// Reuse the canonical committed inventory; generated, extra or modified SQL is not a release pin.
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const reviewed=inventory('.',sha,'prxxjicrzhfosqggqtup').migrations;
const committedNames=reviewed.map(x=>x.path.slice(migrations.length+1)).sort();
assert.deepEqual(names.filter(x=>!['README.md','.gitkeep'].includes(x)).sort(),committedNames,
 'disposable migration directory must exactly match committed migration inventory');
for(const entry of reviewed){
 const stat=lstatSync(entry.path);
 assert.ok(stat.isFile()&&!stat.isSymbolicLink(),'nonregular migration '+entry.path);
 const bytes=readFileSync(entry.path);
 assert.equal(bytes.length,entry.bytes,'migration size differs from committed bytes: '+entry.path);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,'migration hash differs from committed bytes: '+entry.path);
}
const installedVersions=execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc','select version from supabase_migrations.schema_migrations order by version'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
assert.deepEqual(installedVersions,reviewed.map(x=>x.version),'installed local history must exactly match committed inventory');
console.log('Verified exact committed, on-disk and installed migration inventory: '+reviewed.length+' entries at '+sha);
const required=[
 ['personal_practice','personal-practice'],
 ['interface_preferences','interface-preferences'],
 ['community_ledger','community-ledger'],
 ['portable_character','portable-character'],
 ['private_projects','private-projects'],
 ['world_drafts','world-drafts'],
 ['integrator_social',['social-world-b11-baseline','connect-network']],
 ['social_world_b11_forward','social-world-b11-forward'],
 ['community_events','community-events'],
 ['zome_consents','zome-consents']
];
const versions=new Set();
for(const [suffix,drafts] of required){
 const matches=names.filter(x=>x.endsWith('_'+suffix+'.sql'));
 assert.equal(matches.length,1,suffix+' must have exactly one reviewed migration');
 const name=matches[0];assert.match(name,/^[0-9]{14}_[a-z0-9_]+[.]sql$/);
 const path=migrations+'/'+name,stat=lstatSync(path);
 assert.ok(stat.isFile()&&!stat.isSymbolicLink(),suffix+' must be a regular file');
 const expected=Buffer.concat((Array.isArray(drafts)?drafts:[drafts]).map(x=>readFileSync('supabase/schema-drafts/'+x+'.sql')));
 assert.deepEqual(readFileSync(path),expected,suffix+' differs from reviewed draft');
 const version=name.slice(0,14);
 assert.ok(!versions.has(version),'duplicate migration version');versions.add(version);
 const installed=execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',"select count(*) from supabase_migrations.schema_migrations where version='"+version+"'"],{encoding:'utf8'}).trim();
 assert.equal(installed,'1',suffix+' not installed exactly once');
 console.log('Verified installed migration '+name);
}
execFileSync(process.execPath,['scripts/test-local-v10-account-lifecycle.mjs'],{stdio:'inherit'});
console.log('PASS V10 final installed-schema and cross-service lifecycle gate ('+mode+'); startup provenance is required separately in the canonical workflow.');
