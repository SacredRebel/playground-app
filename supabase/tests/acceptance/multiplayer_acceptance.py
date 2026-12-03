#!/usr/bin/env python3
"""Disposable multiplayer + security acceptance gate (no Docker, no hosted access).

Drives the real RPCs the app calls (playground_world_action, playground_connect_action,
playground_shared_world_action, coop_advance/coop_read) exactly as PostgREST does: one
connection per request, `role authenticated` (or `anon`) and per-request JWT claims.

Accounts: A and B are two independent signed-in members allow-listed for the room;
X is a third signed-in account with NO room grant, contact or invitation.

Usage: multiplayer_acceptance.py --port 55432 --label fresh [--evidence out.json]
Refuses to run against anything but a local unix-socket cluster.
"""
import argparse, json, subprocess, sys, threading, time, uuid

ap = argparse.ArgumentParser()
ap.add_argument('--port', required=True)
ap.add_argument('--host', default='/tmp')
ap.add_argument('--label', default='disposable')
ap.add_argument('--evidence')
args = ap.parse_args()
if not args.host.startswith('/'):
    sys.exit('Refusing: this gate only runs against a local unix-socket disposable cluster.')

PSQL = ['psql', '-X', '-q', '-At', '-h', args.host, '-p', str(args.port), '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1']
results = []
ROOM = 'lemuria-sanctuary'


def lit(s):
    return "'" + str(s).replace("'", "''") + "'"


def admin(sql):
    r = subprocess.run(PSQL + ['-c', sql], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr.strip())
    return r.stdout.strip()


class Actor:
    def __init__(self, name, email):
        self.name, self.email = name, email
        self.id = admin(f"insert into auth.users(email) values({lit(email)}) returning id")
        self.sid = None
        self.login()

    def login(self):
        self.sid = admin(f"insert into auth.sessions(user_id) values({lit(self.id)}) returning id")
        return self.sid

    def token(self, **extra):
        return dict(sub=self.id, role='authenticated', session_id=self.sid, is_anonymous=False, **extra)


def call(claims, fn, *params, role='authenticated'):
    """One PostgREST-equivalent request. Returns (ok, data_or_error)."""
    sql_args = []
    for p in params:
        if isinstance(p, dict):
            sql_args.append(lit(json.dumps(p)) + '::jsonb')
        elif isinstance(p, int):
            sql_args.append(str(p))
        else:
            sql_args.append(lit(p))
    sql = (f"begin; set local role {role}; select set_config('request.jwt.claims', {lit(json.dumps(claims or {}))}, true) \\g /dev/null\n"
           f"select public.{fn}({', '.join(sql_args)})::text; commit;")
    r = subprocess.run(PSQL, input=sql, capture_output=True, text=True)
    if r.returncode:
        msg = r.stderr.strip().splitlines()
        err = next((l.split('ERROR:', 1)[1].strip() for l in msg if 'ERROR:' in l), r.stderr.strip())
        return False, err
    out = [l for l in r.stdout.splitlines() if l.strip()]
    return True, json.loads(out[-1]) if out else None


def ok(claims, fn, *p):
    good, data = call(claims, fn, *p)
    if not good:
        raise AssertionError(f'{fn}{p} unexpectedly failed: {data}')
    return data


def denied(claims, fn, *p, role='authenticated', contains=None):
    good, data = call(claims, fn, *p, role=role)
    if good:
        raise AssertionError(f'{fn}{p} should have been denied but returned {str(data)[:200]}')
    if contains and contains.lower() not in data.lower():
        raise AssertionError(f'{fn}{p} denied with unexpected reason: {data}')
    return data


def check(area, name, fn):
    t0 = time.time()
    try:
        detail = fn()
        results.append(dict(area=area, check=name, result='PASS', detail=detail or '', seconds=round(time.time() - t0, 2)))
        print(f'PASS  [{area}] {name}' + (f' — {detail}' if detail else ''))
    except Exception as e:  # noqa: BLE001 — every failure must be recorded, not hidden
        results.append(dict(area=area, check=name, result='FAIL', detail=str(e), seconds=round(time.time() - t0, 2)))
        print(f'FAIL  [{area}] {name} — {e}')


