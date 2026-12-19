/** The Isles · lot Z (Story ISLES-LOT-Z): the return marks of the asymmetric match checked by the server.
 * Pure rules, the RPC adapter with a fake fetch, the controller with a fake RPC (no network), the room message `asymVerify`,
 * and the agreement between the data and the constants of the migration (not applied). */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesReturnMarksV1";
export {islesAsymSeatV1, islesAsymReturnV1, createIslesAsymLobbyV1, islesRoomModesParseV1} from "./app/game/isles/islesRoomModesV1";
export {islesRealtimeParseV1} from "./app/game/isles/islesRealtimeV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const roomRules = JSON.parse(await readFile('app/game/data/islesRoomModesV1.json', 'utf8'));
const data = JSON.parse(await readFile('app/game/data/islesReturnMarksV1.json', 'utf8'));
const sql = await readFile('supabase/migrations/20261216120000_yautja_isles_return_marks_z.sql', 'utf8');
const rules = M.islesReturnMarksRulesV1(data);
const MATCH = '0f8fad5b-d9cb-469f-a165-70867728950e', MATCH2 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const flush = () => new Promise(resolve => setImmediate(resolve));
const player = (id, more = {}) => ({id, side: 'human', status: 'active', surrendered: false, knife: 'none', ...more});

/** A fake RPC: answers from `script` (a function per call name), records every call. */
function fakeRpc(script = {}) {
  const calls = [];
  const answer = (name, args, fallback) => { calls.push([name, ...args]); return script[name] ? script[name](...args) : Promise.resolve(fallback); };
  return {calls, rpc: {
    open: (...args) => answer('open', args, undefined), join: (...args) => answer('join', args, 0), check: (...args) => answer('check', args, new Map()),
    settle: (...args) => answer('settle', args, 1), transfer: (...args) => answer('transfer', args, 'x')}};
}
const controller = (rpc, more = {}) => {
  let n = 0; const own = [], logs = [];
  const c = M.createIslesReturnMarksControllerV1({rpc, roomRules, seat: 'me', room: 'ABCDEF', uuid: () => [MATCH, MATCH2][n++ % 2], clock: () => 1000,
    onOwnMarks: marks => own.push(marks), log: line => logs.push(line), ...more});
  return {c, own, logs};
};

test('the data matches the constants of the migration and the user decisions', () => {
  assert.equal(rules.unverifiedSeat, 'zero', 'Q2: an unregistered seat of a verified match gets 0');
  assert.equal(rules.server.maxMarks, roomRules.asymmetric.match.returnMarkMax);
  const S = rules.server;
  assert.ok(sql.includes(`check (marks between 0 and ${S.maxMarks})`));
  assert.ok(sql.includes(`least(${S.maxMarks}, v_before + 1)`));
  assert.ok(sql.includes(`interval '${S.matchHours} hours'`));
  assert.ok(sql.includes(`interval '${S.settleMinSeconds} seconds'`));
  assert.ok(sql.includes(`interval '1 hour') >= ${S.opensPerHour}`));
  assert.ok(sql.includes(`interval '${S.hostSilentSeconds} seconds'`));
  assert.ok(sql.includes(`v_match.transfers >= ${S.transfersPerMatch}`) && sql.includes(`check (transfers between 0 and ${S.transfersPerMatch})`));
  assert.ok(sql.includes(`interval '1 hour') >= ${S.transfersPerHour}`));
  for (const name of Object.values(rules.rpc)) {
    assert.match(sql, new RegExp(`create function public\\.${name}\\(`));
    assert.match(sql, new RegExp(`grant execute on function public\\.${name}\\(`));
    assert.match(sql, new RegExp(`revoke all on function public\\.${name}\\([^)]*\\) from public, anon;`));
  }
  assert.ok(rules.heartbeatSeconds * 2 <= S.hostSilentSeconds);
});

test('the migration only adds yautja tables with RLS, and never lets a client write the counter', () => {
  const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map(m => m[1]);
  assert.equal(tables.length, 5);
  for (const table of tables) {
    assert.match(table, /^yautja_isles_/);
    assert.ok(sql.includes(`alter table public.${table} enable row level security;`), table);
    assert.ok(sql.includes(`revoke all on public.${table} from anon, authenticated;`), table);
  }
  assert.doesNotMatch(sql, /grant (insert|update|delete|all)/i);
  assert.doesNotMatch(sql, /\b(drop|alter table public\.yautja_cloud|truncate)\b/i);
  assert.equal((sql.match(/security definer set search_path = ''/g) ?? []).length, 5);
  assert.ok(sql.includes("if v_entry.seat = any (p_spared) and v_entry.user_id = v_uid then continue; end if;"), 'the host never gets +1');
});

