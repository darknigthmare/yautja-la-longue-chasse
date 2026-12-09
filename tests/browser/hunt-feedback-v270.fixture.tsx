// This export exists only in the esbuild QA bundle; the game module is not changed.
// @ts-expect-error QA-only export appended by scripts/qa-hunt-feedback-v270.mjs.
import { qaHuntFeedbackV270 as native } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import type { HunterAppearance } from '../../app/game/types';
import { MISSION_BY_ID } from '../../app/game/data';
import { medicompKitAnchorV270, medicompKitGripV274, sampleMedicompV270 } from '../../app/game/systems/medicompPresentationV270';
import { describeSuspendedCorpseV270, drawArticulatedTrophyV270, solveTrophySpineV270, HUMAN_SKULL_ART_V270 } from '../../app/game/systems/huntRitualPresentationV270';
import { createHuntBloodBurstV270, drawHuntBloodV270, stepHuntBloodV270, huntBloodProfileV270 } from '../../app/game/systems/huntBloodV270';
import { startHuntRiteV77, riteOperationSecondsV77 } from '../../app/game/systems/ritesOfHuntV77';
import { selectUserHunterVariant, userHunterVariantParts } from '../../app/game/userHunterVariants';
import { huntSuspensionCableV271 } from '../../app/game/systems/huntSuspensionPresentationV271';
import { getHuntFacePerformance } from '../../app/game/huntFacePerformance';
import { sampleYautjaCloakV267, selectedYautjaCloakProfile } from '../../app/game/biomaskStealthEffectsV267';
import { transformPoint } from '../../app/game/hunterRig';
import { CANOPY_BACK_HAND_GRIP_V112 } from '../../app/game/systems/canopyGripPresentationV112';

const canvas = document.createElement('canvas'); canvas.id = 'feedback';
canvas.style.width = 'min(100%, 1200px)'; canvas.style.height = 'auto';
document.getElementById('root')!.append(canvas);
const context = canvas.getContext('2d', { willReadFrequently: true })!;
const save = defaultSave('2026-12-08T00:00:00.000Z');
save.inventory.fieldToolIds = ['flaying-tool'];
const appearance = { ...save.appearance, bodyMorphId: 'classic' as const, headStyleId: 'reference' as const, biomaskId: null };
const mission = MISSION_BY_ID['jungle-vey'];
const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
const renderer = await native.createModularHunterCanvasRenderer({ appearance, loadout });
const bank = renderer.qaBank;
async function image(src: string) { const image = new Image(); image.src = src; await image.decode(); return image; }
bank.flayedHumanV270 = await image('/game/rituals/v270/flayed-human.png');
bank.humanSkullV270 = await image('/game/rituals/v270/human-skull.png');
bank.hunterTrophies['trophy-spine'] = await image('/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp');
bank.campaignTrophies['trophy-cryostalker'] = await image('/game/assets/v15/trophies/trophy-cryostalker.webp');
bank.enemyV7['colonial-marine'] = await image('/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png');