def parallel(*thunks):
    out = [None] * len(thunks)
    def run(i, f):
        out[i] = f()
    ts = [threading.Thread(target=run, args=(i, f)) for i, f in enumerate(thunks)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    return out


world = lambda who, action, data=None, room=ROOM: ('playground_world_action', room, action, data or {})
conn = lambda action, data=None: ('playground_connect_action', action, data or {})
share = lambda action, data=None: ('playground_shared_world_action', action, data or {})
pause = lambda s=0.65: time.sleep(s)

# ---------------------------------------------------------------- setup
tag = uuid.uuid4().hex[:8]
A = Actor('A', f'a-{tag}@example.test')
B = Actor('B', f'b-{tag}@example.test')
X = Actor('X', f'x-{tag}@example.test')  # signed in, but no room grant / contact / invitation
admin(f"insert into playground_private.world_room_members(room,user_id,alias) values ({lit(ROOM)},{lit(A.id)},'Fixture A'),({lit(ROOM)},{lit(B.id)},'Fixture B')")
for g in ('gallery-community-circle-v1',):
    admin(f"insert into playground_private.world_room_members(room,user_id,alias) values ({lit(g)},{lit(A.id)},'Fixture A'),({lit(g)},{lit(B.id)},'Fixture B')")
admin("update playground_private.coop_projects set stage=0,last_actor=null where room='lemuria-sanctuary'")  # disposable fixture reset
print(f'== {args.label}: accounts A={A.id[:8]} B={B.id[:8]} outsider X={X.id[:8]}')

# ---------------------------------------------------------------- session security
def s_anon():
    for fn, *p in (world(None, 'poll', {'x': 0, 'z': 0}), conn('list'), share('list'), ('coop_read', ROOM), ('coop_advance', ROOM, 'food-garden', 0)):
        denied({'role': 'anon'}, fn, *p, role='anon', contains='permission denied')
    return 'anon role has no EXECUTE on world/Connect/shared/coop RPCs'
check('session', 'anonymous visitor rejected at privilege layer', s_anon)

def s_forged():
    forged = A.token(); forged['session_id'] = str(uuid.uuid4())
    for fn, *p in (world(None, 'poll', {'x': 0, 'z': 0}), conn('list'), share('list')):
        denied(forged, fn, *p)
    denied(forged, 'coop_read', ROOM)
    return 'valid sub with unknown session_id denied everywhere'
check('session', 'forged/unknown session id rejected', s_forged)

def s_spoof():
    spoof = A.token(); spoof['sub'] = B.id  # A's session presented as B
    denied(spoof, *conn('list'), contains='sign in')
    anon_flag = A.token(); anon_flag['is_anonymous'] = True
    denied(anon_flag, *conn('list'), contains='sign in')
    return 'session must belong to the subject; anonymous-auth tokens refused'
check('session', 'account spoofing and anonymous-auth tokens rejected', s_spoof)

def s_tables():
    tabs = admin("select string_agg(format('%I.%I',schemaname,tablename),' ') from pg_tables where schemaname='playground_private'").split()
    for t in tabs:
        sql = (f"begin; set local role authenticated; select set_config('request.jwt.claims',{lit(json.dumps(A.token()))},true) \\g /dev/null\n"
               f"select count(*) from {t}; commit;")
        r = subprocess.run(PSQL, input=sql, capture_output=True, text=True)
        if r.returncode == 0 or 'permission denied' not in r.stderr:
            raise AssertionError(f'{t} readable by authenticated client')
    return f'{len(tabs)} private tables: direct SELECT denied for signed-in clients'
check('session', 'private tables unreachable except through checked RPCs', s_tables)

# ---------------------------------------------------------------- presence, rooms, reconnection
def p_join():
    a = ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0})); pause(0.3)
    b = ok(B.token(), *world(B, 'poll', {'x': 1, 'z': 0})); pause(0.3)
    a = ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}))
    assert a['alias'] == 'Fixture A' and any(p['name'] == 'Fixture B' for p in a['peers']), a
    assert any(p['name'] == 'Fixture A' for p in b['peers']), b
    assert A.id not in json.dumps(a) + json.dumps(b) and B.id not in json.dumps(a) + json.dumps(b), 'account id leaked'
    return 'A and B see each other by alias only; no account UUIDs in payloads'
