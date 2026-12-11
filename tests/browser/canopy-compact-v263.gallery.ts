/** Actual V263 carry composition, with V262 owners and the selected native anatomy. */
import { DEFAULT_HUNTER_APPEARANCE } from '../../app/game/save';
import { USER_HUNTER_VARIANTS, selectUserHunterVariant } from '../../app/game/userHunterVariants';
import { drawCanopyCarriedV263, CANOPY_COMPACT_RIG_V263 } from '../../app/game/homeworldCanopyCarryPresentationV263';
import { drawCanopyCarriedV262, solveCanopyCarryPoseV262 } from '../../app/game/homeworldCanopyCarryPresentationV262';
import { createCanopyCarryV262 } from '../../app/game/systems/homeworldCanopyCarryModelV262';
import { traversalAvatarLayersV246 } from '../../app/game/homeworldTraversalAvatarV246';
import type { HunterAppearance } from '../../app/game/types';
import { inspectCanopyCompactRasterV263 } from './canopy-compact-v263.raster';

const canvas = document.querySelector('canvas')!, g = canvas.getContext('2d')!;
const image = new Image(), auxiliary = new Image(); image.src = CANOPY_COMPACT_RIG_V263.source; auxiliary.src = CANOPY_COMPACT_RIG_V263.auxiliary;
const base = { ...DEFAULT_HUNTER_APPEARANCE, trophyAdornmentId: 'none' as const };
type Failure = 'master' | 'auxiliary' | null;
const state = { id: 'classic', failure: null as Failure, baseline: false };
function render(id = state.id, failure = state.failure, baseline = state.baseline) {
  Object.assign(state, { id, failure, baseline });
  const appearance = USER_HUNTER_VARIANTS.some(v => v.id === id) ? selectUserHunterVariant(base, id)
    : { ...base, bodyMorphId: id as HunterAppearance['bodyMorphId'] };
  const visual = { appearance, armorId: 'scout' as const, weaponIds: [], inspectionHideEquipmentV260: true };
  canvas.width = 1536; canvas.height = 940; g.fillStyle = '#17231f'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#e6e9d8'; g.font = '600 23px sans-serif'; g.fillText('Canopy · ' + id + ' · prise et paquet dorsal V263', 24, 35);
  g.font = '15px sans-serif'; g.fillStyle = '#bacabd';
  g.fillText('Pièces et échelle natives • corps sans équipement • atlas de rétention original' + (failure ? ' • panne : ' + failure : ''), 24, 61);
  const rows = [];
  for (const [direction, heading] of [Math.PI, 0].entries()) for (const [column, phase] of [0, .5, 1].entries()) {
    const x = column * 512 + (direction ? 350 : 170), y = direction * 425 + 450, zoom = 1.9;
    const facing = Math.cos(heading) >= 0 ? 1 : -1;
    g.fillStyle = '#22372d'; g.fillRect(column * 512 + 8, direction * 425 + 80, 496, 409);
    g.fillStyle = '#344b3d'; g.fillRect(column * 512 + 8, y, 496, 20);
    const ground = { x: -50 * facing, y: -18, heading, approach: { x: 0, y: 0 } };
    const carry = { ...createCanopyCarryV262(), gesture: { kind: 'lift' as const, startTick: 0, ground, approachFrom: null } };
    const motion = { x, y, heading, speed: 0, distance: 0, tick: phase * 72, zoom };
    const groundPoint = { x: x + ground.x * zoom, y: y + ground.y * zoom * .8 };
    const result = baseline ? drawCanopyCarriedV262(g, visual, motion, carry, groundPoint, failure === 'master' ? null : image)
      : drawCanopyCarriedV263(g, visual, motion, carry, groundPoint, failure === 'master' ? null : image, failure === 'auxiliary' ? null : auxiliary);
    const pose = solveCanopyCarryPoseV262(visual, motion, carry, groundPoint), layers = traversalAvatarLayersV246(visual, pose.frame, pose.reach > .95);
    rows.push({ id, direction, requestedPhase: phase, failure, ...result, sourceScale: pose.sourceScale, matrix: pose.matrix, contacts: pose.contacts,
      layers: layers.map(layer => ({ id: layer.id, src: layer.src, slot: layer.userPartSlot ?? null })) });
    g.fillStyle = '#e6e9d8'; g.font = '14px sans-serif'; g.fillText((direction ? 'Droite' : 'Gauche') + ' · ' + Math.round(phase * 100) + ' %', column * 512 + 24, direction * 425 + 106);
  }
  return rows;
}
async function pixelHash() {
  const bytes = g.getImageData(0, 0, canvas.width, canvas.height).data;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, '0')).join('');
}
Object.assign(window, { canopyCompactGalleryV263: { render, pixelHash, image, auxiliary,
  raster: () => inspectCanopyCompactRasterV263(image, auxiliary) } });
