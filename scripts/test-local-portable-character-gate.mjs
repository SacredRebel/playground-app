// Executes only on the disposable stack after the pinned B-09 migration is installed.
// A canonical upgrade job must separately seed and verify pre-B-09 rows around migration up.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

assert.equal(process.env.API_URL, 'http://127.0.0.1:54321', 'disposable only');
assert.deepEqual(
  readFileSync('supabase/migrations/20261206054440_portable_character.sql'),
  readFileSync('supabase/schema-drafts/portable-character.sql'),
  'The pinned migration must match the reviewed candidate byte-for-byte',
);

for (const args of [
  ['--experimental-strip-types', '--test', 'scripts/test-portable-character-contract.mjs'],
  ['scripts/test-local-portable-character.mjs'],
]) {
  execFileSync(process.execPath, args, {stdio: 'inherit'});
}