test('the data is checked', () => {
  assert.throws(() => M.islesReturnMarksRulesV1({...data, unverifiedSeat: 'trust'}));
  assert.throws(() => M.islesReturnMarksRulesV1({...data, heartbeatSeconds: 45}));
  assert.throws(() => M.islesReturnMarksRulesV1({...data, rpc: {...data.rpc, open: 'drop_table'}}));
  assert.equal(M.islesReturnMarksModeV1({rules, online: true, signedIn: true}), 'verified');
  assert.equal(M.islesReturnMarksModeV1({rules, online: true, signedIn: false}), 'unverified');
  assert.equal(M.islesReturnMarksModeV1({rules: {...rules, verify: false}, online: true, signedIn: true}), 'unverified');
});

test('the marks of a seat: lot V without a verified match, the server value in one, 0 for an unregistered seat', () => {
  const server = new Map([['a', 2]]);
  assert.deepEqual(M.islesReturnSeatMarksV1({claimed: 9, seat: 'a', verifiedMatch: false, server}, rules, roomRules), {marks: 3, verified: false});
  assert.deepEqual(M.islesReturnSeatMarksV1({claimed: 3, seat: 'a', verifiedMatch: true, server}, rules, roomRules), {marks: 2, verified: true});
  assert.deepEqual(M.islesReturnSeatMarksV1({claimed: 3, seat: 'b', verifiedMatch: true, server}, rules, roomRules), {marks: 0, verified: false});
  assert.deepEqual(M.islesReturnSeatMarksV1({claimed: 3, seat: 'b', verifiedMatch: true, server}, {...rules, unverifiedSeat: 'cap'}, roomRules), {marks: 3, verified: false});
});

test('the lobby is resolved again only when a mark changes', () => {
  const lobby = {protocol: 1, phase: 'lobby', match: 0, seats: [{id: 'a', side: 'human', role: 'argos', ready: false, marks: 3}, {id: 'y', side: 'yautja', role: 'yautja', ready: true}]};
  const out = M.islesReturnLobbyMarksV1(lobby, id => id === 'a' ? {marks: 1, verified: true} : {marks: 3, verified: true});
  assert.deepEqual(out.seats[0], {id: 'a', side: 'human', role: 'argos', ready: false, marks: 1, verified: true});
  assert.equal(out.seats[1], lobby.seats[1], 'a yautja seat is never touched');
  assert.equal(M.islesReturnLobbyMarksV1(out, () => ({marks: 1, verified: true})), out);
  assert.deepEqual(M.islesReturnLobbyMarksV1(out, () => ({marks: 0, verified: false})).seats[0], {id: 'a', side: 'human', role: 'argos', ready: false});
});

test('the settlement follows the rule of islesAsymReturnV1', () => {
  const players = [player('spared', {surrendered: true}), player('drew', {surrendered: true, knife: 'drawn'}), player('down', {status: 'down'}),
    player('fled', {status: 'escaped'}), player('gone', {status: 'left'}), {...player('y'), side: 'yautja'}];
  assert.deepEqual(M.islesReturnSettlementV1(players, 'tenir'), {spared: ['spared'], played: ['drew', 'down', 'fled']});
  assert.deepEqual(M.islesReturnSettlementV1(players, 'abandon'), {spared: [], played: []});
  for (const p of players.filter(p => p.side === 'human' && p.status !== 'left')) {
    const local = M.islesAsymReturnV1(1, {...p, role: 'argos'}, {winner: 'human', kind: 'tenir'}, roomRules);
    assert.equal(local.spared, p.id === 'spared', p.id);
  }
});

