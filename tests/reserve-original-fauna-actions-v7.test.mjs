import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const actions = modules.load('app/game/systems/reserveOriginalFaunaActionsV7.ts');
const timeline = modules.load('app/game/systems/reserveOriginalFaunaActionTimelineV7.ts');
const presentation = modules.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const { endgameCaptureArtV2: artFor } = modules.load('app/game/systems/endgameCaptureArtV2.ts');
const { drawReserveHuntArtV5: draw } = modules.load('app/game/systems/reserveHuntArtCanvasV5.ts');
const manifest = JSON.parse(readFileSync('app/game/data/reserveOriginalFaunaActionsV7.json', 'utf8'));
const { resolveReserveHuntArtPresentationV5: resolve, reserveHuntArtGeometryV5: geometry,
  reserveHuntArtPresentationSourcesV5: sources, reserveHuntArtFallbackPresentationV5: fallback } = presentation;
const request = (entry, extra = {}) => ({ art: artFor(entry.id), pose: 'attack', facing: 1, tick: 100, ...extra });
const near = (a, b) => assert(Math.abs(a - b) < 1e-7, `${a} ≠ ${b}`);

test('six action atlases bind only to their exact source identity and registered crop', () => {
  assert.equal(manifest.entries.length, 6);
  assert.equal(actions.RESERVE_ORIGINAL_FAUNA_ACTIONS_V7.length, 6);
  for (const entry of manifest.entries) {
    const native = artFor(entry.id), extension = actions.reserveOriginalFaunaActionsV7(native.src, native.nativeFrame.rect);
    assert(extension?.actions, entry.id + ': measured action sheet is required');
    assert.equal(native.src, entry.sourceSprite);
    assert.deepEqual(native.nativeFrame.rect, entry.sourceRect);
    assert.equal(actions.reserveOriginalFaunaActionsV7(native.src, [0, 0, 20, 20]), undefined);
    assert.equal(actions.reserveOriginalFaunaActionsV7('/game/other-species.png', entry.sourceRect), undefined);
    const unknown = resolve({ ...request(entry, { attackAgeTicks: 8 }), art: {
      src: '/game/other-species.png', kind: 'image' }, definitionId: entry.reserveDefinitionId });
    assert.equal(unknown.art.src, '/game/other-species.png');
    const bytes = readFileSync('public' + entry.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256);
    assert.equal(bytes.readUInt32BE(16), entry.sourceWidth);
    assert.equal(bytes.readUInt32BE(20), entry.sourceHeight);
    const frames = [...entry.frames.attack, ...entry.frames.hurt, ...entry.frames.fall, ...entry.frames.dead];
    assert.equal(frames.length, 12);
    assert.equal(new Set(frames.map(frame => frame.rect.join(':'))).size, 12);
    for (const [index, frame] of frames.entries()) {
      const [x, y, width, height] = frame.rect, [px, py] = frame.pivot;
      const cellWidth = entry.sourceWidth / 4, cellHeight = Math.floor(entry.sourceHeight / 3);
      assert(x >= index % 4 * cellWidth && x + width <= (index % 4 + 1) * cellWidth, entry.id + '/' + index);
      assert(y >= Math.floor(index / 4) * cellHeight && y + height <= (Math.floor(index / 4) + 1) * cellHeight, entry.id + '/' + index);
      assert(px >= 0 && px <= width && py >= 0 && py <= height);
    }
  }
});

test('attacks use the witnessed phase and age, never the global animation tick or a loop', () => {
  for (const entry of manifest.entries) {
    const ages = [0, 3, 4, 7, 8, 11, 12, 1000];
    assert.deepEqual(ages.map(attackAgeTicks => resolve(request(entry, { attackAgeTicks })).frameIndex), [0, 0, 1, 1, 2, 2, 3, 3]);
    const base = request(entry, { attackPhase: 'windup', attackWindupTicks: 24 });
    assert.deepEqual([0, 11, 12, 23, 100].map(attackAgeTicks => resolve({ ...base, attackAgeTicks }).frameIndex), [0, 0, 1, 1, 1]);
    assert.equal(resolve({ ...base, attackAgeTicks: 2, attackPhase: 'strike' }).frameIndex, 2);
    assert.equal(resolve({ ...base, attackAgeTicks: 2, attackPhase: 'recovery' }).frameIndex, 3);
    const input = request(entry, { attackAgeTicks: 8 }), before = JSON.stringify(input);
    assert.deepEqual(resolve({ ...input, tick: 1 }), resolve({ ...input, tick: 90_000 }));
    assert.equal(JSON.stringify(input), before);
  }
});

