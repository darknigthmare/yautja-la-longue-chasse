import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { thresholdsTemple as p, playTemple, templeInput, templeEnvironment as env } from './helpers/solo-v70-played-route.mjs';

/**
 * R2-M017 (2026-12-06): autonomous « Rampants des conduits » inside the Temple
 * engine (FirstHuntSoloV70). They perceive (sight cone, noise), decide (explicit
 * transition table) and act (stalk, telegraphed lunge, flee) on their own.
 * They are transient: respawned from a seed, never written in the save.
 */
const bundle = await build({
  stdin: { contents: "export * from './app/game/systems/templeActorsM017'; export * from './app/game/templeActorsM017Rendering';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent',
});
const a = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const D = a.TEMPLE_ACTORS_DATA_M017;

let route;
const droneState = () => structuredClone((route ??= playTemple({ stop: 'quarantine' })).snapshots.drone);
/** The drone-phase snapshot moved into the Vanne (room 8), armed and on the ground. */
function vanne(playerX = 300) {
  const s = droneState();
  return { ...s, room: 8, roomEnteredAt: s.tick, inputArmed: true, visited: s.visited.map((v, i) => v || i <= 8),
    doorCrossings: s.doorCrossings + 1, lastDoor: { from: 7, to: 8, tick: s.tick },
    player: { x: playerX, y: 430, vx: 0, vy: 0, facing: 1 }, companions: [{ x: Math.max(65, playerX - 45) }, { x: Math.max(65, playerX - 90) }] };
}
const crawler = (over = {}) => ({ id: 't', x: 600, y: 430, facing: -1, hp: D.creature.health, mode: 'patrol', modeTicks: 0,
  awareness: 0, lastKnownX: null, homeX: 600, patrol: [520, 700], target: 0, pauseTicks: 0, lungeDir: -1, struck: false, fled: false, ...over });

test('actors spawn only in the Nef and the Vanne during the drone and quarantine phases, from a seed', () => {
  const s = vanne();
  const one = a.spawnTempleActorsM017(s), two = a.spawnTempleActorsM017(structuredClone(s));
  assert.ok(one && one.actors.length >= 1);
  assert.deepEqual(one, two, 'same room, entry tick and attempt: same actors');
  assert.equal(a.spawnTempleActorsM017({ ...s, room: 9 }), null, 'never in the depth rooms');
  assert.equal(a.spawnTempleActorsM017({ ...s, phase: 'separation', room: 7 }), null, 'not during the triad signal');
  assert.ok(a.spawnTempleActorsM017({ ...s, room: 7 }));
  for (const group of D.spawns) assert.ok(group.rooms.every((room) => room === 7 || room === 8));
});

test('perception: sight needs the cone and range, noise is heard from behind', () => {
  const me = crawler({ x: 600, facing: -1 });
  const front = a.perceiveTempleActorM017(me, { x: 450, y: 430, vx: 0, landed: false, swing: false });
  assert.equal(front.seen, true);
  const behind = a.perceiveTempleActorM017(me, { x: 750, y: 430, vx: 0, landed: false, swing: false });
  assert.equal(behind.seen, false); assert.equal(behind.heard, false);
  const walking = a.perceiveTempleActorM017(me, { x: 750, y: 430, vx: 3.5, landed: false, swing: false });
  assert.equal(walking.heard, true, 'walking is heard from behind');
  const far = a.perceiveTempleActorM017(me, { x: 600 - D.perception.sightRange - 10, y: 430, vx: 0, landed: false, swing: false });
  assert.equal(far.seen, false);
  const high = a.perceiveTempleActorM017(me, { x: 500, y: 270, vx: 0, landed: false, swing: false });
  assert.equal(high.seen, false, 'a hunter on a high ledge is out of the low sight band');
});

test('decision: every change follows the explicit transition table', () => {
  for (const [from, list] of Object.entries(a.TEMPLE_ACTOR_TRANSITIONS_M017)) for (const to of list) assert.ok(a.TEMPLE_ACTOR_MODES_M017.includes(to), from + '→' + to);
  const seen = { seen: true, heard: false, distance: 40, dx: -40, dy: 0 };
  assert.equal(a.decideTempleActorM017(crawler({ awareness: 1 }), seen), 'alert');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'alert', modeTicks: D.decision.alertTicks, awareness: 1 }), seen), 'stalk');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'alert', modeTicks: D.decision.alertTicks, awareness: 0 }), { ...seen, seen: false }), 'patrol');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'stalk', awareness: 1 }), seen), 'windup');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'stalk', awareness: 1, hp: D.decision.fleeHealth }), seen), 'flee');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'windup', modeTicks: 999 }), seen), 'strike');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'strike', modeTicks: 999 }), seen), 'recover');
  assert.equal(a.decideTempleActorM017(crawler({ mode: 'dead' }), seen), 'dead');
  assert.equal(a.templeActorCanTransitionM017('patrol', 'strike'), false, 'no strike without telegraph');
});