check('presence', 'two members share live presence', p_join)

def p_outsider():
    denied(X.token(), *world(X, 'poll', {'x': 0, 'z': 0}), contains='Room access not granted')
    denied(X.token(), 'coop_advance', ROOM, 'food-garden', 0)
    pause(0.3); a = ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}))
    assert len(a['peers']) == 1, 'outsider must not appear'
    return 'signed-in outsider without grant cannot enter, act or appear'
check('rooms', 'unauthorized account rejected from room', p_outsider)

def p_rooms():
    denied(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}, room='gallery-not-approved'), contains='Room access not granted')
    denied(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}, room='Lemuria; drop'), contains='Invalid world request')
    return 'unlisted and malformed room names rejected'
check('rooms', 'only operator-authorized rooms are reachable', p_rooms)

def p_single_world():
    pause(0.3)
    denied(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}, room='gallery-community-circle-v1'))
    return 'one account cannot be live in two worlds at once'
check('rooms', 'no simultaneous presence in distinct worlds', p_single_world)

def p_teleport():
    pause(0.3); r = ok(A.token(), *world(A, 'poll', {'x': 8, 'z': 7}))
    d = (r['position']['x'] ** 2 + r['position']['z'] ** 2) ** 0.5
    assert d <= 4.01, r['position']
    pause(0.3); denied(A.token(), *world(A, 'poll', {'x': 99, 'z': 0}), contains='Invalid position')
    return f'teleport request clamped to {d:.2f} units; out-of-bounds rejected'
check('presence', 'server-authoritative movement', p_teleport)

def p_second_device():
    A2 = dict(A.token()); A2['session_id'] = admin(f"insert into auth.sessions(user_id) values({lit(A.id)}) returning id")
    pause(0.3)
    denied(A2, *world(A, 'poll', {'x': 0, 'z': 0}), contains='already active')
    ok(A.token(), *world(A, 'leave'))
    pause(0.3); r = ok(A2, *world(A, 'poll', {'x': 0, 'z': 0}))
    assert r['position'] == {'x': 0, 'z': 0} or abs(r['position']['x']) <= 1, r
    pause(0.3); ok(A2, *world(A, 'leave'))
    admin(f"delete from auth.sessions where id={lit(A2['session_id'])}")
    pause(0.3); ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}))
    return 'second live session refused; after leave the new device takes over cleanly'
check('reconnection', 'duplicate live session blocked, clean hand-over after leave', p_second_device)

def p_signout_reauth():
    stale = A.token()
    admin(f"delete from auth.sessions where user_id={lit(A.id)}")  # global sign-out
    for fn, *p in (world(A, 'poll', {'x': 0, 'z': 0}), conn('list'), share('list')):
        denied(stale, fn, *p)
    denied(stale, 'coop_advance', ROOM, 'food-garden', 0)
    pause(0.3); b = ok(B.token(), *world(B, 'poll', {'x': 1, 'z': 0}))
    assert not any(p['name'] == 'Fixture A' for p in b['peers']), 'revoked session must vanish immediately'
    A.login(); pause(0.3)
    r = ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}))
    assert r['alias'] == 'Fixture A' and any(p['name'] == 'Fixture B' for p in r['peers'])
    denied(stale, *world(A, 'poll', {'x': 0, 'z': 0}))
    return 'old JWT dead across all 4 RPC families; presence vanishes; re-login rejoins'
