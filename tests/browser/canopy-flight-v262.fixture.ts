/** Raw production canvas: no DOM shade, image editing, or physics shortcuts. */
import { drawTraversalWorldV231 } from '../../app/game/homeworldTraversalRendererV231';
import { createOpenWorldV225, stepOpenWorldV225 } from '../../app/game/systems/homeworldOpenWorldV225';
import { canopyAirborneV262, canopyLaunchSitesV262 } from '../../app/game/systems/homeworldCanopyFlightV262';
import type { HunterAppearance } from '../../app/game/types';

const canvas = document.querySelector<HTMLCanvasElement>('canvas')!;
const idle = { throttle: 0 as const, steer: 0 as const, brake: false, boost: false, interact: false };
const site = canopyLaunchSitesV262()[0];
let state = createOpenWorldV225('canopy_glider', { worldVersion: 231, explorationVersion: 232,
  roadNetworkVersion: 237, traversalMobilityVersion: 238, canopyCarryVersion: 262, canopyFlightVersion: 262,
  instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246, canopyCarryBackBlockedV262: false, energy: 0 });
Object.assign(state, { x: site.x, y: site.y, heading: site.heading, enemies: {}, companions: [], patrols: {} });
const launch = stepOpenWorldV225(state, { ...idle, launchCanopyV262: true }); state = launch.state;
for (let index = 0; index < 120; index++) state = stepOpenWorldV225(state, { ...idle, steer: index > 90 ? 1 : 0 }).state;
if (!canopyAirborneV262(state) || state.energy !== 0) throw new Error('The real 120-step flight did not remain airborne at zero energy.');

fetch('/appearance.json').then(response => response.json()).then((appearance: HunterAppearance) => {
  let selectedBody: HunterAppearance['bodyMorphId'] = 'classic', selectedZoom = 1;
  const render = (body = selectedBody, zoom = selectedZoom) => {
    selectedBody = body; selectedZoom = zoom;
    drawTraversalWorldV231(canvas, state, { zoom, playerVisualV246: {
      appearance: { ...appearance, bodyMorphId: body }, armorId: 'scout', weaponIds: [], inspectionHideEquipmentV260: true } });
    return { body, zoom, canvas: { ...canvas.dataset }, state: state.canopyFlightV262, energy: state.energy,
      source: 'actual drawTraversalWorldV231 canvas', site, actualStepsAfterLaunch: 120, launchEvents: launch.events };
  };
  Object.assign(window, { canopyFlightCanvasV262: { render } }); render();
}).catch(error => { throw error; });