test('impacts show recoil then recovery and do not replay from the global tick', () => {
  for (const entry of manifest.entries) {
    const samples = [0, 2, 3, 5, 600].map(impactAgeTicks => resolve(request(entry, { pose: 'hurt', impactAgeTicks })));
    assert.deepEqual(samples.map(result => result.frameIndex), [4, 4, 5, 5, 5]);
    assert(samples.every(result => result.clipId.endsWith(':hurt') && result.pose === 'hurt'));
    assert.equal(resolve(request(entry, { pose: 'hurt' })).animated, false);
  }
});

test('a witnessed lethal transition falls once then holds the corpse; loading a corpse never replays death', () => {
  for (const entry of manifest.entries) {
    const ages = [0, 3, 4, 7, 8, 11, 12, 15, 16, 21, 22, 10000];
    const samples = ages.map(deathAgeTicks => resolve(request(entry, { pose: 'dead', deathAgeTicks })));
    assert.deepEqual(samples.map(result => result.frameIndex), [6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11]);
    assert(samples.slice(0, 8).every(result => result.pose === 'dead' && result.clipId.endsWith(':fall')));
    assert.equal(samples.at(-1).animated, false);
    for (const deathAgeTicks of [undefined, NaN, Infinity, -1]) {
      const corpse = resolve(request(entry, { pose: 'dead', deathAgeTicks }));
      assert.equal(corpse.frameIndex, 11);
      assert.equal(corpse.animated, false);
    }
    assert.deepEqual(resolve(request(entry, { pose: 'dead', deathAgeTicks: 8 })), resolve(request(entry, { pose: 'dead', deathAgeTicks: 8 })),
      'Paused input has no independent presentation clock.');
  }
});

test('captivity and reduced motion never turn a living body into a corpse', () => {
  for (const entry of manifest.entries) {
    for (const pose of ['idle', 'walk', 'restrained', 'stasis']) {
      const selected = resolve(request(entry, { pose, deathAgeTicks: 0, impactAgeTicks: 0, attackAgeTicks: 8 }));
      assert.notEqual(selected.art.src, entry.src);
      assert.equal(selected.pose, pose);
      assert(!selected.clipId.endsWith(':fall') && !selected.clipId.endsWith(':dead'));
      if (pose === 'restrained' || pose === 'stasis') assert.match(fallback(request(entry, { pose })).fallback, /^living-native-/);
    }
    assert.equal(resolve(request(entry, { pose: 'dead', deathAgeTicks: 0, reducedMotion: true })).frameIndex, 11);
    assert.equal(resolve(request(entry, { pose: 'hurt', impactAgeTicks: 0, reducedMotion: true })).frameIndex, 5);
    assert.equal(resolve(request(entry, { attackPhase: 'windup', attackAgeTicks: 20, reducedMotion: true })).frameIndex, 0);
    assert.equal(resolve(request(entry, { attackPhase: 'strike', attackAgeTicks: 20, reducedMotion: true })).frameIndex, 2);
  }
});

test('all action cells retain a uniform source scale, stable actor footprint and measured foot anchor', () => {
  for (const entry of manifest.entries) for (const width of [64, 145, 190]) {
    const base = geometry(resolve(request(entry, { pose: 'idle' })), width, 160);
    for (const input of [{ attackAgeTicks: 0 }, { attackAgeTicks: 4 }, { attackAgeTicks: 8 }, { attackAgeTicks: 12 },
      { pose: 'hurt', impactAgeTicks: 0 }, { pose: 'hurt', impactAgeTicks: 3 },
      ...[0, 4, 8, 12, 16, 22].map(deathAgeTicks => ({ pose: 'dead', deathAgeTicks }))]) {
      const selected = resolve(request(entry, input)), box = geometry(selected, width, 160);
      near(box.width, base.width); near(box.height, base.height);
      near(box.left + selected.pivot[0] * box.scale, box.width / 2);
      near(box.top + selected.pivot[1] * box.scale, box.height);
      const frame = selected.art.nativeFrame.rect;
      near(box.spriteWidth / frame[2], box.spriteHeight / frame[3]);
      assert.equal(resolve(request(entry, { ...input, facing: -1 })).flipX, -1);
    }
  }
});

