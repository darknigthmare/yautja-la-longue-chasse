// qaHuntSourceContinuityV283 and qaBank exist only in the in-memory QA bundle.
import { qaHuntSourceContinuityV283 as native } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';
import { enemyV7ForId } from '../../app/game/enemyRosterV7';
import { startHuntRiteV77, riteOperationSecondsV77 } from '../../app/game/systems/ritesOfHuntV77';
import { anatomyPartV112, anatomyPartsV112 } from '../../app/game/systems/anatomyHarvestV112';
import { selectHuntTrophyVictoryV282 } from '../../app/game/systems/huntTrophyVictoryV282';
import { resolveHuntFieldWorkPoseV282 } from '../../app/game/systems/huntFieldworkPresentationV282';
import { huntCorpseSourceRegistrationV282 } from '../../app/game/systems/huntCorpseSourceMasksV282';
import { huntSuspensionCableV271 } from '../../app/game/systems/huntSuspensionPresentationV271';
import { HUNT_FIELD_TOOL_LENGTH_V112 } from '../../app/game/systems/huntFieldPresentationV112';
import { transformPoint } from '../../app/game/hunterRig';
import { CANOPY_BACK_HAND_GRIP_V112 } from '../../app/game/systems/canopyGripPresentationV112';

const requireThat = (condition, message) => { if (!condition) throw new Error(message); };
const plain = value => value == null ? null : JSON.parse(JSON.stringify(value));
const point = matrix => ({ x: matrix.e, y: matrix.f });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const save = defaultSave('2026-12-11T12:00:00.000Z');
save.inventory.fieldToolIds = ['flaying-tool'];
const appearance = { ...save.appearance, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null };
const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
const mission = MISSION_BY_ID['jungle-vey'];
const renderer = await native.createModularHunterCanvasRenderer({ appearance, loadout });
const bank = renderer.qaBank;
const speciesIds = ['colonial-marine', 'weyland-synth', 'xeno-drone', 'bad-blood-duelist', 'hell-hound-stalker'];
await Promise.all([
  ['flayedHumanV270', '/game/rituals/v270/flayed-human.png'],
  ['humanSkullV270', '/game/rituals/v270/human-skull.png'],
  ['spine', '/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp'],
  ...speciesIds.map(species => [species, enemyV7ForId(species).sheetPath]),
].map(async ([name, path]) => {
  const image = new Image(); image.src = path; await image.decode();
  if (name === 'spine') bank.hunterTrophies['trophy-spine'] = image;
  else if (speciesIds.includes(name)) bank.enemyV7[name] = image;
  else bank[name] = image;
}));
const verifiedSourceImages = Object.fromEntries(speciesIds.map(species => [species, bank.enemyV7[species]]));

