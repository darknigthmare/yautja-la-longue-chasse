/** V9 exercises the existing production capture/Reserve fixture and its
 * canonical writer. The only addition is a pilot which reads copied state and
 * returns ordinary controls; it cannot change the campaign or live scene. */
import './reserve-capture-v2.fixture';
import type { ReserveHuntInputV1, ReserveHuntFieldV1 } from '../../app/game/systems/reserveHuntSimulationV1';
import * as worlds from '../../app/game/systems/reserveHuntWorldsV2';
import { reserveCaptureDefinitionV2 } from '../../app/game/systems/reserveCaptureCatalogueV2';
import { reserveIslesNativeArtFallbackV9 } from '../../app/game/systems/reserveIslesNativeArtV9';
import { reserveHuntDriverV2 } from '../helpers/reserve-hunt-driver-v2.mjs';

declare global {
  interface Window {
    __reserveNativeFieldV9?: () => ReserveHuntFieldV1;
    __reserveNativePilotV9: (goal: 'capture' | 'return') => ReserveHuntInputV1;
    __reserveNativeJaguarFallbackV9: string;
  }
}
const pilot = reserveHuntDriverV2(worlds);
const jaguar = reserveCaptureDefinitionV2('isles-fauna-v1', 'jaguar')!;
window.__reserveNativeJaguarFallbackV9 = (reserveIslesNativeArtFallbackV9(jaguar.art) ?? jaguar.art).src;
window.__reserveNativePilotV9 = goal => {
  const field = window.__reserveNativeFieldV9?.();
  const node = document.querySelector<HTMLElement>('[data-reserve-managed-field]');
  if (!field?.hybrid || !node || field.phase === 'insertion') return {};
  if (goal === 'capture') {
    const target = field.prey.find(prey => !['captured', 'dead', 'escaped'].includes(prey.status));
    if (!target) return {};
    return field.hybrid.actors[target.id].sceneId !== field.hybrid.sceneId
      ? pilot.travel(field, field.hybrid.actors[target.id].sceneId)
      : { ...pilot.toward(field, target), attack: 'stun',
        capture: node.querySelector('[data-context-action="capture"]') !== null };
  }
  const extraction = worlds.reserveHuntWorldV2(field.worldId)!.extraction;
  return extraction.sceneId !== field.hybrid.sceneId ? pilot.travel(field, extraction.sceneId)
    : { ...pilot.toward(field, extraction), extract: true };
};
