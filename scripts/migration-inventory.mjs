// Read-only Git migration inventory. No database connection or deployment operation.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const project = 'prxxjicrzhfosqggqtup';
const prefix = 'supabase/migrations/';
const fullSha = /^[a-f0-9]{40}$/;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (repo, args) => execFileSync('git', ['--no-replace-objects', '-C', repo, ...args], {
  maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
});
function validVersion(v) {
  const stamp = `${v.slice(0,4)}-${v.slice(4,6)}-${v.slice(6,8)}T${v.slice(8,10)}:${v.slice(10,12)}:${v.slice(12,14)}Z`;
  const date = new Date(stamp);
  return Number.isFinite(date.getTime()) && date.toISOString().replace(/[-:T]/g,'').slice(0,14) === v;
}
export function inventory(repo, sha, approvedProject) {
  if (approvedProject !== project) throw Error('Wrong project: dedicated Playground reference required');
  if (!fullSha.test(sha ?? '')) throw Error('Full reviewed commit SHA required');
  if (git(repo, ['rev-parse', '--verify', `${sha}^{commit}`]).toString().trim() !== sha) throw Error('Not the exact reviewed commit');
  const raw = git(repo, ['ls-tree', '-rz', '--full-tree', sha, '--', 'supabase/migrations']);
  const seen = new Set(), migrations = [];
  for (const row of raw.toString('utf8').split('\0').filter(Boolean)) {
    const match = /^([0-7]{6}) (\w+) ([a-f0-9]{40})\t([^\n\r\t]+)$/.exec(row);
    if (!match) throw Error('Unexpected Git tree entry');
    const [, mode, type, oid, path] = match;
    if (!path.startsWith(prefix)) throw Error('Unexpected migration directory path');
    const name = path.slice(prefix.length);
    if (type !== 'blob' || !['100644', '100755'].includes(mode)) throw Error('Nonregular migration directory entry');
    if (name === '.gitkeep' || name === 'README.md') continue;
    const file = /^(\d{14})_([a-zA-Z0-9_-]+)\.sql$/.exec(name);
    if (!file || !validVersion(file[1])) throw Error('Invalid or nested migration filename');
    if (seen.has(file[1])) throw Error('Duplicate migration version');
    seen.add(file[1]);
    const bytes = git(repo, ['cat-file', 'blob', oid]);
    if (!bytes.length || !bytes.toString('utf8').trim()) throw Error('Empty migration file');
    migrations.push({ version: file[1], name: file[2], path, sha256: digest(bytes), bytes: bytes.length });
  }
  if (!migrations.length) throw Error('No committed migrations at reviewed commit');
  migrations.sort((a,b) => a.version.localeCompare(b.version));
  return { project_ref: approvedProject, source_commit: sha, migrations,
    coverage: 'committed files only; historical hosted migrations and schema drafts may be absent',
    authorization: 'NONE; compare independently authorized hosted inventory and review SQL before any change' };
}