const canvas = document.createElement('canvas'); canvas.id = 'source-continuity-v283';
canvas.style.width = 'min(100%, 1200px)'; canvas.style.height = 'auto';
document.getElementById('root').append(canvas);
const context = canvas.getContext('2d', { willReadFrequently: true });
const scenarios = [
  { id: 'marine-head', species: 'colonial-marine', action: 'harvest-head', method: 'quick', victory: 'raise', title: 'MARINE · TÊTE BRUTE' },
  { id: 'marine-forearm', species: 'colonial-marine', action: 'harvest-limb', method: 'careful', victory: 'present', title: 'MARINE · AVANT-BRAS' },
  { id: 'synth-head-after-flay', species: 'weyland-synth', action: 'harvest-head', method: 'careful', before: ['flay'], victory: 'present', title: 'SYNTHÉTIQUE · TÊTE APRÈS PRÉPARATION' },
  { id: 'synth-hand', species: 'weyland-synth', action: 'harvest-hand', method: 'quick', victory: 'inspect', title: 'SYNTHÉTIQUE · MAIN BRUTE' },
  { id: 'drone-head', species: 'xeno-drone', action: 'harvest-head', method: 'quick', victory: 'raise', title: 'DRONE · TÊTE BRUTE' },
  { id: 'drone-bone', species: 'xeno-drone', action: 'harvest-bone', method: 'careful', victory: 'inspect', title: 'DRONE · SEGMENT CAUDAL' },
  { id: 'badblood-head', species: 'bad-blood-duelist', action: 'harvest-head', method: 'careful', victory: 'present', title: 'BAD BLOOD · TÊTE BRUTE' },
  { id: 'badblood-hand', species: 'bad-blood-duelist', action: 'harvest-hand', method: 'quick', victory: 'inspect', title: 'BAD BLOOD · MAIN BRUTE' },
];
const suspensionScenarios = [
  { id: 'marine-raw-hang', species: 'colonial-marine', title: 'MARINE · CORPS BRUT' },
  { id: 'marine-flayed-hang', species: 'colonial-marine', before: ['flay'], title: 'MARINE · CORPS ÉCORCHÉ' },
  { id: 'synth-raw-hang', species: 'weyland-synth', title: 'SYNTHÉTIQUE · CORPS BRUT' },
  { id: 'hellhound-raw-hang', species: 'hell-hound-stalker', title: 'HELL-HOUND · CORPS BRUT' },
];
const sheetPlans = [
  { file: '01-marine-cut-held-victory.png', kind: 'harvest', page: 0 },
  { file: '02-synthetic-cut-held-victory.png', kind: 'harvest', page: 1 },
  { file: '03-drone-cut-held-victory.png', kind: 'harvest', page: 2 },
  { file: '04-badblood-cut-held-victory.png', kind: 'harvest', page: 3 },
  { file: '05-marine-raw-flayed-suspension.png', kind: 'suspension', page: 0 },
  { file: '06-synthetic-hellhound-suspension.png', kind: 'suspension', page: 1 },
  { file: '07-reduced-motion-native.png', kind: 'reduced-motion' },
  { file: '08-pause-native-loop-stability.png', kind: 'pause' },
  { file: '09-missing-rejected-source-fallback.png', kind: 'source-fallback' },
];
const geometry = game => JSON.stringify({ floorY: game.world.floorY, platforms: game.world.platforms,
  covers: game.world.covers, hazards: game.world.hazards, climbables: game.world.climbables });
