// This export exists only in the instrumented esbuild QA bundle.
// @ts-expect-error QA-only export appended by scripts/qa-feral-medicomp-v258.mjs.
import { qaFeralMedicompV258 as native } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';
import type { HunterAppearance } from '../../app/game/types';
import { applyHunterMorphologyProfileV185 } from '../../app/game/hunterMorphologyProfilesV185';
import { selectUserHunterVariant, userHunterVariantParts } from '../../app/game/userHunterVariants';
import { clearFeralMedicompV258, FERAL_MEDICOMP_V258, feralMedicompLayerV258, selectFeralMedicompV258 } from '../../app/game/feralMedicompV258';
import { medicompKitGripV274, medicompWoundAnchorV270, sampleMedicompV270 } from '../../app/game/systems/medicompPresentationV270';
import { CANOPY_BACK_HAND_GRIP_V112 } from '../../app/game/systems/canopyGripPresentationV112';
import { transformPoint } from '../../app/game/hunterRig';

const canvas = document.createElement('canvas');
canvas.id = 'medicomp-v258'; canvas.width = 1200; canvas.height = 790;
document.getElementById('root')!.append(canvas);
const context = canvas.getContext('2d', { willReadFrequently: true })!;
const save = defaultSave('2026-12-10T09:00:00.000Z');
const mission = MISSION_BY_ID['jungle-vey'];
const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
const baseFeral = selectUserHunterVariant(applyHunterMorphologyProfileV185({ ...save.appearance, biomaskId: null }, 'feral-prey-screen'), null);
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

