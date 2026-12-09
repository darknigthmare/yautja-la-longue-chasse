// The build exposes this shared native QA setup; the original fixture is unchanged.
import { qaHuntVisibilityBaseV277 as base } from './hunt-feedback-v270.fixture';
import { describeSuspendedCorpseV270 } from '../../app/game/systems/huntRitualPresentationV270';
import { startHuntRiteV77 } from '../../app/game/systems/ritesOfHuntV77';

const { native, bank, mission, loadout, appearance } = base;
async function load(src) { const image = new Image(); image.src = src; await image.decode(); return image; }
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

const createCanvas = (width = 1280, height = 720) => {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  return { canvas, context: canvas.getContext('2d', { willReadFrequently: true }) };
};
function pixelDigest(data) {
  let value = 2166136261;
  for (const byte of data) value = Math.imul(value ^ byte, 16777619) >>> 0;
  return value.toString(16);
}
function changedPixels(first, second, width, rect) {
  let changed = 0;
  for (let y = rect.y; y < rect.y + rect.height; y++) for (let x = rect.x; x < rect.x + rect.width; x++) {
    const at = (y * width + x) * 4;
    if (first[at] !== second[at] || first[at + 1] !== second[at + 1] || first[at + 2] !== second[at + 2] || first[at + 3] !== second[at + 3]) changed++;
  }
  return changed;
}