check('reconnection', 'sign-out revokes immediately; re-authentication reconnects', p_signout_reauth)

def p_revoke_grant():
    admin(f"update playground_private.world_room_members set active=false where user_id={lit(B.id)} and room={lit(ROOM)}")
    pause(0.3); denied(B.token(), *world(B, 'poll', {'x': 0, 'z': 0}), contains='Room access')
    a = ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0}))
    assert not a['peers'], 'revoked member still visible'
    admin(f"update playground_private.world_room_members set active=true where user_id={lit(B.id)} and room={lit(ROOM)}")
    pause(0.3); ok(B.token(), *world(B, 'poll', {'x': 1, 'z': 0}))
    return 'operator revocation removes access and visibility at once'
check('rooms', 'room grant revocation', p_revoke_grant)

# ---------------------------------------------------------------- nearby chat
def c_nearby():
    pause(0.3); ok(A.token(), *world(A, 'poll', {'x': 0, 'z': 0})); pause(1.05)
    ok(A.token(), *world(A, 'chat', {'text': 'Seeds at the circle', 'scope': 'nearby', 'id': str(uuid.uuid4())}))
    pause(0.3); b = ok(B.token(), *world(B, 'poll', {'x': 1, 'z': 0}))
    assert any(l['text'] == 'Seeds at the circle' and l['name'] == 'Fixture A' for l in b['lines']), b['lines']
    # B walks out of earshot (radius 4), A speaks nearby then room-wide
    for x in (5, 8):
        pause(0.85); ok(B.token(), *world(B, 'poll', {'x': x, 'z': 6}))
    pause(0.3); ok(A.token(), *world(A, 'poll', {'x': -2, 'z': -2})); pause(1.05)
    ok(A.token(), *world(A, 'chat', {'text': 'Only close travelers hear this', 'scope': 'nearby'})); pause(1.05)
    ok(A.token(), *world(A, 'chat', {'text': 'Whole sanctuary hears this', 'scope': 'room'}))
    pause(0.3); b = ok(B.token(), *world(B, 'poll', {'x': 8, 'z': 6}))
    texts = [l['text'] for l in b['lines']]
    assert 'Only close travelers hear this' not in texts and 'Whole sanctuary hears this' in texts, texts
    return 'nearby reaches within radius only; room scope reaches everyone present'
check('nearby chat', 'proximity-scoped delivery', c_nearby)

def c_replay():
    rid = str(uuid.uuid4()); payload = {'text': 'Replay-safe hello', 'scope': 'room', 'id': rid}
    pause(1.05); ok(A.token(), *world(A, 'chat', payload)); pause(1.05)
    ok(A.token(), *world(A, 'chat', payload))
    pause(0.3); b = ok(B.token(), *world(B, 'poll', {'x': 8, 'z': 6}))
    assert sum(l['text'] == 'Replay-safe hello' for l in b['lines']) == 1, 'replay duplicated'
    pause(1.05); denied(A.token(), *world(A, 'chat', {**payload, 'text': 'tampered'}), contains='unavailable')
    pause(0.3); denied(B.token(), *world(B, 'chat', payload), contains='unavailable')
    pause(1.05); denied(A.token(), *world(A, 'chat', {'text': 'x', 'scope': 'room', 'id': 12345}))
    return 'exact replay → 1 line; changed payload, foreign sender and non-string id rejected'
check('nearby chat', 'retry-safe room chat and spoof rejection', c_replay)

def c_rate():
    pause(1.05); ok(A.token(), *world(A, 'chat', {'text': 'one', 'scope': 'room'})); pause(0.25)
    denied(A.token(), *world(A, 'chat', {'text': 'two', 'scope': 'room'}), contains='rate-limited')
    return 'second chat inside 1 s rejected'
check('nearby chat', 'chat rate limit', c_rate)