test('asymVerify and the verified seat travel on the room channel and are checked', () => {
  assert.deepEqual(M.islesRealtimeParseV1('asymVerify', {from: 'eld', verify: MATCH, host: 'eld'}), {type: 'asymVerify', from: 'eld', verify: MATCH, host: 'eld'});
  assert.equal(M.islesRealtimeParseV1('asymVerify', {from: 'eld', verify: 'not-a-uuid', host: 'eld'}), null);
  assert.equal(M.islesRealtimeParseV1('asymVerify', {from: 'eld', verify: MATCH, host: 'eld', user: 'x'}), null, 'no account id on the channel');
  let lobby = M.createIslesAsymLobbyV1(roomRules);
  lobby = M.islesAsymSeatV1(lobby, roomRules, {from: 'a', role: 'argos', ready: false, marks: 2, verified: true});
  lobby = M.islesAsymSeatV1(lobby, roomRules, {from: 'y', role: 'yautja', ready: false, marks: 2, verified: true});
  assert.deepEqual(lobby.seats.map(s => s.verified ?? false), [true, false]);
  const parsed = M.islesRoomModesParseV1('asymLobby', {from: 'eld', lobby: {...lobby, seats: [...lobby.seats.slice(0, 1), {...lobby.seats[1], verified: true}]}}, roomRules);
  assert.deepEqual(parsed.lobby.seats.map(s => s.verified ?? false), [true, false]);
});

test('the RPC adapter calls PostgREST with the token and checks every answer', async () => {
  const sent = [];
  const reply = (status, body) => ({status, text: async () => body});
  const answers = [reply(204, ''), reply(200, '2'), reply(200, JSON.stringify([{seat: 'a', marks: 1}, {seat: 'b', marks: 0}])), reply(200, '1'), reply(200, '"b"')];
  const fetcher = async (url, init) => { sent.push({url, init}); return answers.shift(); };
  const rpc = M.createIslesReturnMarksRpcV1({url: 'https://example.invalid', publishableKey: 'pk', accessToken: 'tok', fetcher});
  await rpc.open(MATCH, 'ABCDEF');
  assert.equal(await rpc.join(MATCH, 'me'), 2);
  assert.deepEqual([...await rpc.check(MATCH)], [['a', 1], ['b', 0]]);
  assert.equal(await rpc.settle(MATCH, ['a'], ['b']), 1);
  assert.equal(await rpc.transfer(MATCH), 'b');
  assert.equal(sent[0].url, 'https://example.invalid/rest/v1/rpc/yautja_isles_return_match_open');
  assert.equal(sent[0].init.method, 'POST');
  assert.equal(sent[0].init.headers.Authorization, 'Bearer tok');
  assert.equal(sent[0].init.headers.apikey, 'pk');
  assert.deepEqual(JSON.parse(sent[3].init.body), {p_match: MATCH, p_spared: ['a'], p_played: ['b']});
  const bad = body => M.createIslesReturnMarksRpcV1({url: 'u', publishableKey: 'p', accessToken: 't', fetcher: async () => reply(200, body)});
  await assert.rejects(bad('9').join(MATCH, 'me'), M.IslesReturnMarksErrorV1);
  await assert.rejects(bad('[{"seat":"a","marks":1},{"seat":"a","marks":1}]').check(MATCH), M.IslesReturnMarksErrorV1);
  await assert.rejects(bad('{').open(MATCH, 'ABCDEF'), M.IslesReturnMarksErrorV1);
  const refused = M.createIslesReturnMarksRpcV1({url: 'u', publishableKey: 'p', accessToken: 't', fetcher: async () => reply(400, '{"code":"55000","message":"Host still active secret"}')});
  await assert.rejects(refused.transfer(MATCH), error => error.code === '55000' && error.status === 400 && !error.message.includes('secret'));
  const down = M.createIslesReturnMarksRpcV1({url: 'u', publishableKey: 'p', accessToken: 't', fetcher: async () => { throw new Error('offline'); }});
  await assert.rejects(down.join(MATCH, 'me'), error => error.status === 0);
});

test('host: opens, registers itself, checks the seats, then settles once at the end', async () => {
  const {calls, rpc} = fakeRpc({join: () => Promise.resolve(2), check: () => Promise.resolve(new Map([['me', 2], ['a', 1]]))});
  const {c, own} = controller(rpc);
  assert.deepEqual(c.seatMarks('a', 3), {marks: 3, verified: false}, 'before the match opens: lot V, not verified');
  c.hostOpen(0); await flush();
  assert.equal(c.match, MATCH); assert.ok(c.amHost); assert.deepEqual(own, [2], 'the local copy takes the server value');
  assert.deepEqual(c.announce(), {match: MATCH, host: 'me'});
  c.tick(10, false); await flush();
  assert.deepEqual(c.seatMarks('a', 3), {marks: 1, verified: true});
  assert.deepEqual(c.seatMarks('cheat', 3), {marks: 0, verified: false});
  c.tick(11, true); assert.equal(calls.filter(call => call[0] === 'check').length, 1, 'heartbeat every heartbeatSeconds while running');
  c.tick(10 + rules.heartbeatSeconds, true); assert.equal(calls.filter(call => call[0] === 'check').length, 2);
  c.finish({spared: ['a'], played: ['me']}, true); await flush();
  assert.deepEqual(calls.find(call => call[0] === 'settle'), ['settle', MATCH, ['a'], ['me']]);
  assert.equal(c.match, null);
  c.hostOpen(100); await flush();
  assert.equal(c.match, MATCH2, 'a new verified match for the next round');
});