function newGame(appearance: HunterAppearance, facing: -1 | 1) {
  const game = native.makeGameState(mission, loadout, save.inventory, 'hunter', appearance, false, false, 'feral-medicomp-v258', save.exploration);
  game.world = { ...game.world, platforms: [], covers: [], hazards: [], climbables: [] };
  game.enemies = []; game.insertion.patrolIds = []; game.insertion.alertedIds = [];
  game.phase = 'tracking';
  const player = game.player;
  Object.assign(player, { health: player.maxHealth * .35, medicomps: 1, maskOn: false,
    x: 1100, y: 624 - player.height, previousY: 624 - player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing });
  const input = { pressed: new Set<string>(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const sounds: string[] = [];
  return { game, player, input, sounds,
    tick(seconds = 1 / 60) {
      native.stepGame(game, mission, loadout, save.inventory, appearance, 'hunter', input, seconds, () => {});
      sounds.push(...game.soundEvents.splice(0));
    },
    gameplay() {
      return structuredClone({ elapsed: game.elapsed, health: player.health, maxHealth: player.maxHealth, charges: player.medicomps,
        energy: player.energy, maxEnergy: player.maxEnergy, ammo: player.weaponAmmo, healCooldown: player.healCooldown,
        treatment: player.medicompTreatment ?? null, sounds: [...sounds] });
    },
  };
}

function digest(rect: [number, number, number, number]) {
  let hash = 2166136261;
  for (const byte of context.getImageData(...rect).data) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash.toString(16);
}
function observe(onPaint: (name: string, args: unknown[], alpha: number, matrix: DOMMatrix) => void) {
  return new Proxy(context, {
    get(target, property) {
      const value = Reflect.get(target, property, target);
      if (['drawImage', 'ellipse', 'roundRect', 'fillRect'].includes(String(property))) return (...args: unknown[]) => {
        onPaint(String(property), args, target.globalAlpha, target.getTransform());
        return Reflect.apply(value, target, args);
      };
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, property, value) { return Reflect.set(target, property, value, target); },
  });
}

async function sheet(variantId: string | null, facing: -1 | 1 = 1) {
  let appearance = selectUserHunterVariant(baseFeral, variantId);
  const parts = userHunterVariantParts(appearance);
  if (appearance.userVariant) appearance.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
  appearance = selectFeralMedicompV258(appearance, FERAL_MEDICOMP_V258.referenceId);
  const unchanged = JSON.stringify({ appearance, inventory: save.inventory, loadout });
  const renderer = await native.createModularHunterCanvasRenderer({ appearance, loadout });
  const bank = renderer.qaBank, source = bank.hunterProducedArsenal[FERAL_MEDICOMP_V258.source.assetId] as HTMLImageElement | null;
  const fixture = newGame(appearance, facing), baseline = newGame(clearFeralMedicompV258(appearance), facing);
  const { game, player } = fixture;
  const standing = native.solvePlayerRigFrame(game, player, undefined, undefined, appearance);
  const sprite = (slot: string) => variantId
    ? bank.hunterUserVariants[parts.find(part => part.slot === slot)!.id]
    : bank.hunterBodyParts[slot];
  context.fillStyle = '#09110f'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#eef0e3'; context.font = '700 24px system-ui';
  context.fillText(`MÉDICOMP FERAL · ${variantId?.replace('observations-', '').toUpperCase() ?? 'FERAL NATIF'}`, 24, 35);
  context.fillStyle = '#a4b1a7'; context.font = '13px system-ui';
  context.fillText(`${source ? 'Source Feral décodée' : 'Source indisponible : pince native de secours'} · vraie simulation de chasse · six instants du soin`, 24, 61);
  fixture.input.pressed.add('heal'); baseline.input.pressed.add('heal'); fixture.tick(); baseline.tick();
  const samples = [], clocks = [.18, .80, 1.08, 1.64, 1.82, 1.94];
  let closeupPng = '';
  for (const [index, target] of clocks.entries()) {
    for (let guard = 0; guard < 160; guard++) {
      const current = sampleMedicompV270(player.medicompTreatment);
      if (!current || current.elapsed >= target - 1e-8) break;
      // Stop on real phase boundaries: no second presentation timer and no
      // discarded simulation remainder at the preparation/application change.
      const delta = Math.min(1 / 60, target - current.elapsed, player.medicompTreatment.remainingSeconds);
      fixture.tick(delta); baseline.tick(delta);
    }
    const treatment = sampleMedicompV270(player.medicompTreatment);
    const frame = native.solvePlayerRigFrame(game, player, undefined, undefined, appearance);
    const layer = treatment ? feralMedicompLayerV258(appearance, treatment, frame) : null;
    const wound = medicompWoundAnchorV270(frame);
    const palm = transformPoint(frame.bones.handBack, CANOPY_BACK_HAND_GRIP_V112), kitGrip = medicompKitGripV274(frame);
    const x = 12 + index % 3 * 396, y = 82 + Math.floor(index / 3) * 348;
    context.fillStyle = '#15231d'; context.fillRect(x, y, 384, 336);
    context.fillStyle = '#e0e6d3'; context.font = '700 13px system-ui';
    context.fillText(treatment?.label.toUpperCase() ?? 'SOIN TERMINÉ · MAINS LIBRES', x + 12, y + 23);
    context.fillStyle = '#a2b8a7'; context.font = '12px system-ui';
    context.fillText(`${(treatment?.elapsed ?? 1.9).toFixed(2)} s · ${treatment?.contact === 1 ? 'contact sur la cuisse' : treatment ? 'état du soin natif' : 'une charge utilisée'}`, x + 12, y + 322);
    const rect: [number, number, number, number] = [x + 8, y + 29, 368, 277];
    let order = 0, imageIndex = -1, fallbackIndex = -1, frontHandIndex = -1, backHandIndex = -1, kitIndex = -1;
    let imageAlpha = 0, actualContact: { x: number; y: number } | null = null;
    const watched = observe((name, args, alpha, matrix) => {
      order++;
      if (name === 'drawImage') {
        if (source && args[0] === source) {
          imageIndex = order; imageAlpha = alpha;
          const point = matrix.transformPoint(FERAL_MEDICOMP_V258.source.contact);
          actualContact = { x: point.x, y: point.y };
        }
        if (args[0] === sprite('hand-front')) frontHandIndex = order;
        if (args[0] === sprite('hand-back')) backHandIndex = order;
      }
      if (name === 'ellipse' && args.slice(0, 4).join(',') === '-4,0,7,4' && alpha > 1e-8) fallbackIndex = order;
      if (name === 'roundRect' && args.join(',') === '-26,-8,52,23,3' && alpha > 1e-8) kitIndex = order;
      if (name === 'fillRect' && args[2] === 5 && args[3] === 3 && alpha > 1e-8) kitIndex = order;
    });
    const screen = (point: { x: number; y: number }) => ({ x: x + 192 + (point.x - player.x - player.width / 2) * 2.4,
      y: y + 293 + (point.y - player.y - player.height) * 2.4 });
    const paint = (targetContext: CanvasRenderingContext2D) => {
      context.save(); context.beginPath(); context.rect(...rect); context.clip();
      context.translate(x + 192, y + 293); context.scale(2.4, 2.4);
      context.translate(-player.x - player.width / 2, -player.y - player.height);
      native.drawHunterLayered(targetContext, game, loadout, appearance, bank, 1, false);
      context.restore();
    };
    paint(watched);
    const first = digest(rect), gameplayBeforePause = JSON.stringify(fixture.gameplay());
    fixture.game.paused = true; baseline.game.paused = true;
    for (let count = 0; count < 3; count++) { fixture.tick(); baseline.tick(); }
    fixture.game.paused = false; baseline.game.paused = false;
    context.fillStyle = '#15231d'; context.fillRect(...rect); paint(context);
    if (index === 2) {
      // Pixel crop of the actual hunt renderer, without markers painted over it.
      const closeup = document.createElement('canvas'); closeup.width = 560; closeup.height = 560;
      const point = screen(wound);
      closeup.getContext('2d')!.drawImage(canvas, point.x - 70, point.y - 85, 140, 140, 0, 0, 560, 560);
      closeupPng = closeup.toDataURL();
    }
    samples.push({ requestedElapsed: target, treatment, digest: first, actualContact,
      expectedCanvasContact: layer ? screen(layer.contact) : null, canvasWound: screen(wound),
      contactGap: layer ? distance(layer.contact, wound) : null,
      gripGap: layer ? distance(transformPoint(layer.matrix, FERAL_MEDICOMP_V258.source.grip), frame.anchors.handGrip) : null,
      palmGap: distance(palm, kitGrip),
      footDrift: Math.max(...(['footFront', 'footBack'] as const).map(foot =>
        distance({ x: frame.bones[foot].e, y: frame.bones[foot].f }, { x: standing.bones[foot].e, y: standing.bones[foot].f }))),
      imageIndex, imageAlpha, fallbackIndex, frontHandIndex, backHandIndex, kitIndex,
      pausePixelStable: first === digest(rect), pauseGameplayStable: gameplayBeforePause === JSON.stringify(fixture.gameplay()),
      gameplay: fixture.gameplay(), baselineGameplay: baseline.gameplay() });
  }
  const evidence = { png: canvas.toDataURL(), closeupPng, variantId, facing,
    morphologyProfile: appearance.morphologyProfileIdV185 ?? null, bodyMorph: appearance.bodyMorphId,
    selection: appearance.officialSelectionsV181?.gadget, source: source ? { src: source.getAttribute('src'), width: source.naturalWidth, height: source.naturalHeight } : null,
    loadedParts: variantId ? parts.filter(part => !!bank.hunterUserVariants[part.id]).length : Object.values(bank.hunterBodyParts).filter(Boolean).length,
    expectedParts: variantId ? parts.length : 15, missing: renderer.missingAssets,
    samples, gameplay: fixture.gameplay(), baselineGameplay: baseline.gameplay(),
    selectionInventoryLoadoutUnchanged: unchanged === JSON.stringify({ appearance, inventory: save.inventory, loadout }) };
  renderer.dispose();
  return evidence;
}

Object.assign(window, { feralMedicompQA: { sheet } });