function begin(width: number, height: number, title: string, detail: string) {
  canvas.width = width; canvas.height = height;
  context.fillStyle = '#09110f'; context.fillRect(0, 0, width, height);
  context.fillStyle = '#ebebdc'; context.font = '700 24px system-ui'; context.fillText(title, 24, 35);
  context.fillStyle = '#a4b1a7'; context.font = '13px system-ui'; context.fillText(detail, 24, 61);
}
function card(x: number, y: number, width: number, height: number, title: string, detail = '') {
  context.fillStyle = '#15231d'; context.fillRect(x, y, width, height);
  context.fillStyle = '#e0e6d3'; context.font = '700 13px system-ui'; context.fillText(title, x + 12, y + 23);
  context.fillStyle = '#a2b8a7'; context.font = '12px system-ui'; context.fillText(detail, x + 12, y + height - 14);
}
function digest(rect: [number, number, number, number]) {
  const data = context.getImageData(...rect).data; let hash = 2166136261;
  for (const byte of data) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash.toString(16);
}
type ObservedPaint = 'drawImage' | 'fillRect' | 'moveTo' | 'lineTo' | 'quadraticCurveTo' | 'stroke' | 'ellipse' | 'roundRect';
function observeCanvasDraws(onPaint: (op: ObservedPaint, args: unknown[], alpha: number) => void,
  canvasContext: CanvasRenderingContext2D = context) {
  return new Proxy(canvasContext, {
    get(target, property) {
      const value = Reflect.get(target, property, target);
      if (property === 'drawImage' || property === 'fillRect' || property === 'moveTo' || property === 'lineTo' ||
        property === 'quadraticCurveTo' || property === 'stroke' || property === 'ellipse' || property === 'roundRect') return (...args: unknown[]) => {
        onPaint(property, args, target.globalAlpha); return Reflect.apply(value, target, args);
      };
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, property, value) { return Reflect.set(target, property, value, target); },
  });
}
function layerOrder(images: unknown[], leg: unknown, armor: unknown, skull: unknown, hand: unknown) {
  return { leg: images.lastIndexOf(leg), armor: images.lastIndexOf(armor), skull: images.indexOf(skull), hand: images.lastIndexOf(hand) };
}
function newGame(reducedMotion = false, reducedGore = false, selectedAppearance: HunterAppearance = appearance) {
  const game = native.makeGameState(mission, loadout, save.inventory, 'hunter', selectedAppearance, reducedGore, false, 0, save.exploration);
  game.world = { ...game.world, platforms: [], covers: [], hazards: [], climbables: [] };
  game.enemies = []; game.insertion.patrolIds = []; game.insertion.alertedIds = [];
  game.player.health = game.player.maxHealth * .35; game.player.medicomps = 1;
  game.player.maskOn = false; game.reducedMotionV270 = reducedMotion;
  const input = { pressed: new Set<string>(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const sounds: string[] = [];
  return { game, input, sounds,
    tick(frames = 1, seconds = 1 / 60) { for (let i = 0; i < frames; i++) {
      native.stepGame(game, mission, loadout, save.inventory, selectedAppearance, 'hunter', input, seconds, () => {});
      sounds.push(...game.soundEvents.splice(0));
    } },
  };
}
function paintHunter(game: ReturnType<typeof newGame>['game'], x: number, y: number, scale = 2.8) {
  const p = game.player;
  context.save(); context.translate(x, y); context.scale(scale, scale);
  context.translate(-p.x - p.width / 2, -p.y - p.height);
  native.drawHunterLayered(context, game, loadout, appearance, bank, 1, game.reducedMotionV270);
  context.restore();
}
function medicalSheet(reducedMotion = false, reducedGore = false) {
  begin(1200, 760, 'MÉDICOMP · GESTES ET RÉACTION DOULOUREUSE', 'Scène contrôlée : état et rendu de chasse réels, temps de simulation déterministes.');
  const fixture = newGame(reducedMotion, reducedGore), p = fixture.game.player;
  const samples = [], clocks = [0, .35, .80, 1.08, 1.62, 1.88];
  for (let i = 0; i < clocks.length; i++) {
    if (i === 1) fixture.input.pressed.add('heal');
    while (fixture.game.elapsed + 1e-6 < clocks[i]) fixture.tick();
    const medical = sampleMedicompV270(p.medicompTreatment, { reducedMotion });
    const title = ['AVANT LE SOIN', 'OUVERTURE / TIROIR', 'APPLICATION', 'CONTRACTION / CRI', 'REPRISE DU SOUFFLE', 'RANGEMENT'][i];
    const x = 12 + i % 3 * 396, y = 82 + Math.floor(i / 3) * 334;
    card(x, y, 384, 322, title, `${fixture.game.elapsed.toFixed(2)} s · ${medical?.label ?? 'Repos'}`);
    paintHunter(fixture.game, x + 198, y + 284, 2.28);
    const frame = native.solvePlayerRigFrame(fixture.game);
    samples.push({ title, elapsed: fixture.game.elapsed, stage: medical?.stage ?? 'idle', pain: medical?.pain ?? 0,
      digest: digest([x + 25, y + 35, 334, 245]), hand: frame.anchors.handGrip,
      feet: [frame.bones.footFront.e, frame.bones.footFront.f, frame.bones.footBack.e, frame.bones.footBack.f] });
  }
  fixture.tick(8);
  return { png: canvas.toDataURL(), samples, sounds: fixture.sounds, health: p.health, maxHealth: p.maxHealth,
    charges: p.medicomps, reducedMotion, reducedGore };
}

async function medicalGripSheetV274(variantId: string | null = null, facing: -1 | 1 = 1, reducedMotion = false) {
  begin(1200, 790, 'MÉDICOMP · PAUME EN APPUI ET DOIGTS SUR LA PINCE',
    'Soin natif, mêmes phases et même charge ; la main arrière tient le boîtier et les doigts restent devant les objets.');
  const selected = selectUserHunterVariant(appearance, variantId), parts = userHunterVariantParts(selected);
  if (selected.userVariant) selected.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
  const selectedRenderer = variantId ? await native.createModularHunterCanvasRenderer({ appearance: selected, loadout }) : renderer;
  const selectedBank = selectedRenderer.qaBank;
  const f = newGame(reducedMotion, false, selected), g = f.game, p = g.player;
  Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing });
  g.phase = 'tracking';
  const standing = native.solvePlayerRigFrame({ ...g, elapsed: 0 }, p, undefined, undefined, selected);
  const sprite = (slot: string) => variantId
    ? selectedBank.hunterUserVariants[parts.find(part => part.slot === slot)!.id]
    : selectedBank.hunterBodyParts[slot];
  const carried = parts.find(part => part.slot === 'shield' || part.slot === 'held-trophy');
  const samples = [], clocks = [.35, .80, 1.08, 1.64, 1.82, 1.94];
  f.input.pressed.add('heal'); f.tick();
  let treatmentClock = 0;
  for (let index = 0; index < clocks.length; index++) {
    while (treatmentClock < clocks[index] - 1e-8) {
      const step = Math.min(1 / 60, clocks[index] - treatmentClock);
      f.tick(1, step); treatmentClock += step;
    }
    const treatment = sampleMedicompV270(p.medicompTreatment, { reducedMotion });
    const frame = native.solvePlayerRigFrame(g, p, undefined, undefined, selected);
    const palm = transformPoint(frame.bones.handBack, CANOPY_BACK_HAND_GRIP_V112), grip = medicompKitGripV274(frame);
    const x = 12 + index % 3 * 396, y = 82 + Math.floor(index / 3) * 348;
    card(x, y, 384, 336, treatment?.label.toUpperCase() ?? 'SOIN TERMINÉ · MAINS LIBRES',
      `${treatmentClock.toFixed(2)} s · ${treatment ? treatment.pain > .9 ? 'réaction douloureuse' : 'même appui sur le boîtier' : 'une charge utilisée'}`);
    let order = 0, kitIndex = -1, toolIndex = -1, backHandIndex = -1, frontHandIndex = -1, carriedDraws = 0;
    const observed = observeCanvasDraws((op, args, alpha) => {
      order++;
      if (op === 'roundRect' && args.join(',') === '-26,-8,52,23,3' && alpha > 1e-8) kitIndex = order;
      if (op === 'fillRect' && args[2] === 5 && args[3] === 3 && alpha > 1e-8) kitIndex = order;
      if (op === 'ellipse' && args.slice(0, 4).join(',') === '-4,0,7,4' && alpha > 1e-8) toolIndex = order;
      if (op === 'drawImage') {
        if (args[0] === sprite('hand-back')) backHandIndex = order;
        if (args[0] === sprite('hand-front')) frontHandIndex = order;
        if (carried && args[0] === selectedBank.hunterUserVariants[carried.id]) carriedDraws++;
      }
    });
    const paint = (target: CanvasRenderingContext2D) => {
      context.save(); context.beginPath(); context.rect(x + 8, y + 29, 368, 277); context.clip();
      context.translate(x + 192, y + 293); context.scale(2.4, 2.4);
      context.translate(-p.x - p.width / 2, -p.y - p.height);
      native.drawHunterLayered(target, g, loadout, selected, selectedBank, 1, reducedMotion); context.restore();
    };
    paint(observed);
    const first = digest([x + 8, y + 29, 368, 277]);
    g.paused = true; f.tick(3); g.paused = false;
    context.fillStyle = '#15231d'; context.fillRect(x + 8, y + 29, 368, 277); paint(context);
    const footDrift = Math.max(...['footFront', 'footBack'].map(foot =>
      Math.hypot(frame.bones[foot].e - standing.bones[foot].e, frame.bones[foot].f - standing.bones[foot].f)));
    samples.push({ elapsed: treatmentClock, treatment, palm, grip,
      palmError: Math.hypot(palm.x - grip.x, palm.y - grip.y), footDrift,
      kitIndex, toolIndex, backHandIndex, frontHandIndex, carriedDraws,
      pauseStable: first === digest([x + 8, y + 29, 368, 277]), digest: first });
  }
  return { png: canvas.toDataURL(), variantId, facing, reducedMotion, samples, sounds: f.sounds,
    charges: p.medicomps, health: p.health, maxHealth: p.maxHealth, treatmentComplete: !p.medicompTreatment,
    loadedParts: variantId ? Object.values(selectedBank.hunterUserVariants).filter(Boolean).length : 15,
    missing: selectedRenderer.missingAssets };
}
function medicalTailSheet() {
  begin(1000, 570, 'MÉDICOMP · RETOUR DE LA PINCE ET FERMETURE',
    'Deux instants du traitement réel : la pince rejoint le tiroir avant sa fermeture et le retour du corps au repos.');
  const f = newGame(), p = f.game.player, samples = [];
  f.input.pressed.add('heal'); f.tick();
  for (const [index, target] of [1.64, 1.82].entries()) {
    // Sample the treatment clock, not a second presentation timer. Stop exactly
    // on a phase boundary so the native transition loses no simulated remainder.
    for (let n = 0; n < 180; n++) {
      const current = sampleMedicompV270(p.medicompTreatment);
      if (!current) throw new Error('Treatment ended before the stow sample');
      if (current.elapsed >= target - 1e-8) break;
      f.tick(1, Math.min(1 / 60, target - current.elapsed, p.medicompTreatment.remainingSeconds));
    }
    const medical = sampleMedicompV270(p.medicompTreatment)!;
    const x = 12 + index * 494;
    card(x, 82, 482, 472, index ? '1,82 s · FERMETURE DU KIT' : '1,64 s · PINCE RENDUE AU TIROIR',
      index ? 'Outil rangé · fermeture puis redressement' : 'Tiroir encore ouvert · la main accompagne la pince');
    paintHunter(f.game, x + 250, 509, 3.25);
    const frame = native.solvePlayerRigFrame(f.game);
    samples.push({ elapsed: medical.elapsed, stage: medical.stage, kitOpen: medical.kitOpen,
      drawer: medical.drawer, toolReach: medical.toolReach, toolVisibility: medical.toolVisibility,
      settle: medical.settle, hand: frame.anchors.handGrip, kit: medicompKitAnchorV270(frame),
      digest: digest([x + 25, 115, 432, 399]) });
  }
  f.tick(12);
  return { png: canvas.toDataURL(), samples, sounds: f.sounds, health: p.health, maxHealth: p.maxHealth, charges: p.medicomps };
}

