import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSeasonLeaderboardV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const RULES = JSON.parse(await readFile('app/game/data/islesSeasonsV1.json', 'utf8')).leaderboard;
const SQL = await readFile('docs/architecture/isles-leaderboard-draft.sql', 'utf8');

const SEASON = 'c0-ouragan', ME = '00000000-0000-4000-8000-000000000001', NOW = Date.parse('2026-12-13T10:00:00Z');
const row = (n, honor, reverseWins, more = {}) => ({season_key: SEASON, user_id: 'joueur-' + n, display_name: 'Chasseur ' + n, honor, reverse_wins: reverseWins, updated_at: new Date(NOW - n * 1000).toISOString(), ...more});
/** A store in memory, a clock that advances by hand, and a network that records what it gets and can be cut. */
function setup({rows = [], online = true, transport = true} = {}) {
  const kept = new Map(), sent = [], net = {online, rows, calls: 0};
  const store = {read: key => kept.get(key) ?? null, write: (key, value) => { kept.set(key, value); }};
  const clock = {now: NOW};
  const link = {
    async submit(entry) { net.calls++; if (!net.online) throw new Error('hors ligne'); sent.push(entry); },
    async top(seasonKey, limit) { net.calls++; if (!net.online) throw new Error('hors ligne'); return net.rows.filter(item => item.season_key === seasonKey).slice(0, limit); },
  };
  const make = () => F.createIslesLeaderboardV1({rules: RULES, transport: transport ? link : null, store, now: () => clock.now});
  return {board: make(), make, store, kept, sent, net, clock};
}
const mine = (honor, reverseWins, name = 'Sœur-de-Pierre') => ({seasonKey: SEASON, playerId: ME, name, honor, reverseWins});

test('the score: honour of the season plus points for each win in the reverse hunt; values are bounded and whole', () => {
  assert.equal(F.islesLeaderboardScoreV1(RULES, 1200, 3), 1200 + 3 * RULES.reverseWinPoints);
  assert.equal(F.islesLeaderboardScoreV1(RULES, -50, -1), 0);
  assert.equal(F.islesLeaderboardScoreV1(RULES, NaN, Infinity), 0);
  assert.equal(F.islesLeaderboardScoreV1(RULES, 10.9, 1.9), 10 + RULES.reverseWinPoints);
  assert.equal(F.islesLeaderboardScoreV1(RULES, RULES.maxHonor * 5, RULES.maxReverseWins * 5), RULES.maxHonor + RULES.maxReverseWins * RULES.reverseWinPoints);
  const entry = F.islesLeaderboardEntryV1(RULES, mine(900, 2), NOW);
  assert.deepEqual(entry, {seasonKey: SEASON, playerId: ME, name: 'Sœur-de-Pierre', honor: 900, reverseWins: 2, score: 900 + 2 * RULES.reverseWinPoints, updatedAt: NOW});
});

test('names: no control or direction character, single spaces, cut to the length of the rules, never empty', () => {
  assert.equal(F.islesLeaderboardNameV1(RULES, '  Thar' + String.fromCodePoint(0) + '-Kesh \n\t le   Vieux  '), 'Thar -Kesh le Vieux');
  assert.equal(F.islesLeaderboardNameV1(RULES, 'a' + String.fromCodePoint(0x202e) + 'b' + String.fromCodePoint(0x200b) + 'c'), 'a b c');
  assert.equal(Array.from(F.islesLeaderboardNameV1(RULES, 'x'.repeat(200))).length, RULES.nameMaxLength);
  assert.equal(Array.from(F.islesLeaderboardNameV1(RULES, '𝔜'.repeat(200))).length, RULES.nameMaxLength, 'coupé par caractère, pas par demi-caractère');
  for (const empty of ['', '   ', String.fromCodePoint(0), null, undefined, 42, {}]) assert.equal(F.islesLeaderboardNameV1(RULES, empty), 'Chasseur');
});

