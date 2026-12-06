// Static parity of the forward candidate and fresh schema. No DB writes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fresh=readFileSync('supabase/schema-drafts/social-world.sql','utf8');
const forward=readFileSync('supabase/schema-drafts/social-world-b11-forward.sql','utf8');
const begin='create function playground_private.social_world_action(p_room text,p_action text,p_data jsonb) returns jsonb';
const end='revoke all on function playground_private.social_world_action(text,text,jsonb) from public,anon,authenticated;';
function extract(sql,start){const a=sql.indexOf(start),z=sql.indexOf(end,a);assert.ok(a>=0&&z>a);return sql.slice(a,z).trimEnd().replace(/^create or replace function /,'create function ')}
assert.equal(extract(fresh,begin),extract(forward,begin.replace('create function','create or replace function')));
assert.match(forward,/^begin;$/m);assert.match(forward,/^commit;$/m);
assert.match(forward,/social_room_messages_b11_nonblank check\(body ~ '\[\^\[:space:\]\]'\)/);
assert.match(forward,/social_reports_b11_nonblank check\(reason ~ '\[\^\[:space:\]\]'\)/);
assert.ok(!/\bnot valid\b/i.test(forward));
assert.ok(!/^\s*(drop table|truncate|delete from)\b/im.test(forward));
console.log('PASS B-11 forward/fresh action parity, validated constraints and no destructive DDL');
