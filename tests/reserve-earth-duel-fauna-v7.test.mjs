import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const F = qa.load('app/game/earthDuelFaunaPresentationV7.ts');
const G = qa.load('app/game/earthDuelNetGestureV7.ts');
const A = qa.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const E = qa.load('app/game/systems/endgameV213.ts');
const H = qa.load('app/game/systems/earthFieldHunts.ts');
const { endgameCaptureArtV2: artFor } = qa.load('app/game/systems/endgameCaptureArtV2.ts');
const { RESERVE_ORIGINAL_FAUNA_ACTIONS_V7: species } = qa.load('app/game/systems/reserveOriginalFaunaActionsV7.ts');
const { defaultSave } = qa.load('app/game/save.ts');
const owner = '2026-12-10T00:00:00.000Z';
const context = { owner, clanLeader: true, reserveCeded: true, honor: 25_000,
  longMemory: false, successor: false, huntedOrigins: ['Terre', 'Nivalis-K', 'Serekh-9'], hasBiomask: true };
const state = (extra = {}) => ({ phase: 'duel', cue: null, opening: false, showTargetNet: true, ...extra });
const net = (event, progress, extra = {}) => ({ enabled: true, event, phase: event,
  token: 'capture:one:2', elapsedMs: G.EARTH_DUEL_NET_DURATION_V7[event] * progress, progress,
  active: true, suspended: false, reducedMotion: false, secured: false, ...extra });