# ---------------------------------------------------------------- Connect: consent, DMs, groups, gatherings
state = {}
def d_consent():
    bdir = ok(B.token(), *conn('list')); pause()
    req = ok(A.token(), *conn('request', {'code': bdir['code']}))
    contact = req['contacts'][0]['id']; state['contact'] = contact; pause()
    denied(A.token(), *conn('accept', {'contact': contact}))
    denied(A.token(), *conn('dm', {'contact': contact}), contains='Consent')
    denied(X.token(), *conn('accept', {'contact': contact}), contains='unavailable')
    ok(B.token(), *conn('accept', {'contact': contact})); pause()
    state['dm'] = ok(A.token(), *conn('dm', {'contact': contact}))['thread']
    return 'no DM before recipient consents; requester and outsider cannot self-accept'
check('direct messages', 'contact consent before any conversation', d_consent)

def d_messages():
    dm = state['dm']; rid = str(uuid.uuid4()); payload = {'thread': dm, 'text': 'Private mission planning', 'id': rid}
    pause(); ok(A.token(), *conn('send', payload))
    b = ok(B.token(), *conn('list', {'thread': dm}))
    assert [m['id'] for m in b['messages'] if m['text'] == 'Private mission planning'] == [rid]
    pause(); ok(A.token(), *conn('send', payload))
    assert sum(m['id'] == rid for m in ok(B.token(), *conn('list', {'thread': dm}))['messages']) == 1
    pause(); denied(A.token(), *conn('send', {**payload, 'text': 'Changed payload'}), contains='unavailable')
    pause(); denied(B.token(), *conn('send', payload), contains='unavailable')
    assert ok(X.token(), *conn('list', {'thread': dm}))['messages'] == []
    pause(); denied(X.token(), *conn('send', {'thread': dm, 'text': 'forged'}), contains='unavailable')
    state['dm_msg'] = rid
    return 'delivered once; replay idempotent; tamper/foreign replay/outsider read+write rejected'
check('direct messages', 'private delivery, replay and outsider denial', d_messages)

def d_concurrent_replay():
    dm = state['dm']; rid = str(uuid.uuid4()); payload = {'thread': dm, 'text': 'Same request twice', 'id': rid}
    pause()
    r = parallel(lambda: call(A.token(), *conn('send', payload)), lambda: call(A.token(), *conn('send', payload)))
    n = sum(m['id'] == rid for m in ok(B.token(), *conn('list', {'thread': dm}))['messages'])
    assert n == 1, f'{n} copies'
    assert any(x[0] for x in r), r
    return f'two simultaneous retries → exactly 1 message stored (responses: {[("ok" if x[0] else x[1]) for x in r]})'
check('direct messages', 'simultaneous duplicate send', d_concurrent_replay)

def d_delete_tombstone():
    dm, rid = state['dm'], state['dm_msg']
    pause(); denied(B.token(), *conn('delete_message', {'thread': dm, 'message': rid}), contains='unavailable')
    pause(); ok(A.token(), *conn('delete_message', {'thread': dm, 'message': rid}))
    pause(); denied(A.token(), *conn('send', {'thread': dm, 'text': 'Private mission planning', 'id': rid}), contains='unavailable')
    assert not any(m['id'] == rid for m in ok(B.token(), *conn('list', {'thread': dm}))['messages']), 'resurrected'
    return 'only sender may delete; a late retry cannot resurrect a deleted message'
check('direct messages', 'delete + retry cannot resurrect (new tombstone)', d_delete_tombstone)