const ledger = game => JSON.stringify({ elapsed: game.elapsed, rites: game.huntRites, victory: game.fieldTrophyVictoryV282 });
function prepare(scenario) {
  const bodyId = 'qa-v283-' + scenario.id;
  const partId = scenario.action ? anatomyPartV112(scenario.species, scenario.action)?.partId : null;
  requireThat(!scenario.action || partId, 'The requested action must exist in the production anatomy catalogue');
  let game, seed;
  // Select an encounter whose real receipt admits the desired occasional
  // victory. Never assign a victory, operation progress or inventory item.
  for (seed = 0; seed < 160; seed++) {
    game = native.makeGameState(mission, loadout, save.inventory, 'hunter', appearance, false, false, seed, save.exploration);
    if (!scenario.victory || selectHuntTrophyVictoryV282(`${game.huntRites.runId}:${bodyId}:${partId}`) === scenario.victory) break;
  }
  requireThat(seed < 160, 'The real receipt selector must expose the requested variant');
  const authoredGeometry = geometry(game), player = game.player;
  const support = native.carcassSupportsForWorldV112(game.world).find(entry => entry.id === 'carcass-socket:j-tree-center');
  requireThat(support, 'The authored central jungle trunk must provide its real socket');
  const floor = game.world.floorY;
  Object.assign(player, { x: support.x - 45 - player.width / 2, y: floor - player.height,
    previousY: floor - player.height, grounded: true, climbing: false, velocityX: 0, velocityY: 0,
    facing: scenario.facing ?? 1, health: player.maxHealth, maskOn: false });
  const enemy = native.makeEnemy(bodyId, scenario.species, mission.id, support.x - 15, game.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: player.x + player.width / 2 + player.facing * 30 - enemy.width / 2,
    y: floor - enemy.height, health: 80, maxHealth: 80, scanned: true });
  // Only donor placement and the local encounter are controlled. Roster sizes,
  // native platforms, gates, load limits and existing trunk geometry stay intact.
  game.enemies = [enemy]; game.elapsed = 1; game.phase = 'tracking';
  game.insertion.patrolIds = []; game.insertion.alertedIds = []; game.insertion.companions = [];
  game.reducedMotionV270 = !!scenario.reducedMotion;
  native.damageEnemy(game, mission, enemy, 80, 'melee');
  const history = [], events = [];
  const f = { scenario, game, player, enemy, seed, partId, support, history, events, authoredGeometry,
    tick(delta = 1 / 60) {
      requireThat(!game.paused, 'The fixture never advances a paused clock outside stepGame');
      const soundCount = game.soundEvents.length, noiseCount = game.noiseEvents.length;
      game.elapsed += delta; native.updateHuntRitesV77(game, delta);
      for (const sound of game.soundEvents.slice(soundCount)) if (sound === 'yautja-roar') events.push({ kind: 'roar', at: game.elapsed });
      for (const event of game.noiseEvents.slice(noiseCount)) if (event.kind === 'vocalization') events.push({ kind: 'vocalization', at: game.elapsed });
    },
    start(action, method) {
      const options = action === 'hang' ? { supportId: support.id } : method ? { methodV281: method } : {};
      const result = startHuntRiteV77(game.huntRites, bodyId, action, native.riteContextV77(game), options);
      history.push({ action, method, accepted: result.accepted, message: result.message, at: game.elapsed,
        supportId: options.supportId });
      requireThat(result.accepted, `${scenario.id}: ${action}: ${result.message}`);
      game.huntRites = result.state; game.riteOperationDamageStart = game.damageTaken;
      native.syncCarcassTransportV112(game);
    },
  };
  for (const action of scenario.before ?? []) { f.start(action, 'careful'); finishOperation(f); native.cancelFieldTrophyVictoryV282(game); }
  f.standing = native.solvePlayerRigFrame({ ...game, elapsed: 0 }, player, undefined, undefined, appearance, game.reducedMotionV270, true);
  f.startedAt = game.elapsed;
  if (scenario.action) f.start(scenario.action, scenario.method);
  game.goreParticles = []; game.particles = [];
  return f;
}
function finishOperation(f) {
  for (let i = 0; i < 1600 && f.game.huntRites.operation; i++) f.tick();
  requireThat(!f.game.huntRites.operation, `${f.scenario.id}: admitted operation did not complete`);
}
function advanceWork(f, progress) {
  for (let i = 0; i < 1600 && f.game.huntRites.operation; i++) {
    if (native.currentHuntFieldWorkV112(f.game)?.progress >= progress - 1e-8) return;
    f.tick();
  }
  throw new Error(`${f.scenario.id}: operation ended before sample ${progress}`);
}
function advanceVictory(f) {
  finishOperation(f);
  requireThat(f.game.fieldTrophyVictoryV282?.variant === f.scenario.victory, 'The accepted native receipt must start its selected victory');
  for (let i = 0; i < 600 && f.game.fieldTrophyVictoryV282?.elapsed < .95 - 1e-8; i++) f.tick();
  requireThat(native.currentFieldTrophyVictoryV282(f.game), 'A real carried item must own the sampled victory');
}
function observe(target, draws) {
  return new Proxy(target, {
    get(receiver, key) {
      const value = Reflect.get(receiver, key, receiver);
      if (key === 'drawImage') return (...args) => { draws.push(args[0]); return Reflect.apply(value, receiver, args); };
      return typeof value === 'function' ? value.bind(receiver) : value;
    },
    set(receiver, key, value) { return Reflect.set(receiver, key, value, receiver); },
  });
}
function digest(target, box) {
  const bytes = target.getImageData(box.x, box.y, box.width, box.height).data;
  let hash = 2166136261;
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash.toString(16).padStart(8, '0');
}
function trophyProbe(f, frame, work, victory) {
  if (!(victory || work && work.progress >= work.releaseProgress)) return null;
  const target = document.createElement('canvas'); target.width = 180; target.height = 180;
  const ctx = target.getContext('2d', { willReadFrequently: true }), draws = [], observed = observe(ctx, draws);
  ctx.translate(90 - frame.anchors.handGrip.x, 70 - frame.anchors.handGrip.y);
  const before = ledger(f.game);
  const drawn = victory ? native.drawFieldVictoryTrophyV282(observed, f.game, bank, frame)
    : native.drawHarvestedSkullInHandV270(observed, f.game, bank, frame, work);
  requireThat(ledger(f.game) === before, 'The isolated held-object rendering must leave the ledger unchanged');
  const pixels = ctx.getImageData(0, 0, target.width, target.height).data;
  let nonTransparentPixels = 0, left = target.width, top = target.height, right = -1, bottom = -1;
  for (let index = 3; index < pixels.length; index += 4) if (pixels[index]) {
    nonTransparentPixels++;
    const pixel = (index - 3) / 4, x = pixel % target.width, y = Math.floor(pixel / target.width);
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  return { drawn, nativeSourcePaints: draws.filter(image => image === verifiedSourceImages[f.scenario.species]).length,
    rejectedSourcePaints: draws.filter(image => Object.values(verifiedSourceImages).includes(image) && image !== verifiedSourceImages[f.scenario.species]).length,
    flayedHumanPaints: draws.filter(image => image === bank.flayedHumanV270).length, nonTransparentPixels,
    bounds: right >= left ? { x: left, y: top, width: right - left + 1, height: bottom - top + 1 } : null };
}
function drawScene(target, f, box) {
  const { game, player, enemy } = f, before = ledger(game), draws = [], observed = observe(target, draws);
  const frame = native.solvePlayerRigFrame(game, player, undefined, undefined, appearance, game.reducedMotionV270, true);
  const originalWork = native.currentHuntFieldWorkV112(game);
  const work = originalWork ? resolveHuntFieldWorkPoseV282(native.fieldVictoryRigInputV282(game, originalWork.facing), originalWork).work : null;
  const victory = native.currentFieldTrophyVictoryV282(game), suspension = native.currentHuntSuspensionV271(game);
  target.save(); target.beginPath(); target.rect(box.x, box.y, box.width, box.height); target.clip();
  target.fillStyle = '#15231d'; target.fillRect(box.x, box.y, box.width, box.height);
  // One scale for all five real roster bodies makes size differences visible.
  const zoom = 1.48;
  target.translate(box.x + box.width * .42, box.y + box.height - 6); target.scale(zoom, zoom);
  target.translate(-player.x - player.width / 2, -player.y - player.height);
  target.strokeStyle = '#4d6651'; target.lineWidth = .55; target.beginPath();
  target.moveTo(player.x - 90, game.world.floorY); target.lineTo(player.x + player.width + 105, game.world.floorY); target.stroke();
  native.drawHuntRiteCorpsesV77(observed, game, bank, 'rear');
  native.drawHunterLayered(observed, game, loadout, appearance, bank, 1, game.reducedMotionV270);
  native.drawHuntRiteCorpsesV77(observed, game, bank, 'front'); target.restore();
  const renderUnchanged = ledger(game) === before;
  requireThat(renderUnchanged, 'Painting must not advance the clock, operation, receipt or victory');
  const corpse = game.huntRites.corpses.find(entry => entry.id === enemy.id);
  const matching = game.huntRites.specimensV112.filter(entry => entry.sourceId === `${game.huntRites.runId}:${enemy.id}` && entry.partId === f.partId);
  return { id: f.scenario.id, label: '', species: f.scenario.species, action: f.scenario.action ?? null,
    method: f.scenario.method ?? null, seed: f.seed, elapsed: game.elapsed, sceneSeconds: game.elapsed - f.startedAt,
    reducedMotion: game.reducedMotionV270, paused: game.paused,
    sourceAvailability: f.sourceAvailability ?? 'verified',
    playerSize: { width: player.width, height: player.height }, enemySize: { width: enemy.width, height: enemy.height },
    hand: plain(frame.anchors.handGrip), rearPalm: transformPoint(frame.bones.handBack, CANOPY_BACK_HAND_GRIP_V112),
    gripError: work ? gap(frame.anchors.handGrip, work.frontGripTargetV281) : null,
    toolContactDistance: work ? gap(frame.anchors.handGrip, work.workPoint) : null,
    footDrift: Math.max(...['footFront', 'footBack'].map(foot => gap(point(frame.bones[foot]), point(f.standing.bones[foot])))),
    work: plain(work), victory: plain(victory), suspension: plain(suspension),
    cable: suspension ? huntSuspensionCableV271(suspension, frame) : null,
    trophyProbe: trophyProbe(f, frame, work, victory), corpse: plain(corpse),
    specimen: plain(matching[0]), matchingSpecimens: matching.length,
    receiptCount: game.huntRites.completedEventIds.filter(id => id === `${f.scenario.action}:${enemy.id}`).length,
    hangReceipts: game.huntRites.completedEventIds.filter(id => id === `hang:${enemy.id}`).length,
    receipts: plain(game.huntRites.completedEventIds), carryingCorpseId: game.huntRites.carryingCorpseId ?? null,
    bodyCount: game.huntRites.corpses.length, enemyCount: game.enemies.length,
    usesFlayedHumanArtwork: f.scenario.species === 'colonial-marine' && !!corpse.flayed,
    nativeBodyPaints: draws.filter(image => Object.values(bank.hunterBodyParts).includes(image)).length,
    nativePreyPaints: draws.filter(image => image === verifiedSourceImages[f.scenario.species]).length,
    rejectedSourcePaints: draws.filter(image => Object.values(verifiedSourceImages).includes(image) && image !== verifiedSourceImages[f.scenario.species]).length,
    flayedHumanPaints: draws.filter(image => image === bank.flayedHumanV270).length,
    renderUnchanged, worldUnchanged: geometry(game) === f.authoredGeometry,
    history: plain(f.history), events: plain(f.events), digest: digest(target, box) };
}
function beginSheet(title, rows = 2) {
  canvas.width = 1200; canvas.height = 76 + rows * 346;
  context.fillStyle = '#09110f'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#efe7d4'; context.font = '700 21px system-ui'; context.fillText(title, 18, 30);
  context.fillStyle = '#b7c1af'; context.font = '12px system-ui';
  context.fillText('Chromium · rites, rig et textures natifs · mêmes proportions · scène locale contrôlée, sans décor de fond', 18, 53);
}
function cell(f, row, col, label) {
  const x = 12 + col * 396, y = 72 + row * 346, width = 384, height = 334;
  context.fillStyle = '#15231d'; context.fillRect(x, y, width, height);
  context.fillStyle = '#eee3c5'; context.font = '700 12px system-ui'; context.fillText(f.scenario.title, x + 10, y + 20);
  context.fillStyle = '#b7c1af'; context.font = '11px system-ui';
  context.fillText(`${label} · ${f.scenario.method === 'quick' ? 'rapide' : f.scenario.method ? 'soigné' : 'appui de la jungle'}`, x + 10, y + 37);
  const sample = drawScene(context, f, { x: x + 3, y: y + 45, width: width - 6, height: height - 79 });
  sample.label = label;
  context.fillStyle = '#c7d1bc'; context.font = '11px system-ui';
  const phase = sample.work?.phaseV281 ?? sample.suspension?.phase ?? sample.victory?.variant ?? (sample.corpse.supportId ? 'attaché' : 'au sol');
  context.fillText(`${sample.sceneSeconds.toFixed(2)} s · ${phase} · source ${f.enemy.width} × ${f.enemy.height}`, x + 10, y + height - 14);
  return sample;
}
function harvestRow(scenario, row, samples, checks) {
  const f = prepare(scenario);
  advanceWork(f, .23); samples.push(cell(f, row, 0, 'COUPE'));
  advanceWork(f, .91); samples.push(cell(f, row, 1, 'TENUE'));
  advanceVictory(f); samples.push(cell(f, row, 2, 'VICTOIRE'));
  const before = JSON.stringify(f.game.huntRites.specimensV112), events = [...f.game.huntRites.completedEventIds];
  for (let i = 0; i < 6; i++) f.tick();
  const denied = startHuntRiteV77(f.game.huntRites, f.enemy.id, scenario.action, native.riteContextV77(f.game), { methodV281: scenario.method });
  checks.push({ name: `${scenario.id}: unique accepted item and receipt after repeated ticks; duplicate harvest refused`,
    passed: before === JSON.stringify(f.game.huntRites.specimensV112) && JSON.stringify(events) === JSON.stringify(f.game.huntRites.completedEventIds) && !denied.accepted });
  if (scenario.reducedMotion) checks.push({ name: 'Reduced motion uses the same admitted native source and receipt',
    passed: samples.slice(-3).every(sample => sample.reducedMotion && (!sample.work || sample.work.reducedMotion)) });
}
function pausePixels(f) {
  f.game.paused = true;
  const offscreen = document.createElement('canvas'); offscreen.width = 378; offscreen.height = 255;
  const ctx = offscreen.getContext('2d', { willReadFrequently: true });
  const box = { x: 0, y: 0, width: offscreen.width, height: offscreen.height };
  drawScene(ctx, f, box); // Warm native presentation caches at the paused frame.
  const beforeSample = drawScene(ctx, f, box), before = ledger(f.game);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  for (let i = 0; i < 6; i++) native.stepGame(f.game, mission, loadout, save.inventory, appearance, 'hunter', input, 1 / 60, () => {});
  const afterSample = drawScene(ctx, f, box);
  return { name: `${f.scenario.id}: native paused loop freezes ledger and Canvas pixels`,
    passed: ledger(f.game) === before && beforeSample.digest === afterSample.digest,
    beforeDigest: beforeSample.digest, afterDigest: afterSample.digest, nativeSteps: 6, elapsed: f.game.elapsed };
}
function fallbackRow(f, row, samples, checks) {
  const species = f.scenario.species, verified = bank.enemyV7[species], before = ledger(f.game), rowSamples = [];
  const otherSpecies = species === 'weyland-synth' ? 'colonial-marine' : 'weyland-synth';
  // Deliberate bank failures are local to this diagnostic row. The same native
  // render path receives absent or wrong-source art, then the real bank returns.
  try {
    for (const [col, availability] of ['verified', 'missing', 'wrong-identity'].entries()) {
      f.sourceAvailability = availability;
      bank.enemyV7[species] = availability === 'verified' ? verified : availability === 'missing' ? null : verifiedSourceImages[otherSpecies];
      const sample = cell(f, row, col, ['SOURCE VALIDÉE', 'SOURCE ABSENTE', 'IDENTITÉ REJETÉE'][col]);
      samples.push(sample); rowSamples.push(sample);
    }
  } finally { bank.enemyV7[species] = verified; }
  checks.push({ name: `${f.scenario.id}: missing or rejected texture keeps the exact gameplay frame and source identity`,
    passed: ledger(f.game) === before && rowSamples.every(sample => sample.renderUnchanged && sample.worldUnchanged &&
      gap(sample.hand, rowSamples[0].hand) < 1e-8 && sample.specimen?.id === rowSamples[0].specimen?.id &&
      sample.corpse.sourceEnemyId === species && sample.bodyCount === 1 && sample.rejectedSourcePaints === 0) &&
      rowSamples.slice(1).every(sample => sample.nativePreyPaints === 0 && sample.flayedHumanPaints === 0),
    sourceRestored: bank.enemyV7[species] === verified });
  if (rowSamples[0].trophyProbe) {
    const sourceBounds = rowSamples[0].trophyProbe.bounds;
    checks.push({ name: `${f.scenario.id}: held fallback stays at native source size and never borrows flayed art`,
      passed: rowSamples.slice(1).every(sample => sample.trophyProbe?.drawn && sample.trophyProbe.nonTransparentPixels > 0 &&
        sample.trophyProbe.nativeSourcePaints === 0 && sample.trophyProbe.rejectedSourcePaints === 0 &&
        sample.trophyProbe.flayedHumanPaints === 0 && sample.trophyProbe.bounds &&
        Math.abs(sample.trophyProbe.bounds.width - sourceBounds.width) <= 3 &&
        Math.abs(sample.trophyProbe.bounds.height - sourceBounds.height) <= 3),
      sourceBounds, fallbackBounds: rowSamples.slice(1).map(sample => sample.trophyProbe?.bounds) });
  }
}
function sheet(index) {
  const plan = sheetPlans[index], samples = [], checks = [];
  requireThat(plan, 'Unknown native evidence sheet');
  if (plan.kind === 'harvest') {
    beginSheet(`V283 · SOURCE → COUPE → TENUE → VICTOIRE · ${plan.page + 1}/4`);
    scenarios.slice(plan.page * 2, plan.page * 2 + 2).forEach((scenario, row) => harvestRow(scenario, row, samples, checks));
  } else if (plan.kind === 'suspension') {
    beginSheet('V283 · SOL → HISSAGE → SUSPENSION · APPUI RÉEL');
    suspensionScenarios.slice(plan.page * 2, plan.page * 2 + 2).forEach((scenario, row) => {
      const f = prepare(scenario);
      samples.push(cell(f, row, 0, 'AU SOL'));
      if (scenario.species === 'hell-hound-stalker') {
        const before = ledger(f.game), denied = startHuntRiteV77(f.game.huntRites, f.enemy.id, 'harvest-head', native.riteContextV77(f.game), { methodV281: 'careful' });
        checks.push({ name: 'Hell-Hound art registration grants no head harvest',
          passed: !anatomyPartsV112(scenario.species).some(part => part.action === 'harvest-head') && !denied.accepted && ledger(f.game) === before,
          rejection: denied.message });
      }
      f.start('carry');
      for (let i = 0; i < 12; i++) f.tick();
      requireThat(f.game.huntRites.carryingCorpseId === f.enemy.id, 'The actual roster body must remain legally carried');
      f.start('hang');
      const duration = riteOperationSecondsV77('hang', scenario.species);
      for (let i = 0; i < 1000 && f.game.huntRites.operation && f.game.huntRites.operation.elapsed / duration < .46 - 1e-8; i++) f.tick();
      requireThat(f.game.huntRites.operation?.action === 'hang', 'The native hoist must still be active at its sampled phase');
      samples.push(cell(f, row, 1, 'HISSAGE'));
      finishOperation(f);
      for (let i = 0; i < 18; i++) f.tick();
      samples.push(cell(f, row, 2, 'SUSPENDU'));
      checks.push({ name: `${scenario.id}: one physical source attached to the existing trunk`,
        passed: f.game.huntRites.corpses.length === 1 && f.game.enemies.length === 1 &&
          f.game.huntRites.corpses[0].supportId === f.support.id && !f.game.huntRites.carryingCorpseId && geometry(f.game) === f.authoredGeometry });
    });
  } else if (plan.kind === 'reduced-motion') {
    beginSheet('V283 · MOUVEMENTS RÉDUITS · MÊME SOURCE ET MÊME REÇU', 1);
    harvestRow({ ...scenarios[1], id: 'marine-forearm-reduced', title: 'MARINE · AVANT-BRAS · MOUVEMENTS RÉDUITS', reducedMotion: true }, 0, samples, checks);
  } else if (plan.kind === 'pause') {
    beginSheet('V283 · PAUSE DU VRAI MOTEUR · STABILITÉ DES IMAGES');
    [scenarios[0], scenarios[4]].forEach((scenario, row) => {
      const f = prepare({ ...scenario, id: scenario.id + '-pause' });
      if (row === 0) advanceWork(f, .91); else advanceVictory(f);
      f.game.paused = true; samples.push(cell(f, row, 0, row === 0 ? 'PAUSE · TENUE' : 'PAUSE · VICTOIRE'));
      checks.push(pausePixels(f)); samples.push(cell(f, row, 1, 'APRÈS 6 PAS EN PAUSE'));
      f.game.paused = false;
      for (let i = 0; i < 6; i++) f.tick();
      samples.push(cell(f, row, 2, 'REPRISE · +0,10 S'));
    });
  } else {
    beginSheet('V283 · SOURCE ABSENTE OU REJETÉE · SECOURS GÉOMÉTRIQUE', 3);
    const held = prepare({ ...scenarios[0], id: 'marine-fallback-held', title: 'MARINE · TÊTE TENUE' });
    advanceWork(held, .91); fallbackRow(held, 0, samples, checks);
    const ground = prepare({ ...scenarios[0], id: 'marine-fallback-ground', title: 'MARINE · CORPS SANS TÊTE AU SOL' });
    finishOperation(ground); native.cancelFieldTrophyVictoryV282(ground.game); fallbackRow(ground, 1, samples, checks);
    const suspended = prepare({ ...scenarios[2], id: 'synth-fallback-hang', before: [], title: 'SYNTHÉTIQUE · SANS TÊTE SUSPENDU' });
    finishOperation(suspended); native.cancelFieldTrophyVictoryV282(suspended.game);
    suspended.start('carry'); for (let i = 0; i < 12; i++) suspended.tick();
    suspended.start('hang'); finishOperation(suspended);
    for (let i = 0; i < 18; i++) suspended.tick();
    fallbackRow(suspended, 2, samples, checks);
  }
  requireThat(checks.every(check => check.passed), JSON.stringify(checks.filter(check => !check.passed)));
  return { png: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height, kind: plan.kind, samples, checks };
}
function manifest() {
  return { missing: renderer.missingAssets, bodyParts: Object.values(bank.hunterBodyParts).filter(Boolean).length,
    appearance: plain(appearance), loadout: plain(loadout), toolLength: HUNT_FIELD_TOOL_LENGTH_V112, sheets: sheetPlans,
    registrations: speciesIds.map(species => ({ ...huntCorpseSourceRegistrationV282(species),
      loadedSize: { width: bank.enemyV7[species].naturalWidth, height: bank.enemyV7[species].naturalHeight } })) };
}
window.huntSourceContinuityV283 = { ready: true, manifest, sheet };