async function haulingSheet(variantId: string | null = null, facing: -1 | 1 = 1, reducedMotion = false) {
  begin(1200, 1030, reducedMotion ? 'SUSPENSION · PRISE STABLE EN MOUVEMENTS RÉDUITS' : 'SUSPENSION · DEUX TRACTIONS VERS LE SUPPORT RÉEL',
    'Dépeçage, portage et suspension admis par le jeu ; le corps monte au même crochet que le brin tenu à deux mains.');
  const selected = selectUserHunterVariant(appearance, variantId), parts = userHunterVariantParts(selected);
  if (selected.userVariant) selected.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
  const selectedRenderer = variantId ? await native.createModularHunterCanvasRenderer({ appearance: selected, loadout }) : renderer;
  const selectedBank = selectedRenderer.qaBank;
  selectedBank.flayedHumanV270 = bank.flayedHumanV270;
  const f = newGame(reducedMotion, false, { ...selected, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null });
  const g = f.game, p = g.player;
  Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing });
  g.world.climbables = [{ id: 'qa-haul-tree', x: p.x + p.width / 2 + facing * 46 - 164, y: 248,
    width: 132, height: 376, kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }];
  const enemy = native.makeEnemy('qa-haul-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: p.x + p.width / 2 + 30 - 20, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking'; native.damageEnemy(g, mission, enemy, 80, 'melee');
  const start = (action: 'flay' | 'carry' | 'hang') => {
    const support = native.riteRuntimeOptionsV112(g).supports[0];
    const admitted = startHuntRiteV77(g.huntRites, enemy.id, action, native.riteContextV77(g), { supportId: support.id });
    if (!admitted.accepted) throw new Error(admitted.message);
    g.huntRites = admitted.state; g.riteOperationDamageStart = g.damageTaken;
  };
  const tick = (seconds = .05) => { g.elapsed += seconds; native.updateHuntRitesV77(g, seconds); };
  start('flay'); for (let n = 0; n < 160 && g.huntRites.operation; n++) tick();
  start('carry'); native.syncCarcassTransportV112(g);
  const standing = native.solvePlayerRigFrame({ ...g, elapsed: 0 }, p, undefined, undefined, selected);
  const support = native.riteRuntimeOptionsV112(g).supports[0], duration = riteOperationSecondsV77('hang', enemy.archetype);
  start('hang');
  const samples = [], targets = [.08, .12, .305, .49, .675, 1];
  let frozen = false;
  const partSprite = (slot: string) => variantId
    ? selectedBank.hunterUserVariants[parts.find(part => part.slot === slot)!.id]
    : slot === 'chest' ? selectedBank.hunterArmor.knee : selectedBank.hunterBodyParts[slot];
  const carried = parts.find(part => part.slot === 'shield' || part.slot === 'held-trophy');
  for (let index = 0; index < targets.length; index++) {
    const target = targets[index] * duration;
    for (let n = 0; n < 160 && g.huntRites.operation && g.huntRites.operation.elapsed < target - 1e-8; n++) {
      tick(Math.min(.05, target - g.huntRites.operation.elapsed));
    }
    if (index === targets.length - 1 && g.huntRites.operation) tick(1e-8);
    const suspension = native.currentHuntSuspensionV271(g), frame = native.solvePlayerRigFrame(g, p, undefined, undefined, selected);
    if (index === 2) {
      const paused = JSON.stringify({ elapsed: g.elapsed, rites: g.huntRites, frame });
      g.paused = true; f.tick(30); g.paused = false;
      frozen = JSON.stringify({ elapsed: g.elapsed, rites: g.huntRites,
        frame: native.solvePlayerRigFrame(g, p, undefined, undefined, selected) }) === paused;
    }
    const cable = suspension ? huntSuspensionCableV271(suspension, frame) : null;
    const corpse = g.huntRites.corpses[0];
    const pose = describeSuspendedCorpseV270({ corpse, width: enemy.width, height: enemy.height, elapsed: g.elapsed, reducedMotion,
      hoist: suspension ? { support, progress: suspension.progress } : undefined });
    const x = 12 + index % 3 * 396, y = 82 + Math.floor(index / 3) * 472;
    card(x, y, 384, 458, ['PRISE DU BRIN', 'MAINS EN HAUT', 'PREMIÈRE TRACTION', 'REPRISE DE LA PRISE', 'DEUXIÈME TRACTION', 'ATTACHE CONFIRMÉE'][index],
      `${Math.round(targets[index] * 100)} % · ${suspension ? 'deux paumes sur le câble' : 'un reçu · mains libérées'}`);
    const commands: { op: ObservedPaint; args: unknown[] }[] = [];
    const observed = observeCanvasDraws((op, args) => commands.push({ op, args }));
    context.save(); context.beginPath(); context.rect(x + 6, y + 29, 372, 398); context.clip();
    context.translate(x + 192 - facing * 40, y + 406); context.scale(2.15, 2.15); context.translate(-p.x - p.width / 2, -p.y - p.height);
    context.strokeStyle = '#45614f'; context.lineWidth = .65; context.beginPath();
    context.moveTo(p.x - 35, p.y + p.height); context.lineTo(p.x + p.width + 62, p.y + p.height); context.stroke();
    native.drawHuntRiteCorpsesV77(context, g, selectedBank);
    native.drawHunterLayered(observed, g, loadout, selected, selectedBank, 1, reducedMotion); context.restore();
    const cableIndex = cable ? commands.findIndex((call, n) => call.op === 'moveTo' && call.args[0] === cable.anchor.x && call.args[1] === cable.anchor.y &&
      commands[n + 1]?.op === 'lineTo' && commands[n + 1].args[0] === cable.frontGrip.x && commands[n + 1].args[1] === cable.frontGrip.y &&
      commands[n + 2]?.op === 'lineTo' && commands[n + 2].args[0] === cable.backGrip.x && commands[n + 2].args[1] === cable.backGrip.y) : -1;
    const lastImage = (image: unknown) => commands.findLastIndex(command => command.op === 'drawImage' && command.args[0] === image);
    const footDrift = Math.max(...['footFront', 'footBack'].map(foot =>
      Math.hypot(frame.bones[foot].e - standing.bones[foot].e, frame.bones[foot].f - standing.bones[foot].f)));
    samples.push({ progress: suspension?.progress ?? 1, phase: suspension?.phase ?? 'confirmed', pose, cable,
      hand: frame.anchors.handGrip, footDrift, facing: frame.facing, digest: digest([x + 6, y + 29, 372, 398]),
      layers: { cable: cableIndex, armor: lastImage(partSprite('chest')), front: lastImage(partSprite('hand-front')), back: lastImage(partSprite('hand-back')) },
      carriedDraws: carried ? commands.filter(command => command.op === 'drawImage' && command.args[0] === selectedBank.hunterUserVariants[carried.id]).length : null });
  }
  return { png: canvas.toDataURL(), samples, frozen, variantId, reducedMotion, support, duration,
    loadedParts: variantId ? Object.values(selectedBank.hunterUserVariants).filter(Boolean).length : 15,
    missing: selectedRenderer.missingAssets, bodyCount: g.huntRites.corpses.length, enemyCount: g.enemies.length,
    receiptCount: g.huntRites.completedEventIds.filter((id: string) => id === `hang:${enemy.id}`).length,
    operationComplete: g.huntRites.operation === null };
}