test('a delayed optional action atlas keeps only the exact original body and source pivot', () => {
  const context = { globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, drawImage() {} };
  for (const entry of manifest.entries) {
    const native = artFor(entry.id), bank = { [native.src]: { complete: true, naturalWidth: 1536, naturalHeight: 1024 } };
    const expected = fallback(request(entry));
    for (const input of [{ attackAgeTicks: 8 }, { pose: 'hurt', impactAgeTicks: 0 }, { pose: 'dead', deathAgeTicks: 0 }]) {
      const rendered = draw(context, request(entry, input), bank, { x: 0, y: 0, width: 145, height: 100 });
      assert.equal(rendered.src, native.src);
      assert.equal(rendered.animated, false);
      near(rendered.destination[1] + expected.pivot[1] * rendered.scale, 0);
    }
    assert(sources(request(entry)).includes(entry.src));
    assert(sources(request(entry)).every(src => src === entry.sourceSprite || src.includes('/' + entry.id + '-')),
      'Preload stays limited to this identity.');
  }
});

const sample = (tick, prey, runId = 'real-run') => ({ tick, prey, runId });
const actor = (extra = {}) => ({ id: 'one', hp: 100, stun: 0, status: 'active', ...extra });
const observe = timeline.observeReserveOriginalFaunaActionsV7, ages = timeline.reserveOriginalFaunaActionAgesV7;

test('the presentation observer sees health/stun events and lethal transitions without mutating game snapshots', () => {
  const initial = sample(10, [actor()]), unchanged = JSON.stringify(initial);
  const before = observe(null, initial), hit = observe(before, sample(11, [actor({ hp: 70 })]));
  assert.equal(JSON.stringify(initial), unchanged);
  assert.equal(ages(before, 'one').impactAgeTicks, undefined);
  assert.equal(ages(hit, 'one').impactAgeTicks, 0);
  const held = observe(hit, sample(14, [actor({ hp: 70 })]));
  assert.equal(ages(held, 'one').impactAgeTicks, 3);
  const stunned = observe(held, sample(15, [actor({ hp: 70, stun: 30 })]));
  assert.equal(ages(stunned, 'one').impactAgeTicks, 0);
  const dead = observe(stunned, sample(16, [actor({ hp: 0, status: 'dead' })]));
  assert.equal(ages(dead, 'one').deathAgeTicks, 0);
  assert.equal(ages(observe(dead, sample(26, [actor({ hp: 0, status: 'dead' })])), 'one').deathAgeTicks, 10);
  assert(Object.isFrozen(dead) && Object.isFrozen(dead.actors) && Object.isFrozen(dead.actors.one));
});

test('paused/reloaded/rewound timelines cannot invent a fresh death or replay an old corpse', () => {
  const deadInput = sample(800, [actor({ hp: 0, status: 'dead' })]);
  const loaded = observe(null, deadInput);
  assert.equal(ages(loaded, 'one').deathAgeTicks, undefined);
  assert.equal(observe(loaded, deadInput), loaded);
  const death = observe(observe(null, sample(10, [actor()])), sample(11, [actor({ hp: 0, status: 'dead' })]));
  assert.equal(observe(death, sample(11, [actor({ hp: 0, status: 'dead' })])), death);
  assert.equal(ages(observe(death, sample(9, [actor({ hp: 0, status: 'dead' })])), 'one').deathAgeTicks, undefined);
  assert.equal(ages(observe(death, sample(12, [actor({ hp: 0, status: 'dead' })], 'other-run')), 'one').deathAgeTicks, undefined);
  assert.deepEqual(observe(death, sample(12, [])).actors, {}, 'Removed actors cannot leave an unbounded event history.');
});


const project = timeline.reserveOriginalFaunaFieldActionV7;
const attack = { kind: 'charge', startedTick: 10, resolveTick: 34, finishTick: 48 };
const tacticalSample = (tick, prey = actor(), extra = {}) => ({ ...sample(tick, [prey]),
  hybrid: { tactics: { prey: { one: { attack, intent: 'windup', phaseUntil: 0 } }, feedback: [] }, ...extra } });