test('action: an unanswered crawler finds, telegraphs and wounds the hunter through the save-valid health path', () => {
  let s = vanne(300), actors = a.spawnTempleActorsM017(s), modes = new Set(), hurtAt = null;
  for (let i = 0; i < 1200 && hurtAt === null; i++) {
    const out = a.stepSoloV70WithActorsM017(s, actors, {}, env);
    s = out.state; actors = out.actors;
    actors.actors.forEach((x) => modes.add(x.mode));
    if (s.health < 6) hurtAt = i;
  }
  assert.notEqual(hurtAt, null, 'the hunter was found and struck');
  for (const mode of ['patrol', 'alert', 'stalk', 'windup', 'strike']) assert.ok(modes.has(mode), mode);
  assert.ok(p.normalizeSoloV70State(JSON.parse(JSON.stringify(s))), 'the hurt state still loads');
  assert.equal(JSON.stringify(s).includes('Rampant'), false, 'no actor data in the saved state');
});

test('the blade wounds, a hurt crawler flees, and a dead one stays down', () => {
  let s = vanne(300), actors = { ...a.spawnTempleActorsM017(s) };
  actors.actors = [crawler({ x: 340, facing: -1, mode: 'stalk', awareness: 1, lastKnownX: 300 })];
  let out = a.stepSoloV70WithActorsM017(s, actors, { command: true }, env);
  assert.equal(out.actors.actors[0].hp, D.creature.health - 1);
  assert.ok(out.events.includes('swing'));
  s = out.state; actors = out.actors;
  out = a.stepSoloV70WithActorsM017(s, actors, {}, env);
  assert.equal(out.actors.actors[0].mode, D.creature.health - 1 <= D.decision.fleeHealth ? 'flee' : out.actors.actors[0].mode);
  const dying = { ...out.actors, swingCooldown: 0, previousCommand: false, actors: [crawler({ x: 330, hp: 1, mode: 'windup' })] };
  const killed = a.stepSoloV70WithActorsM017(out.state, dying, { command: true }, env);
  assert.equal(killed.actors.actors[0].mode, 'dead');
  assert.ok(killed.events.includes('down'));
  let after = killed;
  for (let i = 0; i < 120; i++) after = a.stepSoloV70WithActorsM017(after.state, after.actors, {}, env);
  assert.equal(after.actors.actors[0].mode, 'dead'); assert.equal(after.state.health, killed.state.health);
});

test('determinism: the same seed and inputs give the same run; the engine route is unchanged', () => {
  const run = () => {
    let s = vanne(300), actors = a.spawnTempleActorsM017(s); const trace = [];
    for (let i = 0; i < 900; i++) {
      const input = { move: i % 200 < 60 ? 1 : 0, command: i % 37 === 0 };
      const out = a.stepSoloV70WithActorsM017(s, actors, input, env); s = out.state; actors = out.actors;
      trace.push(actors.actors.map((x) => `${x.mode}:${x.x.toFixed(2)}:${x.hp}`).join('|') + '/' + s.health);
    }
    return trace;
  };
  assert.deepEqual(run(), run());
  // A respawned key (defeat → new attempt) rebuilds the actors from the seed.
  const s = vanne(300);
  assert.notDeepEqual(a.spawnTempleActorsM017(s).key, a.spawnTempleActorsM017({ ...s, attempts: s.attempts + 1 }).key);
  // Without actors (other rooms) the wrapper is exactly stepSoloV70.
  const plain = droneState();
  const wrapped = a.stepSoloV70WithActorsM017({ ...plain, room: 6 }, null, templeInput(plain), env);
  assert.deepEqual(wrapped.state, p.stepSoloV70({ ...plain, room: 6 }, templeInput(plain), env).state);
  assert.equal(wrapped.actors, null);
});

