/** Native locomotion is frozen only for newly opted-in Reserve departures.
 * Existing fields keep their recorded ground controller and exact replays. */
import { reserveCapturedPreyDefinitionV2 } from './reserveCaptureCatalogueV2';
import { reservePreyLabelV1, reserveWorldV1 } from './reserveHuntCatalogueV1';
import type { ReserveFieldPreyV1, ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import type { ReserveHybridMotionV2 } from './reserveHuntSimulationV2';

export interface ReserveHuntNativeMobilityStateV1 { version: 1; flyerIds: string[] }
export const RESERVE_NATIVE_FLIGHT_V1 = Object.freeze({ cruiseZ: 72, approachZ: 42, maxZ: 180, risePerTick: 6 });
/** V8's native controller also calls swimming/surface gliding "flying".
 * These reviewed bodies have no authored terrestrial pursuit. Keep that
 * source proxy intact for old captures without turning it into actual wings.
 * Amphibious reef-stalker and the explicitly aerial hunter-manta are absent. */
export const RESERVE_UNSUPPORTED_NATIVE_MEDIA_V1: Readonly<Record<string, 'water' | 'lava'>> = Object.freeze({
  'naraka-delta--sludge-eel': 'water', 'pelagos-m--leviathan-spawn': 'water',
  'pelagos-m--wavefin': 'water', 'pelagos-m--storm-eel': 'water', 'pelagos-m--razor-shark': 'water',
  'pelagos-m--tide-octopus': 'water', 'pelagos-m--deep-lantern': 'water', 'pelagos-m--swimmer-xeno': 'water',
  'cinder-12--lava-skimmer': 'lava',
});
function unsupportedMedium(definitionId: string): 'exclusive-water' | 'water' | 'lava' | null {
  const profile = reserveCapturedPreyDefinitionV2(definitionId);
  if (profile?.sourcePhysical.waterOnly) return 'exclusive-water';
  return profile?.source === 'hunt-ecology-v8' ? RESERVE_UNSUPPORTED_NATIVE_MEDIA_V1[profile.definitionId] ?? null : null;
}
const flyingDefinition = (definitionId: string) => {
  const physical = reserveCapturedPreyDefinitionV2(definitionId)?.sourcePhysical;
  return !unsupportedMedium(definitionId) && (physical?.mobility === 'flying' || physical?.flies === true);
};

/** A water surface is not an authored aquatic route: the current reserves do
 * not yet prove continuous water from deployment through pursuit/extraction.
 * Refuse before consuming the individual or paying the departure. */
export function reserveHuntNativeMobilityIssuesV1(worldId: string, prey: readonly { id: string; definitionId: string }[]): string[] {
  const world = reserveWorldV1(worldId);
  return prey.flatMap(actor => {
    const medium = unsupportedMedium(actor.definitionId);
    if (!medium) return [];
    const requirement = medium === 'exclusive-water' ? 'proie exclusivement aquatique'
      : medium === 'water' ? 'mobilité aquatique native, sans parcours terrestre validé' : 'mobilité native sur les coulées de lave';
    return [`${reservePreyLabelV1(actor.definitionId, actor.id)} : ${requirement}. ${world?.name ?? worldId} ne possède pas de parcours ${medium === 'lava' ? 'sur lave' : 'aquatique'} continu de dépose et de traque validé ; ce caisson reste en stase.`];
  });
}
export function enableReserveHuntNativeMobilityV1(field: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (!field.hybrid?.tactics || field.tick !== 0 || field.phase !== 'insertion')
    throw new TypeError('La mobilité native se choisit au départ tactique.');
  const issue = reserveHuntNativeMobilityIssuesV1(field.worldId, field.prey)[0];
  if (issue) throw new TypeError(issue);
  if (field.hybrid.nativeMobility) return structuredClone(field);
  const next = structuredClone(field);
  next.hybrid!.nativeMobility = { version: 1, flyerIds: next.prey.filter(prey => flyingDefinition(prey.definitionId)).map(prey => prey.id) };
  return next;
}
export function reserveHuntNativeFlyerV1(field: ReserveHuntFieldV1, id: string | undefined): boolean {
  return !!id && field.hybrid?.nativeMobility?.flyerIds.includes(id) === true;
}

/** Hover height is physical. A sensed opponent can be approached vertically;
 * the ordinary attack still needs its authored range, wind-up and sight line.
 * Stunned/dead bodies return false and use the existing gravity controller. */
export function stepReserveHuntNativeFlightV1(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1, motion: ReserveHybridMotionV2): boolean {
  if (!reserveHuntNativeFlyerV1(field, prey.id) || prey.status !== 'active') return false;
  const remembered = field.hybrid!.tactics?.prey[prey.id].lastKnown;
  const targetZ = remembered && remembered.sceneId === motion.sceneId
    ? Math.min(RESERVE_NATIVE_FLIGHT_V1.maxZ, Math.max(RESERVE_NATIVE_FLIGHT_V1.approachZ, remembered.z + RESERVE_NATIVE_FLIGHT_V1.approachZ))
    : RESERVE_NATIVE_FLIGHT_V1.cruiseZ;
  motion.z += Math.max(-RESERVE_NATIVE_FLIGHT_V1.risePerTick, Math.min(RESERVE_NATIVE_FLIGHT_V1.risePerTick, targetZ - motion.z));
  motion.vz = 0; motion.grounded = false;
  return true;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function reserveHuntNativeMobilityValidV1(field: ReserveHuntFieldV1, raw: unknown): raw is ReserveHuntNativeMobilityStateV1 {
  if (!field.hybrid?.tactics || !record(raw) || Object.keys(raw).length !== 2 || raw.version !== 1 || !Array.isArray(raw.flyerIds)
    || reserveHuntNativeMobilityIssuesV1(field.worldId, field.prey).length) return false;
  const expected = field.prey.filter(prey => flyingDefinition(prey.definitionId)).map(prey => prey.id);
  const flyerIds = raw.flyerIds;
  if (flyerIds.length !== expected.length || expected.some((id, index) => flyerIds[index] !== id)) return false;
  return field.prey.every(prey => {
    if (!expected.includes(prey.id) || prey.status === 'descending') return true;
    const motion = field.hybrid!.actors[prey.id];
    return !!motion && Number.isFinite(motion.z) && motion.z >= -130 && motion.z <= RESERVE_NATIVE_FLIGHT_V1.maxZ
      && (prey.status !== 'active' || !motion.grounded && motion.vz === 0 && motion.z > 0);
  });
}