test('player: follows the eldest, registers once, and never settles', async () => {
  const {calls, rpc} = fakeRpc({join: () => Promise.resolve(3)});
  const {c, own} = controller(rpc);
  c.follow({match: 'bad', host: 'eld'}); c.follow({match: MATCH, host: 'eld'}); c.follow({match: MATCH, host: 'eld'}); await flush();
  assert.deepEqual(calls, [['join', MATCH, 'me']]); assert.deepEqual(own, [3]);
  assert.equal(c.announce(), null);
  c.finish({spared: ['me'], played: []}, false); c.tick(50, false); await flush();
  assert.equal(calls.some(call => call[0] === 'settle' || call[0] === 'transfer'), false);
});

test('host transfer: the eldest that took the match over retries while the old host is alive, then settles', async () => {
  let refuse = true;
  const {calls, rpc} = fakeRpc({transfer: () => refuse ? Promise.reject(new M.IslesReturnMarksErrorV1('alive', 400, '55000')) : Promise.resolve('me')});
  const {c} = controller(rpc);
  c.follow({match: MATCH, host: 'old'}); await flush();
  c.finish({spared: ['a'], played: ['b']}, true);
  c.tick(0, false); await flush();
  c.tick(1, false); await flush();
  assert.equal(calls.filter(call => call[0] === 'transfer').length, 1, 'retry waits transferRetrySeconds');
  refuse = false;
  c.tick(rules.transferRetrySeconds, false); await flush();
  assert.deepEqual(calls.find(call => call[0] === 'settle'), ['settle', MATCH, ['a'], ['b']]);
  assert.deepEqual(c.announce(), {match: MATCH, host: 'me'}, 'the result is told to the room once');
  assert.equal(c.announce(), null);
});

test('host transfer to another seat: that client settles when the eldest tells it', async () => {
  const eldest = fakeRpc({transfer: () => Promise.resolve('other')}), other = fakeRpc();
  const a = controller(eldest.rpc).c;
  const b = M.createIslesReturnMarksControllerV1({rpc: other.rpc, roomRules, seat: 'other', room: 'ABCDEF', uuid: () => MATCH2, clock: () => 0});
  a.follow({match: MATCH, host: 'old'}); b.follow({match: MATCH, host: 'old'}); await flush();
  a.finish({spared: [], played: ['other']}, true); b.finish({spared: [], played: ['other']}, false);
  a.tick(0, false); await flush();
  const told = a.announce();
  assert.deepEqual(told, {match: MATCH, host: 'other'});
  b.follow(told); await flush();
  assert.deepEqual(other.calls.find(call => call[0] === 'settle'), ['settle', MATCH, [], ['other']]);
  assert.equal(eldest.calls.some(call => call[0] === 'settle'), false);
  a.tick(100, false); await flush();
  assert.equal(eldest.calls.filter(call => call[0] === 'transfer').length, 1, 'no more attempts once the host is known');
});

test('without an account or with the data off, nothing is called and marks stay « non vérifié »', async () => {
  const {c} = controller(null);
  c.hostOpen(0); c.follow({match: MATCH, host: 'eld'}); await flush();
  assert.deepEqual(c.seatMarks('a', 2), {marks: 2, verified: false});
  const off = fakeRpc();
  const d = controller(off.rpc, {rules: {...rules, verify: false}}).c;
  d.hostOpen(0); await flush();
  assert.equal(off.calls.length, 0); assert.equal(d.match, null);
});

test('a server failure falls back to lot V and is logged once per 10 s', async () => {
  const {rpc} = fakeRpc({open: () => Promise.reject(new M.IslesReturnMarksErrorV1('down', 0, ''))});
  const {c, logs} = controller(rpc);
  c.hostOpen(0); await flush(); c.hostOpen(1); await flush();
  assert.equal(c.match, null);
  assert.equal(logs.length, 1);
  assert.deepEqual(c.seatMarks('a', 1), {marks: 1, verified: false});
});
