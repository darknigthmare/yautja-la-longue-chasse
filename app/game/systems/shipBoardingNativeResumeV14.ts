import { ARMOR_BY_ID, DIFFICULTY_BY_ID, GEAR_BY_ID, WEAPON_BY_ID } from "../data";
import { ecologyV8EnemyForId } from "../ecologyV8";
import { enemyV7ForId } from "../enemyRosterV7";
import type { DifficultyId, HunterAppearance, Loadout, PlayerInventory } from "../types";
import { isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { createArsenalRuntime, effectiveArmorStats, effectiveWeaponStats } from "./arsenal";
import { carcassGeometryV112 } from "./carcassSupportsV112";
import { animalCorpseResponseV112, restoreCorpseDiscoveryV112 } from "./corpseDiscoveryV112";
import { normalizeFieldToolIdsV111 } from "./fieldToolsV111";
import { normalizeHarvestInventoryV112, HARVEST_DEPOT_LIMIT_V112 } from "./harvestInventoryV112";
import { huntCustomLevelResumeIssueV1 } from "./huntCustomLevelV1";
import { restoreHuntInsertion } from "./huntInsertion";
import { restoreRitesRuntimeV77, type RiteRuntimeActorV77 } from "./huntRitesRuntimeV77";
import { validBoardingCaptivesV10 } from "./shipBoardingCaptivesV10";
import { boardingNativeResumeCanAdvanceV13, inspectShipBoardingNativeResumeV13,
  validBoardingNativeSessionV13, type BoardingNativePersistenceV13,
  type ShipBoardingNativeResumeV13 } from "./shipBoardingNativeResumeV13";
import type { BoardingApproachV2 } from "./shipBoardingResolutionV2";
import type { ShipBoardingResumeContactV4 } from "./shipBoardingResumeV4";
import { approaches, boundedId, exact, finite, include, int, isObj } from "./shipBoardingResumeShapeV13";
import { createShipBoardingV1, type ShipBoardingResultV1 } from "./shipBoardingV1";

/** Values used by makeGameState and combat are frozen for this whole boarding.
 * Controls and presentation preferences are supplied by the host and are not
 * part of the archive. */
export interface BoardingNativeConfigurationV14 {
  loadout: Loadout;
  inventory: PlayerInventory;
  appearance: HunterAppearance;
  difficulty: DifficultyId;
}

/** An outbound archive records a living encounter, never a fictional outcome.
 * Its native snapshot is always restored in resume mode, never relay retry. */
export interface ShipBoardingNativeResumeV14 extends ShipBoardingResumeContactV4 {
  version: 3;
  ownerCreatedAt: string;
  approach: BoardingApproachV2;
  configuration: BoardingNativeConfigurationV14;
  baseResult: ShipBoardingResultV1 | null;
  nativeV14: {
    phase: "hunt" | "decision" | "return";
    elapsed: number;
    snapshot: JsonObject;
    retryCheckpoint: null;
  };
}

export const BOARDING_NATIVE_MAX_SERIALIZED_BYTES_V14 = 512 * 1024;
const TRIP = /^voyage-v159-[1-9][0-9]*$/;
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const close = (a: unknown, b: unknown) => typeof a === "number" && typeof b === "number" && Math.abs(a-b) <= .01;
const strings = (raw: unknown): raw is string[] => Array.isArray(raw) &&
  raw.every(value => typeof value === "string" && value.length > 0 && value.length <= 256) &&
  new Set(raw).size === raw.length;
const objects = (raw: unknown): raw is JsonObject[] => Array.isArray(raw) && raw.every(isObj);
const known = (raw: unknown, catalogue: object): raw is string => typeof raw === "string" && Object.hasOwn(catalogue, raw);
const point = (raw: unknown) => isObj(raw) && finite(raw.x, -1_000_000, 1_000_000) && finite(raw.y, -1_000_000, 1_000_000);

/** Preserve the native coordination ordering when checking radio evidence. */
function radioAvailable(archetype: string, kind: "human" | "beast" | "yautja"): boolean {
  if (kind === "beast") return false;
  const category = (ecologyV8EnemyForId(archetype) ?? enemyV7ForId(archetype))?.category;
  const id = archetype.toLocaleLowerCase("en");
  if (category === "bad-blood" || kind === "yautja" || id.includes("bad-blood")) return true;
  if (id.includes("xeno")) return false;
  return ((category === "other" || category === "humanoid" || !category) &&
    /(?:^|-)(?:automaton|construct|drone|exosuit|guardian|mech|security-synth|sentinel|synth)(?:-|$)/.test(id)) ||
    category === "humanoid" || kind === "human";
}

function checksum(text: string): string {
  let hash = 2_166_136_261;
  for (let i=0; i<text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16_777_619);
  return (hash >>> 0).toString(36);
}

/** Freeze the actual equipment rather than silently rebuilding a wounded
 * hunter with whatever was equipped on the campaign screen after suspension. */
export function validBoardingNativeConfigurationV14(raw: unknown): raw is BoardingNativeConfigurationV14 {
  if (!isObj(raw) || !exact(raw, ["loadout", "inventory", "appearance", "difficulty"]) ||
      !isBoundedJsonValue(raw) || !known(raw.difficulty, DIFFICULTY_BY_ID) ||
      !isObj(raw.loadout) || !isObj(raw.inventory) || !isObj(raw.appearance)) return false;
  const { loadout, inventory, appearance } = raw;
  const upgrades = (value: unknown, catalogue: object) => isObj(value) &&
    exact(value, Object.keys(catalogue)) && Object.values(value).every(level => int(level, 0, 2));
  if (!exact(loadout, ["armorId", "weaponIds", "gearIds"]) || !known(loadout.armorId, ARMOR_BY_ID) ||
      !strings(loadout.weaponIds) || loadout.weaponIds.length !== 2 || !loadout.weaponIds.every(id => known(id, WEAPON_BY_ID)) ||
      !strings(loadout.gearIds) || loadout.gearIds.length !== 2 || !loadout.gearIds.every(id => known(id, GEAR_BY_ID)) ||
      !exact(inventory, ["fieldToolIds", "unlockedWeaponIds", "unlockedGearIds", "unlockedArmorIds",
        "weaponUpgrades", "gearUpgrades", "armorUpgrades", ...(inventory.harvestV112 === undefined ? [] : ["harvestV112"])]) ||
      !equal(inventory.fieldToolIds, normalizeFieldToolIdsV111(inventory.fieldToolIds)) ||
      !strings(inventory.unlockedWeaponIds) || !inventory.unlockedWeaponIds.every(id => known(id, WEAPON_BY_ID)) ||
      !strings(inventory.unlockedGearIds) || !inventory.unlockedGearIds.every(id => known(id, GEAR_BY_ID)) ||
      !strings(inventory.unlockedArmorIds) || !inventory.unlockedArmorIds.every(id => known(id, ARMOR_BY_ID)) ||
      !inventory.unlockedArmorIds.includes(loadout.armorId) ||
      !loadout.weaponIds.every(id => (inventory.unlockedWeaponIds as string[]).includes(id)) ||
      !loadout.gearIds.every(id => (inventory.unlockedGearIds as string[]).includes(id)) ||
      !upgrades(inventory.weaponUpgrades, WEAPON_BY_ID) || !upgrades(inventory.gearUpgrades, GEAR_BY_ID) ||
      !upgrades(inventory.armorUpgrades, ARMOR_BY_ID) ||
      (inventory.harvestV112 !== undefined && !normalizeHarvestInventoryV112(inventory.harvestV112))) return false;
  // Cosmetic extensions stay lossless; the fields the body renderer indexes
  // directly must still be well formed. Their values never grant equipment.
  if (!["presetId", "skinId", "dreadStyleId", "dreadTintId", "armorStyleId", "armorTintId", "trophyAdornmentId"]
      .every(key => boundedId(appearance[key], 100)) ||
      !include(["classic", "elder", "super", "feral", "huntress", "young"], appearance.bodyMorphId) ||
      !(appearance.biomaskId === null || boundedId(appearance.biomaskId, 100)) ||
      (appearance.headStyleId !== undefined && !include(["reference", "legacy-clan"], appearance.headStyleId)) ||
      (appearance.laserColorId !== undefined && !include(["crimson", "electric", "amber", "violet", "cyan"], appearance.laserColorId))) return false;
  return true;
}

function validActor(raw: unknown, width: number, floorY: number, minY: number, physics = false): raw is JsonObject {
  return isObj(raw) && finite(raw.width, 1, 2048) && finite(raw.height, 1, 2048) &&
    finite(raw.x, 0, width-raw.width) && finite(raw.y, minY-500, floorY-raw.height+.01) &&
    finite(raw.maxHealth, 1, 1_000_000_000) && finite(raw.health, 0, raw.maxHealth) &&
    finite(raw.velocityX, -2000, 2000) && (!physics || finite(raw.velocityY, -1500, 1500) &&
      typeof raw.grounded === "boolean" && typeof raw.climbing === "boolean");
}

function validSnapshot(raw: unknown): raw is JsonObject {
  return isObj(raw) && exact(raw, ["version", "nextCheckpointIndex", "checksum", "checkpoint"]) &&
    raw.version === 1 && int(raw.nextCheckpointIndex, 0, 1000) && isObj(raw.checkpoint) &&
    typeof raw.checksum === "string" && raw.checksum === checksum(JSON.stringify(raw.checkpoint));
}

function asV13(state: ShipBoardingNativeResumeV14): ShipBoardingNativeResumeV13 | null {
  if (state.nativeV14.phase === "hunt" || !state.baseResult) return null;
  const session = (state.nativeV14.snapshot.checkpoint as JsonObject).boardingReturnV13;
  if (!validBoardingNativeSessionV13(session)) return null;
  const { ownerCreatedAt, tripId, contactId, routeId, atLeg, shipClassId, seed, approach, baseResult } = state;
  return {version:2, ownerCreatedAt, tripId, contactId, routeId, atLeg, shipClassId, seed, approach, baseResult,
    nativeV13:{phase:session.phase, decision:session.decision, elapsed:state.nativeV14.elapsed, snapshot:state.nativeV14.snapshot}};
}

/** Check native runtime equipment independently of its transport phase. This
 * also prevents an imported archive from refilling used gear or inventing a
 * projectile whose refundable ammunition exceeds the equipped weapon. */
function equipmentMatches(cp: JsonObject, config: BoardingNativeConfigurationV14): boolean {
  const player = cp.player as JsonObject;
  const armor = effectiveArmorStats(config.loadout.armorId, config.inventory.armorUpgrades[config.loadout.armorId]);
  if (!close(player.maxHealth, armor.maxHealth) || !close(player.maxStamina, armor.maxStamina) ||
      !close(player.maxEnergy, armor.maxEnergy) || !int(player.medicomps, 0,
        Math.max(0, armor.medicompCharges + DIFFICULTY_BY_ID[config.difficulty].medicompModifier)) ||
      !finite(player.stamina, 0, armor.maxStamina) || !finite(player.energy, 0, armor.maxEnergy) ||
      !Array.isArray(player.weaponAmmo) || player.weaponAmmo.length !== 2) return false;
  for (const [index, weaponId] of config.loadout.weaponIds.entries()) {
    const maximum = effectiveWeaponStats(weaponId, config.inventory.weaponUpgrades[weaponId]).ammo;
    const ammo = player.weaponAmmo[index];
    if (maximum === null ? ammo !== -1 : !int(ammo, 0, maximum)) return false;
    const refundable = (cp.projectiles as JsonObject[]).filter(projectile => !projectile.hostile &&
      projectile.weaponSlotIndex === index && projectile.recovery !== undefined && projectile.recovery !== "none");
    if (refundable.some(projectile => projectile.weaponId !== weaponId || projectile.maximumAmmo !== maximum) ||
        maximum !== null && (ammo as number) + refundable.length > maximum) return false;
  }
  if (!isObj(cp.arsenal) || cp.arsenal.schemaVersion !== 1 || cp.arsenal.difficultyId !== config.difficulty ||
      !int(cp.arsenal.sequence, 0, 1_000_000) || !finite(cp.arsenal.elapsedSeconds, 0, (cp.elapsed as number)+.01) ||
      !objects(cp.arsenal.slots) || cp.arsenal.slots.length !== 2 || !objects(cp.arsenal.activeEffects)) return false;
  const initial = createArsenalRuntime({loadout:config.loadout, inventory:config.inventory, difficultyId:config.difficulty});
  let consumed = 0;
  for (const [index, slot] of cp.arsenal.slots.entries()) {
    const source = initial.slots[index];
    if (slot.slotIndex !== index || slot.gearId !== source.gearId || slot.maxCharges !== source.maxCharges ||
        slot.upgradeLevel !== source.upgradeLevel || !int(slot.charges, 0, source.maxCharges) ||
        !finite(slot.cooldownRemainingSeconds, 0, 1000)) return false;
    consumed += source.maxCharges-slot.charges;
  }
  if (cp.arsenal.sequence !== consumed) return false;
  const ids = new Set<string>();
  for (const effect of cp.arsenal.activeEffects) {
    if (!int(effect.slotIndex, 0, 1) || !int(effect.sequence, 0, consumed-1) ||
        effect.gearId !== initial.slots[effect.slotIndex].gearId ||
        effect.id !== `${effect.gearId}:${effect.sequence}` || ids.has(effect.id) ||
        !point(effect.origin) || !point(effect.target) || !finite(effect.durationSeconds, 0, 1000) ||
        !finite(effect.remainingSeconds, 0, effect.durationSeconds) ||
        !finite(effect.startedAtSeconds, 0, cp.arsenal.elapsedSeconds as number)) return false;
    ids.add(effect.id);
  }
  if (!objects(cp.traps) || new Set(cp.traps.map(trap => trap.id)).size !== cp.traps.length) return false;
  for (const trap of cp.traps) {
    const effect = cp.arsenal.activeEffects.find(item => item.id === trap.id);
    if (!effect || trap.ownerId !== "hunter" || trap.kind !== effect.gearId ||
        !include(["audio-decoy", "netgun", "snare"], trap.kind) || !point(trap) ||
        !finite(trap.remainingSeconds, 0, effect.durationSeconds as number) ||
        typeof trap.armed !== "boolean" || typeof trap.triggered !== "boolean") return false;
  }
  return true;
}

function checkpointMatches(cp: JsonObject, state: ShipBoardingNativeResumeV14): boolean {
  const authored = createShipBoardingV1({direction:"attack", shipClassId:state.shipClassId, seed:state.seed, approach:state.approach});
  if (authored.errors.length || authored.briefing.classFallback || huntCustomLevelResumeIssueV1(cp.customLevelV1, authored.level)) return false;
  const world = authored.level.world;
  if (!include(["tracking", "target", "trophy", "extraction"], cp.phase) ||
      !close(cp.elapsed, state.nativeV14.elapsed) || !validActor(cp.player, world.width, world.floorY, world.minY ?? 0, true) ||
      !(cp.player.health as number > 0) || !validActor(cp.boss, world.width, world.floorY, world.minY ?? 0) ||
      cp.boss.id !== "mission-boss" || typeof cp.boss.alive !== "boolean" ||
      cp.boss.alive !== (cp.boss.health as number > 0) || !objects(cp.enemies) || !objects(cp.projectiles) ||
      !objects(cp.honorEvents) || !strings(cp.completedObjectives) || !strings(cp.spawnedWaves) ||
      !strings(cp.brokenPillarIds) || !strings(cp.boardingRaisedAlertIdsV13) ||
      !isObj(cp.aiBrains) || !isObj(cp.huntRites) || !isObj(cp.insertion) ||
      cp.huntRites.runId !== `${authored.mission.id}:${authored.encounterRun}` || cp.huntRites.missionId !== authored.mission.id ||
      !int(cp.nextProjectileId, 1, 1_000_000_000) || !int(cp.nextSignalId, 1, 1_000_000_000) ||
      !["kills", "scans", "supportKills", "ecologySpawnIndex"].every(key => int(cp[key], 0, 1_000_000)) ||
      !finite(cp.damageTaken, 0, 1_000_000_000) || !finite(cp.honor, -1_000_000_000, 1_000_000_000) ||
      !["bossVulnerabilityMultiplier", "bossThermalVisibility", "trophyExtraction"]
        .every(key => finite(cp[key], 0, 1_000_000)) ||
      !["secondWindUsed", "trophyCarried", "trophyExtracting", "energyWeaponsLocked", "bossHitPillar",
        "playerUsedRangedWeapon", "playerUsedEnergyWeapon", "rangedBossViolation"]
        .every(key => typeof cp[key] === "boolean") || cp.dropShip !== null) return false;
  if (!["scentNodes", "noiseEvents", "tracks", "scanNodes", "recoveryNodes", "purgeConsoleNodes", "regularTrophyDrops", "traps"]
      .every(key => objects(cp[key])) || !isObj(cp.bossMechanics) || !isObj(cp.mud) ||
      !point(cp.player.aimPoint) || !Array.isArray(cp.player.dreadAngles) ||
      !cp.player.dreadAngles.every(value => finite(value, -1_000_000, 1_000_000)) ||
      !Array.isArray(cp.player.dreadVelocities) || cp.player.dreadVelocities.length !== cp.player.dreadAngles.length ||
      !cp.player.dreadVelocities.every(value => finite(value, -1_000_000, 1_000_000)) ||
      !["previousY", "aimAngle", "gauntletOpen", "bladeExtension", "attackFlash", "invulnerability",
        "meleeCooldown", "weaponCooldown", "weaponChargeSeconds", "scanCooldown", "healCooldown"]
        .every(key => finite((cp.player as JsonObject)[key], -1_000_000, 1_000_000)) ||
      !["cloaked", "maskOn", "aiming"].every(key => typeof (cp.player as JsonObject)[key] === "boolean") ||
      !int(cp.player.activeWeaponSlot, 0, 1) || ![-1, 1].includes(cp.player.facing as number)) return false;
  if (cp.trophyRitual !== null && (!isObj(cp.trophyRitual) || !Array.isArray(cp.trophyRitual.sequence) ||
      !cp.trophyRitual.sequence.every(value => typeof value === "string"))) return false;
  if (new Set(cp.honorEvents.map(event => event.id)).size !== cp.honorEvents.length ||
      cp.honorEvents.some(event => typeof event.id !== "string" || !event.id || event.id.length > 256 ||
        typeof event.label !== "string" || !finite(event.value, -1_000_000, 1_000_000) ||
        !include(["honorable-kill", "scan", "objective", "violation", "duel"], event.kind)) ||
      !close(cp.honor, cp.honorEvents.reduce((sum, event) => sum+(event.value as number), 0))) return false;
  if (cp.player.medicompTreatment !== undefined) {
    const treatment = cp.player.medicompTreatment;
    if (!isObj(treatment) || !include(["preparation", "application"], treatment.phase) ||
        !finite(treatment.remainingSeconds, .000001, treatment.phase === "preparation" ? .65 : 1.25) ||
        typeof treatment.interrupted !== "boolean") return false;
  }
  // The boarding host supplies no planetary exploration. Importing unrelated
  // abilities here would otherwise change maxEnergy and traversal at restore.
  if (!isObj(cp.exploration) || !exact(cp.exploration, ["abilityIds", "openedGateIds", "secretIds", "discoveredRoomIds"]) ||
      !Object.values(cp.exploration).every(value => Array.isArray(value) && value.length === 0)) return false;
  const insertion = restoreHuntInsertion(cp.insertion, cp.huntRites.runId as string, world);
  if (!insertion || insertion.companions.some(member => ["boarding", "extracted"].includes(member.status)) ||
      state.nativeV14.phase === "hunt" && insertion.companions.some(member => member.status === "left-behind") ||
      !validBoardingCaptivesV10(cp.boardingCaptivesV10 ?? [], authored.captivesV10, world.width, world.floorY)) return false;
  const enemyIds = new Set<string>();
  for (const enemy of cp.enemies) {
    if (!validActor(enemy, world.width, world.floorY, world.minY ?? 0) || !boundedId(enemy.id, 160) ||
        enemyIds.has(enemy.id) || typeof enemy.alive !== "boolean" || enemy.alive !== (enemy.health as number > 0) ||
        typeof enemy.active !== "boolean" || typeof enemy.boss !== "boolean" ||
        !include(["human", "beast", "yautja"], enemy.kind) || !boundedId(enemy.archetype, 120)) return false;
    enemyIds.add(enemy.id);
  }
  if (cp.boardingRaisedAlertIdsV13.some(id => !enemyIds.has(id)) ||
      insertion.patrolIds.some(id => !enemyIds.has(id)) || insertion.alertedIds.some(id => !enemyIds.has(id))) return false;
  for (const [id, brain] of Object.entries(cp.aiBrains)) {
    if (!enemyIds.has(id) || !isObj(brain) || brain.agentId !== id || !strings(brain.alertedAllyIds) ||
        brain.alertedAllyIds.some(ally => !enemyIds.has(ally)) ||
        !include(["human", "beast", "yautja"], brain.role) ||
        !include(["patrol", "suspicion", "search", "cover", "coordinate", "engage", "flee"], brain.mode) ||
        !["suspicion", "morale", "timeInMode", "lostContactSeconds", "coordinationEpoch"].every(key => finite(brain[key], 0, 1_000_000)) ||
        !(brain.lastKnownTarget === null || point(brain.lastKnownTarget))) return false;
  }
  const projectileIds = new Set<number>();
  for (const projectile of cp.projectiles) {
    if (!int(projectile.id, 0, cp.nextProjectileId-1) || projectileIds.has(projectile.id) || !point(projectile) ||
        !finite(projectile.velocityX, -100_000, 100_000) || !finite(projectile.velocityY, -100_000, 100_000) ||
        !finite(projectile.radius, .001, 512) || !finite(projectile.damage, 0, 1_000_000) ||
        !finite(projectile.life, 0, 100_000) || !finite(projectile.coverGraceSeconds, 0, 100_000) ||
        typeof projectile.hostile !== "boolean" || (projectile.hitEnemyIds !== undefined && !strings(projectile.hitEnemyIds))) return false;
    projectileIds.add(projectile.id);
  }
  const rites = restoreRitesRuntimeV77(cp.huntRites, cp.huntRites.runId as string, authored.mission.id,
    cp.enemies as unknown as RiteRuntimeActorV77[], cp.elapsed as number,
    id => ecologyV8EnemyForId(id)?.name ?? enemyV7ForId(id)?.name ?? id,
    {flayingToolOwned:state.configuration.inventory.fieldToolIds.includes("flaying-tool"),
      maximumSpecimens:HARVEST_DEPOT_LIMIT_V112-(state.configuration.inventory.harvestV112?.specimens.length ?? 0),
      harvestArmorId:state.configuration.loadout.armorId, ...carcassGeometryV112(world)});
  if (!rites || !equipmentMatches(cp, state.configuration) ||
      (rites.operation !== null ? !finite(cp.riteOperationDamageStart, 0, cp.damageTaken as number) :
        cp.riteOperationDamageStart !== undefined && cp.riteOperationDamageStart !== null)) return false;
  const discoveryActors = cp.enemies.map(enemy => {
    const definition = ecologyV8EnemyForId(enemy.archetype as string);
    const kind = enemy.kind as "human" | "beast" | "yautja";
    return {id:enemy.id as string, kind, factionId:enemy.factionId as string,
      x:(enemy.x as number)+(enemy.width as number)/2, y:(enemy.y as number)+(enemy.height as number)/2,
      alive:enemy.alive as boolean, active:enemy.active as boolean, boss:enemy.boss as boolean,
      radio:radioAvailable(enemy.archetype as string, kind),
      animalResponse:animalCorpseResponseV112(definition ? `${definition.role} ${definition.name}` : enemy.archetype as string)};
  });
  if (!isObj(cp.ecosystem) || !restoreCorpseDiscoveryV112(cp.ecosystem, cp.huntRites.runId as string,
      rites.corpses, discoveryActors, cp.elapsed as number)) return false;
  if (state.nativeV14.phase === "hunt") {
    if (state.baseResult !== null || cp.boardingReturnV13 !== undefined || cp.retreatRequestedV1 === true) return false;
    // The real post-trophy vignette precedes the disposition menu. A pause here
    // is still resumable combat history and does not invent a captured result.
    if (cp.phase === "extraction" && (cp.boss.alive || !cp.trophyCarried || !isObj(cp.trophyClaim))) return false;
    if (cp.trophyCarried && (cp.boss.alive || !isObj(cp.trophyClaim))) return false;
  } else {
    const legacy = asV13(state);
    if (!legacy || legacy.nativeV13.phase !== state.nativeV14.phase ||
        inspectShipBoardingNativeResumeV13(legacy, state.ownerCreatedAt).status !== "valid") return false;
  }
  return true;
}

/** The owner and campaign importer validate the envelope before mounting.
 * HuntCanvas additionally runs its complete decoder before applying anything. */
export function inspectShipBoardingNativeResumeV14(raw: unknown, ownerCreatedAt: string): {
  status:"absent"|"valid"|"invalid-save"|"future-version"; state:ShipBoardingNativeResumeV14|null;
} {
  const invalid = {status:"invalid-save" as const, state:null};
  const future = {status:"future-version" as const, state:null};
  if (raw === null || raw === undefined) return {status:"absent", state:null};
  if (isObj(raw) && typeof raw.version === "number" && raw.version > 3) return future;
  if (!isObj(raw) || !exact(raw, ["version", "ownerCreatedAt", "tripId", "contactId", "routeId", "atLeg", "shipClassId", "seed", "approach", "configuration", "baseResult", "nativeV14"]) ||
      raw.version !== 3 || !ownerCreatedAt || raw.ownerCreatedAt !== ownerCreatedAt ||
      typeof raw.tripId !== "string" || !TRIP.test(raw.tripId) || !boundedId(raw.contactId, 100) ||
      !boundedId(raw.routeId, 120) || !boundedId(raw.shipClassId, 100) || !int(raw.atLeg, 1, 100) ||
      !int(raw.seed, 0, 0xffffffff) || !include(approaches, raw.approach) || !isBoundedJsonValue(raw) ||
      !isObj(raw.nativeV14) || !exact(raw.nativeV14, ["phase", "elapsed", "snapshot", "retryCheckpoint"]) ||
      !include(["hunt", "decision", "return"], raw.nativeV14.phase) ||
      !finite(raw.nativeV14.elapsed, 0, 100_000) || raw.nativeV14.retryCheckpoint !== null) return invalid;
  const snapshot = raw.nativeV14.snapshot;
  if (isObj(snapshot) && typeof snapshot.version === "number" && snapshot.version > 1) return future;
  const cp = isObj(snapshot) && isObj(snapshot.checkpoint) ? snapshot.checkpoint : null;
  if (cp && [cp.boardingReturnV13, cp.insertion, cp.huntRites, cp.ecosystem, cp.customLevelV1].some(value =>
    isObj(value) && typeof value.version === "number" && value.version > 1)) return future;
  if (cp && isObj(cp.arsenal) && typeof cp.arsenal.schemaVersion === "number" && cp.arsenal.schemaVersion > 1) return future;
  if (isObj(raw.configuration) && isObj(raw.configuration.inventory) && isObj(raw.configuration.inventory.harvestV112) &&
      typeof raw.configuration.inventory.harvestV112.version === "number" && raw.configuration.inventory.harvestV112.version > 1) return future;
  if (!validBoardingNativeConfigurationV14(raw.configuration) || !validSnapshot(snapshot)) return invalid;
  const state = raw as unknown as ShipBoardingNativeResumeV14;
  try {
    if (!checkpointMatches(snapshot.checkpoint as JsonObject, state) ||
        new TextEncoder().encode(JSON.stringify(state)).length > BOARDING_NATIVE_MAX_SERIALIZED_BYTES_V14) return invalid;
    return {status:"valid", state:JSON.parse(JSON.stringify(state)) as ShipBoardingNativeResumeV14};
  } catch { return invalid; }
}

export function captureShipBoardingNativeResumeV14(ownerCreatedAt: string, contact: ShipBoardingResumeContactV4,
  approach: BoardingApproachV2, configuration: BoardingNativeConfigurationV14, baseResult: ShipBoardingResultV1 | null,
  persistence: BoardingNativePersistenceV13): ShipBoardingNativeResumeV14 | null {
  if (persistence.retryCheckpoint !== null) return null;
  const cp = persistence.snapshot.checkpoint;
  if (!isObj(cp)) return null;
  const session = cp.boardingReturnV13;
  if (session !== undefined && !validBoardingNativeSessionV13(session)) return null;
  const {tripId, contactId, routeId, atLeg, shipClassId, seed} = contact;
  return inspectShipBoardingNativeResumeV14({version:3, ownerCreatedAt, tripId, contactId, routeId, atLeg, shipClassId, seed,
    approach, configuration, baseResult, nativeV14:{phase:session === undefined ? "hunt" : session.phase,
      elapsed:persistence.elapsed, snapshot:persistence.snapshot, retryCheckpoint:null}}, ownerCreatedAt).state;
}

function actorHistoryAdvances(before: JsonObject, after: JsonObject, elapsed: number, healthMayIncrease: boolean): boolean {
  return before.id === after.id && before.maxHealth === after.maxHealth && before.width === after.width && before.height === after.height &&
    (healthMayIncrease || (after.health as number) <= (before.health as number)+.01) &&
    !(before.alive === false && after.alive === true) &&
    Math.abs((after.x as number)-(before.x as number)) <= 2000*elapsed+144 &&
    Math.abs((after.y as number)-(before.y as number)) <= 1500*elapsed+232;
}

/** Both inputs have passed inspection. Irreversible history survives every
 * autosave, reload and hunt→decision transition. Real medicomps and returning
 * thrown weapons are permitted; a relay reset is never a successor. */
export function boardingNativeResumeCanAdvanceV14(previous: ShipBoardingNativeResumeV14, next: ShipBoardingNativeResumeV14): boolean {
  if (["ownerCreatedAt", "tripId", "contactId", "routeId", "atLeg", "shipClassId", "seed", "approach"]
      .some(key => previous[key as keyof ShipBoardingNativeResumeV14] !== next[key as keyof ShipBoardingNativeResumeV14]) ||
      !equal(previous.configuration, next.configuration) || next.nativeV14.elapsed < previous.nativeV14.elapsed ||
      previous.nativeV14.phase !== "hunt" && next.nativeV14.phase === "hunt" ||
      previous.nativeV14.phase === "hunt" && next.nativeV14.phase === "return") return false;
  const before = previous.nativeV14.snapshot.checkpoint as JsonObject;
  const after = next.nativeV14.snapshot.checkpoint as JsonObject;
  const elapsed = next.nativeV14.elapsed-previous.nativeV14.elapsed;
  const oldPlayer = before.player as JsonObject, newPlayer = after.player as JsonObject;
  if (!actorHistoryAdvances(oldPlayer, newPlayer, elapsed, true) ||
      newPlayer.maxEnergy !== oldPlayer.maxEnergy || newPlayer.maxStamina !== oldPlayer.maxStamina ||
      (newPlayer.medicomps as number) > (oldPlayer.medicomps as number) ||
      (next.nativeV14.snapshot.nextCheckpointIndex as number) < (previous.nativeV14.snapshot.nextCheckpointIndex as number)) return false;
  for (const key of ["nextProjectileId", "nextSignalId", "kills", "scans", "supportKills", "damageTaken", "ecologySpawnIndex"])
    if ((after[key] as number) < (before[key] as number)) return false;
  for (const key of ["secondWindUsed", "trophyCarried", "playerUsedRangedWeapon", "playerUsedEnergyWeapon", "rangedBossViolation"])
    if (before[key] === true && after[key] !== true) return false;
  for (const key of ["completedObjectives", "spawnedWaves", "brokenPillarIds", "boardingRaisedAlertIdsV13"])
    if ((before[key] as string[]).some(id => !(after[key] as string[]).includes(id))) return false;
  if ((before.honorEvents as JsonObject[]).some((event, index) => !equal(event, (after.honorEvents as JsonObject[])[index])) ||
      before.trophyClaim !== null && !equal(before.trophyClaim, after.trophyClaim) ||
      before.bossDefeatedAt !== null && before.bossDefeatedAt !== after.bossDefeatedAt ||
      before.trophyClaimedAt !== null && before.trophyClaimedAt !== after.trophyClaimedAt ||
      !actorHistoryAdvances(before.boss as JsonObject, after.boss as JsonObject, elapsed, false)) return false;
  for (const enemy of before.enemies as JsonObject[]) {
    const current = (after.enemies as JsonObject[]).find(actor => actor.id === enemy.id);
    if (!current || !actorHistoryAdvances(enemy, current, elapsed, false) || enemy.archetype !== current.archetype ||
        enemy.kind !== current.kind || enemy.boss !== current.boss || enemy.active === true && current.active !== true ||
        enemy.riteDefeatedAt !== undefined && enemy.riteDefeatedAt !== current.riteDefeatedAt) return false;
  }
  const oldInsertion = before.insertion as JsonObject, newInsertion = after.insertion as JsonObject;
  if (oldInsertion.runId !== newInsertion.runId || !equal(oldInsertion.plan, newInsertion.plan) ||
      !equal(oldInsertion.origin, newInsertion.origin)) return false;
  const oldCrew = oldInsertion.companions as JsonObject[], newCrew = newInsertion.companions as JsonObject[];
  if (oldCrew.length !== newCrew.length) return false;
  const doses = (gain: number, maximum: number, fraction: number) => Math.max(0, Math.ceil((gain-.01)/(maximum*fraction)));
  let paidHeals = 0;
  for (const actor of oldCrew) {
    const current = newCrew.find(item => item.id === actor.id);
    if (!current || !actorHistoryAdvances(actor, current, elapsed, true) ||
        actor.status === "left-behind" && current.status !== "left-behind") return false;
    paidHeals += doses((current.health as number)-(actor.health as number), actor.maxHealth as number, .55);
  }
  const oldApplication = isObj(oldPlayer.medicompTreatment) && oldPlayer.medicompTreatment.phase === "application";
  const newApplication = isObj(newPlayer.medicompTreatment) && newPlayer.medicompTreatment.phase === "application";
  const alreadyPaid = oldApplication && (!newApplication || (newPlayer.medicomps as number) < (oldPlayer.medicomps as number)) ? 1 : 0;
  paidHeals += Math.max(0, doses((newPlayer.health as number)-(oldPlayer.health as number), oldPlayer.maxHealth as number, .46)-alreadyPaid);
  if (paidHeals > (oldPlayer.medicomps as number)-(newPlayer.medicomps as number)) return false;
  const oldCaptives = (before.boardingCaptivesV10 ?? []) as JsonObject[], newCaptives = (after.boardingCaptivesV10 ?? []) as JsonObject[];
  if (oldCaptives.length !== newCaptives.length || oldCaptives.some(actor => {
    const current = newCaptives.find(item => item.id === actor.id);
    return !current || !actorHistoryAdvances(actor, current, elapsed, false) ||
      actor.status === "dead" && current.status !== "dead" || actor.status !== "restrained" && current.status === "restrained";
  })) return false;
  for (const [field, marker] of [["scanNodes", "scanned"], ["recoveryNodes", "recovered"], ["purgeConsoleNodes", "recovered"], ["regularTrophyDrops", "collected"]]) {
    if (!objects(before[field]) || !objects(after[field])) return false;
    if ((before[field] as JsonObject[]).some(item => {
      const current = (after[field] as JsonObject[]).find(entry => entry.id === item.id);
      return !current || item[marker] === true && current[marker] !== true ||
        field === "regularTrophyDrops" && !equal(item.claim, current.claim);
    })) return false;
  }
  const oldRites = before.huntRites as JsonObject, newRites = after.huntRites as JsonObject;
  if ((oldRites.completedEventIds as string[]).some(id => !(newRites.completedEventIds as string[]).includes(id)) ||
      ((oldRites.specimensV112 ?? []) as JsonObject[]).some(item => !((newRites.specimensV112 ?? []) as JsonObject[]).some(current => equal(item, current)))) return false;
  const oldEcosystem = before.ecosystem as JsonObject, newEcosystem = after.ecosystem as JsonObject;
  if ((oldEcosystem.receipts as JsonObject[]).some(item => !(newEcosystem.receipts as JsonObject[]).some(current => equal(item, current)))) return false;
  const oldArsenal = before.arsenal as JsonObject, newArsenal = after.arsenal as JsonObject;
  if ((newArsenal.sequence as number) < (oldArsenal.sequence as number) ||
      (newArsenal.slots as JsonObject[]).some((slot, index) => (slot.charges as number) > ((oldArsenal.slots as JsonObject[])[index].charges as number))) return false;
  for (const field of ["activeEffects", "traps"]) {
    const oldItems = (field === "activeEffects" ? oldArsenal.activeEffects : before.traps) as JsonObject[];
    const newItems = (field === "activeEffects" ? newArsenal.activeEffects : after.traps) as JsonObject[];
    if (newItems.some(item => {
      const old = oldItems.find(entry => entry.id === item.id);
      const sequence = typeof item.id === "string" ? Number(item.id.split(":").at(-1)) : -1;
      return old ? (item.remainingSeconds as number) > (old.remainingSeconds as number)+.01 : sequence < (oldArsenal.sequence as number);
    })) return false;
  }
  for (let slot=0; slot<2; slot++) {
    const gain = ((newPlayer.weaponAmmo as number[])[slot])-((oldPlayer.weaponAmmo as number[])[slot]);
    const returned = (before.projectiles as JsonObject[]).filter(projectile => !projectile.hostile &&
      projectile.weaponSlotIndex === slot && projectile.recovery !== undefined && projectile.recovery !== "none" &&
      !(after.projectiles as JsonObject[]).some(current => current.id === projectile.id)).length;
    if (gain > returned) return false;
  }
  if ((after.projectiles as JsonObject[]).some(projectile => !(before.projectiles as JsonObject[]).some(old => old.id === projectile.id) &&
      (projectile.id as number) < (before.nextProjectileId as number))) return false;
  if (previous.nativeV14.phase !== "hunt") {
    const left = asV13(previous), right = asV13(next);
    return !!left && !!right && boardingNativeResumeCanAdvanceV13(left, right);
  }
  return true;
}
