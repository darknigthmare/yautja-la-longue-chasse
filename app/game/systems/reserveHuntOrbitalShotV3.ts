import type { ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import type { ReserveHuntDeploymentReadoutV1 } from './reserveHuntDeploymentV1';
import { RESERVE_EXPANSE_SUFFIX_V3 } from './reserveHuntExpanseV3';

const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** Presentation only: saved release/open/landing ticks are the sole clock. A
 * pause, reload or skip cannot produce another release or change the manifest. */
export function reserveHuntOrbitalShotV3(field: ReserveHuntFieldV1, readout: ReserveHuntDeploymentReadoutV1) {
  if (!readout.active || !field.worldId.endsWith(RESERVE_EXPANSE_SUFFIX_V3)) return null;
  const prey = readout.events.filter(event => event.kind === 'prey');
  const group = readout.stage === 'prey' ? prey : readout.events.filter(event => event.kind !== 'prey');
  if (!group.length || readout.stage === 'ready') return null;
  const first = Math.min(...group.map(event => event.releaseTick));
  const lastOpening = Math.max(...group.map(event => event.openTick));
  const start = readout.stage === 'prey' || !prey.length ? 0 : Math.max(0, first - 48);
  const end = Math.min(lastOpening + 18, Math.min(...group.map(event => event.landTick)) - 18);
  if (field.tick < start || field.tick >= end) return null;
  const fade = clamp((end - field.tick) / 24);
  return { start, end, first, opacity: fade * fade * (3 - 2 * fade),
    group: readout.stage === 'prey' ? 'prey' as const : 'hunters' as const,
    phase: field.tick < first ? 'bay' as const : group.some(event => event.phase === 'braking') ? 'clouds' as const : 'freefall' as const,
    events: group.filter(event => event.phase !== 'ready' && event.phase !== 'landed') };
}