function haulingCloakSheet() {
  begin(1200, 620, 'SUSPENSION · CÂBLE CONSERVÉ PENDANT LE DÉCAMOUFLAGE',
    'Rendu complet du jeu à 0,25 s : le crochet latéral reste dans les vrais tampons du camouflage, à droite comme à gauche.');
  const samples = [];
  for (const [index, facing] of ([1, -1] as const).entries()) {
    const f = newGame(), g = f.game, p = g.player;
    const playerX = facing > 0 ? 264 : 864;
    Object.assign(p, { x: playerX, y: 832, width: 72, height: 116, previousY: 832,
      grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing });
    g.world.floorY = 1000; g.world.width = 1600; g.world.minY = 0;
    g.world.platforms = [{ id: 'qa-haul-ledge', x: facing > 0 ? 250 : 838, y: 948, width: 112, height: 20, collision: 'solid' }];
    g.world.climbables = [{ id: 'qa-cloak-tree', x: facing > 0 ? 318 : 618, y: 600, width: 100, height: 400,
      kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }];
    const enemy = native.makeEnemy('qa-cloak-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
    Object.assign(enemy, { x: p.x + p.width / 2 + facing * 38 - 26, y: 876, width: 52, height: 72,
      health: 80, maxHealth: 80, scanned: true });
    g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking'; native.damageEnemy(g, mission, enemy, 80, 'melee');
    const support = native.riteRuntimeOptionsV112(g).supports[0];
    const start = (action: 'flay' | 'carry' | 'hang') => {
      const admitted = startHuntRiteV77(g.huntRites, enemy.id, action, native.riteContextV77(g), { supportId: support.id });
      if (!admitted.accepted) throw new Error(admitted.message);
      g.huntRites = admitted.state; g.riteOperationDamageStart = g.damageTaken;
    };
    const tick = () => { g.elapsed += .05; native.updateHuntRitesV77(g, .05); };
    start('flay'); for (let n = 0; n < 160 && g.huntRites.operation; n++) tick();
    start('carry'); native.syncCarcassTransportV112(g); p.cloaked = true;
    start('hang'); native.forceDecloak(g); for (let n = 0; n < 5; n++) tick();
    g.cameraX = facing > 0 ? 150 : 600; g.cameraY = 650; g.screenShake = 0; g.goreParticles = [];
    const suspension = native.currentHuntSuspensionV271(g);
    if (!suspension) throw new Error('Lateral native hang lost admission');
    const performance = getHuntFacePerformance(g);
    const cloak = sampleYautjaCloakV267({ profile: selectedYautjaCloakProfile(appearance), cloaked: p.cloaked,
      now: g.elapsed, changedAt: performance.cloakAt, fromAmount: performance.cloakFrom, rupture: performance.cloakRupture });
    const screenGuide = { x: support.x - g.cameraX, y: support.y - g.cameraY };
    const scene = document.createElement('canvas'); scene.width = 1280; scene.height = 720;
    const sceneContext = scene.getContext('2d', { willReadFrequently: true })!;
    const buffers: { x: number; y: number; width: number; height: number; guideAlphaPixels: number }[] = [];
    const observed = observeCanvasDraws((op, args) => {
      if (op !== 'drawImage' || args.length !== 9 || !(args[0] instanceof HTMLCanvasElement)) return;
      const [source, sx, sy, sw, sh, dx, dy, dw, dh] = args as [HTMLCanvasElement, number, number, number, number, number, number, number, number];
      if (sx !== 0 || sy !== 0 || sw !== source.width || sh !== source.height || dw <= 0 || dh <= 0) return;
      const x = Math.round((screenGuide.x - dx) * sw / dw), y = Math.round((screenGuide.y - dy) * sh / dh);
      let guideAlphaPixels = 0;
      if (x >= 4 && y >= 4 && x + 5 <= sw && y + 5 <= sh) {
        const rgba = source.getContext('2d')!.getImageData(x - 4, y - 4, 9, 9).data;
        for (let at = 3; at < rgba.length; at += 4) if (rgba[at] > 0) guideAlphaPixels++;
      }
      buffers.push({ x: dx, y: dy, width: dw, height: dh, guideAlphaPixels });
    }, sceneContext);
    native.renderGame(observed, g, mission, loadout, appearance, bank, 0, 1, false);
    const x = 12 + index * 594;
    card(x, 82, 582, 522, facing > 0 ? 'CROCHET LATÉRAL À DROITE' : 'CROCHET LATÉRAL À GAUCHE',
      'Camouflage en transition · guide et brin présents dans le tampon réel');
    context.drawImage(scene, 25, 115, 400, 320, x + 11, 124, 560, 448);
    const priorLeft = p.x - p.width * 1.15 - 12, priorRight = p.x + p.width * 2.15 + 12;
    samples.push({ facing, support: { x: support.x, y: support.y }, screenGuide, progress: suspension.progress,
      cloakAmount: cloak.cloakAmount, buffers, outsidePreviousBounds: support.x < priorLeft || support.x > priorRight,
      oldGap: facing > 0 ? support.x - priorRight : priorLeft - support.x,
      digest: digest([x + 11, 124, 560, 448]) });
  }
  return { png: canvas.toDataURL(), samples };
}
function suspendedSheet(reducedMotion = false, reducedGore = false) {
  begin(1000, 520, 'CORPS SUSPENDU · ANCRAGE ET CÂBLE', 'Même support confirmé, deux instants de simulation ; sprite humain réservé au corps humain écorché.');
  const f = newGame(reducedMotion, reducedGore), g = f.game;
  const corpse = { id: 'qa-hanged-body', sourceEnemyId: 'mercenary', kind: 'human', x: 180, y: 162,
    defeatedAt: 0, erased: false, supportId: 'qa-confirmed-ceiling', hangingAt: { x: 180, y: 80 }, suspendedAtV270: 0,
    flayed: true, marked: false, analyzed: false };
  g.enemies = [{ id: corpse.id, archetype: corpse.sourceEnemyId, x: 150, y: 100, width: 60, height: 110,
    alive: false, active: true, health: 0, maxHealth: 100, kind: 'guard', facing: 1 }];
  g.huntRites.corpses = [corpse];
  const poses = [], hashes = [];
  for (let i = 0; i < 3; i++) {
    g.elapsed = [.30, .95, .95][i]; g.reducedGore = i === 2 ? true : reducedGore;
    const x = 12 + i * 330;
    card(x, 82, 318, 422, i === 2 ? 'VIOLENCE RÉDUITE' : `CÂBLE · t=${g.elapsed.toFixed(2)} s`, 'Point d’attache fixe · corps indépendant');
    context.save(); context.translate(x + 154, 145); context.scale(3.55, 3.55); context.translate(-180, -80);
    context.strokeStyle = '#6f7a70'; context.lineWidth = 3; context.beginPath(); context.moveTo(143, 80); context.lineTo(217, 80); context.stroke();
    native.drawHuntRiteCorpsesV77(context, g, bank); context.restore();
    poses.push(describeSuspendedCorpseV270({ corpse, width: 60, height: 110, elapsed: g.elapsed, reducedMotion }));
    hashes.push(digest([x + 40, 130, 230, 330]));
  }
  return { png: canvas.toDataURL(), poses, hashes };
}

function suspendedDripSheetV274() {
  begin(1200, 620, 'CORPS SUSPENDU · LE SANG SUIT LA SÉPARATION',
    'Gouttes émises par le rite natif : tête avant séparation, cou pendant la levée, même cou après le reçu.');
  const f = newGame(), g = f.game, p = g.player;
  Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: 1 });
  g.world.climbables = [{ id: 'qa-drip-tree', x: 1000, y: 248, width: 132, height: 376,
    kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }];
  const enemy = native.makeEnemy('qa-drip-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking'; native.damageEnemy(g, mission, enemy, 80, 'melee');
  const start = (action: 'flay' | 'carry' | 'hang' | 'harvest-skull') => {
    const support = native.riteRuntimeOptionsV112(g).supports[0];
    const result = startHuntRiteV77(g.huntRites, enemy.id, action, native.riteContextV77(g), { supportId: support.id });
    if (!result.accepted) throw new Error(result.message);
    g.huntRites = result.state; g.riteOperationDamageStart = g.damageTaken;
  };
  // Keep the emitted particle at its exact source for measurement. This fixture
  // advances native rites, and deliberately does not integrate fluid flight.
  const tick = () => { g.elapsed += .01; native.updateHuntRitesV77(g, .01); };
  for (const action of ['flay', 'carry', 'hang'] as const) {
    start(action); for (let n = 0; n < 800 && g.huntRites.operation; n++) tick();
    native.syncCarcassTransportV112(g);
  }
  start('harvest-skull');
  const samples = [];
  for (let index = 0; index < 3; index++) {
    if (index === 1) for (let n = 0; n < 800 && (native.currentHuntFieldWorkV112(g)?.progress ?? 1) < .50; n++) tick();
    if (index === 2) for (let n = 0; n < 800 && g.huntRites.operation; n++) tick();
    g.goreParticles = [];
    for (let n = 0; n < 80 && !g.goreParticles.some((drop: { velocityY: number }) => drop.velocityY > 0); n++) tick();
    const drop = g.goreParticles.find((particle: { velocityY: number }) => particle.velocityY > 0);
    if (!drop) throw new Error('The finite native suspended-body drip did not emit.');
    const corpse = g.huntRites.corpses[0];
    const pose = describeSuspendedCorpseV270({ corpse, width: enemy.width, height: enemy.height, elapsed: g.elapsed })!;
    const work = native.currentHuntFieldWorkV112(g), receipts = g.huntRites.completedEventIds.filter((id: string) => id === `harvest-skull:${enemy.id}`).length;
    const expected = index ? pose.neck : pose.head, x = 12 + index * 396;
    card(x, 82, 384, 516, ['AVANT LA SÉPARATION', 'TÊTE LEVÉE · REÇU ENCORE ABSENT', 'APRÈS LE REÇU'][index],
      `${work ? Math.round(work.progress * 100) + ' % du geste' : 'prélèvement terminé'} · goutte ${index ? 'au cou' : 'à la tête'}`);
    context.save(); context.beginPath(); context.rect(x + 8, 118, 368, 444); context.clip();
    context.translate(x + 190, 145); context.scale(4.5, 4.5); context.translate(-pose.anchor.x, -pose.anchor.y);
    context.strokeStyle = '#6f7a70'; context.lineWidth = 2;
    context.beginPath(); context.moveTo(pose.anchor.x - 37, pose.anchor.y); context.lineTo(pose.anchor.x + 37, pose.anchor.y); context.stroke();
    native.drawHuntRiteCorpsesV77(context, g, bank); drawHuntBloodV270(context, [drop]);
    context.strokeStyle = '#ddc78c'; context.lineWidth = .4;
    context.beginPath(); context.arc(drop.x, drop.y, 3.2, 0, Math.PI * 2); context.stroke(); context.restore();
    samples.push({ progress: work?.progress ?? 1, receipts, anchor: pose.anchor, head: pose.head, neck: pose.neck,
      drop: { x: drop.x, y: drop.y, fluid: drop.fluid }, expected,
      sourceError: Math.hypot(drop.x - expected.x, drop.y - expected.y) });
  }
  return { png: canvas.toDataURL(), samples };
}
function trophiesSheet(reducedMotion = false) {
  begin(1000, 580, 'TROPHÉES · TÊTE ET COLONNE ARTICULÉE', 'Crâne humain dédié, cou enregistré et huit segments liés ; trophée Cryostalker conservé avec sa texture exacte.');
  const hashes = [], joints = [];
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const x = 12 + col * 494, y = 82 + row * 244, elapsed = [.26, .93][col];
    card(x, y, 482, 232, row ? `CRYOSTALKER · t=${elapsed.toFixed(2)} s` : `HUMAIN · t=${elapsed.toFixed(2)} s`);
    if (!row) {
      drawArticulatedTrophyV270(context, { skull: bank.humanSkullV270, spine: bank.hunterTrophies['trophy-spine'] },
        { anchor: { x: x + 242, y: y + 90 }, size: 145, elapsed, progress: .4, facing: 1, reducedMotion, partId: 'skull-and-spine',
          skullSource: HUMAN_SKULL_ART_V270.source, neckSource: HUMAN_SKULL_ART_V270.neckSource });
      joints.push(solveTrophySpineV270({ anchor: { x: 0, y: 0 }, length: 95.7, elapsed, progress: .4, reducedMotion }));
    } else native.drawNamedTrophyAtAnchor(context, bank, { definitionId: 'trophy-cryostalker', partId: 'skull-and-spine' },
      { x: x + 242, y: y + 125 }, 1, 1.9, 0, { elapsed, progress: .4, reducedMotion });
    hashes.push(digest([x + 40, y + 35, 402, 175]));
  }
  return { png: canvas.toDataURL(), hashes, joints };
}
function harvestSheet(reducedGore = false) {
  begin(1200, 760, 'PRÉLÈVEMENT HUMAIN · GESTE ET CORPS PERSISTANT',
    'Geste admis et avancé par les règles réelles ; comparaison du même corps suspendu avant et après le reçu.');
  const f = newGame(false, reducedGore), g = f.game, p = g.player;
  Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0 });
  const enemy = native.makeEnemy('qa-human-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking';
  native.damageEnemy(g, mission, enemy, 80, 'melee');
  const start = (action: 'flay' | 'harvest-skull') => {
    const result = startHuntRiteV77(g.huntRites, enemy.id, action, native.riteContextV77(g));
    if (!result.accepted) throw new Error(result.message);
    g.huntRites = result.state; g.riteOperationDamageStart = g.damageTaken;
  };
  const tick = () => { g.elapsed += .05; native.updateHuntRitesV77(g, .05); };
  start('flay'); for (let i = 0; i < 160 && g.huntRites.operation; i++) tick();
  if (!g.huntRites.corpses[0].flayed) throw new Error('Native flay did not complete');
  const priorRites = structuredClone(g.huntRites);
  g.goreParticles = []; start('harvest-skull');
  const samples = [], duration = riteOperationSecondsV77('harvest-skull', enemy.archetype);
  for (let i = 0; i < 3; i++) {
    const target = [.30, .62, .86][i] * duration;
    for (let n = 0; n < 100 && g.huntRites.operation?.elapsed < target; n++) tick();
    const x = 12 + i * 396, y = 82;
    card(x, y, 384, 322, ['INCISION', 'DÉTACHEMENT', 'LEVÉE DE LA COLONNE'][i],
      `${((g.huntRites.operation?.elapsed ?? 0) / duration * 100).toFixed(0)} % · action native harvest-skull`);
    context.save(); context.beginPath(); context.rect(x + 8, y + 28, 368, 262); context.clip();
    context.translate(x + 154, y + 280); context.scale(2.5, 2.5); context.translate(-p.x - p.width / 2, -p.y - p.height);
    const images: unknown[] = [];
    const observed = observeCanvasDraws((op, args) => { if (op === 'drawImage') images.push(args[0]); });
    native.drawHuntRiteCorpsesV77(observed, g, bank);
    native.drawHunterLayered(observed, g, loadout, appearance, bank, 1, g.reducedMotionV270);
    context.restore();
    samples.push({ progress: (g.huntRites.operation?.elapsed ?? 0) / duration,
      digest: digest([x + 8, y + 28, 368, 262]), hand: native.solvePlayerRigFrame(g).anchors.handGrip,
      layers: layerOrder(images, bank.hunterBodyParts['thigh-front'], bank.hunterArmor.knee,
        bank.humanSkullV270, bank.hunterBodyParts['hand-front']) });
  }
  for (let n = 0; n < 160 && g.huntRites.operation; n++) tick();
  const afterRites = structuredClone(g.huntRites), hashes = [];
  // Rendering comparison only: both snapshots share the same confirmed support
  // and clock, isolating the visual effect of the real extraction receipt.
  for (let i = 0; i < 3; i++) {
    g.huntRites = structuredClone(i === 0 ? priorRites : afterRites);
    const corpse = g.huntRites.corpses[0];
    Object.assign(corpse, { x: 180, y: 162, supportId: 'qa-confirmed-ceiling', hangingAt: { x: 180, y: 80 }, suspendedAtV270: 0 });
    g.reducedMotionV270 = true; g.reducedGore = i === 2 ? true : reducedGore;
    const x = 12 + i * 396, y = 416;
    card(x, y, 384, 322, ['AVANT LE PRÉLÈVEMENT', 'APRÈS LE REÇU UNIQUE', 'APRÈS · VIOLENCE RÉDUITE'][i], 'Même corps et même ancrage · comparaison à pose identique');
    context.save(); context.translate(x + 192, y + 57); context.scale(2.9, 2.9); context.translate(-180, -80);
    context.strokeStyle = '#6f7a70'; context.lineWidth = 3; context.beginPath(); context.moveTo(143, 80); context.lineTo(217, 80); context.stroke();
    native.drawHuntRiteCorpsesV77(context, g, bank); context.restore();
    hashes.push(digest([x + 30, y + 35, 324, 247]));
  }
  return { png: canvas.toDataURL(), samples, hashes,
    receiptCount: afterRites.completedEventIds.filter((id: string) => id === `harvest-skull:${enemy.id}`).length,
    skulls: afterRites.specimensV112.filter((item: { partId: string }) => item.partId === 'skull').length,
    operationComplete: afterRites.operation === null };
}
async function fieldAnatomySheet() {
  begin(1280, 850, 'ANATOMIES PERSONNALISÉES · CONTACT ET MAINS LIBRES',
    'Textures originales chargées par le moteur ; geste natif, pieds fixes, rangement des accessoires puis interruption réelle.');
  const variants = [['series03-bone-shield-spear', 'shield', 'BOUCLIER OSSEUX'],
    ['series03-gold-trophy-red-cape', 'held-trophy', 'TROPHÉE PORTÉ']] as const;
  const evidence = [];
  for (let row = 0; row < variants.length; row++) {
    const [variantId, carriedSlot, title] = variants[row];
    const selected = selectUserHunterVariant(appearance, variantId);
    const parts = userHunterVariantParts(selected), carried = parts.find(part => part.slot === carriedSlot)!;
    selected.userVariant!.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
    const customRenderer = await native.createModularHunterCanvasRenderer({ appearance: selected, loadout });
    const customBank = customRenderer.qaBank;
    customBank.flayedHumanV270 = bank.flayedHumanV270; customBank.humanSkullV270 = bank.humanSkullV270;
    customBank.hunterTrophies['trophy-spine'] = bank.hunterTrophies['trophy-spine'];
    const f = newGame(false, false, { ...selected, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null });
    const g = f.game, p = g.player;
    Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
      grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: 1 });
    const enemy = native.makeEnemy('qa-anatomy-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
    Object.assign(enemy, { x: p.x + p.width / 2 + 30 - 20, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
    g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking'; native.damageEnemy(g, mission, enemy, 80, 'melee');
    const start = (action: 'flay' | 'harvest-skull') => {
      const result = startHuntRiteV77(g.huntRites, enemy.id, action, native.riteContextV77(g));
      if (!result.accepted) throw new Error(result.message);
      g.huntRites = result.state; g.riteOperationDamageStart = g.damageTaken;
    };
    const tick = () => { g.elapsed += .05; native.updateHuntRitesV77(g, .05); };
    start('flay'); for (let n = 0; n < 160 && g.huntRites.operation; n++) tick();
    if (!g.huntRites.corpses[0].flayed) throw new Error('Custom anatomy did not complete its native flay');
    const standing = native.solvePlayerRigFrame({ ...g, elapsed: 0 }, p, undefined, undefined, selected);
    const duration = riteOperationSecondsV77('harvest-skull', enemy.archetype), frames = [];
    for (let col = 0; col < 4; col++) {
      if (col === 1) start('harvest-skull');
      if (col === 1 || col === 2) for (let n = 0; n < 160 && g.huntRites.operation?.elapsed < (col === 1 ? .3 : .62) * duration; n++) tick();
      if (col === 3) { g.damageTaken++; tick(); }
      const x = 12 + col * 317, y = 82 + row * 378;
      card(x, y, 305, 366, `${title} · ${['REPOS', 'INCISION', 'DÉTACHEMENT', 'INTERRUPTION'][col]}`,
        ['Accessoire visible', 'Outil contre le corps · appuis conservés', 'Crâne devant le genou · main au premier plan', 'Accessoire rendu · aucune prise accordée'][col]);
      let carriedDraws = 0, skullDraws = 0, bladeVisible = false;
      const images: unknown[] = [];
      const observed = observeCanvasDraws((op, args, alpha) => {
        if (op === 'drawImage') {
          images.push(args[0]);
          if (args[0] === customBank.hunterUserVariants[carried.id]) carriedDraws++;
          if (args[0] === customBank.humanSkullV270) skullDraws++;
        } else if (args[0] === -4 && args[1] === -2.5 && args[2] === 7 && args[3] === 5 && alpha > 0) bladeVisible = true;
      });
      context.save(); context.beginPath(); context.rect(x + 6, y + 29, 293, 302); context.clip();
      context.translate(x + 127, y + 310); context.scale(2.35, 2.35); context.translate(-p.x - p.width / 2, -p.y - p.height);
      context.strokeStyle = '#45614f'; context.lineWidth = .65; context.beginPath();
      context.moveTo(p.x - 35, p.y + p.height); context.lineTo(p.x + p.width + 62, p.y + p.height); context.stroke();
      native.drawHuntRiteCorpsesV77(observed, g, customBank);
      native.drawHunterLayered(observed, g, loadout, selected, customBank, 1, false); context.restore();
      const frame = native.solvePlayerRigFrame(g, p, undefined, undefined, selected);
      const footDrift = Math.max(...['footFront', 'footBack'].map(foot =>
        Math.hypot(frame.bones[foot].e - standing.bones[foot].e, frame.bones[foot].f - standing.bones[foot].f)));
      frames.push({ progress: g.huntRites.operation ? g.huntRites.operation.elapsed / duration : null,
        hand: frame.anchors.handGrip, footDrift, carriedDraws, skullDraws, bladeVisible, digest: digest([x + 6, y + 29, 293, 302]),
        layers: layerOrder(images, customBank.hunterUserVariants[parts.find(part => part.slot === 'thigh-front')!.id],
          customBank.hunterUserVariants[parts.find(part => part.slot === 'chest')!.id], customBank.humanSkullV270,
          customBank.hunterUserVariants[parts.find(part => part.slot === 'hand-front')!.id]) });
    }
    evidence.push({ variantId, loadedParts: Object.values(customBank.hunterUserVariants).filter(Boolean).length,
      missing: customRenderer.missingAssets, frames, interrupted: g.huntRites.operation === null,
      skullReceipts: g.huntRites.completedEventIds.filter((id: string) => id === `harvest-skull:${enemy.id}`).length });
  }
  return { png: canvas.toDataURL(), evidence };
}
function fieldworkContactSheetV272(action: 'flay' | 'harvest-skull' = 'harvest-skull', reducedMotion = false, facing: -1 | 1 = 1) {
  begin(1200, 790, action === 'flay' ? 'DÉPEÇAGE · COUPES CONTRÔLÉES' : 'TROPHÉE · APPUI, SÉPARATION ET LEVÉE',
    reducedMotion ? 'Mouvements réduits : contacts stables ; les coupes, sons et reçus suivent le temps réel du rite.' :
      'La paume maintient le corps puis se libère ; la lame, les sons et les éclaboussures partagent les mêmes temps forts.');
  const f = newGame(reducedMotion), g = f.game, p = g.player;
  Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing });
  const enemy = native.makeEnemy('qa-contact-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: p.x + p.width / 2 + facing * 30 - 20, y: 564, width: 40, height: 60,
    health: 80, maxHealth: 80, scanned: true });
  g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking'; native.damageEnemy(g, mission, enemy, 80, 'melee');
  const start = (selected: 'flay' | 'harvest-skull') => {
    const result = startHuntRiteV77(g.huntRites, enemy.id, selected, native.riteContextV77(g));
    if (!result.accepted) throw new Error(result.message);
    g.huntRites = result.state; g.riteOperationDamageStart = g.damageTaken;
  };
  const tick = (seconds = 1 / 60) => {
    g.elapsed += seconds; native.updateHuntRitesV77(g, seconds);
    g.goreParticles = stepHuntBloodV270(g.goreParticles, seconds, g.world);
  };
  if (action === 'harvest-skull') {
    start('flay'); for (let n = 0; n < 800 && g.huntRites.operation; n++) tick();
    if (!g.huntRites.corpses[0].flayed) throw new Error('Preparation must be confirmed before the skull sequence.');
  }
  g.goreParticles = []; g.soundEvents = [];
  const standing = native.solvePlayerRigFrame({ ...g, elapsed: 0 }); start(action);
  const targets = action === 'harvest-skull' ? [.20, .29, .445, .53, .70, .86] : [.22, .30, .42, .50, .66, .76];
  const names = action === 'harvest-skull' ? ['COUPE 1', 'COUPE 2', 'SÉPARATION', 'LEVÉE', 'MAIN LIBÉRÉE', 'PRISE ARTICULÉE'] :
    ['COUPE 1 · ENTRÉE', 'COUPE 1 · SORTIE', 'COUPE 2 · ENTRÉE', 'COUPE 2 · SORTIE', 'COUPE 3 · ENTRÉE', 'COUPE 3 · SORTIE'];
  const samples = [];
  for (let index = 0; index < targets.length; index++) {
    for (let n = 0; n < 800; n++) {
      const current = native.currentHuntFieldWorkV112(g);
      if (!current || current.progress + 1e-8 >= targets[index]) break;
      tick(Math.min(1 / 60, (targets[index] - current.progress) * current.duration));
    }
    const work = native.currentHuntFieldWorkV112(g);
    if (!work) throw new Error('The operation ended before its contact sample.');
    const frame = native.solvePlayerRigFrame(g), palm = transformPoint(frame.bones.handBack, CANOPY_BACK_HAND_GRIP_V112);
    const x = 12 + index % 3 * 396, y = 82 + Math.floor(index / 3) * 348;
    card(x, y, 384, 336, names[index], `${Math.round(work.progress * 100)} % · ${work.braceWeight > .99 ? 'paume en appui' : work.braceWeight > 0 ? 'appui relâché progressivement' : 'main libre'}`);
    const images: unknown[] = [];
    let handlePaintIndex = -1, paintIndex = 0, lastHandIndex = -1;
    const observed = observeCanvasDraws((op, args, alpha) => {
      paintIndex++;
      if (op === 'drawImage') {
        images.push(args[0]);
        if (args[0] === bank.hunterBodyParts['hand-front']) lastHandIndex = paintIndex;
      }
      if (op === 'fillRect' && args.join(',') === '-4,-2.5,7,5' && alpha > 0) handlePaintIndex = paintIndex;
    });
    context.save(); context.beginPath(); context.rect(x + 8, y + 29, 368, 277); context.clip();
    context.translate(x + (facing === 1 ? 155 : 229), y + 293); context.scale(2.4, 2.4);
    context.translate(-p.x - p.width / 2, -p.y - p.height);
    context.strokeStyle = '#45614f'; context.lineWidth = .65; context.beginPath();
    context.moveTo(p.x - 55, p.y + p.height); context.lineTo(p.x + p.width + 55, p.y + p.height); context.stroke();
    native.drawHuntRiteCorpsesV77(observed, g, bank);
    drawHuntBloodV270(observed, g.goreParticles, { reducedMotion });
    native.drawHunterLayered(observed, g, loadout, appearance, bank, 1, reducedMotion);
    context.restore();
    const footDrift = Math.max(...['footFront', 'footBack'].map(foot =>
      Math.hypot(frame.bones[foot].e - standing.bones[foot].e, frame.bones[foot].f - standing.bones[foot].f)));
    samples.push({ progress: work.progress, stroke: work.stroke, hand: frame.anchors.handGrip, palm, bracePoint: work.bracePoint,
      braceWeight: work.braceWeight, braceError: Math.hypot(palm.x - work.bracePoint.x, palm.y - work.bracePoint.y),
      bladeVisibility: work.bladeVisibility, footDrift, handlePaintIndex, lastHandIndex,
      bloodParticles: g.goreParticles.length, digest: digest([x + 8, y + 29, 368, 277]),
      layers: layerOrder(images, bank.hunterBodyParts['thigh-front'], bank.hunterArmor.knee,
        bank.humanSkullV270, bank.hunterBodyParts['hand-front']) });
  }
  for (let n = 0; n < 800 && g.huntRites.operation; n++) tick();
  return { png: canvas.toDataURL(), action, reducedMotion, facing, samples,
    receipts: g.huntRites.completedEventIds.filter((id: string) => id === `${action}:${enemy.id}`).length,
    sounds: g.soundEvents.filter((sound: string) => sound === 'field-work' || sound === 'field-secure'),
    operationComplete: g.huntRites.operation === null };
}
function bloodSheet(reducedMotion = false, reducedGore = false, settled = false) {
  begin(1000, 500, settled ? 'FLUIDES · DÉPÔTS SUR LES SURFACES' : 'FLUIDES · PROJECTION À L’IMPACT',
    'Rouge humain · vert Yautja émissif · fluide acide non émissif · synthétique clair.');
  const evidence = [];
  const fluids = ['human', 'yautja', 'xenomorph', 'synthetic'] as const;
  for (let i = 0; i < fluids.length; i++) {
    const fluid = fluids[i], x = 12 + i * 248;
    card(x, 82, 236, 400, fluid.toUpperCase(), reducedGore ? 'Traces réduites' : i === 1 ? 'Fluorescence propre au sang Yautja' : 'Sans émission lumineuse');
    const origin = { x: 65, y: 55 };
    let particles = createHuntBloodBurstV270({ ...origin, source: fluid, intensity: 'trophy', seed: 319, reducedMotion, reducedGore });
    for (let frame = 0; frame < (reducedMotion ? 5 : settled ? 54 : 17); frame++) particles = stepHuntBloodV270(particles, 1 / 60, { floorY: 165, platforms: [{ x: 0, y: 115, width: 130 }] });
    context.save(); context.beginPath(); context.rect(x + 12, 120, 214, 310); context.clip();
    context.translate(x + 12, 125); context.scale(1.63, 1.63);
    context.fillStyle = '#3a4540'; context.fillRect(0, 115, 130, 6);
    context.fillStyle = '#263a2e'; context.fillRect(0, 165, 130, 3);
    drawHuntBloodV270(context, particles, { reducedGore, reducedMotion }); context.restore();
    evidence.push({ fluid, profile: huntBloodProfileV270(fluid), count: particles.length,
      settled: particles.filter(p => p.settled).map(p => p.surfaceY), stationary: particles.every(p => p.stationary),
      digest: digest([x + 12, 120, 214, 310]) });
  }
  return { png: canvas.toDataURL(), evidence };
}