test('reading a line: the columns of the table or the fields of the module; the score is computed again; bad lines give null', () => {
  const parsed = F.parseIslesLeaderboardEntryV1(RULES, row(1, 500, 2, {score: 999999}));
  assert.deepEqual(parsed, {seasonKey: SEASON, playerId: 'joueur-1', name: 'Chasseur 1', honor: 500, reverseWins: 2, score: 500 + 2 * RULES.reverseWinPoints, updatedAt: NOW - 1000});
  assert.deepEqual(F.parseIslesLeaderboardEntryV1(RULES, JSON.parse(JSON.stringify(parsed))), parsed);
  for (const bad of [null, 3, 'x', {}, {season_key: SEASON}, {user_id: 'a'}, {season_key: '', user_id: 'a'}, {season_key: 4, user_id: 'a'}]) assert.equal(F.parseIslesLeaderboardEntryV1(RULES, bad), null);
  const odd = F.parseIslesLeaderboardEntryV1(RULES, {season_key: SEASON, user_id: 'a', honor: 'beaucoup', updated_at: 'hier'});
  assert.deepEqual([odd.honor, odd.reverseWins, odd.score, odd.name, odd.updatedAt], [0, 0, 0, 'Chasseur', 0]);
});

test('the order: score, then honour, then the first to get there; equal lines share a rank; one line per player', () => {
  const E = (id, honor, wins, at) => F.islesLeaderboardEntryV1(RULES, {seasonKey: SEASON, playerId: id, name: id, honor, reverseWins: wins}, at);
  const P = RULES.reverseWinPoints;
  const ranked = F.islesLeaderboardRankV1([E('d', 100, 0, 5), E('b', 2 * P, 0, 9), E('a', 0, 2, 1), E('c', 2 * P, 0, 3), E('e', 2 * P, 0, 3), E('d', 300, 0, 7)], 'c');
  assert.deepEqual(ranked.map(entry => [entry.playerId, entry.rank]), [['c', 1], ['e', 1], ['b', 1], ['a', 4], ['d', 5]]);
  assert.deepEqual(ranked.filter(entry => entry.own).map(entry => entry.playerId), ['c']);
  assert.equal(ranked.find(entry => entry.playerId === 'd').honor, 300, 'la meilleure ligne du joueur');
  assert.deepEqual(F.islesLeaderboardRankV1([]), []);
  // The best of two lines: the most of each counter ever reached, the latest name.
  const best = F.islesLeaderboardBestV1(RULES, E('a', 500, 1, 1), {...E('a', 400, 3, 2), name: 'neuf'});
  assert.deepEqual([best.improved, best.entry.honor, best.entry.reverseWins, best.entry.score, best.entry.name], [true, 500, 3, 500 + 3 * P, 'neuf']);
  assert.equal(F.islesLeaderboardBestV1(RULES, E('a', 500, 1, 1), E('a', 400, 1, 2)).improved, false);
  assert.equal(F.islesLeaderboardBestV1(RULES, null, E('a', 0, 0, 2)).improved, true);
});

test('sending: only a better line is sent; the network gets the sound line', async () => {
  const {board, sent, net} = setup();
  const first = await board.submit(mine(400.7, 1, '  Sœur-de-Pierre\n'));
  assert.deepEqual([first.improved, first.sent, first.queued], [true, true, false]);
  assert.deepEqual(sent[0], {seasonKey: SEASON, playerId: ME, name: 'Sœur-de-Pierre', honor: 400, reverseWins: 1, score: 400 + RULES.reverseWinPoints, updatedAt: NOW});
  const calls = net.calls;
  assert.deepEqual(await board.submit(mine(400, 1)), {entry: first.entry, improved: false, sent: false, queued: false});
  assert.deepEqual((await board.submit(mine(300, 0))).improved, false, 'une ligne moins bonne n’est pas envoyée');
  assert.equal(net.calls, calls, 'aucun appel au réseau pour rien');
  const better = await board.submit(mine(350, 2));
  assert.deepEqual([better.sent, better.entry.honor, better.entry.reverseWins], [true, 400, 2], 'le meilleur de chaque compteur');
  assert.equal(sent.length, 2); assert.equal(board.pending(), 0);
});

