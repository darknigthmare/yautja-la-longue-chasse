import { load, canvas2d, compare, contactSheet } from './hunt-carry-image-comparison-v278.mjs';
// This export is appended only in the QA bundle. The V270 fixture is unchanged.
import { qaHuntCarryBaseV278 as base } from './hunt-feedback-v270.fixture';
import { startHuntRiteV77 } from '../../app/game/systems/ritesOfHuntV77';
import { describeSuspendedCorpseV270 } from '../../app/game/systems/huntRitualPresentationV270';
import { selectUserHunterVariant, userHunterVariantParts } from '../../app/game/userHunterVariants';
import { enemyTrophyGameplayForEnemyId } from '../../app/game/enemyTrophyGameplayV18';
import { setSessionVisionMode } from '../../app/game/visionMaterials';
import { getHuntFacePerformance } from '../../app/game/huntFacePerformance';
import { sampleYautjaCloakV267, selectedYautjaCloakProfile } from '../../app/game/biomaskStealthEffectsV267';
import { canopyBackHandGripV112 } from '../../app/game/systems/canopyGripPresentationV112';

const { native, bank, mission, loadout, appearance } = base;
await Promise.all([
  ['treeTrunk', '/game/props/v4/tree-trunk.png'],
  ['background', '/game/backgrounds/jungle-multiscreen-v6.png'],
  ['platformStone', '/game/props/v4/ruin-platform.png'],
  ['foregroundFerns', '/game/props/v4/foreground-ferns.png'],
].map(async ([name, url]) => { bank[name] = await load(url); }));
const decorUrls = new Set(['world-back', 'actor-occluder'].flatMap(pass => native.cullEnvironmentDecorPlacements(
  native.environmentDecorPlacementsForMission(mission.id, pass), { left: 550, right: 1830, overscan: 220 },
).map(placement => placement.asset.runtimeUrl)));
await Promise.all([...decorUrls].map(async url => { bank.environmentProps[url] = await load(url); }));
const trophyArt = enemyTrophyGameplayForEnemyId('colonial-marine');
if (trophyArt?.available) bank.enemyTrophies[trophyArt.id] = await load(trophyArt.runtimeUrl);

const selectedCache = new Map();
async function selectedHunter(variantId) {
  if (!variantId) return { appearance, bank, missing: base.renderer.missingAssets };
  if (!selectedCache.has(variantId)) {
    const selected = selectUserHunterVariant(appearance, variantId);
    const parts = userHunterVariantParts(selected);
    if (!selected.userVariant || !parts.length) throw new Error('Named modular variant is unavailable');
    selected.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
    const renderer = await native.createModularHunterCanvasRenderer({ appearance: selected, loadout });
    const selectedBank = { ...bank, ...renderer.qaBank };
    for (const key of ['background', 'treeTrunk', 'foregroundFerns', 'platformStone', 'environmentProps',
      'enemyV7', 'flayedHumanV270', 'humanSkullV270', 'campaignTrophies', 'enemyTrophies']) selectedBank[key] = bank[key];
    selectedCache.set(variantId, { appearance: selected, bank: selectedBank, missing: renderer.missingAssets,
      parts: parts.map(part => ({ id: part.id, slot: part.slot })) });
  }
  return selectedCache.get(variantId);
}
function digest(data) {
  let value = 2166136261;
  for (const byte of data) value = Math.imul(value ^ byte, 16777619) >>> 0;
  return value.toString(16);
}
const plain = value => JSON.parse(JSON.stringify(value));
const point = value => ({ x: value.x, y: value.y });