function selfTest() {
  const root = mkdtempSync(join(tmpdir(), 'playground-inventory-'));
  let passed = 0;
  function check(label, fn) { fn(); passed++; console.log(`PASS ${label}`); }
  try {
    git(root,['init','-q']); git(root,['config','user.name','Fixture']); git(root,['config','user.email','fixture@example.invalid']);
    const dir = join(root,prefix); mkdirSync(dir,{recursive:true});
    const a='20261201000001_identity.sql', b='20261202000002_profile.sql';
    const write = (name, value) => writeFileSync(join(dir,name),value);
    const commit = () => {git(root,['add','-A']);git(root,['commit','-qm','fixture']);return git(root,['rev-parse','HEAD']).toString().trim();};
    write(b,'select 2;\n'); write(a,'select 1;\n'); write('README.md','fixture');
    const first=commit(), get=()=>inventory(root,first,project);
    check('exact commit provenance',()=>assert.equal(get().source_commit,first));
    check('project provenance',()=>assert.equal(get().project_ref,project));
    check('sorted version inventory',()=>assert.deepEqual(get().migrations.map(x=>x.version),['20261201000001','20261202000002']));
    check('names parsed without extension',()=>assert.equal(get().migrations[0].name,'identity'));
    check('raw bytes checksummed',()=>assert.equal(get().migrations[0].sha256,digest(Buffer.from('select 1;\n'))));
    check('byte length recorded',()=>assert.equal(get().migrations[0].bytes,10));
    check('path retained',()=>assert.equal(get().migrations[0].path,prefix+a));
    check('README excluded',()=>assert.equal(get().migrations.length,2));
    check('never grants deployment approval',()=>assert.match(get().authorization,/^NONE/));
    check('explicit incomplete coverage warning',()=>assert.match(get().coverage,/may be absent/));
    write(a,'select 999;\n');
    check('working tree ignored',()=>assert.equal(get().migrations[0].sha256,digest(Buffer.from('select 1;\n'))));
    const second=commit();
    check('different committed content changes checksum',()=>assert.notEqual(inventory(root,second,project).migrations[0].sha256,get().migrations[0].sha256));
    check('branch alias rejected',()=>assert.throws(()=>inventory(root,'HEAD',project),/Full reviewed/));
    check('abbreviated SHA rejected',()=>assert.throws(()=>inventory(root,first.slice(0,7),project),/Full reviewed/));
    check('wrong project rejected',()=>assert.throws(()=>inventory(root,first,'xthezczpurprcvcdmqbl'),/Wrong project/));
    check('production sale project rejected',()=>assert.throws(()=>inventory(root,first,'rusmvnxbliltnqdsvdyp'),/Wrong project/));
    const blob=git(root,['rev-parse',`${first}:${prefix}${a}`]).toString().trim();
    check('blob not accepted as commit',()=>assert.throws(()=>inventory(root,blob,project)));
    write('20261201000001_duplicate.sql','select 3;'); const dup=commit();
    check('duplicate version rejected',()=>assert.throws(()=>inventory(root,dup,project),/Duplicate/));
    rmSync(join(dir,'20261201000001_duplicate.sql')); write('20260230000001_invalid.sql','select 3;'); const bad=commit();
    check('impossible calendar date rejected',()=>assert.throws(()=>inventory(root,bad,project),/Invalid/));
    rmSync(join(dir,'20260230000001_invalid.sql')); write('20261203000003_empty.sql','\n'); const empty=commit();
    check('blank SQL rejected',()=>assert.throws(()=>inventory(root,empty,project),/Empty/));
    rmSync(join(dir,'20261203000003_empty.sql')); mkdirSync(join(dir,'nested')); write('nested/20261203000003_nested.sql','select 3;'); const nested=commit();
    check('nested migration rejected',()=>assert.throws(()=>inventory(root,nested,project),/nested/));
    rmSync(join(dir,'nested'),{recursive:true}); symlinkSync(a,join(dir,'20261203000003_link.sql')); const link=commit();
    check('symlink rejected',()=>assert.throws(()=>inventory(root,link,project),/Nonregular/));
    rmSync(dir,{recursive:true}); const none=commit();
    check('missing inventory rejected',()=>assert.throws(()=>inventory(root,none,project),/No committed/));
    console.log(`${passed} fixture tests passed. No database access or writes.`);
  } finally { rmSync(root,{recursive:true,force:true}); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length===3 && process.argv[2]==='--self-test') selfTest();
    else {
      if (process.argv.length!==5) throw Error('Usage: node scripts/migration-inventory.mjs REPO FULL_COMMIT_SHA APPROVED_PROJECT_REF | --self-test');
      console.log(JSON.stringify(inventory(process.argv[2],process.argv[3],process.argv[4]),null,2));
    }
  } catch (e) { console.error(e.status ? 'Git could not read the exact reviewed commit' : e.message); process.exitCode=3; }
}
