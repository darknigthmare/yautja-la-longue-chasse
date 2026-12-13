// The Isles · Infestation in a room (islesInfestationRoomLinkV1): the host's game, shared over the room's channel.
// Two clients over a fake Realtime channel (the same as tests/isles-realtime-v1.test.mjs), each with its own game of the
// same seed: the host runs it, the other draws its snapshot, strikes through it, and leads a creature.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRoomLinkV1";
export * from "./app/game/isles/islesInfestationRoomV1";
export * from "./app/game/isles/islesInfestationPlayV1";
export {createIslesRealtimeClientV1, islesRoomSeedV1} from "./app/game/isles/islesRealtimeV1";
export {infestationSpawnCreatureV1} from "./app/game/isles/islesInfestationCoreV1";
export {islesPeopleCellV1} from "./app/game/isles/islesPeopleV1";
export {islesFaunaCellV1, ISLES_FAUNA_TUNING_V1} from "./app/game/isles/islesFaunaV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {createIslesTransportNetworkV1} from "./app/game/isles/islesTransportV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesUndergroundEntrancesV1} from "./app/game/isles/islesUndergroundV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const P = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const world = P.createArchipelagoWorldV1(source, 900, living, P.islesUndergroundPlacesV1());
const ground = (x, z) => world.tileAt(Math.floor(x / world.map.tileMeters), Math.floor(z / world.map.tileMeters));
const network = P.createIslesTransportNetworkV1(living, source, ground);
const CELL = living.people.population.cellMeters, FAUNA_CELL = P.ISLES_FAUNA_TUNING_V1.cellMeters, CLOCK = {hour: 21, day: 0};
const siteById = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
const entrances = world.underground ? P.islesUndergroundEntrancesV1(world.underground, siteById) : [];
const faunaMemo = new Map();
function cell(cx, cz) {
  const beings = [];
  for (const group of P.islesPeopleCellV1(living.people, world, cx, cz, source.seed, CLOCK)) group.members.forEach((member, i) =>
    beings.push({id: cx + ':' + cz + ':p:' + group.key + ':' + i, species: group.type, person: true, child: P.islesInfestationChildTypeV1(group.type),
      kind: group.role === 'armed' ? 'arme' : 'civil', x: member.x, z: member.z}));
  const ratio = FAUNA_CELL / CELL, fx = Math.floor(cx / ratio), fz = Math.floor(cz / ratio), key = fx + ':' + fz;
  if (!faunaMemo.has(key)) faunaMemo.set(key, P.islesFaunaCellV1(living, world, fx, fz, source.seed, CLOCK));
  for (const group of faunaMemo.get(key)) group.members.forEach((member, i) => {
    if (Math.floor(member.x / CELL) === cx && Math.floor(member.z / CELL) === cz) beings.push({id: cx + ':' + cz + ':f:' + group.key + ':' + i, species: group.species, person: false, kind: 'faune', x: member.x, z: member.z});
  });
  return beings;
}
const ROOM = 'K7M2QX', SEED = P.islesRoomSeedV1(ROOM);
const spec = settings => ({settings, seed: SEED, world, islands: source.islands, scale: source.scale, cellMeters: CELL, cell, entrances, transport: network});
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).room;

