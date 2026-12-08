import assert from 'node:assert/strict';
import test from 'node:test';
import { huntBloodProfileV270, createHuntBloodBurstV270, appendHuntBloodV270, stepHuntBloodV270,
  drawHuntBloodV270, HUNT_BLOOD_LIMIT_V270, HUNT_BLOOD_STAIN_LIMIT_V270 } from '../app/game/systems/huntBloodV270.ts';
import { describeSuspendedCorpseV270, drawSuspendedCorpseV270, solveTrophySpineV270,
  drawArticulatedTrophyV270, drawRiggedCampaignTrophyV270, CAMPAIGN_TROPHY_RIGS_V270 } from '../app/game/systems/huntRitualPresentationV270.ts';
import { createRitesOfHuntV77, registerRitePreyV77, startHuntRiteV77, stepHuntRiteV77,
  normalizeRitesOfHuntV77 } from '../app/game/systems/ritesOfHuntV77.ts';
const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${a} vs ${b}`);
const burst = (more = {}) => createHuntBloodBurstV270({ x: 100, y: 120, source: 'human', intensity: 'hit', seed: 7, ...more });
function recorder() {
  const calls = [];
  const context = new Proxy({ globalAlpha: 1 }, {
    get(target, prop) { return prop in target ? target[prop] : (...args) => { calls.push([prop, ...args]); }; },
    set(target, prop, value) { target[prop] = value; calls.push(['set', prop, value]); return true; },
  });
  return { context, calls };
}
test('fluid identity preserves red humans, white synthetics and acid while reserving emission for Yautja', () => {
  const cases = [
    [{ kind: 'human', archetype: 'marine' }, 'human'],
    [{ kind: 'yautja', archetype: 'clan-warrior' }, 'yautja'],
    [{ kind: 'human', category: 'bad-blood' }, 'yautja'],
    [{ kind: 'beast', archetype: 'xeno-drone' }, 'xenomorph'],
    [{ kind: 'human', archetype: 'weyland-synth' }, 'synthetic'],
    [{ kind: 'beast', category: 'flora' }, 'flora'],
    [{ kind: 'beast', archetype: 'unidentified-fauna' }, 'alien'],
  ];
  for (const [source, id] of cases) {
    const profile = huntBloodProfileV270(source); assert.equal(profile.id, id);
    assert.equal(profile.glow > 0, id === 'yautja');
  }
});
test('catalogue occupations do not masquerade as species and mechanical prey emits no organic blood', () => {
  for (const archetype of ['nivalis-k--xenobiologist-field', 'acheron-sigma--mercenary-guardian', 'human-drone-operator']) {
    const source = { kind: 'human', archetype };
    assert.equal(huntBloodProfileV270(source).id, 'human', archetype);
    assert.ok(burst({ source }).every(p => p.fluid === 'human' && !p.glow), archetype);
  }
  for (const archetype of ['acheron-sigma--ancient-guardian', 'acheron-sigma--nanite-swarm', 'jungle-smuggler-drone', 'sentinel-drone']) {
    const source = { kind: 'human', category: 'other', archetype };
    assert.equal(huntBloodProfileV270(source).id, 'mechanical', archetype);
    for (const intensity of ['hit', 'kill', 'trophy', 'flay', 'drip']) assert.deepEqual(burst({ source, intensity }), [], archetype);
  }
  assert.equal(huntBloodProfileV270({ kind: 'beast', archetype: 'apex-predator' }).id, 'alien');
  assert.equal(huntBloodProfileV270({ kind: 'human', archetype: 'weyland-security-synth' }).id, 'synthetic');
  assert.ok(burst({ source: { archetype: 'working-joe' } }).every(p => p.fluid === 'synthetic' && !p.glow));
});
test('discrete bursts are reproducible, finite, and reduced options retain only quiet feedback', () => {
  const a = burst({ intensity: 'trophy', source: 'yautja' });
  assert.deepEqual(a, burst({ intensity: 'trophy', source: 'yautja' }));
  assert.notDeepEqual(a, burst({ intensity: 'trophy', source: 'yautja', seed: 10 }));
  assert.ok(a.every(p => [p.x, p.y, p.velocityX, p.velocityY, p.life, p.radius].every(Number.isFinite)));
  assert.ok(a.length > burst({ intensity: 'hit' }).length);
  assert.ok(burst({ intensity: 'trophy', reducedGore: true }).length <= 3);
  assert.ok(burst({ reducedMotion: true }).every(p => p.stationary && p.velocityX === 0 && p.velocityY === 0));
  assert.deepEqual(burst({ x: NaN }), []);
});
test('blood hits the actual raised platform rather than falling through to the scene floor', () => {
  const particle = { ...burst()[0], x: 120, y: 148, radius: 2, velocityX: 0, velocityY: 90, life: 1, maxLife: 1 };
  const source = Object.freeze({ ...particle });
  const [hit] = stepHuntBloodV270([source], .05, { floorY: 600, platforms: [{ x: 100, y: 154, width: 80 }] });
  assert.equal(hit.settled, true); assert.equal(hit.surfaceY, 154); assert.equal(hit.velocityY, 0);
  near(hit.y, 153.5); assert.equal(source.y, 148);
  const [below] = stepHuntBloodV270([{ ...particle, y: 170 }], .05, { floorY: 600, platforms: [{ x: 100, y: 154, width: 80 }] });
  assert.equal(below.settled, undefined, 'blood under a ledge must not teleport up onto it');
});
test('empty edges and decorative non-collision surfaces do not catch blood', () => {
  const p = { ...burst()[0], x: 120, y: 148, radius: 2, velocityX: 0, velocityY: 90 };
  for (const platform of [{ x: 200, y: 154, width: 80 }, { x: 100, y: 154, width: 80, collision: 'none' }]) {
    const [moved] = stepHuntBloodV270([p], .05, { floorY: 600, platforms: [platform] });
    assert.equal(moved.settled, undefined);
  }
});
test('fast drops hit a thin ledge at its crossing point rather than their final horizontal position', () => {
  const p = { ...burst()[0], x: 0, y: 0, radius: 1, velocityX: 200, velocityY: 200, life: 1, maxLife: 1 };
  const [caught] = stepHuntBloodV270([p], .1, { floorY: 100, platforms: [{ id: 'thin', x: 6, y: 10, width: 1 }] });
  assert.equal(caught.settled, true); assert.equal(caught.surfaceId, 'thin');
  near(caught.x, 20 * 9 / 27.2); near(caught.y, 9.5);
  const [missed] = stepHuntBloodV270([p], .1, { floorY: 100, platforms: [{ id: 'late', x: 19, y: 10, width: 2 }] });
  assert.equal(missed.settled, undefined, 'crossing below the ledge then reaching its x must not teleport blood upward');
  near(missed.x, 20); near(missed.y, 27.2);
});
test('stains follow their real moving support, fall when it disappears, and never renew their fade', () => {
  const p = { ...burst()[0], x: 120, y: 148, radius: 2, velocityX: 0, velocityY: 90, life: 1, maxLife: 1 };
  const [caught] = stepHuntBloodV270([p], .05, { floorY: 190, platforms: [{ id: 'rail', x: 100, y: 154, width: 80 }] });
  assert.equal(caught.surfaceId, 'rail'); near(caught.surfaceOffsetX, 20);
  const world = { floorY: 190, platforms: [{ id: 'rail', x: 145, y: 180, width: 80 }] };
  assert.deepEqual(stepHuntBloodV270([caught], 0, world), [caught], 'pause freezes the stain even if a caller changes a support');
  const [moved] = stepHuntBloodV270([caught], .05, world);
  near(moved.x, 165); near(moved.y, 179.5); assert.equal(moved.surfaceY, 180);
  const [released] = stepHuntBloodV270([moved], .05, { floorY: 190, platforms: [] });
  assert.equal(released.settled, false); assert.equal(released.surfaceId, undefined);
  assert.ok(released.y > moved.y); assert.ok(released.life <= .8);
  let particles = [released], remaining = released.life, reachedFloor = false;
  for (let i = 0; i < 20; i++) {
    particles = stepHuntBloodV270(particles, .05, { floorY: 190 });
    if (!particles.length) break;
    assert.ok(particles[0].life < remaining, 're-impact must consume the old fade, not grant a new stain lifetime');
    near(particles[0].maxLife, caught.maxLife);
    remaining = particles[0].life;
    reachedFloor ||= particles[0].settled && particles[0].surfaceY === 190;
  }
  assert.equal(reachedFloor, true); assert.equal(particles.length, 0);
});
test('pause never advances fluid motion and reduced motion remains at the impact point', () => {
  const p = burst(); assert.deepEqual(stepHuntBloodV270(p, 0, { floorY: 600 }), p);
  const still = burst({ reducedMotion: true });
  const next = stepHuntBloodV270(still, .05, { floorY: 600 });
  for (let i = 0; i < next.length; i++) { near(next[i].x, still[i].x); near(next[i].y, still[i].y); }
});
test('dense combat and settled stain populations are bounded and expire', () => {
  let particles = [];
  for (let event = 0; event < 100; event++) particles = appendHuntBloodV270(particles, burst({ intensity: 'trophy', seed: event }));
  assert.equal(particles.length, HUNT_BLOOD_LIMIT_V270);
  particles = particles.map(p => ({ ...p, x: 100, y: 600, velocityY: 20, velocityX: 0, life: 1 }));
  particles = stepHuntBloodV270(particles, .05, { floorY: 600 });
  assert.ok(particles.length <= HUNT_BLOOD_STAIN_LIMIT_V270);
  for (let i = 0; i < 50; i++) particles = stepHuntBloodV270(particles, .1, { floorY: 600 });
  assert.equal(particles.length, 0);
});
test('only Yautja rendering writes an emissive glow; reduced gore suppresses trails', () => {
  const human = recorder(); drawHuntBloodV270(human.context, burst());
  assert.ok(human.calls.filter(c => c[0] === 'set' && c[1] === 'shadowBlur').every(c => c[2] === 0));
  const alien = recorder(); drawHuntBloodV270(alien.context, burst({ source: 'yautja' }));
  assert.ok(alien.calls.some(c => c[0] === 'set' && c[1] === 'shadowBlur' && c[2] > 0));
  const quiet = recorder(); drawHuntBloodV270(quiet.context, burst({ reducedGore: true }), { reducedGore: true });
  assert.equal(quiet.calls.filter(c => c[0] === 'lineTo').length, 0);
});
const hanging = (more = {}) => ({ corpse: { x: 340, y: 382, erased: false, supportId: 'actual-hook',
  hangingAt: { x: 340, y: 300 }, defeatedAt: 8, suspendedAtV270: 12 }, width: 60, height: 100, elapsed: 12, ...more });
test('suspension keeps the exact structural anchor and a constant pendulum cable through its swing', () => {
  let length;
  for (const elapsed of [12, 12.1, 12.5, 13, 14, 17, 25]) {
    const p = describeSuspendedCorpseV270(hanging({ elapsed }));
    assert.deepEqual(p.anchor, { x: 340, y: 300 });
    near(Math.hypot(p.ankles.x - p.anchor.x, p.ankles.y - p.anchor.y), p.cableLength);
    if (length === undefined) length = p.cableLength; else near(p.cableLength, length);
    assert.ok(Math.abs(p.rotation) <= .12);
  }
});
test('a removed head leaves a neck emitter attached to the same swinging body', () => {
  for (const elapsed of [12, 12.5, 14, 25]) {
    const pose = describeSuspendedCorpseV270(hanging({ elapsed }));
    near(Math.hypot(pose.neck.x - pose.ankles.x, pose.neck.y - pose.ankles.y), pose.bodyHeight * .75);
    near(Math.hypot(pose.head.x - pose.neck.x, pose.head.y - pose.neck.y), pose.bodyHeight * .13);
    near(pose.neck.x, pose.ankles.x - Math.sin(pose.rotation) * pose.bodyHeight * .75);
    assert.ok(pose.neck.y < pose.head.y);
  }
});
test('the last hoist sample meets the first attached sample without a body or cable jump', () => {
  const old = hanging().corpse;
  const hoisted = describeSuspendedCorpseV270(hanging({ corpse: { ...old, x: 310, y: 440, supportId: null, hangingAt: null },
    hoist: { support: old.hangingAt, progress: 1, dropHeight: 82 } }));
  const attached = describeSuspendedCorpseV270(hanging());
  assert.deepEqual(hoisted.ankles, attached.ankles); near(hoisted.rotation, attached.rotation); near(hoisted.bodyHeight, attached.bodyHeight);
});
test('an erased, unsupported or invalid corpse cannot leave a floating cable', () => {
  const base = hanging();
  assert.equal(describeSuspendedCorpseV270({ ...base, corpse: { ...base.corpse, erased: true } }), null);
  assert.equal(describeSuspendedCorpseV270({ ...base, corpse: { ...base.corpse, supportId: null, hangingAt: null } }), null);
  assert.equal(describeSuspendedCorpseV270({ ...base, elapsed: NaN }), null);
  const stable = describeSuspendedCorpseV270(hanging({ reducedMotion: true, elapsed: 12.5 }));
  assert.equal(stable.rotation, 0); assert.equal(stable.limbSway, 0);
});
test('native hanging artwork is reserved to flayed humans and attaches by the measured metal eyelet', () => {
  const pose = describeSuspendedCorpseV270(hanging()); const image = { name: 'reviewed-human-sprite' };
  const r = recorder(); drawSuspendedCorpseV270(r.context, pose, { kind: 'human', flayed: true, humanImage: image });
  const draw = r.calls.find(c => c[0] === 'drawImage'); assert.ok(draw); assert.equal(draw[1], image);
  assert.deepEqual(draw.slice(2, 6), [323, 7, 364, 1507]);
  near(draw[8] / draw[9], 364 / 1507);
  const scale = draw[8] / 364; near(draw[6] + (510 - 323) * scale, 0); near(draw[7] + (30 - 7) * scale, 0);
  for (const options of [{ kind: 'beast', flayed: true }, { kind: 'yautja', flayed: true },
    { kind: 'human', flayed: true, profile: huntBloodProfileV270('synthetic') }, { kind: 'human', flayed: true, reducedGore: true }]) {
    const fallback = recorder(); drawSuspendedCorpseV270(fallback.context, pose, { ...options, humanImage: image });
    assert.equal(fallback.calls.filter(c => c[0] === 'drawImage').length, 0);
  }
});
test('every trophy vertebra keeps its length and its parent endpoint in both facings', () => {
  for (const facing of [-1, 1]) for (const elapsed of [0, .23, .6, 1.7]) for (const progress of [.15, .55, 1]) {
    const s = solveTrophySpineV270({ anchor: { x: 400, y: 300 }, length: 64, elapsed, progress, facing });
    assert.deepEqual(s.root, { x: 400, y: 300 });
    let total = 0;
    for (let i = 0; i < s.joints.length; i++) {
      const p = s.joints[i], child = s.joints[i + 1] ?? s.tip;
      near(Math.hypot(child.x - p.x, child.y - p.y), p.length); total += p.length;
    }
    near(total, 64);
  }
});
test('quiet trophy motion preserves a straight chain and decorative trophies never gain vertebrae', () => {
  const s = solveTrophySpineV270({ anchor: { x: 400, y: 300 }, length: 64, elapsed: 2, reducedMotion: true });
  for (const joint of s.joints) { near(joint.x, 400); near(joint.angle, 0); }
  near(s.tip.y, 364);
  assert.equal(solveTrophySpineV270({ anchor: { x: 0, y: 0 }, length: 0, elapsed: 2 }), null);
  for (const partId of ['mask', 'insignia']) {
    const r = recorder(); assert.equal(drawArticulatedTrophyV270(r.context, { skull: {}, spine: {} },
      { anchor: { x: 0, y: 0 }, size: 60, elapsed: 2, progress: .5, facing: 1, partId }), false);
    assert.equal(r.calls.length, 0);
  }
});
test('named Cryostalker art remains its own head and spine; other exact trophies are never substituted', () => {
  const image = { name: 'cryostalker' }; const input = { anchor: { x: 200, y: 100 }, size: 70, elapsed: 2, progress: .7, facing: 1, reducedMotion: true };
  const r = recorder(); assert.equal(drawRiggedCampaignTrophyV270(r.context, image, 'trophy-cryostalker', input), true);
  const draws = r.calls.filter(c => c[0] === 'drawImage'); assert.equal(draws.length, 9); assert.ok(draws.every(c => c[1] === image));
  const rig = CAMPAIGN_TROPHY_RIGS_V270['trophy-cryostalker'];
  near(draws.reduce((sum, c) => sum + c[4], 0), rig.bounds[2] - rig.bounds[0] + 1);
  for (const id of ['trophy-swamp-hydra', 'trophy-ocean-leviathan', 'trophy-bad-blood']) {
    const other = recorder(); assert.equal(drawRiggedCampaignTrophyV270(other.context, image, id, input), false); assert.equal(other.calls.length, 0);
  }
});
test('a human extraction can keep the exact named skull crop with a separate temporary vertebral attachment', () => {
  const head = { name: 'actual-secondary-human-skull' }, spine = { name: 'native-spine' };
  const source = { left: 17, top: 25, width: 140, height: 110 };
  const r = recorder(); assert.equal(drawArticulatedTrophyV270(r.context, { skull: head, spine }, {
    anchor: { x: 200, y: 120 }, size: 62, elapsed: 2, progress: .6, facing: 1,
    skullSource: source, partId: 'skull-and-spine',
  }), true);
  const draws = r.calls.filter(c => c[0] === 'drawImage');
  assert.equal(draws.filter(c => c[1] === spine).length, 8);
  const skull = draws.find(c => c[1] === head); assert.deepEqual(skull.slice(2, 6), [17, 25, 140, 110]);
  near(skull[8] / skull[9], 140 / 110);
});
function riteScene() {
  const prey = { id: 'fallen', sourceEnemyId: 'human-soldier', label: 'Garde', x: 420, y: 600, defeated: true, active: true,
    health: 0, kind: 'human', worthy: true, protectedPrey: false, defeatedAt: 8 };
  const context = { runId: 'run', missionId: 'jungle-vey', actor: { x: 425, y: 590 }, health: 100, suspended: false,
    flayingToolOwned: true, prey: [prey], supports: [{ id: 'beam', x: 435, y: 460, suitable: true, maximumMass: 200 }] };
  let state = registerRitePreyV77(createRitesOfHuntV77('run', 'jungle-vey'), prey, context).state;
  for (const action of ['flay', 'carry', 'hang']) {
    const start = startHuntRiteV77(state, 'fallen', action, context, { supportId: 'beam' }); assert.equal(start.accepted, true, start.message); state = start.state;
    for (let i = 0; i < 100 && state.operation; i++) state = stepHuntRiteV77(state, .05, context).state;
  }
  return state;
}
test('the suspension clock is committed only with the real hang and survives old and new save formats', () => {
  const state = riteScene(); const corpse = state.corpses[0]; near(corpse.suspendedAtV270, state.elapsed);
  assert.deepEqual(normalizeRitesOfHuntV77(structuredClone(state), 'run', 'jungle-vey'), state);
  const legacy = structuredClone(state); delete legacy.corpses[0].suspendedAtV270;
  assert.ok(normalizeRitesOfHuntV77(legacy, 'run', 'jungle-vey'));
  for (const value of [-1, NaN, Infinity, state.elapsed + 1]) {
    const corrupted = structuredClone(state); corrupted.corpses[0].suspendedAtV270 = value;
    assert.equal(normalizeRitesOfHuntV77(corrupted, 'run', 'jungle-vey'), null);
  }
  assert.equal(state.honorDelta, 0); assert.equal(state.corpses.length, 1); assert.equal(state.completedEventIds.length, 2);
});
