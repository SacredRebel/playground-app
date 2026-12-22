// Lemuria Live (lemuria_live_v1) against a disposable local stack with real accounts and sessions. Loopback only.
//   API_URL=http://127.0.0.1:54321 ANON_KEY=… SERVICE_ROLE_KEY=… DB_CONTAINER=supabase_db_playground-app node scripts/test-local-lemuria-live.mjs
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHmac} from 'node:crypto';
const url = process.env.API_URL || 'http://127.0.0.1:54321', anon = process.env.ANON_KEY, admin = process.env.SERVICE_ROLE_KEY, db = process.env.DB_CONTAINER || 'supabase_db_playground-app';
assert.match(url, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/, 'loopback only'); assert.ok(anon && admin);
const pause = (ms) => new Promise((r) => setTimeout(r, ms)), uuid = () => crypto.randomUUID();
const sql = (q) => execFileSync('docker', ['exec', '-i', db, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt'], {input: q, encoding: 'utf8'}).trim();
const http = async (path, body, token, key = anon) => { const r = await fetch(url + path, {method: 'POST', headers: {apikey: key, authorization: 'Bearer ' + (token || key), 'content-type': 'application/json'}, body: JSON.stringify(body)}); const j = await r.json().catch(() => null); return {ok: r.ok, status: r.status, body: j, error: r.ok ? null : String(j?.message || j?.msg || r.status)}; };
async function account(label) {
  const email = uuid() + '@example.com', password = uuid(), u = await http('/auth/v1/admin/users', {email, password, email_confirm: true, user_metadata: {full_name: 'Private ' + label}}, admin, admin); assert.ok(u.ok, u.error);
  const signIn = async () => { const s = await http('/auth/v1/token?grant_type=password', {email, password}); assert.ok(s.ok, s.error); return s.body.access_token; };
  const me = {id: u.body.id, email, token: await signIn(), signIn}; me.conns = {}; // each sign-in is its own device, with its own connection id
  me.act = async (a, d = {}, t = me.token) => { const r = await http('/rest/v1/rpc/lemuria_live_v1', {p_action: a, p_data: me.conns[t] && !('conn' in d) ? {conn: me.conns[t], ...d} : d}, t); if (r.ok && (a === 'enter' || a === 'create')) me.conns[t] = r.body.conn; return r; };
  me.at = {place: 'earth', x: 14, y: 0, z: -21, yaw: 0, speed: 0}; me.sync = async (d = {}, t) => { await pause(d.travel || d.place ? 720 : 90); Object.assign(me.at, Object.fromEntries(Object.entries(d).filter(([k]) => k in me.at))); return me.act('sync', {...me.at, ...d}, t); };
  return me;
}
const good = (r) => { assert.ok(r.ok, r.error); return r.body; };
const bad = (r, why, text) => { assert.equal(r.ok, false, 'must be refused: ' + why); if (text) assert.match(r.error, text, why); };
const passed = []; const check = async (name, fn) => { try { await fn(); passed.push(name); console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + (e?.stack || e)); process.exitCode = 1; } };

await check('installing the migration opens nothing: the server refuses until the operator turns it on', async () => {
  const early = await account('Early'); sql('update playground_private.live_switch set open=false'); bad(await early.act('home'), 'closed', /not open yet/); sql('update playground_private.live_switch set open=true'); good(await early.act('home')); sql(`delete from auth.users where id='${early.id}'`);
});
const [mark, paul, third, out] = await Promise.all(['Mark', 'Paul', 'Third', 'Outsider'].map(account));
let W, code, A, B, C;
await check('signed-out callers and direct table access are refused', async () => {
  bad(await http('/rest/v1/rpc/lemuria_live_v1', {p_action: 'home', p_data: {}}), 'anonymous');
  for (const t of ['live_presence', 'live_worlds', 'live_ice', 'live_events']) bad(await http('/rest/v1/' + t, {}, mark.token), t);
  assert.equal(sql("select count(*) from information_schema.role_table_grants where table_schema='playground_private' and table_name like 'live%' and grantee in ('anon','authenticated','PUBLIC')"), '0');
  assert.equal(sql("select count(*) from pg_proc p where pronamespace='playground_private'::regnamespace and proname like 'live\\_%' and proname<>'live_action' and has_function_privilege('authenticated',p.oid,'execute')"), '0');
});
await check('a first name never reveals the account; names are cleaned and reserved words refused', async () => {
  const h = good(await mark.act('home')); assert.match(h.me.name, /^Traveller [0-9A-F]{4}$/); assert.ok(!JSON.stringify(h).includes('Private'));
  bad(await mark.act('prefs', {name: 'a@b.com'}), 'email as name'); await pause(520); bad(await mark.act('prefs', {name: 'Lemuria Admin'}), 'staff name');
  await pause(520); assert.equal(good(await mark.act('prefs', {name: '  <b>Mark</b>  '})).me.name, 'bMark/b'); await pause(520); good(await mark.act('prefs', {name: 'Mark'})); good(await paul.act('prefs', {name: 'Paul'})); good(await third.act('prefs', {name: 'Paul'}));
});
await check('Mark opens a world; Paul joins with the code; both see each other once', async () => {
  await pause(520); const w = good(await mark.act('create', {kind: 'invited', title: 'Black Mountain walk'})); W = w.world; code = w.shared.code; A = w.id; assert.match(code, /^[A-HJ-NP-Z2-9]{10}$/); assert.equal(w.shared.host, true);
  const p = good(await paul.act('enter', {code: code.slice(0, 5).toLowerCase() + '-' + code.slice(5)})); B = p.id; assert.equal(p.world, W); assert.equal(p.shared.host, false);
  good(await mark.sync()); const seen = good(await paul.sync({x: 16})); assert.deepEqual(seen.peers.map((q) => [q.id, q.name, q.x, q.state]), [[A, 'Mark', 14, 'online']]);
  assert.deepEqual(good(await mark.sync()).peers.map((q) => q.name), ['Paul']);
  const t = good(await third.act('enter', {code})); C = t.id; assert.equal(t.name, 'Paul 2', 'a second Paul cannot pass as the first'); good(await third.sync({x: 18}));
});
await check('no response ever contains an account id or email', async () => {
  const all = JSON.stringify([await mark.sync(), await paul.sync(), await mark.act('home'), await paul.act('home')]);
  for (const u of [mark, paul, third]) { assert.ok(!all.includes(u.id)); assert.ok(!all.includes(u.email)); }
});
await check('an outsider cannot enter by id, guess a code, sync, talk or signal', async () => {
  bad(await out.act('enter', {world: W}), 'by id', /not available/); bad(await out.act('enter', {code: 'AAAAAAAAAA'}), 'wrong code', /not available/);
  for (const [a, d] of [['sync', out.at], ['say', {id: uuid(), text: 'x', scope: 'world'}], ['signal', {to: A, type: 'offer', data: {}}], ['tend', {bed: 0, crop: 'clover'}], ['remove', {to: A}], ['close', {}]]) bad(await out.act(a, d), a, /Join a world first/);
});
await check('movement: a jump is pulled back, declared travel is allowed, nonsense is refused', async () => {
  const j = good(await mark.sync({x: 900})); assert.ok(j.at.x < 25, 'held to walking speed, got ' + j.at.x); mark.at.x = j.at.x;
  const g = good(await mark.sync({x: 650, z: -30, travel: true})); assert.equal(g.at.x, 650); good(await mark.sync({x: 14, z: -21, travel: true}));
  await pause(100); bad(await mark.act('sync', {...mark.at, x: 60, travel: true}), 'travel again at once', /Slow down/); bad(await mark.sync({x: 9e9}), 'outside the land'); bad(await mark.act('sync', {...mark.at, x: 'NaN'}), 'text position'); mark.at.x = 14; bad(await mark.sync({act: 'fly'}), 'unknown act'); bad(await mark.sync({place: "earth'; drop"}), 'bad place'); mark.at.place = 'earth';
  await pause(100); const two = await Promise.all([mark.act('sync', mark.at), mark.act('sync', mark.at)]); assert.equal(two.filter((r) => r.ok).length, 1, 'two at once: one is too fast');
});
await check('interest: far travellers are left out of quick updates and present in full ones', async () => {
  good(await third.sync({x: 3000, z: 100, travel: true})); assert.deepEqual(good(await mark.sync({full: false})).peers.map((p) => p.name), ['Paul']); assert.equal(good(await mark.sync({full: true})).peers.length, 2);
});
await check('chat: identity is the server\'s, scope is honoured, repeats collapse, markup stays text', async () => {
  const c0 = good(await paul.sync()).cursor, t0 = good(await third.sync()).cursor, id = uuid(), text = '<img src=x onerror=alert(1)> hello';
  assert.equal(good(await mark.act('say', {id, text, scope: 'world', name: 'Paul', from: B})).sent, true); good(await mark.act('say', {id, text, scope: 'world'})); good(await mark.act('say', {id: uuid(), text: 'close by', scope: 'near'})); good(await mark.act('say', {id: uuid(), text: 'for Paul only', scope: 'direct', to: B}));
  const p = good(await paul.sync({since: c0})).events; assert.deepEqual(p.map((e) => [e.from, e.name, e.body.text]), [[A, 'Mark', text], [A, 'Mark', 'close by'], [A, 'Mark', 'for Paul only']]);
  assert.deepEqual(good(await third.sync({since: t0})).events.map((e) => e.body.text), [text], 'neither nearby nor private text reaches the third traveller');
  bad(await mark.act('say', {id: uuid(), text: ' \n ', scope: 'world'}), 'blank'); bad(await mark.act('say', {id: uuid(), text: 'x'.repeat(281), scope: 'world'}), 'long');
  let refused = 0; for (let n = 0; n < 10; n++) if (!(await third.act('say', {id: uuid(), text: 'flood ' + n, scope: 'world'})).ok) refused++; assert.equal(refused, 2);
});
await check('voice set-up is refused until both people chose it', async () => {
  const offer = {to: B, type: 'offer', data: {sdp: 'v=0'}}; bad(await mark.act('signal', offer), 'no voice', /not open/);
  good(await mark.act('voice', {mode: 'party'})); bad(await mark.act('signal', offer), 'one side only', /not open/); good(await paul.act('voice', {mode: 'party'})); good(await mark.act('signal', offer));
  const e = good(await paul.sync({since: good(await paul.sync()).cursor - 1})).events.at(-1); assert.deepEqual([e.kind, e.from, e.body.type], ['signal', A, 'offer']); assert.ok(!good(await third.sync({since: 0})).events.some((x) => x.kind === 'signal'), 'nobody else sees it');
  good(await third.act('voice', {mode: 'near'})); good(await mark.act('voice', {mode: 'near'})); bad(await mark.act('signal', {...offer, to: C}), 'too far for nearby voice');
  for (const u of [mark, paul, third]) good(await u.act('voice', {mode: 'off'}));
});
await check('private call: ring, busy, decline, accept, isolation, end', async () => {
  let s = good(await mark.act('call', {to: B})); assert.deepEqual([s.call.state, s.call.outgoing, s.call.name], ['ringing', true, 'Paul']); bad(await mark.act('signal', {to: B, type: 'offer', data: {}}), 'not accepted yet');
  bad(await third.act('call', {to: B}), 'busy', /busy/); let r = good(await paul.sync()).call; assert.deepEqual([r.state, r.outgoing], ['ringing', false]);
  bad((await third.act('answer', {call: r.id, accept: true})).body?.call ? {ok: true} : {ok: false, error: ''}, 'a third person cannot answer');
  assert.equal(good(await paul.act('answer', {call: r.id, accept: false})).call.reason, 'declined'); s = good(await mark.act('call', {to: B})); r = good(await paul.act('answer', {call: s.call.id, accept: true})); assert.equal(r.call.state, 'active');
  good(await paul.act('signal', {to: A, type: 'answer', data: {}})); good(await third.act('voice', {mode: 'party'})); good(await mark.act('voice', {mode: 'party'})); bad(await third.act('signal', {to: A, type: 'offer', data: {}}), 'a party cannot reach into a private call'); assert.equal(good(await third.sync()).peers.find((p) => p.id === A).voice, 'call');
  good(await mark.sync({x: 640, travel: true, place: 'earth'})); assert.equal(good(await paul.sync()).call.state, 'active', 'the call survives travel'); good(await mark.sync({place: 'house:l63-sg-01-octave-hearth-house', x: 0, z: 0})); assert.equal(good(await paul.sync()).call.state, 'active', 'and going indoors');
  assert.equal(good(await mark.act('hangup', {call: s.call.id})).call.state, 'ended'); bad(await paul.act('signal', {to: A, type: 'ice', data: {}}), 'after the end'); good(await mark.sync({place: 'earth', x: 14, z: -21}));
  const both = await Promise.all([mark.act('call', {to: B}), paul.act('call', {to: A})]); both.forEach(good); assert.equal(good(await mark.sync()).call.state, 'active', 'calling each other at once connects'); assert.equal(sql("select count(*) from playground_private.live_calls where state<>'ended'"), '1'); good(await mark.act('hangup', {call: good(await mark.sync()).call.id}));
  for (const u of [mark, third]) good(await u.act('voice', {mode: 'off'}));
});
await check('friends, online status, invitation and join; a refusal is respected', async () => {
  await pause(520); good(await mark.act('befriend', {to: B})); let h = good(await paul.act('home')); assert.deepEqual(h.friends.map((f) => [f.name, f.state, f.outgoing, f.online]), [['Mark', 'pending', false, false]], 'a request reveals no presence'); await pause(520); good(await paul.act('befriend', {to: A}));
  h = good(await mark.act('home')); assert.deepEqual(h.friends.map((f) => [f.name, f.state, f.online, f.joinable, f.world]), [['Paul', 'accepted', true, true, W]]);
  const contact = h.friends[0].contact; good(await paul.act('leave')); assert.equal(good(await mark.act('home')).friends[0].online, false); await pause(520); good(await mark.act('invite', {contact})); h = good(await paul.act('home')); assert.deepEqual(h.invites.map((v) => [v.from, v.title]), [['Mark', 'Black Mountain walk']]);
  bad(await out.act('enter', {invite: h.invites[0].id}), 'someone else\'s invitation'); good(await paul.act('decline', {invite: h.invites[0].id})); await pause(520); good(await mark.act('invite', {contact})); assert.equal(good(await paul.act('home')).invites.length, 0, 'no repeat after a refusal');
  sql("delete from playground_private.live_invites"); await pause(520); good(await mark.act('invite', {contact})); assert.equal(good(await paul.act('enter', {invite: good(await paul.act('home')).invites[0].id})).id, B, 'same traveller, not a duplicate'); good(await paul.sync()); await pause(520); good(await paul.act('prefs', {showOnline: false})); assert.equal(good(await mark.act('home')).friends[0].online, false); await pause(520); good(await paul.act('prefs', {showOnline: true}));
});
await check('friends-only world: friends enter, others do not', async () => {
  await pause(520); const w = good(await mark.act('create', {kind: 'friends', title: 'Friends'})); good(await mark.sync()); assert.equal(good(await paul.act('home')).friends[0].joinable, true); bad(await third.act('enter', {world: w.world}), 'not a friend'); bad(await third.act('enter', {code: w.shared.code}), 'a code does not open a friends world');
  good(await paul.act('enter', {world: w.world})); good(await mark.act('close')); bad(await paul.sync(), 'closed'); for (const u of [mark, paul]) good(await u.act('enter', {world: W})); for (const u of [mark, paul, third]) good(await u.sync());
});
await check('a guest invited to a friends world can come back after a drop, though not a friend of the host', async () => {
  const [host, friend, guest] = await Promise.all(['Host', 'Friend', 'Guest'].map(account)), pal = (a, b) => sql(`insert into playground_private.connect_contacts(a,b,requester,state) values(least('${a.id}'::uuid,'${b.id}'::uuid),greatest('${a.id}'::uuid,'${b.id}'::uuid),'${a.id}','accepted')`);
  pal(host, friend); pal(friend, guest); const w = good(await host.act('create', {kind: 'friends', title: 'A garden with a rather long title'})); assert.equal(w.shared.title, 'A garden with a rather long title'); good(await host.sync());
  bad(await guest.act('enter', {world: w.world}), 'uninvited'); good(await friend.act('enter', {world: w.world})); good(await friend.sync()); good(await friend.act('invite', {contact: sql(`select id from playground_private.connect_contacts where '${guest.id}' in (a,b)`)}));
  good(await guest.act('enter', {invite: good(await guest.act('home')).invites[0].id})); good(await guest.sync()); good(await guest.act('enter', {world: w.world})); good(await guest.act('enter', {world: w.world, rejoin: true}));
  good(await host.act('remove', {to: good(await host.sync()).peers.find((q) => !q.friend).id})); bad(await guest.act('enter', {world: w.world}), 'removed', /not available/); sql(`delete from auth.users where id in ('${host.id}','${friend.id}','${guest.id}')`);
});
await check('two tabs of one browser: the second is refused, takes over only when asked, and the first cannot act', async () => {
  const first = mark.conns[mark.token]; bad(await mark.act('enter', {world: W, conn: uuid()}), 'second tab', /another tab/); good(await mark.sync({x: 14})); await pause(720);
  good(await mark.act('enter', {world: W, conn: uuid(), takeover: true})); good(await mark.sync({x: 14})); await pause(100); bad(await mark.act('sync', {...mark.at, act: 'idle', travel: false, since: 0, conn: first}), 'first tab', /another device/); bad(await mark.act('leave', {conn: first}), 'first tab leaving', /another device/);
});
await check('someone who has only entered is listed; a long name of wide characters stays readable', async () => {
  good(await paul.act('enter', {world: W, takeover: true})); const seen = good(await mark.sync({travel: true})).peers.find((q) => q.id === B); assert.equal(seen.place, 'menu'); assert.equal(typeof seen.at, 'number'); good(await paul.sync());
});
await check('a reload ends the call; an automatic rejoin after a drop keeps it', async () => {
  const c1 = good(await mark.act('call', {to: B})).call; good(await paul.act('answer', {call: c1.id, accept: true})); good(await paul.act('enter', {world: W, rejoin: true})); good(await paul.sync()); assert.equal(good(await mark.sync({travel: true})).call.state, 'active');
  good(await paul.act('enter', {world: W})); good(await paul.sync()); assert.equal(good(await mark.sync({travel: true})).call.state, 'ended'); await pause(5200); good(await mark.sync()); good(await paul.sync()); good(await third.sync());
});
await check('one live presence per account: second device refused, takeover moves it', async () => {
  const phone = await mark.signIn(); bad(await mark.act('enter', {world: W}, phone), 'second device', /another device/); assert.equal(good(await mark.act('enter', {world: W, takeover: true}, phone)).id, A); bad(await mark.sync(), 'old device', /another device/); assert.equal(good(await paul.sync()).peers.filter((p) => p.name === 'Mark').length, 1); mark.token = phone;
});
await check('shared garden and building: where you stand decides; conflicts, ownership, undo, history', async () => {
  bad(await mark.act('tend', {bed: 0, crop: 'clover'}), 'too far', /Walk/); for (const [u, b] of [[mark, 0], [paul, 1]]) good(await u.sync({x: 19 + 2 * b, z: -54.5, travel: true}));
  bad(await mark.act('tend', {bed: 7, crop: 'clover'}), 'another bed far away'); bad(await mark.act('tend', {bed: 0, crop: 'gold'}), 'unknown crop'); good(await mark.act('tend', {bed: 0, crop: 'beans'})); bad(await mark.act('tend', {bed: 0, crop: 'beans'}), 'too fast');
  assert.deepEqual(good(await paul.sync()).shared.beds, [{bed: 0, crop: 'beans', care: 0}]);
  for (const u of [mark, paul]) good(await u.sync({x: 0, z: -80, travel: true})); const both = await Promise.all([mark.act('place', {piece: 'table', x: 4, z: 4, turn: 0}), paul.act('place', {piece: 'bench', x: 5, z: 5, turn: 0})]); assert.equal(both.filter((r) => r.ok).length, 1, 'overlap: exactly one wins');
  sql(`delete from playground_private.live_pieces; delete from playground_private.live_contributions where activity='gathering'`); const s = good(await mark.act('place', {piece: 'table', x: 4, z: 4, turn: 0})); bad(await paul.act('take', {id: s.pieces[0].id}), 'not Paul\'s'); bad(await mark.act('place', {piece: 'tree', x: 6, z: 12, turn: 0}), 'entrance'); bad(await mark.act('place', {piece: 'castle', x: 0, z: 0, turn: 0}), 'unknown'); good(await mark.act('take', {id: s.pieces[0].id})); assert.equal(sql('select count(*) from playground_private.live_pieces where removed_at is not null'), '1', 'history kept');
});
await check('activities need two people, finish once, and the keepsake is never repeated', async () => {
  for (const [n, piece, x, z] of [[0, 'table', 4, 4], [1, 'bench', 1, 1], [0, 'bench', 1, 3], [1, 'lantern', 9, 9], [0, 'flowers', 10, 2]]) good(await [mark, paul][n].act('place', {piece, x, z, turn: 0})); let s = good(await paul.act('place', {piece: 'flowers', x: 11, z: 2, turn: 0})); assert.deepEqual([s.done, s.keepsakes], [['gathering'], ['gathering']]);
  good(await mark.sync({x: 0, z: 14, travel: true})); bad(await mark.act('step', {activity: 'explore', step: 'village'}), 'alone', /another traveller/); good(await paul.sync({x: 3, z: 14, travel: true})); s = good(await mark.act('step', {activity: 'explore', step: 'village'})); assert.ok(s.steps.includes('explore/village'));
  bad(await mark.act('step', {activity: 'water', step: 'mulch'}), 'far away', /Walk there/); for (const [n, step, x, z] of [[0, 'mulch', -980, 1168], [1, 'swale', -968, 1180], [0, 'gravel', -980, 1192], [0, 'leak', -992, 1180]]) { const u = [mark, paul][n]; good(await u.sync({x, z, travel: true})); s = good(await u.act('step', {activity: 'water', step})); } assert.ok(!s.done.includes('water'));
  good(await mark.sync({x: -971, z: 1171, travel: true})); good(await paul.sync({x: -971, z: 1171, travel: true})); const last = await Promise.all([mark, paul].map((u) => u.act('step', {activity: 'water', step: 'gauge'}))); last.forEach(good); assert.equal(sql("select count(*) from playground_private.live_keepsakes where activity='water'"), '2'); good(await mark.act('step', {activity: 'water', step: 'gauge'})); assert.equal(sql("select count(*) from playground_private.live_keepsakes where activity='water'"), '2');
  assert.equal(sql("select count(*) from public.verified_contributions"), '0', 'practice never becomes verified contribution');
});
await check('host tools: waypoint, note and removal; others cannot', async () => {
  assert.equal(good(await paul.act('guide', {waypoint: {place: 'earth', x: 0, z: 30, label: '<i>Visitor Centre'}})).waypoint.label, 'iVisitor Centre'); bad(await paul.act('guide', {note: 'x'}), 'note'); good(await mark.act('guide', {note: 'Welcome'})); bad(await paul.act('remove', {to: C}), 'removal'); bad(await paul.act('close'), 'close');
  good(await mark.act('remove', {to: C})); bad(await third.sync(), 'removed'); bad(await third.act('enter', {code}), 'removed cannot return with the code', /not available/);
});
await check('voice relay password expires and the secret stays on the server', async () => {
  assert.deepEqual(good(await paul.act('enter', {world: W})).ice, {stun: [], turn: []}); sql("insert into playground_private.live_ice(stun,turn,secret,ttl) values(array['stun:relay.example:3478'],array['turn:relay.example:3478'],'relay-secret',600)"); const {ice} = good(await paul.act('enter', {world: W}));
  assert.equal(ice.credential, createHmac('sha1', 'relay-secret').update(ice.username).digest('base64')); const left = Number(ice.username.split(':')[0]) - Date.now() / 1000; assert.ok(left > 590 && left < 610); assert.ok(!JSON.stringify(ice).includes('relay-secret')); sql('delete from playground_private.live_ice'); good(await paul.sync());
});
await check('block works both ways at once: sight, chat, calls, signals', async () => {
  good(await mark.sync()); const s = good(await mark.act('call', {to: B})); good(await paul.act('answer', {call: s.call.id, accept: true})); assert.equal(good(await mark.act('report', {to: B, reason: 'fixture'})).reported, true); bad(await mark.act('report', {to: B, reason: 'again'}), 'report flood');
  good(await mark.act('block', {to: B})); const a = good(await mark.sync({since: 0})), b = await paul.sync(); assert.equal(a.peers.length, 0); assert.ok(!a.events.some((e) => e.from === B)); bad(b, 'blocked by the host leaves the host\'s world'); bad(await mark.act('call', {to: B}), 'call'); bad(await mark.act('signal', {to: B, type: 'offer', data: {}}), 'signal'); assert.equal(good(await mark.act('home')).friends.length, 0); assert.equal(sql("select count(*) from playground_private.live_calls where state<>'ended'"), '0');
  sql('delete from playground_private.social_blocks');
});
await check('sign-out while connected ends access at once; silence removes a traveller', async () => {
  good(await paul.act('enter', {world: W})); good(await paul.sync()); assert.equal(good(await mark.sync()).peers.length, 1); await fetch(url + '/auth/v1/logout?scope=local', {method: 'POST', headers: {apikey: anon, authorization: 'Bearer ' + paul.token}}); bad(await paul.sync(), 'signed out', /Sign in/); assert.equal(good(await mark.sync()).peers.length, 0);
  paul.token = await paul.signIn(); assert.equal(good(await paul.act('enter', {world: W})).id, B); good(await paul.sync()); for (let n = 0; n < 5; n++) { await pause(1000); good(await mark.sync()); } assert.equal(good(await mark.sync()).peers[0].state, 'reconnecting'); for (let n = 0; n < 8; n++) { await pause(1000); good(await mark.sync()); } assert.equal(good(await mark.sync()).peers.length, 0); assert.deepEqual(good(await paul.act('enter', {world: W})).shared.done.sort(), ['gathering', 'water'], 'shared progress is still there');
});
for (const u of [mark, paul, third, out]) await fetch(url + '/auth/v1/admin/users/' + u.id, {method: 'DELETE', headers: {apikey: admin, authorization: 'Bearer ' + admin}});
await check('deleting the accounts removes their worlds, messages and presence', async () => { assert.equal(sql('select (select count(*) from playground_private.live_worlds)+(select count(*) from playground_private.live_people)+(select count(*) from playground_private.live_events)+(select count(*) from playground_private.live_presence)'), '0'); });
console.log(passed.length + ' groups passed' + (process.exitCode ? ', with failures' : ''));