/** Exercise collisions through stepGame, including the cover list assembled by
 * HuntCanvas. Only the initial trajectories and small obstacle layout are QA
 * fixtures; flight, attachment, destruction and paint are production code. */
function bloodSurfaceSheetV275() {
  begin(1200, 900, 'SANG · IMPACTS SUR LES MURS ET LES PLAFONDS',
    'Simulation native : premier contact, traces orientées, support mobile et couverture détruite.');
  const samples = [];
  for (const [index, scenario] of ['wall', 'ceiling', 'one-way', 'moving', 'cover', 'destroyed-cover'].entries()) {
    const f = newGame(), g = f.game;
    g.phase = 'tracking';
    const ceiling = scenario === 'ceiling', cover = scenario.endsWith('cover');
    const obstacle = { id: 'qa-blood-obstacle', x: ceiling ? 1040 : 1100, y: 350,
      width: ceiling ? 150 : 24, height: ceiling ? 20 : 160,
      material: 'metal', routeId: 'forest-floor', collision: scenario === 'one-way' ? 'one-way' : 'solid',
      noiseMultiplier: 1, trackPersistence: 1, protection: .8, approach: 'either', destructible: true };
    g.world = { ...g.world, floorY: 624, platforms: cover ? [] : [obstacle], covers: cover ? [obstacle] : [] };
    const source = scenario === 'ceiling' || scenario === 'cover' ? 'yautja' : 'human';
    const particle = createHuntBloodBurstV270({ x: ceiling ? 1100 : 1060, y: ceiling ? 400 : 420,
      source, intensity: 'drip', seed: 275 })[0];
    Object.assign(particle, { radius: 3, spread: 2.8, velocityX: ceiling ? 0 : 900,
      velocityY: ceiling ? -900 : 0, life: 3, maxLife: 3 });
    g.goreParticles = [particle];
    f.tick(1, .1);
    const impact = { ...g.goreParticles[0] };
    if (scenario === 'moving') {
      g.world.platforms = [{ ...obstacle, x: obstacle.x + 20, y: obstacle.y + 15 }];
      f.tick();
    } else if (scenario === 'destroyed-cover') {
      g.brokenPillarIds.add(obstacle.id); f.tick(1, .05);
    }
    const result = { ...g.goreParticles[0] }, beforePause = JSON.stringify(g.goreParticles);
    g.paused = true; f.tick(3, .1);
    const pauseStable = beforePause === JSON.stringify(g.goreParticles);
    const x = 12 + index % 3 * 396, y = 82 + Math.floor(index / 3) * 402;
    const title = ['MUR SOLIDE', 'SOUS LE PLAFOND', 'PLATEFORME TRAVERSABLE',
      'PAROI DÉPLACÉE', 'COUVERTURE INTACTE', 'COUVERTURE DÉTRUITE'][index];
    const detail = ['La projection reste du côté de l’impact', 'La trace épouse le dessous',
      'La projection traverse le côté libre', 'La trace suit le support',
      'Même obstacle que les projectiles', 'La trace tombe sans renouveler sa durée'][index];
    card(x, y, 384, 390, title, detail);
    const paint = () => {
      context.save(); context.beginPath(); context.rect(x + 12, y + 34, 360, 312); context.clip();
      context.translate(x + 12, y + 36); context.scale(1.9, 1.9); context.translate(-1030, -340);
      context.fillStyle = '#303d36';
      for (const surface of [...g.world.platforms, ...g.world.covers]) {
        if (g.brokenPillarIds.has(surface.id)) continue;
        context.fillRect(surface.x, surface.y, surface.width, surface.height);
        context.strokeStyle = '#677668'; context.lineWidth = .6;
        context.strokeRect(surface.x, surface.y, surface.width, surface.height);
      }
      context.strokeStyle = '#819175'; context.lineWidth = .7; context.setLineDash([2, 4]);
      context.beginPath(); context.moveTo(particle.x, particle.y); context.lineTo(impact.x, impact.y);
      context.stroke(); context.setLineDash([]);
      drawHuntBloodV270(context, g.goreParticles); context.restore();
    };
    paint();
    const first = digest([x + 12, y + 34, 360, 312]);
    context.fillStyle = '#15231d'; context.fillRect(x + 12, y + 34, 360, 312); paint();
    samples.push({ scenario, source, impact, result, pauseStable,
      paintStable: first === digest([x + 12, y + 34, 360, 312]),
      count: g.goreParticles.length });
  }
  return { png: canvas.toDataURL(), samples };
}