async function setup(options) {
  const selected = await selectedHunter(options.variantId);
  const fixture = base.newGame(!!options.reducedMotion, !!options.reducedGore, selected.appearance);
  const game = fixture.game, player = game.player;
  Object.assign(player, { x: 1100, y: 624 - player.height, previousY: 624 - player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: 1,
    health: player.maxHealth });
  Object.assign(game, { elapsed: 1, phase: 'tracking', cameraX: 550, cameraY: 0,
    screenShake: 0, particles: [], projectiles: [], goreParticles: [] });
  game.world.climbables = [{ id: 'qa-carry-visibility-tree', x: 1018, y: 364, width: 90, height: 260,
    kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }];
  const enemy = native.makeEnemy('qa-carry-visibility-body', 'colonial-marine', mission.id,
    1120, game.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  game.enemies = [enemy]; native.damageEnemy(game, mission, enemy, 80, 'melee');
  const support = native.riteRuntimeOptionsV112(game).supports[0];
  if (!support || support.x !== 1140 || support.y !== 482) throw new Error('Native support socket changed');
  const motion = [];
  let cloakRelease = null;
  const samplePosition = () => ({ player: { x: player.x, y: player.y, facing: player.facing, vx: player.velocityX },
    body: { x: enemy.x, y: enemy.y }, elapsed: game.elapsed });
  const step = () => { const before = samplePosition(); fixture.tick(); motion.push({ before, after: samplePosition() }); };
  if (options.kind === 'suspended') {
    // Controlled render state, matching V277's acknowledged setup: one native
    // defeated actor is hydrated at a valid socket. No played hang is claimed.
    const corpse = game.huntRites.corpses[0];
    Object.assign(corpse, { flayed: true, supportId: support.id, hangingAt: point(support),
      x: support.x, y: support.y + 82, suspendedAtV270: 10, hung: true });
    Object.assign(enemy, { x: corpse.x - enemy.width / 2, y: corpse.y - enemy.height, deathAnimation: 0 });
    game.huntRites.completedEventIds.push(`flay:${corpse.id}`, `hang:${corpse.id}`);
    game.elapsed = 10.7; player.facing = options.facing;
  } else {
    const start = action => {
      const admitted = startHuntRiteV77(game.huntRites, enemy.id, action, native.riteContextV77(game));
      if (!admitted.accepted) throw new Error(action + ': ' + admitted.message);
      game.huntRites = admitted.state; game.riteOperationDamageStart = game.damageTaken;
    };
    start('flay');
    for (let n = 0; n < 180 && game.huntRites.operation; n++) {
      game.elapsed += .05; native.updateHuntRitesV77(game, .05);
    }
    if (game.huntRites.operation) throw new Error('Native flaying did not finish in its budget');
    start('carry'); native.syncCarcassTransportV112(game);
    const direction = options.turn ? 'right' : options.facing === -1 ? 'left' : 'right';
    fixture.input.keyboardHeld.add(direction);
    for (let n = 0; n < (options.turn ? 7 : 8); n++) step();
    fixture.input.keyboardHeld.delete(direction);
    if (options.turn) { fixture.input.keyboardHeld.add('left'); step(); fixture.input.keyboardHeld.delete('left'); }
    else for (let n = 0; n < 12; n++) step();
    if (game.huntRites.carryingCorpseId !== enemy.id) throw new Error('Native carry was released during the controlled walk');
    if (options.cloak) {
      fixture.input.pressed.add('cloak'); step();
      if (!player.cloaked) throw new Error('Native camouflage input was not accepted');
      cloakRelease = { carrying: game.huntRites.carryingCorpseId,
        carry: native.currentHuntCarcassCarryV278?.(game) ?? null,
        bodyId: game.huntRites.corpses[0].id, bodyCount: game.huntRites.corpses.length };
      if (cloakRelease.carrying || cloakRelease.carry || cloakRelease.bodyCount !== 1)
        throw new Error('The native camouflage action must release the load before its transition');
      // Reacquire through the existing admission after the activating input has
      // been consumed. This covers the actual allowed carry/cloak combination,
      // without changing the gameplay guard to fit a visual fixture.
      start('carry'); native.syncCarcassTransportV112(game);
      for (let n = 0; n < 7; n++) step();
      if (game.huntRites.carryingCorpseId !== enemy.id)
        throw new Error('Native reacquisition during camouflage was not retained');
    }
  }
  player.maskOn = !!options.vision;
  setSessionVisionMode(game, options.vision ?? 'normal');
  game.cameraX = 550; game.cameraY = 0; game.screenShake = 0;
  game.goreParticles = []; game.particles = []; game.projectiles = []; game.announcement = null;
  return { fixture, selected, game, player, enemy, corpse: game.huntRites.corpses[0], support, motion, cloakRelease };
}

async function render(options) {
  const { fixture, selected, game, player, enemy, corpse, support, motion, cloakRelease } = await setup(options);
  const { canvas, context } = canvas2d();
  const paint = () => native.renderGame(context, game, mission, loadout, selected.appearance,
    selected.bank, 0, 1, !!options.reducedMotion);
  const physical = () => ({ player: { x: player.x, y: player.y, facing: player.facing, vx: player.velocityX },
    body: { id: corpse.id, x: corpse.x, y: corpse.y, width: enemy.width, height: enemy.height,
      supportId: corpse.supportId, hangingAt: corpse.hangingAt, erased: corpse.erased, flayed: corpse.flayed },
    drops: plain(game.regularTrophyDrops), receipts: plain(game.huntRites.completedEventIds),
    carrying: game.huntRites.carryingCorpseId, elapsed: game.elapsed });
  const before = physical();
  paint();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const png = canvas.toDataURL();
  const frame = native.solvePlayerRigFrame(game, player, undefined, undefined, selected.appearance);
  const carry = native.currentHuntCarcassCarryV278?.(game) ?? null;
  const cable = carry && native.qaCarryCableV278 ? native.qaCarryCableV278(carry, frame) : null;
  const cues = game.regularTrophyDrops.map(drop => {
    const pickup = native.trophyHarvestPoint(enemy);
    const nearby = native.trophyHarvestInReach(player, pickup, game.world.platforms);
    context.save(); context.font = '800 11px system-ui, sans-serif';
    const labelWidth = nearby ? Math.min(240, context.measureText(`${drop.name.toUpperCase()} [E]`).width) : 0;
    context.restore();
    return { dropId: drop.id, nearby, labelWidth,
      layout: native.currentHuntTrophyCueV278?.(game, drop, enemy, labelWidth, game.cameraX) ?? null };
  });
  const face = getHuntFacePerformance(game);
  const cloak = sampleYautjaCloakV267({ profile: selectedYautjaCloakProfile(selected.appearance),
    cloaked: player.cloaked, now: game.elapsed, changedAt: face.cloakAt, fromAmount: face.cloakFrom,
    rupture: face.cloakRupture, reduceMotion: !!options.reducedMotion });
  // A paused native tick is exercised after capturing the image; no presentation
  // clock or camera value is advanced by the fixture during the comparison.
  game.paused = true; fixture.tick(3); paint();
  const repeatedPixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const after = physical();
  game.paused = false;
  return { png, options, pixelDigest: digest(pixels), pausedPixelDigest: digest(repeatedPixels),
    physical: before, pausedPhysical: after, motion, bodyCount: game.huntRites.corpses.length,
    support: { id: support.id, ...point(support) },
    pose: describeSuspendedCorpseV270({ corpse, width: enemy.width, height: enemy.height,
      elapsed: game.elapsed, reducedMotion: !!options.reducedMotion }),
    frame: { pose: frame.pose, facing: frame.facing, frontGrip: frame.anchors.handGrip,
      backGrip: canopyBackHandGripV112(frame),
      retainedBones: Object.fromEntries(['root', 'pelvis', 'torso', 'head', 'legFrontUpper', 'legFrontLower',
        'legBackUpper', 'legBackLower', 'footFront', 'footBack'].map(name => [name, frame.bones[name]])) },
    carry, cable, cues, cloakAmount: cloak.cloakAmount, cloakRelease,
    crop: { x: 410, y: 375, width: 400, height: 275 },
    loadedVariant: selected.parts ?? null, missing: selected.missing,
    pickup: game.regularTrophyDrops.map(drop => ({ id: drop.id,
      point: native.trophyHarvestPoint(enemy),
      inReach: native.trophyHarvestInReach(player, native.trophyHarvestPoint(enemy), game.world.platforms) })),
  };
}

window.huntCarryVisibilityV278 = { render, compare, contactSheet,
  assets: () => ({ missing: base.renderer.missingAssets,
    body: [bank.flayedHumanV270.naturalWidth, bank.flayedHumanV270.naturalHeight],
    trophy: trophyArt ? { id: trophyArt.id, url: trophyArt.runtimeUrl, available: trophyArt.available,
      loaded: !!bank.enemyTrophies[trophyArt.id] } : null, decorCount: decorUrls.size }) };
