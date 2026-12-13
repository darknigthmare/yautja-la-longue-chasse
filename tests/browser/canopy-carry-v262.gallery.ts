/** Isolated visual recipe: real anatomy and actual production carry renderer. */
import { DEFAULT_HUNTER_APPEARANCE } from '../../app/game/save';
import { USER_HUNTER_VARIANTS, selectUserHunterVariant } from '../../app/game/userHunterVariants';
import { drawCanopyCarriedV262, CANOPY_CARRY_REGISTRATION_V262 } from '../../app/game/homeworldCanopyCarryPresentationV262';
import { createCanopyCarryV262 } from '../../app/game/systems/homeworldCanopyCarryModelV262';
import { traversalAvatarLayersV246 } from '../../app/game/homeworldTraversalAvatarV246';
import { solveCanopyCarryPoseV262 } from '../../app/game/homeworldCanopyCarryPresentationV262';
import type { HunterAppearance } from '../../app/game/types';

const canvas = document.querySelector('canvas')!, context = canvas.getContext('2d')!;
const source = new Image(); source.src = CANOPY_CARRY_REGISTRATION_V262.source;
const base = { ...DEFAULT_HUNTER_APPEARANCE, trophyAdornmentId: 'none' as const };
const state = { id: 'classic', kind: 'lift' as 'lift' | 'place', missing: false, reduced: false };
const phases = [0, .2, .4, .6, .8, 1];
function render(id = state.id, kind = state.kind, missing = state.missing, reduced = state.reduced) {
  Object.assign(state, { id, kind, missing, reduced });
  const appearance = USER_HUNTER_VARIANTS.some(v => v.id === id) ? selectUserHunterVariant(base, id) : { ...base, bodyMorphId: id as HunterAppearance['bodyMorphId'] };
  const visual = { appearance, armorId: 'scout' as const, weaponIds: [], inspectionHideEquipmentV260: true };
  canvas.width = 1560; canvas.height = 1510;
  context.fillStyle = '#17231f'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#e6e9d8'; context.font = '600 23px sans-serif'; context.fillText('Canopy · ' + id + ' · ' + (kind === 'lift' ? 'reprise et portage' : 'pose au sol'), 24, 35);
  context.font = '15px sans-serif'; context.fillStyle = '#bacabd';
  context.fillText('Harnais original encombrant • proportions conservées • corps sans équipement • source existante', 24, 61);
  const results = [];
  for (const [direction, heading] of [Math.PI, 0].entries()) for (const [index, phase] of phases.entries()) {
    const column = index % 3, row = Math.floor(index / 3) + direction * 2;
    const x = column * 520 + (direction ? 350 : 170), y = row * 350 + 400, zoom = 1.9, facing = Math.cos(heading) >= 0 ? 1 : -1;
    context.fillStyle = '#22372d'; context.fillRect(column * 520 + 8, row * 350 + 80, 504, 340);
    context.fillStyle = '#344b3d'; context.fillRect(column * 520 + 8, y, 504, 20);
    const ground = { x: -50 * facing, y: -18, heading, approach: { x: 0, y: 0 } };
    const carry = { ...createCanopyCarryV262(), gesture: { kind, startTick: 0, ground, approachFrom: null } };
    const motion = { x, y, heading, speed: 0, distance: 0, tick: phase * 72, zoom, reducedMotion: reduced };
    const groundPoint = { x: x + ground.x * zoom, y: y + ground.y * zoom * .8 };
    context.fillStyle = '#0c141a55'; context.beginPath(); context.ellipse(groundPoint.x, groundPoint.y, 26 * zoom, 10 * zoom, 0, 0, Math.PI * 2); context.fill();
    const result = drawCanopyCarriedV262(context, visual, motion, carry, groundPoint, missing ? null : source);
    const pose = solveCanopyCarryPoseV262(visual, motion, carry, groundPoint);
    const layers = traversalAvatarLayersV246(visual, pose.frame, pose.reach > .95);
    results.push({ id, kind, heading, requestedPhase: phase, reduced, missing, ...result,
      layers: layers.map(layer => ({ id: layer.id, src: layer.src, slot: layer.userPartSlot ?? null })),
      matrix: pose.matrix, contacts: pose.contacts, sourceScale: pose.sourceScale });
    context.fillStyle = '#e6e9d8'; context.font = '14px sans-serif';
    context.fillText((direction ? 'Droite' : 'Gauche') + ' · ' + Math.round(phase * 100) + ' %', column * 520 + 24, row * 350 + 106);
  }
  return results;
}
const qa = { state, render, source, spec: CANOPY_CARRY_REGISTRATION_V262 };
Object.assign(window, { canopyCarryGalleryV262: qa });
render();