test('sprite: the crawler sheet exists with the declared layout and every mode maps to a frame', async () => {
  const sharp = (await import('sharp')).default;
  const { existsSync, statSync, readFileSync } = await import('node:fs');
  const L = a.TEMPLE_CRAWLER_SHEET_LAYOUT_M017;
  const file = 'public' + a.TEMPLE_CRAWLER_SHEET_M017;
  assert.ok(existsSync(file), file);
  assert.ok(statSync(file).size <= 400_000, 'runtime sheet stays under 400 KB');
  const meta = await sharp(file).metadata();
  assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [L.width, L.height, true]);
  assert.equal(L.frames.length * L.frameWidth, L.width);
  assert.deepEqual([...L.frames], ['idle', 'move-a', 'move-b', 'windup', 'lunge', 'hit', 'death']);
  for (const mode of a.TEMPLE_ACTOR_MODES_M017) for (const reduced of [false, true]) for (const tick of [0, 7, 13]) {
    assert.ok(L.frames.includes(a.templeCrawlerFrameM017(mode, tick, reduced)), mode);
  }
  assert.equal(a.templeCrawlerFrameM017('windup', 0, false), 'windup', 'the telegraph has its own coiled frame');
  assert.equal(a.templeCrawlerFrameM017('strike', 0, false), 'lunge');
  assert.equal(a.templeCrawlerFrameM017('dead', 0, false), 'death');
  assert.equal(a.templeCrawlerFrameM017('patrol', 0, false, true), 'idle', 'a pausing patrol stands still');
  // Every frame holds a painted body standing on the ground line (no empty or floating frame).
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let f = 0; f < L.frames.length; f++) {
    let opaque = 0, lowest = 0;
    for (let y = 0; y < info.height; y++) for (let x = f * L.frameWidth; x < (f + 1) * L.frameWidth; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 128) { opaque++; lowest = Math.max(lowest, y); }
    }
    assert.ok(opaque > 3000, `${L.frames[f]} has a body`);
    assert.ok(Math.abs(lowest - L.groundY) <= 3, `${L.frames[f]} stands on groundY (${lowest})`);
  }
  // The manifest and provenance in art-source describe the same sheet.
  const prov = JSON.parse(readFileSync('art-source/temple-crawler-m017-v1/provenance.json', 'utf8'));
  assert.equal(prov.sheet.file, file);
  assert.deepEqual(prov.sheet.size, [L.width, L.height]);
});

test('sprite: a seeded patrol walks, rests at its waypoint and resumes on the return leg', () => {
  const layout = a.TEMPLE_CRAWLER_SHEET_LAYOUT_M017;
  const originalImage = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  let decoded = false;
  class ProbeImage {
    get complete() { return decoded; }
    get naturalWidth() { return layout.width; }
  }
  function draw(state, set, reduced = false) {
    const frames = [], legs = [], shells = [];
    const ctx = {
      save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, fill() {}, stroke() {}, moveTo() {}, arc() {},
      ellipse(...args) { shells.push(args); },
      lineTo(...args) { legs.push(args); },
      drawImage(image, sx, sy, w, h) {
        assert.equal(image.src, a.TEMPLE_CRAWLER_SHEET_M017);
        assert.deepEqual([sy, w, h], [0, layout.frameWidth, layout.frameHeight]);
        frames.push(layout.frames[sx / layout.frameWidth]);
      },
    };
    a.drawTempleActorBodiesM017(ctx, state, set, reduced);
    return { frames, legs, shells };
  }
  Object.defineProperty(globalThis, 'Image', { configurable: true, value: ProbeImage });
  try {
    let state = vanne(85); // Outside the sight range for the whole patrol.
    let set = a.spawnTempleActorsM017(state);
    const first = set.actors[0];
    const single = { ...set, actors: [first] };
    const stopped = { ...set, actors: [{ ...first, x: first.patrol[first.target] }] };
    const later = { ...state, tick: state.tick + 3 };
    // While decoding, the procedural body obeys the same pause and motion settings.
    assert.notDeepEqual(draw(state, single).legs, draw(later, single).legs);
    assert.deepEqual(draw(state, single, true), draw(later, single, true));
    assert.deepEqual(draw(state, stopped), draw(later, stopped));

    decoded = true;
    const strides = new Set();
    let rests = 0, resumed = false;
    for (let tick = 0; tick < 440; tick++) {
      const before = set.actors[0];
      ({ actors: set, state } = a.stepTempleActorsM017(set, state, { ...state, tick: state.tick + 1 }, {}));
      const actor = set.actors[0];
      const frame = draw(state, set).frames[0];
      assert.equal(actor.mode, 'patrol');
      if (actor.target !== before.target) continue; // The turn itself consumes a tick.
      if (actor.x === before.x) {
        assert.equal(frame, 'idle');
        rests++;
      } else if (Math.abs(actor.patrol[actor.target] - actor.x) >= 2) {
        assert.ok(actor.pauseTicks > 0, 'the next rest is already scheduled while walking');
        assert.equal(draw(state, set, true).frames[0], 'move-a');
        strides.add(frame);
        if (rests) { resumed = true; break; }
      }
    }
    assert.ok(rests > 0 && resumed);
    assert.deepEqual([...strides].sort(), ['move-a', 'move-b']);
  } finally {
    if (originalImage) Object.defineProperty(globalThis, 'Image', originalImage);
    else delete globalThis.Image;
  }
});