test('reading with the local fallback: the network when it answers, the local copy with the hunter’s own line when it does not', async () => {
  const rows = [row(1, 3000, 4), row(2, 2500, 0), row(3, 100, 0), {season_key: 'c0-eruption', user_id: 'ailleurs', honor: 9000, reverse_wins: 9}, {rubbish: true}];
  const t = setup({rows});
  await t.board.submit(mine(2600, 0));
  const remote = await t.board.read(SEASON, ME);
  assert.equal(remote.source, 'remote'); assert.equal(remote.at, NOW);
  // The network does not have the hunter among its lines yet: his own line is merged in at its rank.
  assert.deepEqual(remote.entries.map(entry => [entry.playerId, entry.rank, entry.own]), [['joueur-1', 1, false], [ME, 2, true], ['joueur-2', 3, false], ['joueur-3', 4, false]]);
  assert.deepEqual([remote.own.rank, remote.own.score], [2, 2600]);
  // The network goes down: the same standings from the local copy, from a new session too; never a throw.
  t.net.online = false; t.clock.now += 60000;
  const local = await t.make().read(SEASON, ME);
  assert.equal(local.source, 'local'); assert.equal(local.at, NOW, 'l’âge de la copie est connu');
  assert.deepEqual(local.entries.map(entry => entry.playerId), remote.entries.map(entry => entry.playerId));
  // A better line made offline waits, shows in the local standings, and goes out at the next flush.
  const offline = await t.board.submit(mine(3200, 4));
  assert.deepEqual([offline.sent, offline.queued, t.board.pending()], [false, true, 1]);
  assert.deepEqual((await t.board.read(SEASON, ME)).entries.map(entry => entry.playerId).slice(0, 2), [ME, 'joueur-1']);
  assert.equal(await t.board.flush(), 1, 'toujours hors ligne');
  t.net.online = true;
  assert.equal(await t.make().flush(), 0);
  assert.deepEqual([t.sent.at(-1).honor, t.sent.at(-1).reverseWins, t.board.pending()], [3200, 4, 0]);
  // A season never read, offline: only the hunter's line, or nothing.
  t.net.online = false;
  assert.deepEqual((await t.board.read('c0-eruption', ME)).entries, []);
  // The answer of the network is cut to the size of the standings.
  const many = setup({rows: Array.from({length: RULES.top + 20}, (_, n) => row(n, 5000 - n, 0))});
  assert.equal((await many.board.read(SEASON)).entries.length, RULES.top);
});

test('without a network, or with a broken store: everything stays local and nothing throws', async () => {
  const alone = setup({transport: false});
  const kept = await alone.board.submit(mine(700, 1));
  assert.deepEqual([kept.improved, kept.sent, kept.queued], [true, false, false]);
  const local = await alone.board.read(SEASON);
  assert.deepEqual([local.source, local.entries.length, local.own.playerId, local.own.rank], ['local', 1, ME, 1]);
  assert.equal(await alone.board.flush(), 0);
  // A copy that is not JSON, or not ours, is ignored.
  for (const junk of ['{', '[]', '"x"', JSON.stringify({boards: {[SEASON]: {entries: 'x'}}, own: {[SEASON]: {season_key: 'autre', user_id: 'a'}}, pending: [SEASON, 3]})]) {
    const t = setup(); t.kept.set(RULES.cacheKey, junk); t.net.online = false;
    const read = await t.board.read(SEASON);
    assert.deepEqual([read.source, read.entries, read.own, t.board.pending()], ['local', [], null, 0]);
  }
  // A store that refuses to write, an answer that is not a list: no throw.
  const broken = F.createIslesLeaderboardV1({rules: RULES, store: {read: () => null, write: () => { throw new Error('plein'); }}, now: () => NOW,
    transport: {submit: async () => {}, top: async () => ({message: 'erreur'})}});
  assert.equal((await broken.submit(mine(10, 0))).sent, true);
  assert.equal((await broken.read(SEASON)).source, 'local');
  // Only the latest seasons are kept in the local copy.
  const t = setup();
  for (let i = 0; i < RULES.cacheBoards + 3; i++) { t.clock.now = NOW + i * 1000; await t.board.read('c' + i + '-ouragan'); }
  assert.equal(Object.keys(JSON.parse(t.kept.get(RULES.cacheKey)).boards).length, RULES.cacheBoards);
});