const resolve = (id, value) => A.resolveReserveHuntArtPresentationV5({
  art: artFor(id), facing: -1, tick: 0, ...F.earthDuelFaunaPoseV7(value),
});
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} / ${b}`);
const neverDispatch = () => assert.fail('Presentation must never issue an action');
const presentation = { name: 'Chasseur source V7', appearance: defaultSave(owner).appearance,
  loadout: { armorId: 'hunter', weaponIds: ['wristblades', 'combistick'], gearIds: [] } };

test('only the six exact source URLs and registered V5 crops receive the Endgame common renderer', () => {
  assert.equal(species.length, 6);
  for (const entry of species) {
    const art = artFor(entry.id), layout = F.earthDuelFaunaLayoutV7(art);
    assert.equal(layout.id, entry.id);
    assert.equal(F.earthDuelFaunaLayoutV7({ ...art, src: '/game/other.png' }), null);
    assert.equal(F.earthDuelFaunaLayoutV7({ ...art, nativeFrame: { ...art.nativeFrame, rect: [0, 0, 100, 100] } }), null);
  }
  for (const id of ['cryostalker', 'mercenary', 'reef-stalker', 'unknown']) assert.equal(F.earthDuelFaunaLayoutV7(artFor(id)), null);
});

test('charge/danger hold anticipation; only a confirmed arming gesture shows contact then recovery', () => {
  for (const entry of species) {
    for (const cue of ['charge', 'danger']) {
      const pose = resolve(entry.id, state({ cue }));
      assert.equal(pose.frameIndex, 0); assert.match(pose.clipId, /:attack$/);
      assert.equal(resolve(entry.id, state({ cue, opening: true })).pose, 'idle');
    }
    for (const cue of ['guard', 'escape', null]) assert.equal(resolve(entry.id, state({ cue })).pose, 'idle');
    assert.equal(resolve(entry.id, state({ opening: true, net: net('arming', 0) })).frameIndex, 2);
    assert.equal(resolve(entry.id, state({ opening: true, net: net('arming', .374) })).frameIndex, 2);
    assert.equal(resolve(entry.id, state({ opening: true, net: net('arming', .375) })).frameIndex, 3);
    assert.equal(resolve(entry.id, state({ opening: true, net: net('arming', .9) })).frameIndex, 3);
  }
});

test('a nonfinal net impact begins at .72; the final throw reaches living restraint only when its mesh arrives', () => {
  for (const entry of species) {
    const before = resolve(entry.id, state({ net: net('throw', .7199) }));
    assert.equal(before.pose, 'idle');
    const impact = resolve(entry.id, state({ net: net('throw', .72) }));
    assert.equal(impact.pose, 'hurt'); assert.equal(impact.frameIndex, 4);
    const recovered = resolve(entry.id, state({ net: net('throw', .9) }));
    assert.equal(recovered.frameIndex, 5);
    const final = net('throw', .73, { secured: true });
    assert.equal(resolve(entry.id, state({ phase: 'decision', showTargetNet: false, net: final })).pose, 'idle');
    const held = resolve(entry.id, state({ phase: 'decision', showTargetNet: true, net: final }));
    assert.equal(held.pose, 'restrained');
    assert.doesNotMatch(held.clipId, /:fall$|:dead$/);
    assert.equal(held.frameIndex, 0);
    for (const phase of ['down', 'identified', 'secured', 'honored', 'escaped', 'defeated']) {
      const other = resolve(entry.id, state({ phase, net: net('throw', .9) }));
      assert.equal(other.pose, 'idle', `${phase}: capture cannot borrow a death drawing`);
    }
  }
});

test('pause holds the exact sampled pose and reduced motion never starts a target action from historical feedback', () => {
  for (const event of ['arming', 'throw']) {
    const running = state({ opening: true, net: net(event, .85) });
    const before = JSON.stringify(running);
    assert.deepEqual(F.earthDuelFaunaPoseV7(running), F.earthDuelFaunaPoseV7({ ...running,
      net: { ...running.net, suspended: true } }));
    assert.equal(F.earthDuelFaunaPoseV7({ ...running, reducedMotion: true }).pose, 'idle');
    assert.equal(F.earthDuelFaunaPoseV7({ ...running, net: { ...running.net, active: false } }).pose, 'idle');
    assert.equal(JSON.stringify(running), before);
  }
  assert.equal(F.earthDuelFaunaPoseV7(state({ phase: 'decision', reducedMotion: true })).pose, 'restrained');
});

test('every source and optional frame fits one stable uniform layout, with its real foot at420:150 and a covering net', () => {
  const samples = [{ pose: 'idle' }, ...[0, 5, 10, 15].map(tick => ({ pose: 'walk', tick })),
    ...[0, 4, 8, 12].map(attackAgeTicks => ({ pose: 'attack', attackAgeTicks })),
    ...[0, 3].map(impactAgeTicks => ({ pose: 'hurt', impactAgeTicks })),
    ...[0, 4, 8, 12, 16, 22].map(deathAgeTicks => ({ pose: 'dead', deathAgeTicks })),
    { pose: 'restrained' }, { pose: 'stasis' }];
  for (const entry of species) {
    const art = artFor(entry.id), layout = F.earthDuelFaunaLayoutV7(art, 232, 128);
    const bytes = JSON.stringify(layout);
    assert.ok(layout.fit > 0 && layout.fit <= 1);
    const netLeft = 420 + layout.net.centerX - layout.net.width / 2;
    const netRight = netLeft + layout.net.width;
    const netBottom = 150 + layout.net.bottom, netTop = netBottom - layout.net.height;
    assert.ok(netLeft >= 8 - 1e-6 && netRight <= 592 + 1e-6);
    assert.ok(netTop >= 8 - 1e-6 && netBottom <= 172 + 1e-6);
    for (const sample of samples) {
      const p = A.resolveReserveHuntArtPresentationV5({ art, facing: -1, tick: 0, ...sample });
      const g = A.reserveHuntArtGeometryV5(p, layout.actorWidth, layout.actorMaxHeight);
      near(g.width, layout.width, 'stable width'); near(g.height, layout.height, 'stable height');
      near(g.spriteWidth / g.frame.rect[2], g.spriteHeight / g.frame.rect[3], 'uniform source pixels');
      const pivot = p.pivot ?? [g.frame.rect[2] / 2, g.frame.rect[3]];
      const left = 420 + g.width / 2 - (g.left + g.spriteWidth), right = left + g.spriteWidth;
      const top = 150 - g.height + g.top, bottom = top + g.spriteHeight;
      near(420 + g.width / 2 - g.left - pivot[0] * g.scale, 420, 'flipped foot x');
      near(top + pivot[1] * g.scale, 150, 'foot y');
      assert.ok(left >= netLeft && right <= netRight && top >= netTop && bottom <= netBottom,
        `${entry.id} ${p.clipId}/${p.frameIndex}: exact crop must fit the constant capture envelope`);
    }
    assert.equal(JSON.stringify(layout), bytes);
  }
});

test('the real Endgame capture supplies confirmed feedback; no state or command is manufactured by projection', () => {
  const hunt = E.RESERVE_CAPTIVES_V213['dune-burrower'].hunt;
  const result = E.actEndgameV213(null, { type: 'capture-start', captive: 'dune-burrower', intakeRules: 'reserve-v2' }, context);
  assert.equal(result.ok, true, result.message);
  const initial = result.state;
  const counters = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
  const response = E.actEndgameV213(initial, { type: 'capture', action: counters[H.currentHuntCue(hunt, initial.capture.view).kind] }, context);
  assert.equal(response.ok, true, response.message);
  const confirmed = response.state, before = JSON.stringify([initial, confirmed]);
  const witness = value => G.earthDuelNetWitnessV7(hunt, value.capture.view, owner, value.captureIntakeV1.active);
  const flags = { suspended: false, reducedMotion: false };
  const store = G.createEarthDuelNetPresentationV7(witness(initial), flags);
  store.observe(witness(confirmed), flags);
  assert.equal(F.earthDuelFaunaPoseV7(state({ opening: true, net: store.getSnapshot() })).attackPhase, 'strike');
  for (let i = 0; i < 4; i++) store.advance(40);
  assert.equal(F.earthDuelFaunaPoseV7(state({ opening: true, net: store.getSnapshot() })).attackPhase, 'recovery');
  assert.equal(JSON.stringify([initial, confirmed]), before);
  const html = qa.render('app/game/EndgamePanelV213.tsx', { state: confirmed, ctx: context,
    disabled: false, onCommand: neverDispatch, playerPresentation: presentation });
  assert.match(html, /data-earth-duel-fauna-v7="dune-burrower"/);
  assert.match(html, /data-earth-duel-fauna-renderer="ReserveHuntActorArtV5"/);
  assert.match(html, /data-earth-duel-fauna-foot="420:150"/);
  assert.match(html, /data-reserve-art-window-v5=/);
  assert.doesNotMatch(html, /class="body"/);
});

test('SSR keeps source fallback identity, common crop/flip and a living decision; unrelated targets retain their existing renderer', () => {
  const render = (id, extra = {}) => qa.render('app/game/EarthDuelSceneV208.tsx', {
    target: id, phase: 'decision', opening: false, cue: null, actions: ['spare'],
    blocked: false, captureMethod: 'net', onAction: neverDispatch,
    targetArt: { ...artFor(id), width: 232, height: 128, groundY: 128 }, ...extra,
  });
  for (const entry of species) {
    const html = render(entry.id);
    assert.match(html, /data-earth-duel-fauna-pose="restrained"/);
    assert.match(html, /data-reserve-art-v5="restrained"/);
    assert.match(html, /data-reserve-art-fallback="living-native-still"/);
    assert.match(html, /data-reserve-art-flip="-1"/);
    assert.ok(html.includes(`data-earth-duel-native-target="${entry.sourceSprite}"`));
    assert.match(html, /data-earth-duel-net="true"/);
    assert.doesNotMatch(html, /class="body"|:fall|:dead/);
    assert.doesNotMatch(render(entry.id, { unarmedAtDecision: true }), /data-earth-duel-fauna-v7|data-earth-duel-net-gesture|data-earth-duel-net="true"/);
  }
  const legacy = render('cryostalker');
  assert.match(legacy, /<image class="body"/);
  assert.doesNotMatch(legacy, /data-earth-duel-fauna-v7|data-reserve-art-window-v5/);
});
