// qaHuntGesturesV281 and qaBank exist only in the in-memory QA bundle.
import { qaHuntGesturesV281 as native } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';
import { startHuntRiteV77, riteOperationSecondsV77 } from '../../app/game/systems/ritesOfHuntV77';
import { transformPoint } from '../../app/game/hunterRig';
import { CANOPY_BACK_HAND_GRIP_V112 } from '../../app/game/systems/canopyGripPresentationV112';
import { huntSuspensionCableV271 } from '../../app/game/systems/huntSuspensionPresentationV271';

// Reuse V270's native bank/rig setup without importing its unrelated medical,
// campaign, comparison and video scenarios. No production function is copied.
const save = defaultSave('2026-12-09T12:00:00.000Z');
save.inventory.fieldToolIds = ['flaying-tool'];
const appearance = { ...save.appearance, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null };
const mission = MISSION_BY_ID['jungle-vey'];
const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
const renderer = await native.createModularHunterCanvasRenderer({ appearance, loadout });
const bank = renderer.qaBank;
const extraAssets = [
  ['flayedHumanV270', '/game/rituals/v270/flayed-human.png'],
  ['humanSkullV270', '/game/rituals/v270/human-skull.png'],
  ['spine', '/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp'],
  ['marine', '/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png'],
];
await Promise.all(extraAssets.map(async ([name, path]) => {
  const image = new Image(); image.src = path; await image.decode();
  if (name === 'spine') bank.hunterTrophies['trophy-spine'] = image;
  else if (name === 'marine') bank.enemyV7['colonial-marine'] = image;
  else bank[name] = image;
}));
const canvas = document.createElement('canvas'); canvas.id = 'gestures-v281';
canvas.width = 1200; canvas.height = 756; canvas.style.width = 'min(100%, 1200px)'; canvas.style.height = 'auto';
document.getElementById('root').append(canvas);
const context = canvas.getContext('2d', { willReadFrequently: true });
const scenarios = [
  { action: 'flay', method: 'quick', progress: .23, title: 'DÉPEÇAGE · RAPIDE', facing: 1 },
  { action: 'flay', method: 'careful', progress: .38, title: 'DÉPEÇAGE · SOIGNÉ', facing: 1 },
  { action: 'harvest-skull', method: 'careful', progress: .83, title: 'CRÂNE ET COLONNE · SOIGNÉ', facing: 1 },
  { action: 'harvest-head', method: 'quick', progress: .72, title: 'TÊTE · RAPIDE', facing: -1 },
  { action: 'harvest-limb', method: 'careful', progress: .91, title: 'AVANT-BRAS · SOIGNÉ', facing: 1 },
  { action: 'hang', progress: .45, title: 'SUSPENSION · HISSAGE', facing: 1 },
];
const plain = value => JSON.parse(JSON.stringify(value));
const point = matrix => ({ x: matrix.e, y: matrix.f });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function digest(rect) {
  const bytes = context.getImageData(...rect).data;
  let value = 2166136261;
  for (const byte of bytes) value = Math.imul(value ^ byte, 16777619) >>> 0;
  return value.toString(16).padStart(8, '0');
}
function setup(scenario) {
  const game = native.makeGameState(mission, loadout, save.inventory, 'hunter', appearance, false, false, 7, save.exploration);
  const player = game.player;
  game.world = { ...game.world, platforms: [], covers: [], hazards: [], climbables: scenario.action === 'hang' ? [
    { id: 'qa-gesture-tree', x: 1018, y: 364, width: 90, height: 260, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] : [] };
  Object.assign(player, { x: 1100, y: 624 - player.height, previousY: 624 - player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: scenario.facing,
    health: player.maxHealth, maskOn: false });
  const enemy = native.makeEnemy('qa-gesture-body', 'colonial-marine', mission.id, 1120, game.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: player.x + player.width / 2 + scenario.facing * 30 - enemy.width / 2,
    y: 624 - enemy.height, health: 80, maxHealth: 80, scanned: true });
  // Keep the roster's actual 66 x 96 body. No miniature target is substituted.
  game.enemies = [enemy]; game.elapsed = 1; game.phase = 'tracking';
  game.insertion.patrolIds = []; game.insertion.alertedIds = []; game.insertion.companions = [];
  native.damageEnemy(game, mission, enemy, 80, 'melee');
  function tick(delta = 1 / 60) { game.elapsed += delta; native.updateHuntRitesV77(game, delta); }
  function start(action, method) {
    const support = native.riteRuntimeOptionsV112(game).supports[0];
    const result = startHuntRiteV77(game.huntRites, enemy.id, action, native.riteContextV77(game),
      { ...(method ? { methodV281: method } : {}), ...(action === 'hang' ? { supportId: support?.id } : {}) });
    if (!result.accepted) throw new Error(`${action}: ${result.message}`);
    game.huntRites = result.state; game.riteOperationDamageStart = game.damageTaken;
    native.syncCarcassTransportV112(game);
  }
  if (scenario.action !== 'flay') {
    start('flay', 'careful');
    for (let count = 0; count < 900 && game.huntRites.operation; count++) tick();
    if (!game.huntRites.corpses[0].flayed || game.huntRites.operation) throw new Error('Native preparation did not finish');
  }
  const standing = native.solvePlayerRigFrame({ ...game, elapsed: 0 }, player, undefined, undefined, appearance);
  if (scenario.action === 'hang') start('carry');
  start(scenario.action, scenario.method);
  const baseDuration = riteOperationSecondsV77(scenario.action, enemy.archetype);
  for (let count = 0; count < 1000 && game.huntRites.operation; count++) {
    const progress = game.huntRites.operation.elapsed / baseDuration;
    if (progress >= scenario.progress - 1e-8) break;
    tick();
  }
  if (!game.huntRites.operation) throw new Error('The active gesture ended before its sample');
  game.goreParticles = []; game.particles = [];
  return { game, player, enemy, standing };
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
function sheet() {
  context.fillStyle = '#09110f'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#efe7d4'; context.font = '700 22px system-ui';
  context.fillText('V281 · GESTES SUR LE RIG NATIF', 18, 30);
  context.fillStyle = '#b7c1af'; context.font = '12px system-ui';
  context.fillText('Admission et horloge réelles · poses classiques · dimensions de la proie conservées · scène contrôlée sans décor', 18, 53);
  const samples = [];
  for (const [index, scenario] of scenarios.entries()) {
    const { game, player, enemy, standing } = setup(scenario);
    const work = native.currentHuntFieldWorkV112(game), suspension = native.currentHuntSuspensionV271(game);
    const frame = native.solvePlayerRigFrame(game, player, undefined, undefined, appearance, false, true);
    const x = 12 + index % 3 * 396, y = 72 + Math.floor(index / 3) * 338;
    const width = 384, height = 326;
    context.fillStyle = '#15231d'; context.fillRect(x, y, width, height);
    context.fillStyle = '#eee3c5'; context.font = '700 13px system-ui'; context.fillText(scenario.title, x + 12, y + 22);
    const progress = work?.progress ?? suspension?.progress;
    context.fillStyle = '#afc1a8'; context.font = '11px system-ui';
    context.fillText(`${Math.round(progress * 100)} % · ${work?.phaseV281 ?? suspension?.phase} · ${work?.duration?.toFixed(2) ?? suspension?.duration?.toFixed(2)} s`, x + 12, y + height - 23);
    context.fillText(work?.techniqueV281 ?? `support : ${suspension?.supportId}`, x + 12, y + height - 8);
    const before = JSON.stringify(game.huntRites), draws = [], observed = observe(context, draws);
    context.save(); context.beginPath(); context.rect(x + 6, y + 30, width - 12, height - 68); context.clip();
    context.translate(x + (scenario.facing === 1 ? 149 : 235), y + height - 42);
    const scale = suspension ? 1.65 : 2.0; context.scale(scale, scale);
    context.translate(-player.x - player.width / 2, -player.y - player.height);
    context.strokeStyle = '#4d6651'; context.lineWidth = .55; context.beginPath();
    context.moveTo(player.x - 55, player.y + player.height); context.lineTo(player.x + player.width + 75, player.y + player.height); context.stroke();
    native.drawHuntRiteCorpsesV77(observed, game, bank, 'rear');
    native.drawHunterLayered(observed, game, loadout, appearance, bank, 1, false);
    native.drawHuntRiteCorpsesV77(observed, game, bank, 'front');
    context.restore();
    if (JSON.stringify(game.huntRites) !== before) throw new Error('Rendering changed the real rite ledger');
    const rearPalm = transformPoint(frame.bones.handBack, CANOPY_BACK_HAND_GRIP_V112);
    const cable = suspension ? huntSuspensionCableV271(suspension, frame) : null;
    samples.push({ ...scenario, progress, phase: work?.phaseV281 ?? suspension?.phase,
      technique: work?.techniqueV281, duration: work?.duration ?? suspension?.duration,
      playerSize: { width: player.width, height: player.height }, enemySize: { width: enemy.width, height: enemy.height },
      bodyPose: work?.bodyPoseV281, hand: frame.anchors.handGrip, rearPalm,
      gripError: work ? gap(frame.anchors.handGrip, work.frontGripTargetV281) : null,
      braceError: work ? gap(rearPalm, work.bracePoint) : null, braceWeight: work?.braceWeight,
      heldPart: work?.heldPartV281, releaseProgress: work?.releaseProgress,
      footDrift: Math.max(...['footFront', 'footBack'].map(foot => gap(point(frame.bones[foot]), point(standing.bones[foot])))),
      bodyCount: game.huntRites.corpses.length, enemyCount: game.enemies.length,
      activeOperation: plain(game.huntRites.operation), receipts: plain(game.huntRites.completedEventIds),
      cable, nativeBodyPaints: draws.filter(image => Object.values(bank.hunterBodyParts).includes(image)).length,
      trophySkullPaints: draws.filter(image => image === bank.humanSkullV270).length,
      bodyArtPaints: draws.filter(image => image === bank.flayedHumanV270).length,
      digest: digest([x + 6, y + 30, width - 12, height - 68]) });
  }
  return { png: canvas.toDataURL(), width: canvas.width, height: canvas.height, samples,
    missing: renderer.missingAssets, bodyParts: Object.values(bank.hunterBodyParts).filter(Boolean).length };
}
window.huntTrophyGesturesV281 = { ready: true, sheet };