function setup(options = {}) {
  const fixture = base.newGame(!!options.reducedMotion, !!options.reducedGore), game = fixture.game, player = game.player;
  Object.assign(player, { x: 1100, y: 624 - player.height, previousY: 624 - player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: options.facing ?? 1,
    health: player.maxHealth });
  Object.assign(game, { elapsed: 10.7, phase: 'tracking', cameraX: 550, cameraY: 0,
    screenShake: 0, particles: [], projectiles: [], goreParticles: [] });
  game.world.climbables = [{ id: 'qa-visibility-tree', x: 1018, y: 364, width: 90, height: 260,
    kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }];
  const enemy = native.makeEnemy('qa-visibility-body', 'colonial-marine', mission.id, 1120, game.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  game.enemies = [enemy]; native.damageEnemy(game, mission, enemy, 80, 'melee');
  const corpse = game.huntRites.corpses[0];
  const support = native.riteRuntimeOptionsV112(game).supports[0];
  if (!support || support.x !== 1140 || support.y !== 482) throw new Error('Controlled structural socket changed');
  // Hydrate one registered corpse at a valid native socket for an exact render
  // comparison. This is a fixed-state rendering test, not a played route.
  Object.assign(corpse, { flayed: true, supportId: support.id, hangingAt: { x: support.x, y: support.y },
    x: support.x, y: support.y + 82, suspendedAtV270: 10, hung: true });
  Object.assign(enemy, { x: corpse.x - enemy.width / 2, y: corpse.y - enemy.height, deathAnimation: 0 });
  game.huntRites.completedEventIds.push(`flay:${corpse.id}`, `hang:${corpse.id}`);
  if (options.headless) game.huntRites.completedEventIds.push(`harvest-skull:${corpse.id}`);
  if (options.operation) {
    // Field work faces the actual worksite, not the idle facing flag. Put the
    // hunter on its other side to exercise a genuinely left-facing gesture.
    if (options.facing === -1) player.x = 1144;
    if (options.operation === 'flay') {
      Object.assign(corpse, { flayed: false, supportId: null, hangingAt: null, y: 624, hung: false });
      enemy.y = 624 - enemy.height;
      game.huntRites.completedEventIds = [];
    }
    const admitted = startHuntRiteV77(game.huntRites, corpse.id, options.operation, native.riteContextV77(game));
    if (!admitted.accepted) throw new Error(admitted.message);
    game.huntRites = admitted.state; game.riteOperationDamageStart = game.damageTaken;
    // Sample the renderer's existing admitted operation clock at a known pose.
    // No completion or new receipt is synthesized by the visual comparison.
    game.huntRites.operation.elapsed = options.operation === 'flay' ? 1.1 : 3.0;
  }
  if (options.separated) player.x += 130;
  game.goreParticles = []; game.particles = []; game.projectiles = [];
  game.announcement = null;
  return { game, player, enemy, corpse, support };
}

function render(options = {}) {
  const { game, enemy, corpse, support } = setup(options), { canvas, context } = createCanvas();
  const paint = () => native.renderGame(context, game, mission, loadout, appearance, bank, 0, 1, !!options.reducedMotion);
  paint();
  const first = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const png = canvas.toDataURL();
  const pose = describeSuspendedCorpseV270({ corpse, width: enemy.width, height: enemy.height,
    elapsed: game.elapsed, reducedMotion: !!options.reducedMotion });
  const fieldwork = native.currentHuntFieldWorkV112(game);
  let visibility = null;
  if (!options.operation) {
    corpse.erased = true; paint();
    const absent = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const regions = { cable: { x: 584, y: 480, width: 16, height: 38 },
      body: { x: 574, y: 518, width: 35, height: 51 } };
    visibility = Object.fromEntries(Object.entries(regions).map(([name, rect]) => [name, changedPixels(first, absent, canvas.width, rect)]));
    corpse.erased = false;
  }
  return { png, pixelDigest: pixelDigest(first), options, pose, support: { id: support.id, x: support.x, y: support.y },
    body: { x: corpse.x, y: corpse.y, width: enemy.width, height: enemy.height }, visibility,
    operation: game.huntRites.operation && { action: game.huntRites.operation.action, elapsed: game.huntRites.operation.elapsed },
    fieldwork: fieldwork && { action: fieldwork.action, progress: fieldwork.progress, facing: fieldwork.facing },
    crop: { x: 440, y: 400, width: 300, height: 255 },
    bodyCount: game.huntRites.corpses.length, receiptCount: game.huntRites.completedEventIds.filter(id => id === `hang:${corpse.id}`).length };
}

function occlusionChecks() {
  const { game, corpse } = setup({ reducedMotion: true });
  const { canvas, context } = createCanvas();
  const paint = () => { context.clearRect(0, 0, canvas.width, canvas.height); native.drawHuntRiteCorpsesV77(context, game, bank, 'front');
    return context.getImageData(0, 0, canvas.width, canvas.height).data; };
  const unobstructed = paint();
  const first = { id: 'v277-solid', x: 1133, y: 535, width: 14, height: 16, collision: 'solid', routeId: 'ground', material: 'stone' };
  const second = { id: 'v277-cover', x: 1138, y: 528, width: 12, height: 24, routeId: 'ground', protection: 1, approach: 'either', destructible: true };
  game.world.platforms = [first]; game.world.covers = [second];
  const clipped = paint();
  let blockedAlpha = 0, removedVisiblePixels = 0, unchangedExterior = 0, changedExterior = 0;
  for (let y = 480; y < 570; y++) for (let x = 1120; x < 1162; x++) {
    const at = (y * canvas.width + x) * 4;
    const covered = [first, second].some(rect => x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height);
    if (covered) { if (clipped[at + 3]) blockedAlpha++; if (unobstructed[at + 3] && !clipped[at + 3]) removedVisiblePixels++; }
    else if (clipped.slice(at, at + 4).some((value, i) => value !== unobstructed[at + i])) changedExterior++;
    else unchangedExterior++;
  }
  const blockedPng = canvas.toDataURL();
  game.world.platforms = []; game.brokenPillarIds.add(second.id);
  const destroyed = paint();
  game.world.platforms = [{ ...first, collision: 'one-way' }];
  const oneWay = paint();
  game.world.platforms = [{ ...first, x: NaN }, { ...first, width: -1 }, { ...first, x: 20 }];
  const ignored = paint();
  return { png: blockedPng, blockedAlpha, removedVisiblePixels, changedExterior, unchangedExterior,
    restoredAfterDestruction: pixelDigest(destroyed) === pixelDigest(unobstructed),
    oneWayUnchanged: pixelDigest(oneWay) === pixelDigest(unobstructed),
    invalidAndRemoteIgnored: pixelDigest(ignored) === pixelDigest(unobstructed),
    supportUnchanged: { id: corpse.supportId, ...corpse.hangingAt }, overlap: { x: 1138, y: 535, width: 9, height: 16 } };
}

async function comparison({ before, after, crop, title }) {
  const [left, right] = await Promise.all([load(before), load(after)]);
  const a = createCanvas(), b = createCanvas();
  a.context.drawImage(left, 0, 0); b.context.drawImage(right, 0, 0);
  const beforePixels = a.context.getImageData(0, 0, 1280, 720).data;
  const afterPixels = b.context.getImageData(0, 0, 1280, 720).data;
  const sheet = createCanvas(1220, 590), context = sheet.context;
  context.fillStyle = '#09110f'; context.fillRect(0, 0, 1220, 590);
  context.fillStyle = '#e9eadb'; context.font = 'bold 20px system-ui'; context.fillText(title, 18, 30);
  context.font = '14px system-ui'; context.fillStyle = '#b7c5ba';
  context.fillText('V276 · avant', 18, 57); context.fillText('V277 · après', 628, 57);
  context.imageSmoothingEnabled = false;
  for (const [image, x] of [[left, 10], [right, 620]]) context.drawImage(image, crop.x, crop.y, crop.width, crop.height, x, 72, 600, 510);
  return { png: sheet.canvas.toDataURL(), changedPixels: changedPixels(beforePixels, afterPixels, 1280, { x: 0, y: 0, width: 1280, height: 720 }),
    cropChangedPixels: changedPixels(beforePixels, afterPixels, 1280, crop) };
}

window.huntVisibilityV277 = { render, occlusionChecks, comparison,
  assets: () => ({ missing: base.renderer.missingAssets, body: [bank.flayedHumanV270.naturalWidth, bank.flayedHumanV270.naturalHeight],
    tree: [bank.treeTrunk.naturalWidth, bank.treeTrunk.naturalHeight], decorCount: decorUrls.size }) };