/** Capture the matrices actually painted by the native suspended-body path.
 * No separate drawing model is used for the elbow attachment evidence. */
function suspendedArticulationSheetV273(reducedMotion = false) {
  begin(1200, 650, 'SUSPENSION · ARTICULATION DES AVANT-BRAS',
    'Même sprite, mêmes coudes et même câble ; mouvement amorti selon le temps de simulation.');
  const f = newGame(reducedMotion), g = f.game;
  const corpse = { id: 'qa-articulated-body', sourceEnemyId: 'mercenary', kind: 'human', x: 180, y: 162,
    defeatedAt: 0, erased: false, supportId: 'qa-confirmed-ceiling', hangingAt: { x: 180, y: 80 }, suspendedAtV270: 0,
    flayed: true, marked: false, analyzed: false };
  g.enemies = [{ id: corpse.id, archetype: corpse.sourceEnemyId, x: 150, y: 100, width: 60, height: 110,
    alive: false, active: true, health: 0, maxHealth: 100, kind: 'guard', facing: 1 }];
  g.huntRites.corpses = [corpse];
  const samples = [];
  for (let index = 0; index < 3; index++) {
    g.elapsed = [.30, .95, 2.10][index];
    const x = 12 + index * 396;
    card(x, 82, 384, 548, `t = ${g.elapsed.toFixed(2)} s`, reducedMotion ? 'Mouvements réduits · pose stable' : 'Tronc et tête liés au câble · avant-bras libres');
    const draws: { source: number[]; matrix: number[] }[] = [];
    const observed = observeCanvasDraws((op, args) => {
      if (op === 'drawImage' && args[0] === bank.flayedHumanV270) {
        const m = context.getTransform();
        draws.push({ source: args.slice(1, 5) as number[], matrix: [m.a, m.b, m.c, m.d, m.e, m.f] });
      }
    });
    const paint = () => {
      context.save(); context.translate(x + 190, 145); context.scale(4.5, 4.5); context.translate(-180, -80);
      context.strokeStyle = '#6f7a70'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(143, 80); context.lineTo(217, 80); context.stroke();
      native.drawHuntRiteCorpsesV77(observed, g, bank); context.restore();
    };
    paint();
    const before = JSON.stringify(g.huntRites), first = digest([x + 12, 125, 360, 460]);
    // Repaint on the same opaque backing: a paused frame must be identical.
    context.fillStyle = '#15231d'; context.fillRect(x + 12, 125, 360, 460);
    paint();
    const pose = describeSuspendedCorpseV270({ corpse, width: 60, height: 110, elapsed: g.elapsed, reducedMotion });
    samples.push({ pose, draws: draws.slice(0, draws.length / 2), digest: first,
      pauseStable: first === digest([x + 12, 125, 360, 460]), stateUnchanged: before === JSON.stringify(g.huntRites) });
  }
  return { png: canvas.toDataURL(), reducedMotion, samples };
}