def g_group():
    contact = state['contact']
    pause(); g = ok(A.token(), *conn('group', {'title': 'Garden stewards'}))['thread']; state['group'] = g
    pause(); ok(A.token(), *conn('invite', {'thread': g, 'contact': contact}))
    assert ok(B.token(), *conn('list', {'thread': g}))['messages'] == []
    pause(); denied(B.token(), *conn('send', {'thread': g, 'text': 'not yet a member'}))
    pause(); denied(X.token(), *conn('join', {'thread': g}), contains='unavailable')
    pause(); ok(B.token(), *conn('join', {'thread': g}))
    gid = str(uuid.uuid4())
    pause(); ok(A.token(), *conn('send', {'thread': g, 'text': 'Group mission', 'id': gid}))
    pause(); ok(A.token(), *conn('send', {'thread': g, 'text': 'Group mission', 'id': gid}))
    msgs = ok(B.token(), *conn('list', {'thread': g}))['messages']
    assert sum(m['id'] == gid for m in msgs) == 1
    assert ok(X.token(), *conn('list', {'thread': g}))['messages'] == []
    pause(); denied(X.token(), *conn('report_message', {'thread': g, 'message': gid, 'reason': 'fixture'}))
    pause(); ok(B.token(), *conn('report_message', {'thread': g, 'message': gid, 'reason': 'Fixture report'}))
    return 'invite → pending (no read/write) → join; replay-safe; outsider cannot join/read/report'
check('group communication', 'invite-only groups', g_group)

def g_gathering():
    contact = state['contact']
    past = '2020-01-01T00:00:00Z'; future = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 7 * 86400))
    pause(); denied(A.token(), *conn('channel', {'title': 'Solstice planting', 'scheduledAt': past}), contains='event date')
    pause(); ch = ok(A.token(), *conn('channel', {'title': 'Solstice planting', 'scheduledAt': future}))['thread']
    pause(); ok(A.token(), *conn('invite', {'thread': ch, 'contact': contact}))
    pause(); ok(B.token(), *conn('join', {'thread': ch}))
    t = next(t for t in ok(B.token(), *conn('list'))['threads'] if t['id'] == ch)
    assert t['kind'] == 'channel' and t['scheduledAt'] and t['state'] == 'active', t
    assert not any(t['id'] == ch for t in ok(X.token(), *conn('list'))['threads'])
    pause(); denied(B.token(), *conn('close_group', {'thread': ch}), contains='unavailable')
    pause(); ok(A.token(), *conn('remove_member', {'thread': ch, 'contact': contact}))
    assert not any(t['id'] == ch for t in ok(B.token(), *conn('list'))['threads'])
    return 'scheduled gathering: past dates refused, invite/join, owner-only close, owner removal'
check('community gatherings', 'scheduled gathering channel lifecycle', g_gathering)

def g_burst():
    pause()
    r = parallel(lambda: call(A.token(), *conn('send', {'thread': state['group'], 'text': 'burst 1'})),
                 lambda: call(A.token(), *conn('send', {'thread': state['group'], 'text': 'burst 2'})))
    oks = sum(1 for x in r if x[0]); slow = sum(1 for x in r if not x[0] and 'Slow down' in x[1])
    assert oks == 1 and slow == 1, r
    return 'per-account write lock: concurrent burst → 1 accepted, 1 "Slow down"'
check('session', 'per-account write serialization', g_burst)

# ---------------------------------------------------------------- cooperative construction
def walk(actor, tx, tz):
    for _ in range(6):
        pause(0.85); r = ok(actor.token(), *world(actor, 'poll', {'x': tx, 'z': tz}))
        if abs(r['position']['x'] - tx) < 1e-6 and abs(r['position']['z'] - tz) < 1e-6:
            return r
    raise AssertionError(f'{actor.name} could not reach station')

def k_coop():
    start = ok(A.token(), 'coop_read', ROOM)
    stage = next(c['stage'] for c in start if c['id'] == 'food-garden')
    denied(A.token(), 'coop_advance', ROOM, 'food-garden', stage, contains='Walk to the project station')
    walk(A, -5, -4); walk(B, -5, -4.5)
    denied(X.token(), 'coop_advance', ROOM, 'food-garden', stage)
    denied(A.token(), 'coop_advance', ROOM, 'food-garden', stage + 1, contains='Refresh')
    ok(A.token(), 'coop_advance', ROOM, 'food-garden', stage)
    denied(A.token(), 'coop_advance', ROOM, 'food-garden', stage + 1, contains='different member')
    ok(B.token(), 'coop_advance', ROOM, 'food-garden', stage + 1)
    end = next(c['stage'] for c in ok(A.token(), 'coop_read', ROOM) if c['id'] == 'food-garden')
    assert end == stage + 2, end
    return f'food-garden stage {stage}→{end}: station proximity, alternating turns, stale stage refused'
