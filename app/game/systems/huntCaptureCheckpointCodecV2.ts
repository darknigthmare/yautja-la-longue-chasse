/** The full native archive decoder used by the new capture source, shared
 * by campaign import/writer and the live Canvas. Extracted without changing
 * native checks; this module has no React or Canvas runtime dependency. */
import type { EnemyKind, EnemyState, HuntPhase, MedicompTreatment, MissionCheckpointPayload, RestoredActiveHuntSnapshot } from "../HuntCanvas";
import type { AiCoordinationGroup } from './huntSystems';
import { restoreHuntContactRadioV1 } from "./huntContactRadioV1";
import { isDefenselessViolationV147 } from "./huntCodeV1";
import { isPlayerAnatomicalTraumaV1 } from "./playerProstheticsCombatV1";
import { isBiomaskRuntimeConsistentV1 } from "./biomaskLifecycleV1";
import { fieldSupplyReportFromArsenalV3, isFieldSupplyFlightV3 } from "./fieldSupplyV3";
import { isWeaponMechanicsSnapshot, isWeaponBleedSnapshot } from "./weaponModelGameplay";
import { isLaserMineNetworkSnapshot, laserMineGeometryValid, LASER_MINE_TUNING } from "./laserMineNetwork";
import { laserMineWorldFor } from "../laserMineRendering";
import { isHuntSupportFlightConfigurationV2 } from "./huntSupportFacilitiesV2";
import { restoreHoundTrackingV4 } from "./houndTrackingV4";
import { normalizeFieldGadgetsV1 } from "./fieldGadgetsV1";
import { restoreCorpseDiscoveryV112, animalCorpseResponseV112, type DiscoveryActorV112 } from "./corpseDiscoveryV112";
import { MEDICOMP_PHASE_SECONDS_V270 } from "./medicompPresentationV270";
import { DIFFICULTY_BY_ID, GEAR_BY_ID } from "../data";
import { carcassGeometryV112 } from "./carcassSupportsV112";
import { validHydraVitals } from "./hydraHeads";
import { type RitesOfHuntV77 } from "./ritesOfHuntV77";
import { restoreRitesRuntimeV77 } from "./huntRitesRuntimeV77";
import { applyExplorationWorld } from "./explorationRegions";
import { huntCustomLevelResumeIssueV1, resolveHuntWorldV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import { normalizeExplorationProgress } from "./explorationProgress";
import { isCanopySwingSnapshotV112 } from "./canopyTraversalV112";
import { effectiveGearStats } from "./arsenal";
import { dropShipVisual, DROP_SHIP_TIMING } from "./trophyRitual";
import { huntRetreatCheckpointValidV1 } from "./huntRetreatV1";
import { validPreyFlightV1 } from "./huntPreyContinuityV1";
import { lastSeenPreyAfterRouteR4 } from "./huntPreyIntersectorR4";
import { worldBlueprintFor, type WorldBlueprint } from "./worldBlueprints";
import { enemyV7ForId } from "../enemyRosterV7";
import { ecologyV8EnemyForId } from "../ecologyV8";
import { isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { ACHERON_VACUUM_MISSION, applyGuardianArenaCollapse, GUARDIAN_ARENA_MAX_SECONDS } from "./acheronVacuum";
import { expeditionMember } from "./planetInsertion";
import { restoreHuntInsertion, type HuntInsertionState } from "./huntInsertion";
import { restoreHoundFieldV147 } from "./huntingHoundsV147";
import { isWristcompState } from "./huntWristcomp";
import { validBoardingNativeSessionV13 } from "./shipBoardingNativeResumeV13";
import type { DifficultyId, GearId, MissionDefinition } from "../types";
import { planetarySceneCheckpointEnvelopeValidV3 } from './planetarySceneCheckpointV3';
import type { PlanetarySceneIdentityV3 } from './planetaryFaunaV3';
import { planetarySceneCheckpointEnvelopeValidV4 } from './planetarySceneCheckpointV4';
import type { PlanetarySceneIdentityV4 } from './planetaryFaunaV4';

import { isHuntDeviceRecoveryLedgerV276 } from "./huntDeviceRecoveryV276";
import { isWeaponBurnSnapshotV275 } from "./phgWeaponBurnV275";
import { restoreMimicryTrapV275, MIMICRY_CLIPS_V275, MAX_MIMICRY_TRAPS_V275 } from "./mimicryTrapsV275";
import { restoreMotionDetectorV275 } from "./motionDetectorV275";
import { isHuntCourseStateV1 } from "./huntCourseV1";
import { isExpansionBossSignatureV1 } from "./expansionBossSignaturesV1";

const ACTIVE_HUNT_SNAPSHOT_VERSION = 1 as const;

const ACTIVE_HUNT_PHASES = new Set<HuntPhase>([
  "tracking",
  "target",
  "trophy",
  "extraction",
]);

const MEDICOMP_PHASE_SECONDS = MEDICOMP_PHASE_SECONDS_V270;

const CLIMB_TRAVERSAL = {
  releaseSeconds: 0.24,
  transferBufferSeconds: 0.38,
  minimumGripStamina: 8,
  rigidLaunchSpeed: 360,
  flexibleLaunchSpeed: 420,
} as const;

const AUTOMATON_COORDINATION_MARKER =
  /(?:^|-)(?:automaton|construct|drone|exosuit|guardian|mech|security-synth|sentinel|synth)(?:-|$)/;
function enemyCoordinationGroup(
  archetype: string,
  kind: EnemyKind,
): AiCoordinationGroup {
  const definition =
    ecologyV8EnemyForId(archetype) ?? enemyV7ForId(archetype);
  const category = definition?.category;
  const normalizedArchetype = archetype.toLocaleLowerCase("en");
  if (
    category === "bad-blood" ||
    kind === "yautja" ||
    normalizedArchetype.includes("bad-blood")
  ) {
    return "bad-blood";
  }
  if (normalizedArchetype.includes("xeno")) return "xeno";
  if (
    (category === "other" || category === "humanoid" || !category) &&
    AUTOMATON_COORDINATION_MARKER.test(normalizedArchetype)
  ) {
    return "automaton";
  }
  if (category === "humanoid" || kind === "human") return "human";
  if (category === "flora") return "flora";
  if (category === "fauna" || kind === "beast") return "fauna";
  return "other";
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteJsonNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function hasFiniteFields(
  value: JsonObject,
  fields: readonly string[],
): boolean {
  return fields.every((field) => isFiniteJsonNumber(value[field]));
}

function isValidSerializedHuntActor(value: JsonObject): boolean {
  return hasFiniteFields(value, ["x", "y", "width", "height", "health", "maxHealth"]) &&
    Math.abs(value.x as number) <= 1_000_000 && Math.abs(value.y as number) <= 1_000_000 &&
    (value.width as number) > 0 && (value.width as number) <= 2_048 &&
    (value.height as number) > 0 && (value.height as number) <= 2_048 &&
    (value.maxHealth as number) > 0 && (value.maxHealth as number) <= 1_000_000_000 &&
    (value.health as number) >= 0 && (value.health as number) <= (value.maxHealth as number);
}

function isValidSerializedHuntProjectile(value: JsonObject): boolean {
  return hasFiniteFields(value, ["x", "y", "velocityX", "velocityY", "radius", "damage", "life", "coverGraceSeconds"]) &&
    (value.radius as number) > 0 && (value.radius as number) <= 512 &&
    (value.damage as number) >= 0 && (value.life as number) >= 0 &&
    (value.coverGraceSeconds as number) >= 0 && typeof value.hostile === "boolean" &&
    (value.hitEnemyIds === undefined || isStringArray(value.hitEnemyIds)) &&
    (value.payloadV276 === undefined || value.payloadV276 === "plasma" && value.hostile === true &&
      value.weaponId === null && value.source === "boss" && value.netCaptureV275 === undefined) &&
    (value.weaponModelId === undefined || typeof value.weaponModelId === "string" && /^[a-z0-9][a-z0-9-]{0,159}$/.test(value.weaponModelId)) &&
    (value.launchDelaySeconds === undefined || isFiniteJsonNumber(value.launchDelaySeconds) && value.launchDelaySeconds >= 0 && value.launchDelaySeconds <= 0.3) &&
    (value.netCaptureV275 === undefined || isJsonObject(value.netCaptureV275) &&
      isFiniteJsonNumber(value.netCaptureV275.durationSeconds) && value.netCaptureV275.durationSeconds >= 0.75 &&
      (value.netCaptureV275.captureEffectIdV2 === undefined || typeof value.netCaptureV275.captureEffectIdV2 === "string" &&
        /^netgun:(0|[1-9][0-9]{0,8})$/.test(value.netCaptureV275.captureEffectIdV2)) &&
      value.netCaptureV275.durationSeconds <= 12 && value.weaponId === null && value.hostile === false &&
      value.source === "weapon" && value.damage === 0 && value.recovery === "none" && value.maxTargetHits === 1 &&
      (value.life as number) > 0 && (value.life as number) <= 900 / 860 + 1e-6 && (value.radius as number) === 18 &&
      (value.hitEnemyIds === undefined || Array.isArray(value.hitEnemyIds) && value.hitEnemyIds.length === 0));
}

function isValidSerializedWeaponBleed(value: JsonObject, hydra: boolean): boolean {
  if (value.weaponBleed === undefined) return true;
  if (value.alive !== true || !isWeaponBleedSnapshot(value.weaponBleed)) return false;
  const part = value.weaponBleed.targetPart;
  return hydra ? part !== undefined && isJsonObject(value.hydraHeads) && Number(value.hydraHeads[part]) > 0
    : part === undefined;
}

function isValidSerializedNetCaptureV275(value: JsonObject, elapsed: number): boolean {
  return value.nettedUntilV275 === undefined || value.alive === true && isFiniteJsonNumber(value.nettedUntilV275) &&
    value.nettedUntilV275 >= 0 && value.nettedUntilV275 <= elapsed + 12;
}

function isValidSerializedWeaponBurnV275(value: JsonObject, hydra: boolean): boolean {
  if (value.weaponBurnV275 === undefined) return true;
  if (value.alive !== true || !isWeaponBurnSnapshotV275(value.weaponBurnV275)) return false;
  const part = value.weaponBurnV275.targetPart;
  return hydra ? part !== undefined && isJsonObject(value.hydraHeads) && Number(value.hydraHeads[part]) > 0
    : part === undefined;
}

function isValidSerializedWeaponAmmoV275(checkpoint: JsonObject): boolean {
  if (!isJsonObject(checkpoint.player) || !Array.isArray(checkpoint.player.weaponAmmo) ||
    checkpoint.player.weaponAmmo.length !== 2 || !checkpoint.player.weaponAmmo.every(value =>
      Number.isSafeInteger(value) && Number(value) >= -1)) return false;
  const ammo = checkpoint.player.weaponAmmo;
  const projectiles = Array.isArray(checkpoint.projectiles) ? checkpoint.projectiles : [];
  for (const slot of [0, 1]) {
    const tridents = projectiles.filter(projectile => isJsonObject(projectile) &&
      projectile.weaponSlotIndex === slot && projectile.weaponModelId === "gladiator-trident-phg");
    if (tridents.length && (Number(ammo[slot]) < 0 || Number(ammo[slot]) + tridents.length > 1 ||
      tridents.some(projectile => !isJsonObject(projectile) || projectile.maximumAmmo !== 1 || projectile.recovery !== "pickup"))) return false;
  }
  const rawLimits = checkpoint.player.weaponAmmoLimitsV275;
  if (rawLimits === undefined) return true;
  if (!Array.isArray(rawLimits) || rawLimits.length !== 2 || !rawLimits.every((value): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= -1)) return false;
  const limits: number[] = rawLimits;
  return limits.every((limit, slot) => {
    const stock = Number(ammo[slot]);
    if (limit === -1) return stock === -1;
    if (stock < 0 || stock > limit) return false;
    const physical = projectiles.filter(projectile => isJsonObject(projectile) && projectile.hostile === false &&
        projectile.weaponSlotIndex === slot && (projectile.recovery === "pickup" || projectile.recovery === "return"));
    return stock + physical.length <= limit && physical.every(projectile => isJsonObject(projectile) &&
      projectile.maximumAmmo === limit && (projectile.weaponModelId !== "gladiator-trident-phg" || limit === 1));
  });
}

function isValidSerializedLaserMineNetwork(checkpoint: JsonObject, customLevel: HuntCustomLevelV1 | null = null): boolean {
  if (checkpoint.laserMineNetwork === undefined) return true;
  const network = checkpoint.laserMineNetwork;
  if (!isLaserMineNetworkSnapshot(network) || !isJsonObject(checkpoint.player) ||
    !isJsonObject(checkpoint.bossMechanics) || !Array.isArray(checkpoint.player.weaponAmmo) ||
    !isStringArray(checkpoint.brokenPillarIds)) return false;
  for (const slot of [0, 1] as const) {
    const deployed = network.mines.filter(mine => mine.slot === slot).length;
    const ammo = checkpoint.player.weaponAmmo[slot];
    if (deployed > 0 && (!Number.isInteger(ammo) || Number(ammo) < 0 || Number(ammo) + deployed > LASER_MINE_TUNING.stock)) return false;
  }
  if (!network.mines.length) return !network.online;
  if (!isWeaponMechanicsSnapshot(checkpoint.player.weaponMechanics) ||
    checkpoint.player.weaponMechanics.models["wolf-laser-mine-avpr"]?.weaponId !== "laser-mine") return false;
  const missionId = checkpoint.bossMechanics.missionId;
  if (typeof missionId !== "string") return false;
  const baseWorld = customLevel?.world ?? worldBlueprintFor(missionId as MissionDefinition["id"]);
  if (!baseWorld) return false;
  const exploration = normalizeExplorationProgress(checkpoint.exploration);
  const world = customLevel ? resolveHuntWorldV1(missionId as MissionDefinition["id"], exploration, customLevel)
    : applyExplorationWorld(baseWorld, exploration);
  const arenaSeconds = missionId === ACHERON_VACUUM_MISSION ? checkpoint.bossMechanics.guardianArenaSeconds : undefined;
  const restoredWorld = typeof arenaSeconds === "number" ? applyGuardianArenaCollapse(world, arenaSeconds) : world;
  const knownTargets = new Set((checkpoint.enemies as JsonObject[]).map(enemy => enemy.id));
  if (isJsonObject(checkpoint.boss)) knownTargets.add(checkpoint.boss.id);
  return Object.keys(network.targetCooldowns).every(id => knownTargets.has(id)) &&
    laserMineGeometryValid(network, laserMineWorldFor(restoredWorld, new Set(checkpoint.brokenPillarIds), Number(checkpoint.player.height)));
}

function activeHuntSnapshotChecksum(serialized: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16_777_619);
  }
  return (hash >>> 0).toString(36);
}

function isValidSerializedAiBrains(value: JsonObject): boolean {
  return Object.values(value).every((entry) => {
    if (!isJsonObject(entry) || !isStringArray(entry.alertedAllyIds)) {
      return false;
    }
    return (
      entry.lastKnownTarget === null ||
      (isJsonObject(entry.lastKnownTarget) &&
        hasFiniteFields(entry.lastKnownTarget, ["x", "y"]))
    );
  });
}

function isValidSerializedArsenal(value: JsonObject, elapsedSeconds = Number.MAX_SAFE_INTEGER): boolean {
  if (
    value.schemaVersion !== 1 || typeof value.difficultyId !== "string" ||
    !Object.hasOwn(DIFFICULTY_BY_ID, value.difficultyId) ||
    !isFiniteJsonNumber(value.elapsedSeconds) || value.elapsedSeconds < 0 ||
    !Number.isSafeInteger(value.sequence) || (value.sequence as number) < 0 ||
    !Array.isArray(value.slots) ||
    value.slots.length !== 2 ||
    !value.slots.every(isJsonObject) ||
    !Array.isArray(value.activeEffects)
  ) {
    return false;
  }
  if (value.recoveredDevicesV276 !== undefined && !isHuntDeviceRecoveryLedgerV276(value.recoveredDevicesV276,
    value.sequence as number, elapsedSeconds)) return false;
  for (const [index, rawSlot] of value.slots.entries()) {
    const slot = rawSlot as JsonObject;
    if (slot.slotIndex !== index || typeof slot.gearId !== "string" || !Object.hasOwn(GEAR_BY_ID, slot.gearId) ||
      (slot.upgradeLevel !== 0 && slot.upgradeLevel !== 1 && slot.upgradeLevel !== 2)) return false;
    const stats = effectiveGearStats(slot.gearId as GearId, slot.upgradeLevel, value.difficultyId as DifficultyId);
    if (!Number.isSafeInteger(slot.charges) || (slot.charges as number) < 0 ||
      (slot.charges as number) > stats.maxCharges || slot.maxCharges !== stats.maxCharges ||
      !isFiniteJsonNumber(slot.cooldownRemainingSeconds) || slot.cooldownRemainingSeconds < 0 ||
      slot.cooldownRemainingSeconds > stats.cooldownSeconds + 1e-6) return false;
  }
  if ((value.slots[0] as JsonObject).gearId === (value.slots[1] as JsonObject).gearId) return false;
  return value.activeEffects.every(
    (effect) =>
      isJsonObject(effect) &&
      isJsonObject(effect.origin) &&
      isJsonObject(effect.target) &&
      hasFiniteFields(effect.origin, ["x", "y"]) &&
      hasFiniteFields(effect.target, ["x", "y"]),
  );
}

function insertionCheckpointConsistent(checkpoint: MissionCheckpointPayload, insertion: HuntInsertionState, world: WorldBlueprint): boolean {
  if (insertion.podRecovery?.destroyedAt !== undefined && insertion.podRecovery.destroyedAt !== null &&
      insertion.podRecovery.destroyedAt > checkpoint.elapsed) return false;
  if (insertion.podRecovery?.alertedIds.some(id => !checkpoint.enemies.some(enemy => enemy.id === id))) return false;
  if (!insertion.companions.length) return true;
  if (insertion.companions.some(member => member.status === 'extracted' ||
      member.status === 'left-behind' && checkpoint.phase !== 'extraction')) return false;
  const ship = checkpoint.dropShip;
  if (ship?.phase === 'complete') return false;
  const boarding = ship?.phase === 'boarding' || ship?.phase === 'departure';
  if (!boarding) return insertion.companions.every(member => member.status !== 'boarding');
  if (checkpoint.phase !== 'extraction' || !ship || !Number.isFinite(ship.phaseElapsedSeconds) ||
      !Number.isFinite(ship.totalElapsedSeconds) || ship.phaseElapsedSeconds < 0 ||
      ship.phaseElapsedSeconds > (ship.phase === 'boarding' ? DROP_SHIP_TIMING.boardingSeconds : DROP_SHIP_TIMING.departureSeconds) ||
      ship.totalElapsedSeconds < DROP_SHIP_TIMING.approachSeconds - .01 || ship.totalElapsedSeconds < ship.phaseElapsedSeconds) return false;
  const progress = dropShipVisual(ship, world.extraction.x).boardingProgress;
  return insertion.companions.every(member => member.status === 'left-behind' || member.status === 'boarding' &&
    Math.abs(member.x + member.width / 2 - world.extraction.x) <= 130 &&
    Math.abs(member.y + member.height - (world.floorY - progress * 335)) <= 2 &&
    member.velocityX === 0 && member.velocityY === 0 && !member.climbing);
}

function isValidSerializedBossAudioDecoy(value: unknown): boolean {
  return isJsonObject(value) &&
    isStringArray(value.heardDeviceIds) &&
    isFiniteJsonNumber(value.untilSeconds) &&
    value.untilSeconds >= 0 &&
    (value.target === null ||
      (isJsonObject(value.target) &&
        hasFiniteFields(value.target, ["x", "y"]) &&
        value.heardDeviceIds.length > 0));
}

function isValidMedicompTreatment(value: unknown): value is MedicompTreatment {
  return isJsonObject(value) &&
    (value.phase === "preparation" || value.phase === "application") &&
    isFiniteJsonNumber(value.remainingSeconds) &&
    value.remainingSeconds > 0 &&
    value.remainingSeconds <= MEDICOMP_PHASE_SECONDS[value.phase] &&
    typeof value.interrupted === "boolean";
}

function riteSourceLabelV77(id:string):string {
  return ecologyV8EnemyForId(id)?.name ?? enemyV7ForId(id)?.name ?? id;
}

function enemyUsesContactRadio(enemy: EnemyState): boolean {
  if (enemy.authoredActorIdV1) return false;
  const group = enemyCoordinationGroup(enemy.archetype, enemy.kind);
  return enemy.kind !== "beast" && (group === "human" || group === "bad-blood" || group === "automaton");
}

function discoveryActorsV112(enemies:readonly EnemyState[]):DiscoveryActorV112[] {
  return enemies.map(enemy=>{
    const definition=ecologyV8EnemyForId(enemy.archetype);
    return {id:enemy.id,kind:enemy.kind,factionId:enemy.factionId,
      x:enemy.x+enemy.width/2,y:enemy.y+enemy.height/2,
      alive:enemy.alive,active:enemy.active,boss:enemy.boss,
      radio:enemyUsesContactRadio(enemy),
      animalResponse:animalCorpseResponseV112(definition?definition.role+" "+definition.name:enemy.archetype)};
  });
}

export function decodeHuntCaptureNativeCheckpointV2(
  snapshot: JsonObject | null | undefined,
  customLevel: HuntCustomLevelV1 | null = null,
): RestoredActiveHuntSnapshot | null {
  return decodeNativeHuntCheckpoint(snapshot, customLevel, null);
}

/** The V3 envelope owns the one authored animal and its immutable departure.
 * Every native player, equipment, AI and physics check below still applies. */
export function decodePlanetaryNativeCheckpointV3(snapshot: JsonObject | null | undefined,
  customLevel: HuntCustomLevelV1 | null, identity: PlanetarySceneIdentityV3): RestoredActiveHuntSnapshot | null {
  if (!planetarySceneCheckpointEnvelopeValidV3(snapshot, identity, customLevel)) return null;
  return decodeNativeHuntCheckpoint(snapshot, customLevel, 3);
}

/** V4 validates every ordered contact and the immutable departure before using
 * the same native player, equipment, AI and physics decoder as V3. */
export function decodePlanetaryNativeCheckpointV4(snapshot: JsonObject | null | undefined,
  customLevel: HuntCustomLevelV1 | null, identity: PlanetarySceneIdentityV4): RestoredActiveHuntSnapshot | null {
  if (!planetarySceneCheckpointEnvelopeValidV4(snapshot, identity, customLevel)) return null;
  return decodeNativeHuntCheckpoint(snapshot, customLevel, 4);
}

function decodeNativeHuntCheckpoint(snapshot: JsonObject | null | undefined,
  customLevel: HuntCustomLevelV1 | null, validatedPlanetaryVersion: 3 | 4 | null): RestoredActiveHuntSnapshot | null {
  // Authored V1 intentionally restarts at insertion. Never interpret a legacy
  // checkpoint as a physical restore of its independent mechanism state.
  if (customLevel?.authoredScene && validatedPlanetaryVersion === null) return null;
  if (
    !snapshot ||
    snapshot.version !== ACTIVE_HUNT_SNAPSHOT_VERSION ||
    !Number.isSafeInteger(snapshot.nextCheckpointIndex) ||
    (snapshot.nextCheckpointIndex as number) < 0 ||
    (snapshot.nextCheckpointIndex as number) > 1_000 ||
    typeof snapshot.checksum !== "string" ||
    !isJsonObject(snapshot.checkpoint) ||
    !isBoundedJsonValue(snapshot) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !==
      snapshot.checksum
  ) {
    return null;
  }

  const checkpoint = snapshot.checkpoint;
  if (checkpoint.planetarySceneV3 !== undefined && validatedPlanetaryVersion !== 3 ||
    checkpoint.planetarySceneV4 !== undefined && validatedPlanetaryVersion !== 4) return null;
  if (checkpoint.playerAnatomicalTraumaV1 !== undefined &&
    (!isJsonObject(checkpoint.bossMechanics) || typeof checkpoint.bossMechanics.missionId !== "string" ||
      !isPlayerAnatomicalTraumaV1(checkpoint.playerAnatomicalTraumaV1, checkpoint.bossMechanics.missionId) ||
      checkpoint.secondWindUsed !== true || customLevel ||
      !isJsonObject(checkpoint.huntRites) ||
      checkpoint.huntRites.runId !== `${checkpoint.bossMechanics.missionId}:${checkpoint.playerAnatomicalTraumaV1.encounterRun}`)) return null;
  if (checkpoint.boardingReturnV13 !== undefined &&
      (!customLevel?.id.startsWith("ship-boarding-") || checkpoint.phase !== "extraction" ||
       !validBoardingNativeSessionV13(checkpoint.boardingReturnV13) || checkpoint.dropShip !== null ||
       (checkpoint.retreatRequestedV1 !== undefined && checkpoint.retreatRequestedV1 !== false))) return null;
  if (checkpoint.houndFieldV147 !== undefined && !restoreHoundFieldV147(checkpoint.houndFieldV147)) return null;
  // An archive only restores on the terrain it was suspended on. Evaluated only
  // when either side names a custom level, so campaign decoding is unchanged.
  if ((checkpoint.customLevelV1 !== undefined || customLevel) &&
    huntCustomLevelResumeIssueV1(checkpoint.customLevelV1, customLevel)) return null;
  if (checkpoint.fieldSupplyFlightV3 !== undefined && (!isJsonObject(checkpoint.bossMechanics) ||
      typeof checkpoint.bossMechanics.missionId !== "string" ||
      !isFieldSupplyFlightV3(checkpoint.fieldSupplyFlightV3, undefined, checkpoint.bossMechanics.missionId) ||
      !fieldSupplyReportFromArsenalV3(checkpoint.fieldSupplyFlightV3, checkpoint.arsenal, "abandoned"))) return null;
  if (checkpoint.supportLeaseV2 !== undefined && (!isJsonObject(checkpoint.player) || !isJsonObject(checkpoint.player.weaponMechanics) ||
      !isJsonObject(checkpoint.bossMechanics) || typeof checkpoint.bossMechanics.missionId !== "string" ||
      !isHuntSupportFlightConfigurationV2({ version: 2, lease: checkpoint.supportLeaseV2,
        scoutsV1: checkpoint.player.weaponMechanics.scoutsV1 }, undefined, checkpoint.bossMechanics.missionId))) return null;
  if (
    typeof checkpoint.phase !== "string" ||
    !ACTIVE_HUNT_PHASES.has(checkpoint.phase as HuntPhase) ||
    !isJsonObject(checkpoint.player) ||
    !isJsonObject(checkpoint.boss) ||
    !isJsonObject(checkpoint.aiBrains) ||
    !isJsonObject(checkpoint.bossMechanics) ||
    !isJsonObject(checkpoint.mud) ||
    !isJsonObject(checkpoint.arsenal) ||
    !isValidSerializedAiBrains(checkpoint.aiBrains) ||
    !isValidSerializedArsenal(checkpoint.arsenal, checkpoint.elapsed as number) ||
    !hasFiniteFields(checkpoint.player, [
      "x",
      "y",
      "width",
      "height",
      "health",
      "maxHealth",
      "stamina",
      "maxStamina",
      "energy",
      "maxEnergy",
      "previousY",
      "velocityX",
      "velocityY",
      "facing",
      "medicomps",
      "activeWeaponSlot",
      "aimAngle",
      "gauntletOpen",
      "bladeExtension",
      "attackFlash",
      "invulnerability",
      "meleeCooldown",
      "weaponCooldown",
      "weaponChargeSeconds",
      "scanCooldown",
      "healCooldown",
    ]) ||
    !isValidSerializedHuntActor(checkpoint.player) ||
    (checkpoint.player.medicompTreatment !== undefined &&
      !isValidMedicompTreatment(checkpoint.player.medicompTreatment)) ||
    (checkpoint.player.weaponMechanics !== undefined &&
      !isWeaponMechanicsSnapshot(checkpoint.player.weaponMechanics)) ||
    (checkpoint.player.wristCannonFirePoseSeconds !== undefined &&
      (!isFiniteJsonNumber(checkpoint.player.wristCannonFirePoseSeconds) ||
        checkpoint.player.wristCannonFirePoseSeconds < 0 || checkpoint.player.wristCannonFirePoseSeconds > 0.18)) ||
    (checkpoint.player.health as number) <= 0 ||
    (checkpoint.player.stamina as number) < 0 ||
    (checkpoint.player.stamina as number) > (checkpoint.player.maxStamina as number) ||
    (checkpoint.player.energy as number) < 0 ||
    (checkpoint.player.energy as number) > (checkpoint.player.maxEnergy as number) ||
    !isJsonObject(checkpoint.player.aimPoint) ||
    !hasFiniteFields(checkpoint.player.aimPoint, ["x", "y"]) ||
    !Array.isArray(checkpoint.player.weaponAmmo) ||
    checkpoint.player.weaponAmmo.length !== 2 ||
    !checkpoint.player.weaponAmmo.every(isFiniteJsonNumber) ||
    !isValidSerializedWeaponAmmoV275(checkpoint) ||
    !Array.isArray(checkpoint.player.dreadAngles) ||
    !checkpoint.player.dreadAngles.every(isFiniteJsonNumber) ||
    !Array.isArray(checkpoint.player.dreadVelocities) ||
    checkpoint.player.dreadVelocities.length !==
      checkpoint.player.dreadAngles.length ||
    !checkpoint.player.dreadVelocities.every(isFiniteJsonNumber) ||
    typeof checkpoint.player.grounded !== "boolean" ||
    typeof checkpoint.player.cloaked !== "boolean" ||
    typeof checkpoint.player.maskOn !== "boolean" ||
    !isBiomaskRuntimeConsistentV1(checkpoint.player.biomaskV1, checkpoint.player.maskOn) ||
    typeof checkpoint.player.aiming !== "boolean" ||
    typeof checkpoint.player.climbing !== "boolean" ||
    (checkpoint.player.climbReattachSeconds !== undefined &&
      (!isFiniteJsonNumber(checkpoint.player.climbReattachSeconds) ||
        checkpoint.player.climbReattachSeconds < 0 ||
        checkpoint.player.climbReattachSeconds > CLIMB_TRAVERSAL.releaseSeconds)) ||
    (checkpoint.player.climbGripExhausted !== undefined &&
      typeof checkpoint.player.climbGripExhausted !== "boolean") ||
    (checkpoint.player.canopySwing !== undefined && checkpoint.player.canopySwing !== null &&
      !isCanopySwingSnapshotV112(checkpoint.player.canopySwing)) ||
    (checkpoint.player.facing !== -1 && checkpoint.player.facing !== 1) ||
    (checkpoint.player.activeWeaponSlot !== 0 &&
      checkpoint.player.activeWeaponSlot !== 1) ||
    (checkpoint.trophyRitual !== null &&
      (!isJsonObject(checkpoint.trophyRitual) ||
        !isStringArray(checkpoint.trophyRitual.sequence))) ||
    (checkpoint.bossMechanics.missionId === "volcano-bad-blood" &&
      !isStringArray(checkpoint.bossMechanics.disabledConsoleIds)) ||
    (checkpoint.bossMechanics.audioDecoy !== undefined &&
      !isValidSerializedBossAudioDecoy(checkpoint.bossMechanics.audioDecoy)) ||
    (checkpoint.bossMechanics.missionId === "ruins-ancient-guardian" &&
      checkpoint.bossMechanics.guardianAdaptation !== undefined &&
      (!isJsonObject(checkpoint.bossMechanics.guardianAdaptation) ||
        !hasFiniteFields(checkpoint.bossMechanics.guardianAdaptation, [
          "energyUses", "observationSeconds", "warningSeconds", "fieldSeconds",
        ]))) ||
    !isValidSerializedHuntActor(checkpoint.boss) ||
    !isValidSerializedWeaponBleed(checkpoint.boss, checkpoint.bossMechanics.missionId === "swamp-hydra") ||
    !isValidSerializedWeaponBurnV275(checkpoint.boss, checkpoint.bossMechanics.missionId === "swamp-hydra") ||
    !isValidSerializedNetCaptureV275(checkpoint.boss, checkpoint.elapsed as number) ||
    (checkpoint.boss.hydraHeads !== undefined &&
      (checkpoint.bossMechanics.missionId !== "swamp-hydra" ||
        !validHydraVitals(checkpoint.boss.hydraHeads, Number(checkpoint.boss.health), Number(checkpoint.boss.maxHealth)))) ||
    (checkpoint.huntCourseV1 !== undefined && (Boolean(customLevel) ||
      !isHuntCourseStateV1(checkpoint.huntCourseV1, String(checkpoint.bossMechanics.missionId)))) ||
    (checkpoint.bossMechanics.signature !== undefined && (Boolean(customLevel) ||
      !isExpansionBossSignatureV1(checkpoint.bossMechanics.signature, String(checkpoint.bossMechanics.missionId)))) ||
    (checkpoint.bossMechanics.guardianArenaSeconds !== undefined &&
      (checkpoint.bossMechanics.missionId !== ACHERON_VACUUM_MISSION ||
        !isFiniteJsonNumber(checkpoint.bossMechanics.guardianArenaSeconds) ||
        (checkpoint.bossMechanics.guardianArenaSeconds as number) < 0 ||
        (checkpoint.bossMechanics.guardianArenaSeconds as number) > GUARDIAN_ARENA_MAX_SECONDS ||
        (checkpoint.boss.health as number) > (checkpoint.boss.maxHealth as number) * 0.25)) ||
    !hasFiniteFields(checkpoint, [
      "elapsed",
      "ecologySpawnIndex",
      "honor",
      "kills",
      "scans",
      "supportKills",
      "damageTaken",
      "bossVulnerabilityMultiplier",
      "bossThermalVisibility",
      "trophyExtraction",
      "nextProjectileId",
      "nextSignalId",
    ]) ||
    !isStringArray(checkpoint.spawnedWaves) ||
    !isStringArray(checkpoint.completedObjectives) ||
    !isStringArray(checkpoint.brokenPillarIds) ||
    (checkpoint.visitedScreenIds !== undefined && !isStringArray(checkpoint.visitedScreenIds))
  ) {
    return null;
  }

  const requiredArrays = [
    "enemies",
    "projectiles",
    "scentNodes",
    "noiseEvents",
    "tracks",
    "scanNodes",
    "recoveryNodes",
    "purgeConsoleNodes",
    "regularTrophyDrops",
    "honorEvents",
    "traps",
  ] as const;
  const requiredBooleans = [
    "secondWindUsed",
    "energyWeaponsLocked",
    "bossHitPillar",
    "playerUsedRangedWeapon",
    "playerUsedEnergyWeapon",
    "trophyExtracting",
    "trophyCarried",
    "rangedBossViolation",
  ] as const;
  if (
    !requiredArrays.every((field) => Array.isArray(checkpoint[field]) &&
      (checkpoint[field] as unknown[]).every(isJsonObject)) ||
    !requiredBooleans.every(
      (field) => typeof checkpoint[field] === "boolean",
    )
  ) {
    return null;
  }

  if (
    !(checkpoint.honorEvents as JsonObject[]).every(event =>
      event.maskRecordingV147 === undefined || isDefenselessViolationV147(event)) ||
    !(checkpoint.enemies as JsonObject[]).every(enemy =>
      typeof enemy.id === "string" && typeof enemy.alive === "boolean" &&
      typeof enemy.active === "boolean" && isValidSerializedHuntActor(enemy) &&
      (enemy.riteClaimantV18 === undefined || !enemy.alive && enemy.health === 0 && !enemy.boss &&
        !!expeditionMember(enemy.riteClaimantV18) && isFiniteJsonNumber(enemy.riteDefeatedAt)) &&
      isValidSerializedWeaponBleed(enemy, false) &&
      isValidSerializedWeaponBurnV275(enemy, false) &&
      isValidSerializedNetCaptureV275(enemy, checkpoint.elapsed as number) &&
      (enemy.pendingAttackTargetId === undefined || enemy.pendingAttackTargetId === 'hunter' || !!expeditionMember(enemy.pendingAttackTargetId))) ||
    !(checkpoint.projectiles as JsonObject[]).every(isValidSerializedHuntProjectile)
  ) return null;
  if (checkpoint.boardingRaisedAlertIdsV13 !== undefined &&
      (!customLevel?.id.startsWith("ship-boarding-") || !isStringArray(checkpoint.boardingRaisedAlertIdsV13) ||
       new Set(checkpoint.boardingRaisedAlertIdsV13).size !== checkpoint.boardingRaisedAlertIdsV13.length ||
       checkpoint.boardingRaisedAlertIdsV13.some(id => !(checkpoint.enemies as JsonObject[]).some(enemy => enemy.id === id)))) return null;

  if (checkpoint.boardingReturnV13 === undefined && !huntRetreatCheckpointValidV1({
    requested: checkpoint.retreatRequestedV1,
    phase: checkpoint.phase,
    carriesApexTrophy: checkpoint.trophyCarried === true,
    hasApexClaim: checkpoint.trophyClaim !== null,
    dropShipPhase: isJsonObject(checkpoint.dropShip) && typeof checkpoint.dropShip.phase === "string"
      ? checkpoint.dropShip.phase : null,
  })) return null;
  if ((checkpoint.preyFlightV1 !== undefined && checkpoint.preyFlightV1 !== null &&
        !validPreyFlightV1(checkpoint.preyFlightV1)) ||
      (checkpoint.preyEscapeCountV1 !== undefined &&
        (!Number.isSafeInteger(checkpoint.preyEscapeCountV1) ||
          (checkpoint.preyEscapeCountV1 as number) < 0 ||
          (checkpoint.preyEscapeCountV1 as number) > 2)) ||
      (checkpoint.preyReengagedV1 !== undefined && typeof checkpoint.preyReengagedV1 !== "boolean") ||
      (isJsonObject(checkpoint.preyFlightV1) && checkpoint.preyFlightV1.phase === "escaped" &&
        (checkpoint.retreatRequestedV1 !== true || checkpoint.phase !== "extraction"))) return null;
  // The route ID alone is not sufficient: bind it to the original Vey
  // mission, its real actor and the correct extraction/checkpoint phase.
  if (isJsonObject(checkpoint.preyFlightV1) && checkpoint.preyFlightV1.routeR4 !== undefined) {
    const flight = checkpoint.preyFlightV1;
    const isEscape = flight.phase === "escaped";
    if (!isJsonObject(checkpoint.huntRites) || checkpoint.huntRites.missionId !== "jungle-vey" ||
        !isJsonObject(checkpoint.boss) || checkpoint.boss.alive !== true ||
        (isEscape
          ? checkpoint.phase !== "extraction" || checkpoint.boss.active !== false ||
            flight.enteredSectorR4 !== true ||
            !isJsonObject(flight.routeR4) ||
            !lastSeenPreyAfterRouteR4(flight.routeR4 as unknown as import("./huntPreyIntersectorR4").PreyIntersectorRouteR4,
              checkpoint.boss.x as number)
          : (checkpoint.phase !== "target" &&
              (checkpoint.phase !== "extraction" || checkpoint.retreatRequestedV1 !== true)) ||
            checkpoint.boss.active !== true ||
            (flight.phase === "warning" && flight.enteredSectorR4 === true))) return null;
  }
  if (checkpoint.wristcomp !== undefined && !isWristcompState(checkpoint.wristcomp, checkpoint.elapsed as number)) return null;
  if (checkpoint.houndTrackingV4 !== undefined) {
    if (!isJsonObject(checkpoint.huntRites) || typeof checkpoint.huntRites.runId !== "string" ||
      typeof checkpoint.huntRites.missionId !== "string" || !isJsonObject(checkpoint.houndFieldV147) ||
      typeof checkpoint.houndFieldV147.houndId !== "string" || !restoreHoundTrackingV4(checkpoint.houndTrackingV4, {
        runId: checkpoint.huntRites.runId, missionId: checkpoint.huntRites.missionId,
        houndId: checkpoint.houndFieldV147.houndId, now: checkpoint.elapsed as number,
      })) return null;
  }
  if (checkpoint.fieldGadgetsV1 !== undefined) {
    if (!isJsonObject(checkpoint.huntRites) || typeof checkpoint.huntRites.runId !== "string" ||
      typeof checkpoint.huntRites.missionId !== "string") return null;
    const restored = normalizeFieldGadgetsV1(checkpoint.fieldGadgetsV1, checkpoint.huntRites.runId, checkpoint.huntRites.missionId);
    if (!restored || restored.elapsed > (checkpoint.elapsed as number)) return null;
  }
  if (!isValidSerializedLaserMineNetwork(checkpoint, customLevel)) return null;
  if ((checkpoint.traps as JsonObject[]).some(trap => trap.mimicryV275 !== undefined &&
      !restoreMimicryTrapV275(trap, MIMICRY_CLIPS_V275.map(clip => clip.id)))) return null;
  if (checkpoint.motionSensorsV275 !== undefined && (!Array.isArray(checkpoint.motionSensorsV275) ||
      checkpoint.motionSensorsV275.length > MAX_MIMICRY_TRAPS_V275 ||
      !checkpoint.motionSensorsV275.every(sensor => !!restoreMotionDetectorV275(sensor)))) return null;
  if ((checkpoint.traps as JsonObject[]).filter(trap => trap.mimicryV275 !== undefined).length +
      (Array.isArray(checkpoint.motionSensorsV275) ? checkpoint.motionSensorsV275.length : 0) > MAX_MIMICRY_TRAPS_V275) return null;
  const savedDevicesV275=[...(checkpoint.traps as JsonObject[]),
    ...(Array.isArray(checkpoint.motionSensorsV275) ? checkpoint.motionSensorsV275 as JsonObject[] : [])];
  if(new Set(savedDevicesV275.map(device=>device.id)).size !== savedDevicesV275.length ||
    savedDevicesV275.some(device=>{
      const clock=isJsonObject(device.mimicryV275)?device.mimicryV275.lastSteppedAtSeconds:device.lastSteppedAtSeconds;
      return clock !== undefined && (!isFiniteJsonNumber(clock) || clock>(checkpoint.elapsed as number)+1e-6) ||
        device.mimicryV275 !== undefined && device.ownerId !== "hunter";
    }))return null;
  if (checkpoint.huntRites !== undefined) {
    const raw = checkpoint.huntRites;
    if (!isJsonObject(raw) || typeof raw.runId !== 'string' || typeof raw.missionId !== 'string' ||
      !restoreRitesRuntimeV77(raw, raw.runId, raw.missionId, checkpoint.enemies as unknown as EnemyState[], checkpoint.elapsed as number, riteSourceLabelV77, {flayingToolOwned:true,...carcassGeometryV112(customLevel ? resolveHuntWorldV1(raw.missionId as MissionDefinition['id'], normalizeExplorationProgress(checkpoint.exploration), customLevel) : applyExplorationWorld(worldBlueprintFor(raw.missionId as MissionDefinition['id']),normalizeExplorationProgress(checkpoint.exploration)))})) return null;
    if(raw.operation!==null&&(!isFiniteJsonNumber(checkpoint.riteOperationDamageStart)||
      (checkpoint.riteOperationDamageStart as number)<0||(checkpoint.riteOperationDamageStart as number)>(checkpoint.damageTaken as number)))return null;
    if(raw.operation===null&&checkpoint.riteOperationDamageStart!==undefined&&checkpoint.riteOperationDamageStart!==null)return null;
  }
  if(checkpoint.ecosystem!==undefined){
    if(!isJsonObject(checkpoint.huntRites)||!Array.isArray(checkpoint.huntRites.corpses)||
      !restoreCorpseDiscoveryV112(checkpoint.ecosystem,checkpoint.huntRites.runId as string,
        checkpoint.huntRites.corpses as unknown as RitesOfHuntV77["corpses"],
        discoveryActorsV112(checkpoint.enemies as unknown as EnemyState[]),checkpoint.elapsed as number))return null;
  }
  if (checkpoint.contactRadioV1 !== undefined && (!isJsonObject(checkpoint.huntRites) ||
    !restoreHuntContactRadioV1(checkpoint.contactRadioV1, checkpoint.huntRites.runId as string,
      customLevel?.id ?? checkpoint.huntRites.missionId as string,
      discoveryActorsV112(checkpoint.enemies as unknown as EnemyState[]), checkpoint.elapsed as number))) return null;
  if (checkpoint.insertion !== undefined) {
    if (!isJsonObject(checkpoint.huntRites) || typeof checkpoint.huntRites.runId !== 'string' ||
      typeof checkpoint.huntRites.missionId !== 'string' || !restoreHuntInsertion(checkpoint.insertion, checkpoint.huntRites.runId,
        (customLevel ? resolveHuntWorldV1(checkpoint.huntRites.missionId as MissionDefinition['id'], normalizeExplorationProgress(checkpoint.exploration), customLevel) : applyExplorationWorld(worldBlueprintFor(checkpoint.huntRites.missionId as MissionDefinition['id']), normalizeExplorationProgress(checkpoint.exploration))))) return null;
    const insertion = checkpoint.insertion as unknown as HuntInsertionState;
    if (!insertionCheckpointConsistent(checkpoint as unknown as MissionCheckpointPayload, insertion,
      (customLevel ? resolveHuntWorldV1(checkpoint.huntRites.missionId as MissionDefinition['id'], normalizeExplorationProgress(checkpoint.exploration), customLevel) : applyExplorationWorld(worldBlueprintFor(checkpoint.huntRites.missionId as MissionDefinition['id']), normalizeExplorationProgress(checkpoint.exploration))))) return null;
    const enemyIds = new Set((checkpoint.enemies as JsonObject[]).map(enemy => enemy.id));
    if (insertion.patrolIds.some(id => !enemyIds.has(id)) || insertion.alertedIds.some(id => !enemyIds.has(id))) return null;
  }
  const {
    spawnedWaves,
    completedObjectives,
    brokenPillarIds,
    ...rest
  } = checkpoint;
  return {
    checkpoint: {
      ...rest,
      spawnedWaves: new Set(spawnedWaves),
      completedObjectives: new Set(completedObjectives),
      brokenPillarIds: new Set(brokenPillarIds),
    } as unknown as MissionCheckpointPayload,
    nextCheckpointIndex: snapshot.nextCheckpointIndex as number,
  };
}