function trophyGravitySheetV273(reducedMotion = false) {
  begin(1200, 680, 'TROPHÉE · LA COLONNE RETOMBE SOUS LE CRÂNE',
    'Prise du crâne inchangée ; articulation dans le repère du monde, deux orientations du poignet et deux sens.');
  const samples = [];
  for (let index = 0; index < 4; index++) {
    const facing: -1 | 1 = index % 2 ? -1 : 1, rotation = index < 2 ? .55 : -.55;
    const x = 12 + index % 2 * 594, y = 82 + Math.floor(index / 2) * 292;
    card(x, y, 582, 280, `${facing === 1 ? 'DROITE' : 'GAUCHE'} · POIGNET ${rotation > 0 ? '+' : '−'}0,55 rad`,
      reducedMotion ? 'Mouvements réduits · orientation conservée sans oscillation' : 'Cou fixé au crâne · vertèbres distales attirées vers le bas');
    const anchor = { x: x + 291, y: y + 100 }, size = 160;
    const draws: { part: string; args: number[]; matrix: number[] }[] = [];
    const observed = observeCanvasDraws((op, args) => {
      if (op !== 'drawImage') return;
      const m = context.getTransform();
      draws.push({ part: args[0] === bank.humanSkullV270 ? 'skull' : 'spine',
        args: args.slice(1) as number[], matrix: [m.a, m.b, m.c, m.d, m.e, m.f] });
    });
    const input = { anchor, size, elapsed: .6, progress: .82, facing, rotation, reducedMotion,
      partId: 'skull-and-spine', skullSource: HUMAN_SKULL_ART_V270.source, neckSource: HUMAN_SKULL_ART_V270.neckSource };
    drawArticulatedTrophyV270(observed, { skull: bank.humanSkullV270, spine: bank.hunterTrophies['trophy-spine'] }, input);
    const first = digest([x + 12, y + 30, 558, 220]);
    context.fillStyle = '#15231d'; context.fillRect(x + 12, y + 30, 558, 220);
    drawArticulatedTrophyV270(context, { skull: bank.humanSkullV270, spine: bank.hunterTrophies['trophy-spine'] }, input);
    samples.push({ facing, rotation, anchor, size, draws, pauseStable: first === digest([x + 12, y + 30, 558, 220]) });
  }
  return { png: canvas.toDataURL(), reducedMotion, samples };
}