/** A fake Realtime server: one channel per topic, presence kept per key, broadcasts to the others (self: false). */
function fakeHub() {
  const sockets = [], presence = new Map();
  const deliver = (socket, frame) => socket.onmessage?.({data: JSON.stringify(frame)});
  return {
    sockets,
    open() {
      const socket = {readyState: 1, topic: null, key: null, sent: [], onopen: null, onmessage: null, onclose: null, onerror: null,
        send(data) {
          const frame = JSON.parse(data); this.sent.push(frame);
          if (frame.event === 'phx_join') {
            this.topic = frame.topic; this.key = frame.payload.config.presence.key;
            deliver(this, {topic: frame.topic, event: 'phx_reply', ref: frame.ref, payload: {status: 'ok', response: {}}});
          } else if (frame.event === 'presence') {
            presence.set(this.key, {metas: [frame.payload.payload]});
            const state = Object.fromEntries([...presence].filter(([key]) => sockets.some(s => s.key === key && s.topic === this.topic)));
            deliver(this, {topic: this.topic, event: 'presence_state', payload: state});
            for (const other of sockets) if (other !== this && other.topic === this.topic) deliver(other, {topic: this.topic, event: 'presence_diff', payload: {joins: {[this.key]: presence.get(this.key)}, leaves: {}}});
          } else if (frame.event === 'broadcast') {
            for (const other of sockets) if (other !== this && other.topic === this.topic) deliver(other, {topic: this.topic, event: 'broadcast', payload: frame.payload});
          }
        },
        close() {
          if (this.readyState === 3) return;
          this.readyState = 3;
          for (const other of sockets) if (other !== this && other.topic === this.topic && this.key) deliver(other, {topic: this.topic, event: 'presence_diff', payload: {joins: {}, leaves: {[this.key]: {}}}});
          presence.delete(this.key); this.onclose?.();
        }};
      sockets.push(socket);
      queueMicrotask(() => socket.onopen?.());
      return socket;
    },
  };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

// ───────────── protocol ─────────────

test('protocole : instantané, coup, geste et blessure relus tels quels ; tout débordement refusé', () => {
  const world = {from: 'h', seq: 3, time: 12.5, bodies: [{i: 'inf-cre-c1', m: 'guerrier', x: 1, z: 2, f: 0.5, d: 'dna:x', h: 1, p: 0.5}],
    targets: [{i: 'inf:creature:c1', k: 'creature', x: 1, z: 2, hp: 40, mx: 80, y: 1.6}], resin: [{x: 4, z: 4, d: 0.5, o: 0, e: 1, hx: 0, hz: 0}],
    count: {eggs: 1, parasites: 0, carriers: 0, larvae: 0, adults: 1, queens: 0, hives: 0, total: 2, resinShare: 0.1, alertLevel: 1, civilShare: 0.9},
    seeder: {phase: 'rolling', reserve: 4, x: 9, z: 9}, outcome: null, hunters: [{i: 'h', g: [1, 6, 3]}]};
  assert.deepEqual(P.infestationRoomParseV1('inf-world', world), {type: 'inf-world', ...world});
  assert.equal(P.infestationRoomParseV1('inf-world', {...world, bodies: Array.from({length: R.sync.maxBodies + 1}, () => world.bodies[0])}), null, 'trop de corps');
  assert.equal(P.infestationRoomParseV1('inf-world', {...world, targets: [{...world.targets[0], i: 'live:p:enfant'}]}), null, 'une cible est toujours de l’infestation');
  assert.equal(P.infestationRoomParseV1('inf-world', {...world, extra: 1}), null);
  assert.equal(P.infestationRoomParseV1('inf-world', {...world, hunters: [{i: 'h', g: [1, 2]}]}), null);
  const hit = {from: 'b', target: 'inf:creature:c1', damage: 40, weapon: 'wristblades', contact: 'blade', distance: 2};
  assert.deepEqual(P.infestationRoomParseV1('inf-hit', hit), {type: 'inf-hit', ...hit});
  for (const bad of [{...hit, damage: 0}, {...hit, damage: -1}, {...hit, contact: 'laser'}, {...hit, distance: -1}, {...hit, more: 1}])
    assert.equal(P.infestationRoomParseV1('inf-hit', bad), null);
  assert.deepEqual(P.infestationRoomParseV1('inf-act', {from: 'b', act: 'free'}), {type: 'inf-act', from: 'b', act: 'free'});
  assert.equal(P.infestationRoomParseV1('inf-act', {from: 'b', act: 'tout'}), null);
  assert.deepEqual(P.infestationRoomParseV1('inf-hurt', {from: 'h', to: 'b', damage: 28, creature: 'c1'}), {type: 'inf-hurt', from: 'h', to: 'b', damage: 28, creature: 'c1'});
  assert.equal(P.infestationRoomParseV1('inf-hurt', {from: 'h', to: 'b', damage: 0, creature: 'c1'}), null);
  const rounded = P.infestationRoomWorldMessageV1(R, {...world, time: 1.23456, bodies: [{...world.bodies[0], x: 1.2345, p: 1.7}], seeder: {...world.seeder, reserve: 3.6}});
  assert.deepEqual([rounded.time, rounded.bodies[0].x, rounded.bodies[0].p, rounded.seeder.reserve], [1.23, 1.2, 1, 4]);
});

test('coup d’un autre chasseur : présent, sans créature, cible connue, à portée, cadence bornée, dégâts plafonnés', () => {
  const hit = {type: 'inf-hit', from: 'b', target: 'inf:creature:c1', damage: 1e4, weapon: 'w', contact: 'projectile', distance: 3};
  const ctx = {now: 10, players: ['h', 'b'], hunters: [{id: 'b', x: 0, z: 0}], targets: [{id: 'inf:creature:c1', x: 3, z: 0}]};
  let state = {epoch: 0, controllers: {}, lastClaimAt: {}, board: {rows: {}, attributed: {}}};
  const first = P.hostInfestationRoomHitV1(state, R, hit, ctx);
  assert.equal(first.accepted.damage, R.sync.hit.maxDamage);
  assert.equal(P.hostInfestationRoomHitV1(state, R, {...hit, from: 'x'}, ctx).refused, 'unknown-player');
  assert.equal(P.hostInfestationRoomHitV1(state, R, {...hit, target: 'inf:creature:zz'}, ctx).refused, 'unknown-target');
  assert.equal(P.hostInfestationRoomHitV1(state, R, hit, {...ctx, hunters: [{id: 'b', x: 500, z: 0}]}).refused, 'reach');
  assert.equal(P.hostInfestationRoomHitV1({...state, controllers: {b: {creature: 'c2'}}}, R, hit, ctx).refused, 'leading');
  let refused = null;
  for (let i = 0; i <= R.sync.hit.perSecond; i++) { const step = P.hostInfestationRoomHitV1(state, R, hit, ctx); state = step.state; refused = step.refused ?? null; }
  assert.equal(refused, 'rate');
  assert.deepEqual(P.infestationRoomDeedOfEventV1({type: 'moult-killed'}, 'hive-2'), {deed: 'queen', target: 'hive-2'});
  assert.deepEqual(P.infestationRoomDeedOfEventV1({type: 'creature-dead', id: 'c1'}), {deed: 'kill', target: 'c1'});
  assert.equal(P.infestationRoomDeedOfEventV1({type: 'egg-dead', id: 'e1'}), null);
});

test('canal : les messages inf- passent entre deux chasseurs, jamais à soi, jamais dans take() ; un message trop gros ne part pas', async () => {
  const hub = fakeHub(); let now = 1000;
  const make = id => P.createIslesRealtimeClientV1({projectUrl: 'https://example.supabase.co', publishableKey: 'pk', code: ROOM, id, name: id,
    open: url => hub.open(url), clock: () => now, setInterval: () => 0, clearInterval: () => {}});
  const a = make('a'); await tick(); now += 10; const b = make('b'); await tick();
  assert.equal(b.sendInfestation({type: 'inf-claim', role: 'creature'}), true);
  assert.equal(b.sendInfestation({type: 'inf-claim', role: 'dragon'}), false, 'vérifié au départ');
  assert.deepEqual(a.takeInfestation(), [{type: 'inf-claim', from: 'b', role: 'creature'}]);
  assert.deepEqual(b.takeInfestation(), []);
  assert.deepEqual(a.take(), [], 'un ancien client n’en voit rien');
  const big = {type: 'inf-world', seq: 1, time: 0, bodies: Array.from({length: R.sync.maxBodies}, (_, i) => ({i: 'inf-cre-' + 'x'.repeat(70) + i, m: 'guerrier', x: 1.5, z: 2.5, f: 1, d: 'y'.repeat(48)})),
    targets: Array.from({length: R.sync.maxTargets}, (_, i) => ({i: 'inf:creature:' + 'z'.repeat(70) + i, k: 'creature', x: 1.5, z: 2.5, hp: 10, mx: 10, y: 1.6})), resin: [], count: {eggs: 0, parasites: 0, carriers: 0, larvae: 0, adults: 0, queens: 0, hives: 0, total: 0, resinShare: 0, alertLevel: 0, civilShare: 0},
    seeder: {phase: 'orbit', reserve: 0, x: 0, z: 0}, outcome: null, hunters: []};
  assert.equal(a.sendInfestation(big), false, 'au-delà de la trame du transport');
  a.close(); b.close();
});

// ───────────── two hunters, one game ─────────────

async function room() {
  const hub = fakeHub(); let now = 1000;
  const settings = {islandId: 'halcyon-cay', difficulty: 'apprenti', seederPace: 'rapide'};
  const make = id => {
    const client = P.createIslesRealtimeClientV1({projectUrl: 'https://example.supabase.co', publishableKey: 'pk', code: ROOM, id, name: id === 'a' ? 'Alpha' : 'Bravo',
      open: url => hub.open(url), clock: () => now, setInterval: () => 0, clearInterval: () => {}});
    const session = P.createIslesInfestationSessionV1(spec(settings));
    const link = P.createIslesInfestationRoomLinkV1({selfId: id, selfHunterId: 'chasseur', session, send: message => client.sendInfestation(message)});
    return {id, client, session, link, at: P.islesInfestationStartV1(session, world.sites), health: 100};
  };
  const host = make('a'); await tick(); now += 10; const guest = make('b'); await tick();
  guest.at = {x: host.at.x + 4, z: host.at.z};
  const frame = (me, seconds) => {
    const other = me === host ? guest : host;
    const peers = me.client.hunters().map(peer => ({...peer, ...(peer.id === other.id ? {state: {x: other.at.x, z: other.at.z, facing: 0, health: other.health, cloaked: false, inside: other.inside ?? null}} : {})}));
    return {now: seconds, peers, inbox: me.client.takeInfestation(), self: {x: me.at.x, z: me.at.z, facing: 0, health: me.health, cloaked: false}};
  };
  /** One frame of each: the host steps its game, the guest only reads. */
  let clock = 0;
  const step = (dt = 0.25) => {
    clock += dt;
    const fh = frame(host, clock), th = host.link.tick(fh);
    host.health -= th.hurt;
    const out = P.stepIslesInfestationSessionV1(host.session, dt, {hunter: {id: 'chasseur', x: host.at.x, z: host.at.z, facing: 0, alive: host.health > 0}, live: [], others: host.link.others(fh)});
    host.health -= out.hunterDamage;
    host.link.afterStep(fh, out);
    const fg = frame(guest, clock), tg = guest.link.tick(fg);
    guest.health -= tg.hurt;
    return {th, tg, out, fg, fh};
  };
  return {hub, host, guest, step, frame, clock: () => clock};
}

test('coopération et rivalité : une partie chez l’hôte, l’autre la voit, frappe à travers elle, et chacun a ses faits', async () => {
  const {host, guest, step, frame} = await room();
  const first = step();
  assert.equal(first.th.host, true); assert.equal(first.tg.host, false);
  assert.equal(guest.link.world()?.type, 'inf-world', 'l’invité reçoit l’instantané');
  // Two adults, one near each hunter.
  const near = (who, dx) => P.infestationSpawnCreatureV1(host.session.game.core, {hostSpecies: 'touriste', hostKind: 'humain', stage: 'adulte', x: who.at.x + dx, z: who.at.z});
  const mine = near(host, 2), theirs = near(guest, 2);
  step(0.3);
  const seen = P.islesInfestationRoomViewOfWorldV1(guest.link.world(), host.session.game.grid.cellMeters);
  assert.ok(seen.bodies.some(body => body.id === 'inf-cre-' + theirs.id), 'la créature de l’hôte est dessinée chez l’invité');
  const target = seen.targets.find(item => item.id === 'inf:creature:' + theirs.id);
  assert.ok(target && target.health > 0);
  // The guest strikes through the host: no game of its own moves.
  const guestCreatures = guest.session.game.core.creatures.length;
  for (let i = 0; i < 6 && host.session.game.core.creatures.some(item => item.id === theirs.id && item.health > 0); i++) {
    guest.link.strike(target.id, 200, {weapon: 'wristblades', contact: 'blade', distance: 2});
    step(0.3);
  }
  assert.equal(guest.session.game.core.creatures.length, guestCreatures, 'le jeu de l’invité ne tourne pas');
  assert.ok(!host.session.game.core.creatures.some(item => item.id === theirs.id && item.health > 0), 'le coup a tué chez l’hôte');
  // The host strikes its own: the deed is its own.
  const struck = P.islesInfestationStrikeV1(host.session, 'inf:creature:' + mine.id, 1e4, {weaponId: 'plasma-caster', contact: 'projectile', distance: 2});
  host.link.strike('inf:creature:' + mine.id, 1e4, {weapon: 'plasma-caster', contact: 'projectile', distance: 2}, struck.events);
  for (let i = 0; i < 21; i++) step(0.25);
  const names = {a: 'Alpha', b: 'Bravo'};
  for (const side of [host, guest]) {
    const board = side.link.scoreboard(names);
    assert.deepEqual(board.hunters.map(row => [row.id, row.kills]), [['a', 1], ['b', 1]], 'rivalité : un fait chacun, vu des deux côtés');
    assert.equal(board.total.kills, 2, 'coopération : le total de la salle');
  }
  // A blow refused by the host counts for no one.
  guest.link.strike('inf:creature:inconnue', 50, {weapon: 'w', contact: 'blade', distance: 1});
  step();
  assert.equal(host.link.scoreboard(names).total.kills, 2);
  void frame;
});

test('les créatures de l’hôte chassent aussi l’invité : la blessure part de l’hôte et seul l’hôte la donne', async () => {
  const {host, guest, step} = await room();
  step();
  guest.at = {x: host.at.x + 60, z: host.at.z};
  P.infestationSpawnCreatureV1(host.session.game.core, {hostSpecies: 'touriste', hostKind: 'humain', stage: 'adulte', x: guest.at.x + 1, z: guest.at.z});
  let hurt = 0;
  for (let i = 0; i < 40; i++) hurt += step(0.25).tg.hurt;
  assert.ok(hurt > 0, 'une créature a mordu l’invité');
  assert.ok(guest.health < 100);
  // A blow named by someone who is not the host changes nothing.
  const before = guest.link.debug().view;
  guest.link.tick({now: 999, peers: guest.client.hunters(), inbox: [{type: 'inf-hurt', from: 'zz', to: 'b', damage: 99, creature: 'c'}], self: {x: 0, z: 0, facing: 0, health: 50, cloaked: false}});
  assert.equal(guest.link.debug().view, before);
});

test('camp des créatures : l’invité mène une créature à sa vitesse, mord un chasseur, jamais un autre être ; l’hôte la reprend', async () => {
  const {host, guest, step, clock} = await room();
  step();
  P.infestationSpawnCreatureV1(host.session.game.core, {hostSpecies: 'touriste', hostKind: 'humain', stage: 'adulte', x: host.at.x + 30, z: host.at.z});
  step();
  assert.match(host.link.claim('creature'), /hôte/, 'l’hôte garde la partie');
  assert.equal(guest.link.claim('creature'), '');
  let granted = null;
  for (let i = 0; i < 3 && !granted; i++) granted = step().tg.granted;
  assert.ok(granted, 'accordée');
  const led = guest.link.leading();
  assert.equal(host.session.game.core.creatures.find(item => item.id === led.creature).driver, 'external', 'la partie ne la pilote plus');
  // The guest's avatar is the creature now: it walks at the creature's speed.
  const c = host.session.game.core.creatures.find(item => item.id === led.creature);
  guest.at = {x: c.x, z: c.z}; guest.inside = P.ISLES_INFESTATION_ROOM_LEADING_V1;
  for (let i = 0; i < 8; i++) {
    guest.at = {x: guest.at.x - 0.5, z: guest.at.z};
    assert.equal(guest.link.intent({now: clock(), peers: [], inbox: [], self: {}}, {x: guest.at.x, z: guest.at.z, facing: 0}) || true, true);
    step(0.12);
  }
  assert.ok(Math.abs(c.x - guest.at.x) < 0.6, 'l’hôte a placé la créature où l’invité la mène');
  assert.deepEqual(host.link.others(host.link && {now: 0, peers: host.client.hunters().map(p => p.id === 'b' ? {...p, state: {x: 0, z: 0, health: 100, inside: P.ISLES_INFESTATION_ROOM_LEADING_V1}} : p), inbox: [], self: {}}), [],
    'qui mène une créature n’est plus un chasseur pour la partie');
  // A jump too far is corrected.
  guest.link.intent({now: clock() + 1, peers: [], inbox: [], self: {}}, {x: guest.at.x - 40, z: guest.at.z, facing: 0});
  step(0.12);
  assert.ok(guest.link.takeCorrection(), 'corrigée');
  // A bite on the host, next to it.
  guest.at = {x: c.x, z: c.z}; host.at = {x: c.x + 1, z: c.z};
  const hostHealth = host.health;
  guest.link.intent({now: clock() + 1, peers: [], inbox: [], self: {}}, {x: c.x, z: c.z, facing: 0, action: 'bite', target: 'a'});
  const bitten = step(0.12);
  assert.equal(hostHealth - host.health - bitten.out.hunterDamage, R.creatureDamage.bite, 'la morsure blesse l’hôte');
  // Never anyone else: an id that is not a hunter of the room is no target.
  const before = host.health;
  guest.link.intent({now: clock() + 1, peers: [], inbox: [], self: {}}, {x: c.x, z: c.z, facing: 0, action: 'bite', target: 'live:p:lyceen-1'});
  const other = step(0.9);
  assert.equal(before - host.health - other.out.hunterDamage, 0);
  // Given back: the game leads it again.
  guest.link.release();
  let revoked = false;
  for (let i = 0; i < 3 && !revoked; i++) revoked = step().tg.revoked;
  assert.ok(revoked);
  assert.equal(c.driver, 'core');
  // The queen can be asked too (none yet on this island: a refusal with its line).
  for (let i = 0; i < 25; i++) step(0.25);
  guest.link.claim('queen'); step(); const t = step();
  assert.ok(guest.link.leading()?.role === 'queen' || guest.link.notice(), 'la reine est accordée ou refusée avec sa raison');
  void t;
});

test('l’hôte s’en va : l’invité devient l’hôte et reprend la partie de son côté', async () => {
  const {host, guest, step} = await room();
  step();
  host.client.close();
  const f = {now: 100, peers: guest.client.hunters(), inbox: guest.client.takeInfestation(), self: {x: guest.at.x, z: guest.at.z, facing: 0, health: 100, cloaked: false}};
  assert.equal(guest.link.tick(f).host, true);
  assert.equal(guest.link.world(), null, 'son propre jeu compte désormais');
});