test('real tactical windup, strike and feedback recovery remain distinct without inventing contact', () => {
  assert.equal(project(tacticalSample(10), null, 'one').attackPhase, 'windup');
  assert.equal(project(tacticalSample(33), null, 'one').attackAgeTicks, 23);
  assert.equal(project(tacticalSample(33), null, 'one').attackWindupTicks, 24);
  assert.equal(project(tacticalSample(34), null, 'one').attackPhase, 'strike');
  const recovering = tick => tacticalSample(tick, actor(), { tactics: { prey: { one: { attack: null, intent: 'recover', phaseUntil: 90 } },
    feedback: [{ preyId: 'one', tick: 48, kind: 'charge', hitPlayer: false }] } });
  assert.equal(project(recovering(48), null, 'one').attackPhase, 'strike');
  assert.equal(project(recovering(51), null, 'one').attackPhase, 'strike');
  assert.equal(project(recovering(52), null, 'one').attackPhase, 'recovery');
  assert.equal(project(recovering(90), null, 'one'), null);
  assert.equal(project(tacticalSample(9), null, 'one'), null, 'Future attack events cannot be shown early.');
  assert.equal(project(tacticalSample(11), null, 'missing'), null);
});

test('Field projection prioritizes a living impact, then captivity or witnessed death, with exact event ages', () => {
  const prior = observe(null, tacticalSample(12));
  const hit = tacticalSample(13, actor({ hp: 80 })), observed = observe(prior, hit);
  assert.deepEqual(project(hit, observed, 'one'), { pose: 'hurt', impactAgeTicks: 0 });
  const later = tacticalSample(16, actor({ hp: 80 }));
  assert.deepEqual(project(later, observe(observed, later), 'one'), { pose: 'hurt', impactAgeTicks: 3 });
  const recovered = tacticalSample(19, actor({ hp: 80 }));
  assert.equal(project(recovered, observe(observed, recovered), 'one').pose, 'attack');
  assert.equal(project(tacticalSample(13, actor({ status: 'stunned' })), observed, 'one').pose, 'restrained');
  assert.equal(project(tacticalSample(13, actor({ status: 'captured' })), observed, 'one').pose, 'stasis');
  const dead = tacticalSample(14, actor({ hp: 0, status: 'dead' })), death = observe(observed, dead);
  assert.deepEqual(project(dead, death, 'one'), { pose: 'dead', deathAgeTicks: 0 });
  assert.equal(project(dead, observe(null, dead), 'one').deathAgeTicks, undefined);
  assert.equal(project(dead, { ...death, runId: 'different-run' }, 'one').deathAgeTicks, undefined);
  const lastAttack = { tick: 12, targetId: 'one', kind: 'lethal' };
  assert.deepEqual(project(tacticalSample(15, actor(), { lastAttack }), null, 'one'), { pose: 'hurt', impactAgeTicks: 3 });
  assert.equal(project(tacticalSample(15, actor(), { lastAttack: { ...lastAttack, targetId: null } }), null, 'one').pose, 'attack');
});

test('legacy attacks require an observed full attack cooldown; loading, knockback and tactical cooldowns cannot fabricate them', () => {
  for (const cooldown of [40, 65]) {
    const before = observe(null, sample(10, [actor({ cooldown: 0 })]));
    const field = sample(11, [actor({ cooldown })]), observed = observe(before, field);
    assert.equal(project(field, observed, 'one').attackPhase, 'strike');
    const later = sample(15, [actor({ cooldown: cooldown - 4 })]);
    assert.equal(project(later, observe(observed, later), 'one').attackPhase, 'recovery');
    assert.equal(project(field, observe(null, field), 'one'), null);
  }
  const before = observe(null, sample(10, [actor({ cooldown: 0 })]));
  const knockback = sample(11, [actor({ cooldown: 20 })]);
  assert.equal(project(knockback, observe(before, knockback), 'one'), null);
  const tactical = tacticalSample(11, actor({ cooldown: 65 }));
  assert.equal(observe(before, tactical).actors.one.legacyAttackTick, undefined);
});