/** Sequential, silent filmstrip of admitted native rites; exported only in QA.
 * The runner encodes these actual canvas frames without a video-generation model. */
let ritualMotionV273: ReturnType<typeof newGame> | null = null;
let ritualMotionStageV273: 'flay' | 'harvest-skull' | 'hang' | 'complete' = 'flay';
let ritualMotionFrameIndexV273 = -1;
function ritualMotionFrameV273(frameIndex: number) {
  if (frameIndex === 0) {
    ritualMotionV273 = newGame(); ritualMotionStageV273 = 'flay'; ritualMotionFrameIndexV273 = -1;
    const g = ritualMotionV273.game, p = g.player;
    Object.assign(p, { x: 1100, y: 624 - p.height, previousY: 624 - p.height,
      grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: 1 });
    g.world.climbables = [{ id: 'qa-motion-tree', x: p.x + p.width / 2 + 46 - 164, y: 248,
      width: 132, height: 376, kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }];
    const enemy = native.makeEnemy('qa-motion-body', 'colonial-marine', mission.id, 1120, g.world.width, 80, 10, 0, 1, 1);
    Object.assign(enemy, { x: p.x + p.width / 2 + 10, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
    g.enemies = [enemy]; g.elapsed = 1; g.phase = 'tracking'; native.damageEnemy(g, mission, enemy, 80, 'melee');
    const result = startHuntRiteV77(g.huntRites, enemy.id, 'flay', native.riteContextV77(g));
    if (!result.accepted) throw new Error(result.message);
    g.huntRites = result.state; g.riteOperationDamageStart = g.damageTaken;
  }
  if (!ritualMotionV273 || frameIndex !== ritualMotionFrameIndexV273 + 1) throw new Error('Motion frames must be captured in sequence.');
  ritualMotionFrameIndexV273 = frameIndex;
  const g = ritualMotionV273.game, p = g.player, corpse = g.huntRites.corpses[0];
  if (frameIndex > 0) {
    g.elapsed += .05; native.updateHuntRitesV77(g, .05);
    g.goreParticles = stepHuntBloodV270(g.goreParticles, .05, g.world);
  }
  if (!g.huntRites.operation && ritualMotionStageV273 !== 'complete') {
    const start = (action: 'harvest-skull' | 'carry' | 'hang') => {
      const support = native.riteRuntimeOptionsV112(g).supports[0];
      const result = startHuntRiteV77(g.huntRites, corpse.id, action, native.riteContextV77(g), { supportId: support.id });
      if (!result.accepted) throw new Error(`${action}: ${result.message}`);
      g.huntRites = result.state; g.riteOperationDamageStart = g.damageTaken;
    };
    if (ritualMotionStageV273 === 'flay') { start('harvest-skull'); ritualMotionStageV273 = 'harvest-skull'; }
    else if (ritualMotionStageV273 === 'harvest-skull') {
      start('carry'); native.syncCarcassTransportV112(g); start('hang'); ritualMotionStageV273 = 'hang';
    } else ritualMotionStageV273 = 'complete';
  }
  const labels = { flay: 'DÉPEÇAGE · COUPES ET ÉCLABOUSSURES', 'harvest-skull': 'TROPHÉE · SÉPARATION ET LEVÉE',
    hang: 'SUSPENSION · DEUX TRACTIONS DU CÂBLE', complete: 'CORPS SUSPENDU · AMORTISSEMENT DES MEMBRES' };
  begin(1000, 620, labels[ritualMotionStageV273],
    'Capture du rendu natif en scène contrôlée · 20 images/s · temps de simulation réel · sans piste sonore');
  context.save(); context.beginPath(); context.rect(24, 90, 952, 490); context.clip();
  context.translate(455, 556); context.scale(2.75, 2.75); context.translate(-p.x - p.width / 2, -p.y - p.height);
  context.strokeStyle = '#45614f'; context.lineWidth = .65; context.beginPath();
  context.moveTo(p.x - 100, p.y + p.height); context.lineTo(p.x + p.width + 140, p.y + p.height); context.stroke();
  native.drawHuntRiteCorpsesV77(context, g, bank); drawHuntBloodV270(context, g.goreParticles);
  native.drawHunterLayered(context, g, loadout, appearance, bank, 1, false); context.restore();
  return { png: canvas.toDataURL(), frameIndex, elapsed: frameIndex / 20, stage: ritualMotionStageV273,
    receiptIds: g.huntRites.completedEventIds.filter((id: string) => /^(flay|harvest-skull|hang):/.test(id)),
    particles: g.goreParticles.length, completed: ritualMotionStageV273 === 'complete' };
}
const qa = {
  assets() { return { missing: renderer.missingAssets, bodyParts: Object.entries(bank.hunterBodyParts).filter(([, v]) => !!v).length,
    flayed: [bank.flayedHumanV270.naturalWidth, bank.flayedHumanV270.naturalHeight],
    humanSkull: [bank.humanSkullV270.naturalWidth, bank.humanSkullV270.naturalHeight] }; },
  medicalSheet, medicalTailSheet, medicalGripSheetV274, haulingSheet, haulingCloakSheet, suspendedSheet, suspendedDripSheetV274, trophiesSheet, harvestSheet, fieldAnatomySheet, fieldworkContactSheetV272, bloodSheet,
  suspendedArticulationSheetV273, trophyGravitySheetV273, ritualMotionFrameV273, bloodSurfaceSheetV275,
};
(window as unknown as { huntFeedbackQA: typeof qa }).huntFeedbackQA = qa;