check('cooperative construction', 'turn-based shared build', k_coop)

def k_coop_race():
    stage = next(c['stage'] for c in ok(A.token(), 'coop_read', ROOM) if c['id'] == 'learning-pavilion')
    walk(A, -5, 4); walk(B, -5, 3.5)
    r = parallel(lambda: call(A.token(), 'coop_advance', ROOM, 'learning-pavilion', stage),
                 lambda: call(B.token(), 'coop_advance', ROOM, 'learning-pavilion', stage))
    assert sum(1 for x in r if x[0]) == 1, r
    end = next(c['stage'] for c in ok(A.token(), 'coop_read', ROOM) if c['id'] == 'learning-pavilion')
    assert end == stage + 1, end
    return f'simultaneous advance from both members → exactly one applied (stage {stage}→{end})'
check('cooperative construction', 'simultaneous construction race', k_coop_race)

# ---------------------------------------------------------------- simultaneous editing (shared world drafts)
def e_shared():
    contact = state['contact']; w = str(uuid.uuid4()); state['world'] = w
    layout = {'version': 1, 'status': 'concept_only', 'name': 'Shared sanctuary', 'pieces': []}
    admin(f"insert into public.world_drafts(id,owner_id,slot,layout) values({lit(w)},{lit(A.id)},1,{lit(json.dumps(layout))}::jsonb)")
    denied(X.token(), *share('open', {'world': w}), contains='unavailable')
    denied(B.token(), *share('open', {'world': w}), contains='unavailable')
    ok(A.token(), *share('invite', {'world': w, 'contact': contact}))
    assert any(x['id'] == w and x['state'] == 'pending' for x in ok(B.token(), *share('list')))
    denied(B.token(), *share('save', {'world': w, 'revision': 1, 'layout': layout}))
    ok(B.token(), *share('accept', {'world': w}))
    rA = {**layout, 'name': 'Garden A'}; rB = {**layout, 'name': 'Garden B'}
    res = parallel(lambda: ok(A.token(), *share('save', {'world': w, 'revision': 1, 'layout': rA})),
                   lambda: ok(B.token(), *share('save', {'world': w, 'revision': 1, 'layout': rB})))
    wins = [r for r in res if not r.get('conflict')]; conflicts = [r for r in res if r.get('conflict')]
    assert len(wins) == 1 and len(conflicts) == 1 and conflicts[0]['revision'] == 2, res
    la = ok(A.token(), *share('open', {'world': w}))['layout']; lb = ok(B.token(), *share('open', {'world': w}))['layout']
    assert la == lb == wins[0]['layout'], 'editors diverged'
    sql = (f"begin; set local role authenticated; select set_config('request.jwt.claims',{lit(json.dumps(A.token()))},true) \\g /dev/null\n"
           f"update public.world_drafts set layout={lit(json.dumps(layout))}::jsonb where id={lit(w)} returning id; commit;")
    out = subprocess.run(PSQL, input=sql, capture_output=True, text=True)
    assert out.stdout.strip() == '' , 'owner bypassed versioned save'
    denied(B.token(), *share('history', {'world': w}), contains='Owner history')
    assert len(ok(A.token(), *share('history', {'world': w}))) == 2
    denied(X.token(), *share('invite', {'world': w, 'contact': contact}))
    return f'concurrent CAS saves → 1 winner ("{wins[0]["layout"]["name"]}"), 1 conflict at rev 2; both editors converge; no bypass'
check('simultaneous editing', 'compare-and-swap shared world', e_shared)