test('the REST transport: asks the table of the draft, with the keys given; refuses to send without a session; no real network', async () => {
  const calls = [];
  const fetcher = async (url, init) => { calls.push({url, init}); return {ok: true, status: 200, json: async () => [row(1, 10, 0)]}; };
  let token = 'jeton-de-session';
  const transport = F.createIslesLeaderboardRestTransportV1({baseUrl: 'https://base.invalid/', apiKey: 'cle-publique', accessToken: () => token, fetcher, table: RULES.table});
  await transport.submit(F.islesLeaderboardEntryV1(RULES, mine(120, 1), NOW));
  assert.equal(calls[0].url, 'https://base.invalid/rest/v1/' + RULES.table + '?on_conflict=season_key,user_id');
  assert.deepEqual([calls[0].init.method, calls[0].init.headers.apikey, calls[0].init.headers.Authorization], ['POST', 'cle-publique', 'Bearer jeton-de-session']);
  assert.ok(calls[0].init.headers.Prefer.includes('resolution=merge-duplicates'));
  // The score and the dates are the server's: the client does not send them.
  assert.deepEqual(JSON.parse(calls[0].init.body), {season_key: SEASON, user_id: ME, display_name: 'Sœur-de-Pierre', honor: 120, reverse_wins: 1});
  assert.deepEqual(await transport.top('c0-été/x', 50), [row(1, 10, 0)]);
  assert.ok(calls[1].url.includes('season_key=eq.' + encodeURIComponent('c0-été/x')) && calls[1].url.includes('order=score.desc') && calls[1].url.endsWith('limit=50'));
  assert.equal(calls[1].init.method, 'GET');
  token = null;
  await assert.rejects(() => transport.submit(F.islesLeaderboardEntryV1(RULES, mine(1, 0), NOW)), /compte connecté/);
  await transport.top(SEASON, 5);
  assert.equal(calls.at(-1).init.headers.Authorization, 'Bearer cle-publique', 'la lecture se fait sans compte');
  const refused = F.createIslesLeaderboardRestTransportV1({baseUrl: 'https://base.invalid', apiKey: 'k', accessToken: () => 't', table: RULES.table, fetcher: async () => ({ok: false, status: 403, json: async () => ({})})});
  await assert.rejects(() => refused.top(SEASON, 5), /403/);
  await assert.rejects(() => refused.submit(F.islesLeaderboardEntryV1(RULES, mine(1, 0), NOW)), /403/);
  // Behind the standings, a refusal falls back to the local copy.
  const board = F.createIslesLeaderboardV1({rules: RULES, transport: refused, store: {read: () => null, write: () => {}}, now: () => NOW});
  assert.equal((await board.read(SEASON)).source, 'local');
});

test('the SQL draft: the dedicated table with row level security, additions only, and the same numbers as the data', () => {
  const code = SQL.split('\n').filter(line => !line.trim().startsWith('--')).join('\n').toLowerCase();
  assert.equal(RULES.table, 'yautja_isles_leaderboard');
  assert.ok(code.includes('create table if not exists public.' + RULES.table));
  assert.ok(code.includes('alter table public.' + RULES.table + ' enable row level security'));
  for (const policy of ['for select', 'for insert', 'for update']) assert.ok(code.includes(policy), policy);
  assert.ok(!code.includes('for delete') && !code.includes('for all'), 'personne ne supprime par l’API');
  assert.equal((code.match(/auth\.uid\(\)\) = user_id/g) ?? []).length, 3, 'chaque écriture est liée au compte');
  // Additions only: nothing dropped, emptied or deleted, no other table altered, nothing replaced.
  for (const word of ['drop ', 'truncate', 'delete from', 'or replace', 'alter column', 'rename ']) assert.ok(!code.includes(word), word);
  for (const [, table] of code.matchAll(/\b(?:alter table|on|from)\s+(public\.[a-z_]+)/g)) assert.equal(table, 'public.' + RULES.table);
  for (const line of code.split('\n').filter(item => /\brevoke\b/.test(item))) assert.ok(line.includes('public.' + RULES.table), line);
  // The numbers of the data.
  assert.ok(code.includes('reverse_wins::bigint * ' + RULES.reverseWinPoints + ')'));
  assert.ok(code.includes('char_length(display_name) between 1 and ' + RULES.nameMaxLength));
  assert.ok(code.includes('honor between 0 and ' + RULES.maxHonor) && code.includes('reverse_wins between 0 and ' + RULES.maxReverseWins));
  // The keys the client makes fit the check of the table.
  const pattern = new RegExp(SQL.match(/season_key ~ '([^']+)'/)[1]);
  for (const key of ['c0-ouragan', 'c12-marche-noir', 'c-1-cendres']) assert.ok(pattern.test(key), key);
  for (const key of ['ouragan', 'c0-', "c0-x'; drop", 'C0-OURAGAN']) assert.ok(!pattern.test(key), key);
  assert.ok(SQL.includes('NE PAS APPLIQUER'), 'le brouillon se dit brouillon');
});
