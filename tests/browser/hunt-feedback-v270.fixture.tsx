// This export exists only in the esbuild QA bundle; the game module is not changed.
// @ts-expect-error QA-only export appended by scripts/qa-hunt-feedback-v270.mjs.
import { qaHuntFeedbackV270 as native } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';
import { sampleMedicompV270 } from '../../app/game/systems/medicompPresentationV270';
import { describeSuspendedCorpseV270, drawArticulatedTrophyV270, solveTrophySpineV270, HUMAN_SKULL_ART_V270 } from '../../app/game/systems/huntRitualPresentationV270';
import { createHuntBloodBurstV270, drawHuntBloodV270, stepHuntBloodV270, huntBloodProfileV270 } from '../../app/game/systems/huntBloodV270';
import { startHuntRiteV77, riteOperationSecondsV77 } from '../../app/game/systems/ritesOfHuntV77';
import { selectUserHunterVariant, userHunterVariantParts } from '../../app/game/userHunterVariants';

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
function observeCanvasDraws(onPaint: (op: 'drawImage' | 'fillRect', args: unknown[], alpha: number) => void) {
  return new Proxy(context, {
    get(target, property) {
      const value = Reflect.get(target, property, target);
      if (property === 'drawImage' || property === 'fillRect') return (...args: unknown[]) => {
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
function newGame(reducedMotion = false, reducedGore = false, selectedAppearance = appearance) {
  const game = native.makeGameState(mission, loadout, save.inventory, 'hunter', selectedAppearance, reducedGore, false, 0, save.exploration);
  game.world = { ...game.world, platforms: [], covers: [], hazards: [], climbables: [] };
  game.enemies = []; game.insertion.patrolIds = []; game.insertion.alertedIds = [];
  game.player.health = game.player.maxHealth * .35; game.player.medicomps = 1;
  game.player.maskOn = false; game.reducedMotionV270 = reducedMotion;
  const input = { pressed: new Set<string>(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const sounds: string[] = [];
  return { game, input, sounds,
    tick(frames = 1) { for (let i = 0; i < frames; i++) {
      native.stepGame(game, mission, loadout, save.inventory, selectedAppearance, 'hunter', input, 1 / 60, () => {});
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
const qa = {
  assets() { return { missing: renderer.missingAssets, bodyParts: Object.entries(bank.hunterBodyParts).filter(([, v]) => !!v).length,
    flayed: [bank.flayedHumanV270.naturalWidth, bank.flayedHumanV270.naturalHeight],
    humanSkull: [bank.humanSkullV270.naturalWidth, bank.humanSkullV270.naturalHeight] }; },
  medicalSheet, suspendedSheet, trophiesSheet, harvestSheet, fieldAnatomySheet, bloodSheet,
};
(window as unknown as { huntFeedbackQA: typeof qa }).huntFeedbackQA = qa;