# ---------------------------------------------------------------- blocking (cross-cutting)
def b_block():
    contact, dm, w = state['contact'], state['dm'], state['world']
    pause(0.3); ok(A.token(), *world(A, 'poll', {'x': -5, 'z': 4})); pause(0.3); ok(B.token(), *world(B, 'poll', {'x': -5, 'z': 3.5}))
    pause(); ok(B.token(), *conn('block', {'contact': contact}))
    assert ok(B.token(), *conn('list', {'thread': dm}))['messages'] == []
    pause(); denied(A.token(), *conn('send', {'thread': dm, 'text': 'are you there?'}), contains='unavailable')
    pause(0.3); assert ok(B.token(), *world(B, 'poll', {'x': -5, 'z': 3.5}))['peers'] == []
    pause(0.3); assert ok(A.token(), *world(A, 'poll', {'x': -5, 'z': 4}))['peers'] == []
    pause(1.05); ok(A.token(), *world(A, 'chat', {'text': 'blocked line', 'scope': 'nearby'}))
    pause(0.3); assert not any(l['text'] == 'blocked line' for l in ok(B.token(), *world(B, 'poll', {'x': -5, 'z': 3.5}))['lines'])
    denied(B.token(), *share('open', {'world': w}), contains='unavailable')
    assert not any(x['id'] == w for x in ok(B.token(), *share('list')))
    pause(); denied(A.token(), *share('invite', {'world': w, 'contact': contact}))
    blocks = ok(B.token(), *conn('list'))['blocks']; assert len(blocks) == 1
    pause(); denied(X.token(), *conn('unblock', {'block': blocks[0]['id']}), contains='unavailable')
    pause(); denied(A.token(), *conn('unblock', {'block': blocks[0]['id']}), contains='unavailable')
    pause(); ok(B.token(), *conn('unblock', {'block': blocks[0]['id']}))
    pause(0.3); assert ok(B.token(), *world(B, 'poll', {'x': -5, 'z': 3.5}))['peers']
    ok(B.token(), *share('open', {'world': w}))
    return 'block hides DM, presence (both directions), nearby chat, shared world; only blocker can unblock'
check('blocking', 'block applies across DM, world, chat and shared editing', b_block)

def b_room_block():
    pause(0.3); a = ok(A.token(), *world(A, 'poll', {'x': -5, 'z': 4}))
    alias = a['peers'][0]['id']
    pause(0.3); denied(X.token(), *world(X, 'block', {'target': alias}))
    pause(0.3); ok(A.token(), *world(A, 'block', {'target': alias}))
    pause(0.3); assert ok(A.token(), *world(A, 'poll', {'x': -5, 'z': 4}))['peers'] == []
    blocks = ok(A.token(), *conn('list'))['blocks']; pause(); ok(A.token(), *conn('unblock', {'block': blocks[0]['id']}))
    return 'block by in-world alias works without revealing identity; outsider cannot act'
check('blocking', 'in-world alias block', b_room_block)

def e_revoke():
    w, contact = state['world'], state['contact']
    pause(); ok(A.token(), *share('revoke', {'world': w, 'contact': contact}))
    denied(B.token(), *share('open', {'world': w})); denied(B.token(), *share('save', {'world': w, 'revision': 2, 'layout': {'version': 1, 'status': 'concept_only', 'name': 'late', 'pieces': []}}))
    return 'revoked collaborator loses read and write immediately'
check('simultaneous editing', 'collaborator revocation', e_revoke)

# ---------------------------------------------------------------- report
passed = sum(r['result'] == 'PASS' for r in results)
print(f'== {args.label}: {passed}/{len(results)} checks passed')
if args.evidence:
    meta = dict(label=args.label, postgres=admin('show server_version'), accounts={'A': 'member', 'B': 'member', 'X': 'signed-in, unauthorized'},
                generated=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), passed=passed, total=len(results))
    json.dump(dict(meta=meta, results=results), open(args.evidence, 'w'), indent=1)
# Fixture cleanup (cascades through every multiplayer table).
admin(f"delete from auth.users where id in ({lit(A.id)},{lit(B.id)},{lit(X.id)})")
sys.exit(0 if passed == len(results) else 1)
