import { ARMOR_BY_ID, DIFFICULTY_BY_ID, GEAR_BY_ID, WEAPONS } from "../data";
import { ecologyV8EnemyForId } from "../ecologyV8";
import { enemyV7ForId } from "../enemyRosterV7";
import type { DifficultyId, HunterAppearance, Loadout, PlayerInventory } from "../types";
import { isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { isBiomaskRuntimeConsistentV1 } from "./biomaskLifecycleV1";
import { biomaskCheckpointFromRuntimeV2, isBiomaskFlightV2, sameBiomaskFlightV2, type BiomaskFlightV2 } from './biomaskCampaignV2';
import { hunterBiomaskIdentityV2 } from './biomaskIdentityV2';
import { createArsenalRuntime, effectiveArmorStats, effectiveGearStats, effectiveWeaponStats } from "./arsenal";
import { carcassGeometryV112 } from "./carcassSupportsV112";
import { animalCorpseResponseV112, restoreCorpseDiscoveryV112 } from "./corpseDiscoveryV112";
import { normalizeFieldToolIdsV111 } from "./fieldToolsV111";
import { normalizeHarvestInventoryV112, HARVEST_DEPOT_LIMIT_V112 } from "./harvestInventoryV112";
import { normalizeWeaponCraftV1 } from "./weaponCraftV1";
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
import type { ShipBoardingResultV1 } from "./shipBoardingV1";
import { createIntegratedShipBoardingV14 } from "./shipBoardingLayoutV14";
import { selectedProducedArsenal } from "../producedArsenal";
import { normalizeFieldGadgetsV1, type FieldGadgetsStateV1 } from "./fieldGadgetsV1";
import { createHuntScoutV1, HUNT_SCOUT_PROFILES_V1, isHuntScoutKindV1 } from "./huntScoutV1";
import { isWeaponMechanicsSnapshot, type WeaponMechanicsState } from "./weaponModelGameplay";
import { isLaserMineNetworkSnapshot, laserMineGeometryValid, recoverLaserMine, LASER_MINE_TUNING,
  LASER_MINE_RECOVERY_LOG_LIMIT_V1, type LaserMineNetworkState, type LaserMineRecoveryReceiptV1 } from "./laserMineNetwork";
import { laserMineWorldFor } from "../laserMineRendering";
import { MAX_MIMICRY_TRAPS_V275, restoreMimicryTrapV275 } from "./mimicryTrapsV275";
import { restoreMotionDetectorV275 } from "./motionDetectorV275";
import { isHuntDeviceRecoveryLedgerV276, manageHuntDeviceV276,
  type HuntDeviceRecoveryReceiptV276 } from "./huntDeviceRecoveryV276";
import { huntStructuralBarrierV94 } from "./huntStructuralBarrierV94";
import { calculateLineOfSightOcclusion } from "./huntSystems";
import type { WorldBlueprint } from "./worldBlueprints";
import { isHuntSupportFlightConfigurationV2, sameHuntSupportSortieLeaseV2,
  type HuntSupportFlightConfigurationV2 } from "./huntSupportFacilitiesV2";
import { isFieldSupplyFlightV3, sameFieldSupplyFlightV3, seedFieldSupplyArsenalV3,
  fieldSupplyReportFromArsenalV3, type FieldSupplyFlightV3 } from "./fieldSupplyV3";

/** Values used by makeGameState and combat are frozen for this whole boarding.
 * Controls and presentation preferences are supplied by the host and are not
 * part of the archive. */
export interface BoardingNativeConfigurationV14 {
  loadout: Loadout;
  inventory: PlayerInventory;
  appearance: HunterAppearance;
  difficulty: DifficultyId;
  /** Optional only for historical archives; new departures freeze campaign reserves. */
  supportSortieV2?: HuntSupportFlightConfigurationV2;
  fieldSupplyFlightV3?: FieldSupplyFlightV3;
  biomaskFlightV2?: BiomaskFlightV2;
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
// Match save.ts: prepared mechanics are not owned armory entries.
const BOARDING_NATIVE_WEAPONS_V14 = Object.fromEntries(WEAPONS.map(weapon => [weapon.id, weapon]));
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
  if (!isObj(raw) || !exact(raw, ["loadout", "inventory", "appearance", "difficulty",
        ...(raw.supportSortieV2 === undefined ? [] : ["supportSortieV2"]),
        ...(raw.fieldSupplyFlightV3 === undefined ? [] : ["fieldSupplyFlightV3"]),
        ...(raw.biomaskFlightV2 === undefined ? [] : ["biomaskFlightV2"])]) ||
      !isBoundedJsonValue(raw) || !known(raw.difficulty, DIFFICULTY_BY_ID) ||
      !isObj(raw.loadout) || !isObj(raw.inventory) || !isObj(raw.appearance)) return false;
  if ((raw.supportSortieV2 === undefined) !== (raw.fieldSupplyFlightV3 === undefined) ||
      raw.supportSortieV2 !== undefined && !isHuntSupportFlightConfigurationV2(raw.supportSortieV2) ||
      raw.fieldSupplyFlightV3 !== undefined && !isFieldSupplyFlightV3(raw.fieldSupplyFlightV3)) return false;
  if (raw.biomaskFlightV2 !== undefined && !isBiomaskFlightV2(raw.biomaskFlightV2)) return false;
  const { loadout, inventory, appearance } = raw;
  const upgrades = (value: unknown, catalogue: object) => isObj(value) &&
    exact(value, Object.keys(catalogue)) && Object.values(value).every(level => int(level, 0, 2));
  if (!exact(loadout, ["armorId", "weaponIds", "gearIds"]) || !known(loadout.armorId, ARMOR_BY_ID) ||
      !strings(loadout.weaponIds) || loadout.weaponIds.length !== 2 || !loadout.weaponIds.every(id => known(id, BOARDING_NATIVE_WEAPONS_V14)) ||
      !strings(loadout.gearIds) || loadout.gearIds.length !== 2 || !loadout.gearIds.every(id => known(id, GEAR_BY_ID)) ||
      !exact(inventory, ["fieldToolIds", "unlockedWeaponIds", "unlockedGearIds", "unlockedArmorIds",
        "weaponUpgrades", "gearUpgrades", "armorUpgrades", ...(inventory.harvestV112 === undefined ? [] : ["harvestV112"]),
        ...(inventory.weaponCraftV1 === undefined ? [] : ["weaponCraftV1"])]) ||
      (inventory.weaponCraftV1 !== undefined && !normalizeWeaponCraftV1(inventory.weaponCraftV1)) ||
      !equal(inventory.fieldToolIds, normalizeFieldToolIdsV111(inventory.fieldToolIds)) ||
      !strings(inventory.unlockedWeaponIds) || !inventory.unlockedWeaponIds.every(id => known(id, BOARDING_NATIVE_WEAPONS_V14)) ||
      !strings(inventory.unlockedGearIds) || !inventory.unlockedGearIds.every(id => known(id, GEAR_BY_ID)) ||
      !strings(inventory.unlockedArmorIds) || !inventory.unlockedArmorIds.every(id => known(id, ARMOR_BY_ID)) ||
      !inventory.unlockedArmorIds.includes(loadout.armorId) ||
      !loadout.weaponIds.every(id => (inventory.unlockedWeaponIds as string[]).includes(id)) ||
      !loadout.gearIds.every(id => (inventory.unlockedGearIds as string[]).includes(id)) ||
      !upgrades(inventory.weaponUpgrades, BOARDING_NATIVE_WEAPONS_V14) || !upgrades(inventory.gearUpgrades, GEAR_BY_ID) ||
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
  if (raw.biomaskFlightV2 !== undefined && raw.biomaskFlightV2.maskId !== hunterBiomaskIdentityV2(appearance as unknown as HunterAppearance)) return false;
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
function equipmentMatches(cp: JsonObject, config: BoardingNativeConfigurationV14, world: WorldBlueprint): boolean {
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
  const fresh = createArsenalRuntime({loadout:config.loadout, inventory:config.inventory, difficultyId:config.difficulty});
  const initial = config.fieldSupplyFlightV3 ? seedFieldSupplyArsenalV3(fresh, config.fieldSupplyFlightV3) : fresh;
  if (!initial) return false;
  const paidSequence = cp.arsenal.sequence as number;
  let consumed = 0;
  for (const [index, slot] of cp.arsenal.slots.entries()) {
    const source = initial.slots[index];
    if (slot.slotIndex !== index || slot.gearId !== source.gearId || slot.maxCharges !== source.maxCharges ||
        slot.upgradeLevel !== source.upgradeLevel || !int(slot.charges, 0, source.charges) ||
        !finite(slot.cooldownRemainingSeconds, 0, 1000)) return false;
    consumed += source.charges-slot.charges;
  }
  if (!isHuntDeviceRecoveryLedgerV276(cp.arsenal.recoveredDevicesV276, cp.arsenal.sequence as number, cp.elapsed as number)) return false;
  const receipts = cp.arsenal.recoveredDevicesV276 ?? [];
  if (cp.arsenal.sequence !== consumed + receipts.length) return false;
  const recoveredIds = new Set(receipts.map(row => row.device.id));
  const recoveredSequences = new Set(receipts.map(row => Number(row.device.id.split(":").at(-1))));
  for (const receipt of receipts) {
    const trap = restoreMimicryTrapV275(receipt.device), sensor = trap ? null : restoreMotionDetectorV275(receipt.device);
    const gearId = trap?.kind ?? "motion-sensor", slot = initial.slots[receipt.slotIndex];
    if (!slot || slot.gearId !== gearId || receipt.brokenCoverIds.some(id => !(cp.brokenPillarIds as string[]).includes(id) || !world.covers.some(cover => cover.id === id)) ||
        !point(receipt.origin) || receipt.origin.x < 0 || receipt.origin.x > world.width ||
        receipt.origin.y < (world.minY ?? 0)-500 || receipt.origin.y > world.floorY ||
        trap && (trap.remainingSeconds > 120 || trap.radius !== (trap.kind === "snare" ? 76 : 132) ||
          trap.concealment !== (trap.kind === "snare" ? .82 : .4)) ||
        sensor && (sensor.radiusPx !== GEAR_BY_ID["motion-sensor"].rangePx ||
          sensor.remainingSeconds > effectiveGearStats(slot.gearId, slot.upgradeLevel, config.difficulty).durationSeconds)) return false;
    // Re-run the native physical recovery with its recorded world state. The
    // reconstructed slot only permits the one refund already represented here.
    const replay = manageHuntDeviceV276({ traps: trap ? [trap] : [], motionSensors: sensor ? [sensor] : [], audioEvents: [],
      arsenal: { ...initial, sequence: receipt.spentSequence,
        slots: initial.slots.map((item, index) => ({ ...item, charges: index === receipt.slotIndex ? item.maxCharges-1 : item.charges })) as typeof initial.slots } },
      { deviceId: receipt.device.id, action: "recover" }, { ownerId: "hunter", origin: receipt.origin,
        alive: true, grounded: true, handsFree: true, elapsedSeconds: receipt.recoveredAtSeconds,
        brokenCoverIds: receipt.brokenCoverIds,
        canReach: (from, to) => !huntStructuralBarrierV94(from, to, world.platforms) &&
          calculateLineOfSightOcclusion(from, to, world.covers.filter(cover => !receipt.brokenCoverIds.includes(cover.id))) < .72 });
    if (!replay.ok || replay.refundedSlotIndex !== receipt.slotIndex) return false;
  }
  const chargedSlots = cp.arsenal.slots;
  const ids = new Set<string>();
  const sequences = new Set<number>();
  const liveByGear = new Map<string, number>();
  // Programmable devices intentionally remove their temporary arsenal effect.
  // Bind their IDs to the same consumed-charge ledger instead of requiring a
  // second, obsolete effect or allowing devices to become free equipment.
  const register = (id: unknown, gearId: unknown): boolean => {
    if (typeof id !== "string" || typeof gearId !== "string") return false;
    const sequence = Number(id.split(":").at(-1));
    const slot = initial.slots.findIndex(item => item.gearId === gearId);
    if (slot < 0 || !int(sequence, 0, paidSequence-1) || id !== `${gearId}:${sequence}` ||
        recoveredIds.has(id) || recoveredSequences.has(sequence) || ids.has(id) || sequences.has(sequence)) return false;
    const count = (liveByGear.get(gearId) ?? 0)+1;
    if (count > initial.slots[slot].charges-(chargedSlots[slot].charges as number)) return false;
    ids.add(id); sequences.add(sequence); liveByGear.set(gearId, count);
    return true;
  };
  for (const effect of cp.arsenal.activeEffects) {
    if (!int(effect.slotIndex, 0, 1) || !int(effect.sequence, 0, (cp.arsenal.sequence as number)-1) ||
        effect.gearId !== initial.slots[effect.slotIndex].gearId ||
        effect.id !== `${effect.gearId}:${effect.sequence}` ||
        !point(effect.origin) || !point(effect.target) || !finite(effect.durationSeconds, 0, 1000) ||
        !finite(effect.remainingSeconds, 0, effect.durationSeconds) ||
        !finite(effect.startedAtSeconds, 0, cp.arsenal.elapsedSeconds as number) ||
        !register(effect.id, effect.gearId)) return false;
  }
  if (!objects(cp.traps) || new Set(cp.traps.map(trap => trap.id)).size !== cp.traps.length) return false;
  for (const trap of cp.traps) {
    if (trap.mimicryV275 !== undefined) {
      const restored = restoreMimicryTrapV275(trap);
      if (!restored || restored.ownerId !== "hunter" || restored.remainingSeconds > 120 ||
          restored.radius !== (restored.kind === "snare" ? 76 : 132) ||
          restored.concealment !== (restored.kind === "snare" ? .82 : .4) ||
          restored.mimicryV275.lastSteppedAtSeconds > (cp.elapsed as number)+.000001 ||
          !register(restored.id, restored.kind)) return false;
      continue;
    }
    const effect = cp.arsenal.activeEffects.find(item => item.id === trap.id);
    if (!effect || trap.ownerId !== "hunter" || trap.kind !== effect.gearId ||
        !include(["audio-decoy", "netgun", "snare"], trap.kind) || !point(trap) ||
        !finite(trap.remainingSeconds, 0, effect.durationSeconds as number) ||
        typeof trap.armed !== "boolean" || typeof trap.triggered !== "boolean") return false;
  }
  const sensors = cp.motionSensorsV275 ?? [];
  if (!objects(sensors) || sensors.length+cp.traps.filter(trap => trap.mimicryV275 !== undefined).length > MAX_MIMICRY_TRAPS_V275) return false;
  for (const sensor of sensors) {
    const restored = restoreMotionDetectorV275(sensor);
    const slot = initial.slots.find(item => item.gearId === "motion-sensor");
    if (!restored || !slot || restored.ownerId !== "hunter" ||
        restored.remainingSeconds > effectiveGearStats(slot.gearId, slot.upgradeLevel, config.difficulty).durationSeconds ||
        restored.radiusPx !== GEAR_BY_ID["motion-sensor"].rangePx ||
        restored.lastSteppedAtSeconds > (cp.elapsed as number)+.000001 ||
        !register(restored.id, "motion-sensor")) return false;
  }
  return true;
}

/** A resumed device retains its deployed program and emitted pulse ledger.
 * Falling supports may move a destination or restart incomplete arming, but
 * cannot replenish its lifetime, rewind a voice or resurrect an expired ID. */
function nativeDeviceHistoryAdvancesV14(before:JsonObject, after:JsonObject):boolean {
  const oldTraps = before.traps as JsonObject[], newTraps = after.traps as JsonObject[];
  for (const trap of newTraps) {
    const old = oldTraps.find(item => item.id === trap.id);
    if (!old) continue;
    if ((old.mimicryV275 === undefined) !== (trap.mimicryV275 === undefined)) return false;
    if (!isObj(old.mimicryV275) || !isObj(trap.mimicryV275)) continue;
    const left = old.mimicryV275, right = trap.mimicryV275;
    if (["ownerId", "kind", "facing", "radius", "concealment"].some(key => !equal(old[key], trap[key])) ||
        ["configuration", "placement", "anchor", "origin", "flightDurationSeconds", "arcHeightPx"]
          .some(key => !equal(left[key], right[key])) ||
        (right.flightElapsedSeconds as number) < (left.flightElapsedSeconds as number) ||
        (right.lastSteppedAtSeconds as number) < (left.lastSteppedAtSeconds as number) ||
        (right.pulseSerial as number) < (left.pulseSerial as number) ||
        right.phase === "flying" && left.phase !== "flying" ||
        right.phase === "arming" && left.phase !== "flying" && left.phase !== "arming" ||
        include(["spent", "destroyed"], left.phase) && right.phase !== left.phase ||
        old.targetId !== null && old.targetId !== trap.targetId ||
        right.pulseSerial === left.pulseSerial &&
          ((right.playbackRemainingSeconds as number) > (left.playbackRemainingSeconds as number)+.000001 ||
           (right.nextPulseInSeconds as number) > (left.nextPulseInSeconds as number)+.000001) ||
        (right.pulseSerial as number) > (left.pulseSerial as number) &&
          (right.lastSteppedAtSeconds as number) <= (left.lastSteppedAtSeconds as number)) return false;
  }
  const oldSensors = (before.motionSensorsV275 ?? []) as JsonObject[];
  for (const sensor of (after.motionSensorsV275 ?? []) as JsonObject[]) {
    const old = oldSensors.find(item => item.id === sensor.id);
    if (!old) {
      if (Number((sensor.id as string).split(":").at(-1)) < ((before.arsenal as JsonObject).sequence as number)) return false;
      continue;
    }
    if (["ownerId", "origin", "flightDurationSeconds", "arcHeightPx", "radiusPx"]
          .some(key => !equal(old[key], sensor[key])) ||
        (sensor.remainingSeconds as number) > (old.remainingSeconds as number)+.000001 ||
        (sensor.flightElapsedSeconds as number) < (old.flightElapsedSeconds as number) ||
        (sensor.lastSteppedAtSeconds as number) < (old.lastSteppedAtSeconds as number) ||
        (sensor.pulseSerial as number) < (old.pulseSerial as number) ||
        sensor.phase === "flying" && old.phase !== "flying" ||
        sensor.phase === "arming" && old.phase !== "flying" && old.phase !== "arming" ||
        include(["spent", "destroyed"], old.phase) && sensor.phase !== old.phase ||
        sensor.pulseSerial === old.pulseSerial && (sensor.pulseInSeconds as number) > (old.pulseInSeconds as number)+.000001 ||
        (sensor.pulseSerial as number) > (old.pulseSerial as number) &&
          (sensor.lastSteppedAtSeconds as number) <= (old.lastSteppedAtSeconds as number)) return false;
  }
  return true;
}

/** A refund must retire a paid, still-unused device. Receipts are immutable;
 * an older serial absent from the previous checkpoint cannot be resurrected
 * just to refund it. Multiple poses/recoveries retain each outstanding ID. */
function nativeDeviceRecoveryHistoryAdvancesV14(before:JsonObject, after:JsonObject, elapsed:number):boolean {
  const oldArsenal = before.arsenal as JsonObject, newArsenal = after.arsenal as JsonObject;
  const oldReceipts = (oldArsenal.recoveredDevicesV276 ?? []) as unknown as HuntDeviceRecoveryReceiptV276[];
  const newReceipts = (newArsenal.recoveredDevicesV276 ?? []) as unknown as HuntDeviceRecoveryReceiptV276[];
  if (newReceipts.length < oldReceipts.length || oldReceipts.some((row, index) => !equal(row, newReceipts[index]))) return false;
  const added = newReceipts.slice(oldReceipts.length);
  const oldPlayer = before.player as JsonObject, newPlayer = after.player as JsonObject;
  const reachable = (origin:{x:number;y:number}, actor:JsonObject) =>
    Math.abs(origin.x-((actor.x as number)+(actor.width as number)/2)) <= 2000*elapsed+144 &&
    Math.abs(origin.y-((actor.y as number)+(actor.height as number)*.65)) <= 1500*elapsed+232;
  for (const receipt of added) {
    const trap = restoreMimicryTrapV275(receipt.device);
    const oldItems = (trap ? before.traps : before.motionSensorsV275 ?? []) as JsonObject[];
    const original = oldItems.find(row => row.id === receipt.device.id);
    const serial = Number(receipt.device.id.split(":").at(-1));
    if (!original && serial < (oldArsenal.sequence as number) ||
        receipt.spentSequence < (oldArsenal.sequence as number) || receipt.recoveredAtSeconds < (before.elapsed as number) ||
        !reachable(receipt.origin, oldPlayer) || !reachable(receipt.origin, newPlayer) ||
        (before.brokenPillarIds as string[]).some(id => !receipt.brokenCoverIds.includes(id)) ||
        original && receipt.device.remainingSeconds > (original.remainingSeconds as number)+.000001) return false;
    const physical = receipt.device as unknown as JsonObject;
    if (!nativeDeviceHistoryAdvancesV14(before, { ...after,
      traps: trap ? [physical] : [], motionSensorsV275: trap ? [] : [physical] })) return false;
  }
  return !(newArsenal.slots as JsonObject[]).some((slot, index) =>
    (slot.charges as number)-((oldArsenal.slots as JsonObject[])[index].charges as number) >
      added.filter(receipt => receipt.slotIndex === index).length);
}


const SUPPORT_EPSILON_V14 = .00001;
const FIELD_GEAR_V14 = ["wolf-trace-syringe", "wolf-cleaner"] as const;
const mechanicsOfV14 = (cp:JsonObject) => (cp.player as JsonObject).weaponMechanics as unknown as WeaponMechanicsState|undefined;
const scoutsOfV14 = (cp:JsonObject) => mechanicsOfV14(cp)?.scoutsV1 ?? {};
const minesOfV14 = (cp:JsonObject) => cp.laserMineNetwork as unknown as LaserMineNetworkState|undefined;
const fieldsOfV14 = (cp:JsonObject) => cp.fieldGadgetsV1 as unknown as FieldGadgetsStateV1|undefined;

/** These are the same native validators used by HuntCanvas. Admission also
 * binds support to the frozen loadout: a well formed animal is not ownership. */
function nativeSupportMatchesV14(cp:JsonObject,config:BoardingNativeConfigurationV14,world:WorldBlueprint):boolean {
  // ShipBoardingV1 supplies no houndV147. Only the ordinary hunt host has the
  // kennel admission proof; accepting one here would create an unowned actor.
  if(cp.houndFieldV147!==undefined||cp.houndMarkV147!==undefined)return false;
  const mechanics=mechanicsOfV14(cp);
  if(mechanics!==undefined&&!isWeaponMechanicsSnapshot(mechanics))return false;
  const selected=selectedProducedArsenal(config.appearance,"recon-drone")?.id;
  const supportFlight=config.supportSortieV2, supplyFlight=config.fieldSupplyFlightV3;
  const rites=cp.huntRites as JsonObject;
  if(supportFlight){
    if(!isHuntSupportFlightConfigurationV2({version:2,lease:cp.supportLeaseV2,scoutsV1:scoutsOfV14(cp)},
      supportFlight.lease.ownerCreatedAt,rites.missionId as string)||
      !sameHuntSupportSortieLeaseV2(supportFlight.lease,cp.supportLeaseV2 as unknown as HuntSupportFlightConfigurationV2["lease"]))return false;
  }else if(cp.supportLeaseV2!==undefined)return false;
  if(supplyFlight){
    if(!isFieldSupplyFlightV3(cp.fieldSupplyFlightV3,supplyFlight.lease.ownerCreatedAt,rites.missionId as string)||
      !sameFieldSupplyFlightV3(supplyFlight,cp.fieldSupplyFlightV3)||
      !fieldSupplyReportFromArsenalV3(supplyFlight,cp.arsenal,"abandoned"))return false;
  }else if(cp.fieldSupplyFlightV3!==undefined)return false;
  const enemyIds=new Set([...(cp.enemies as JsonObject[]).map(enemy=>enemy.id),(cp.boss as JsonObject).id]);
  for(const [kind,scout] of Object.entries(scoutsOfV14(cp))){
    if(!scout||!isHuntScoutKindV1(kind)||!config.loadout.weaponIds.includes("recon-drone")||kind!==selected||
      scout.elapsedSeconds>(cp.elapsed as number)+.02||scout.phaseSeconds>scout.elapsedSeconds+.02||
      scout.x<0||scout.x>world.width||scout.y<Math.min(-1200,world.minY??0)-100||scout.y>world.floorY+100||
      scout.observations.some(observation=>!enemyIds.has(observation.targetId)))return false;
    const profile=HUNT_SCOUT_PROFILES_V1[kind];
    const initial=supportFlight?.scoutsV1[kind]??createHuntScoutV1(kind,{x:0,y:0,facing:1});
    if(!profile.reusable&&scout.charges+scout.deploymentSerial!==initial.charges+initial.deploymentSerial)return false;
    if(supportFlight){
      const replacement=!profile.reusable&&scout.charges<initial.charges;
      if(!replacement&&(scout.health>initial.health+SUPPORT_EPSILON_V14||
        scout.resource>initial.resource+(scout.restedResourceV1??0)-(initial.restedResourceV1??0)+SUPPORT_EPSILON_V14))return false;
    }
  }
  const arsenal=cp.arsenal as JsonObject,slots=arsenal.slots as JsonObject[];
  const spent=(gear:string)=>slots.filter(slot=>slot.gearId===gear).reduce((sum,slot)=>sum+
    (supplyFlight?.slots.find(seed=>seed.slotIndex===slot.slotIndex)?.charges??slot.maxCharges as number)-(slot.charges as number),0);
  const sampleSpent=spent("wolf-trace-syringe"),cleanerSpent=spent("wolf-cleaner");
  const field=fieldsOfV14(cp);
  if(!field){if(sampleSpent||cleanerSpent)return false;}
  else {
    const rites=cp.huntRites as JsonObject;
    const restored=normalizeFieldGadgetsV1(field,rites.runId as string,rites.missionId as string);
    if(!restored||restored.elapsed>(cp.elapsed as number)||
      !config.loadout.gearIds.some(id=>FIELD_GEAR_V14.some(gear=>gear===id))||
      restored.cleanedIds.length!==cleanerSpent||restored.sequence<sampleSpent+cleanerSpent||
      restored.sample!==null&&sampleSpent===0||
      restored.operation!==null&&slots[restored.operation.slotIndex]?.gearId!==restored.operation.gadgetId)return false;
    for(const id of restored.cleanedIds){
      if(id.startsWith("corpse:")){
        const nativeId=id.slice(7);
        if(!(rites.completedEventIds as string[]).includes("erase:"+nativeId)||
          !(rites.corpses as JsonObject[]).some(corpse=>corpse.id===nativeId&&corpse.erased===true))return false;
      }else if(!id.startsWith("track:")||(cp.tracks as JsonObject[]).some(track=>track.id===id.slice(6)))return false;
    }
  }
  if((arsenal.activeEffects as JsonObject[]).some(effect=>FIELD_GEAR_V14.some(gear=>gear===effect.gearId)))return false;
  return nativeMineSnapshotMatchesV14(cp,config,world);
}

/** A pickup receipt replays the real reach/occlusion decision against authored
 * surfaces as they existed at pickup, including a cover destroyed afterwards. */
function validNativeMinePickupV14(receipt:LaserMineRecoveryReceiptV1,cp:JsonObject,world:WorldBlueprint):boolean {
  const player=cp.player as JsonObject,broken=cp.brokenPillarIds as string[];
  if(receipt.player.width!==player.width||receipt.player.height!==player.height||
    receipt.brokenCoverIds.some(id=>!broken.includes(id)||!world.covers.some(cover=>cover.id===id)))return false;
  const geometry=laserMineWorldFor(world,new Set(receipt.brokenCoverIds),player.height as number);
  const single:LaserMineNetworkState={version:1,nextId:receipt.mine.id+1,mines:[{...receipt.mine}],online:false,targetCooldowns:{}};
  if(!laserMineGeometryValid(single,geometry))return false;
  return recoverLaserMine(single,receipt.player,[0,0],geometry).recovered?.id===receipt.mine.id;
}
function nativeMineSnapshotMatchesV14(cp:JsonObject,config:BoardingNativeConfigurationV14,world:WorldBlueprint):boolean {
  const network=minesOfV14(cp);
  if(!network)return true;
  if(!isLaserMineNetworkSnapshot(network))return false;
  const player=cp.player as JsonObject,ammo=player.weaponAmmo as number[];
  if(!laserMineGeometryValid(network,laserMineWorldFor(world,new Set(cp.brokenPillarIds as string[]),player.height as number)))return false;
  const enemyIds=new Set([...(cp.enemies as JsonObject[]).map(enemy=>enemy.id),(cp.boss as JsonObject).id]);
  if(Object.keys(network.targetCooldowns).some(id=>!enemyIds.has(id)))return false;
  const authorized=(slot:0|1)=>config.loadout.weaponIds[slot]==="laser-mine"&&
    selectedProducedArsenal(config.appearance,"laser-mine")?.id==="wolf-laser-mine-avpr";
  if(network.mines.some(mine=>!authorized(mine.slot))||
    network.recoveriesV1?.some(receipt=>!authorized(receipt.mine.slot)||!validNativeMinePickupV14(receipt,cp,world)))return false;
  for(const slot of [0,1] as const){
    const deployed=network.mines.filter(mine=>mine.slot===slot).length;
    if(deployed>0&&(!int(ammo[slot],0,LASER_MINE_TUNING.stock)||ammo[slot]+deployed>LASER_MINE_TUNING.stock))return false;
  }
  return true;
}

function nativeSupportHistoryAdvancesV14(before:JsonObject,after:JsonObject,elapsed:number):boolean {
  const oldScouts=scoutsOfV14(before),newScouts=scoutsOfV14(after);
  for(const kind of Object.keys(oldScouts))if(!Object.hasOwn(newScouts,kind))return false;
  for(const [kind,current] of Object.entries(newScouts)){
    if(!current||!isHuntScoutKindV1(kind))return false;
    const old=oldScouts[kind];
    if(!old){if(current.elapsedSeconds>elapsed+.02)return false;continue;}
    const rest=(current.restedResourceV1??0)-(old.restedResourceV1??0),profile=HUNT_SCOUT_PROFILES_V1[kind];
    const spent=old.charges-current.charges,deployments=current.deploymentSerial-old.deploymentSerial;
    if(current.elapsedSeconds<old.elapsedSeconds-SUPPORT_EPSILON_V14||current.elapsedSeconds-old.elapsedSeconds>elapsed+.02||
      spent<0||deployments<0||rest<-SUPPORT_EPSILON_V14||rest>(current.elapsedSeconds-old.elapsedSeconds)/18+SUPPORT_EPSILON_V14||
      profile.technology&&rest>SUPPORT_EPSILON_V14||!profile.reusable&&deployments!==spent)return false;
    const replacement=!profile.reusable&&spent>0;
    if(!replacement&&(current.health>old.health+SUPPORT_EPSILON_V14||current.resource>old.resource+rest+SUPPORT_EPSILON_V14))return false;
  }
  const old=fieldsOfV14(before),current=fieldsOfV14(after);
  if(old&&!current)return false;
  if(current){
    const oldSlots=(before.arsenal as JsonObject).slots as JsonObject[],newSlots=(after.arsenal as JsonObject).slots as JsonObject[];
    const spent=(gear:string)=>oldSlots.reduce((sum,slot,index)=>sum+(slot.gearId===gear?(slot.charges as number)-(newSlots[index].charges as number):0),0);
    const sampleSpent=spent("wolf-trace-syringe"),cleanerSpent=spent("wolf-cleaner");
    const cleaned=old?.cleanedIds??[];
    if(current.sequence<(old?.sequence??0)+sampleSpent+cleanerSpent||current.elapsed<(old?.elapsed??0)||
      current.nextScanAt<(old?.nextScanAt??0)||cleaned.some((id,index)=>current.cleanedIds[index]!==id)||
      current.cleanedIds.length-cleaned.length!==cleanerSpent)return false;
    if(current.sample&&!equal(current.sample,old?.sample??null)&&
      (sampleSpent===0||current.sample.sampledAt<(before.elapsed as number)))return false;
    if(old?.sample&&!current.sample&&(after.elapsed as number)<old.sample.expiresAt)return false;
    if(current.operation){
      if(old?.operation&&current.operation.startedAt===old.operation.startedAt){if(!equal(old.operation,current.operation))return false;}
      else if(current.operation.startedAt<(before.elapsed as number))return false;
    }
  }
  return true;
}

function nativeMineHistoryAdvancesV14(before:JsonObject,after:JsonObject,config:BoardingNativeConfigurationV14,elapsed:number):boolean {
  const old=minesOfV14(before),current=minesOfV14(after);
  if(old&&!current)return false;
  if(!current)return true;
  const oldNext=old?.nextId??1,oldSequence=old?.recoverySequenceV1??0,newSequence=current.recoverySequenceV1??0;
  if(current.nextId<oldNext||newSequence<oldSequence||newSequence-oldSequence>LASER_MINE_RECOVERY_LOG_LIMIT_V1)return false;
  const newReceipts=(current.recoveriesV1??[]).filter(receipt=>receipt.sequence>oldSequence);
  if(newReceipts.length!==newSequence-oldSequence)return false;
  for(const receipt of old?.recoveriesV1??[]){
    const retained=current.recoveriesV1?.find(item=>item.sequence===receipt.sequence);
    if(retained?!equal(receipt,retained):receipt.sequence>newSequence-LASER_MINE_RECOVERY_LOG_LIMIT_V1)return false;
  }
  const oldPlayer=before.player as JsonObject,newPlayer=after.player as JsonObject;
  const detachedByCover=(mine:LaserMineNetworkState["mines"][number],broken:readonly string[])=>{
    const id=mine.surfaceId?.startsWith("cover:")?mine.surfaceId.slice(6):null;
    return !!id&&!(before.brokenPillarIds as string[]).includes(id)&&broken.includes(id);
  };
  const reachable=(point:{x:number;y:number},player:JsonObject)=>Math.abs(point.x-(player.x as number))<=2000*elapsed+144&&
    Math.abs(point.y-(player.y as number))<=1500*elapsed+232;
  for(const receipt of newReceipts){
    const original=old?.mines.find(mine=>mine.id===receipt.mine.id);
    if((!original&&receipt.mine.id<oldNext)||receipt.mine.id>=current.nextId||
      !reachable(receipt.player,oldPlayer)||!reachable(receipt.player,newPlayer)||
      (before.brokenPillarIds as string[]).some(id=>!receipt.brokenCoverIds.includes(id)))return false;
    if(original){
      if(original.slot!==receipt.mine.slot||original.modelId!==receipt.mine.modelId||original.damage!==receipt.mine.damage)return false;
      if(original.stage!=="flying"&&!detachedByCover(original,receipt.brokenCoverIds)&&(original.x!==receipt.mine.x||original.y!==receipt.mine.y||original.surfaceId!==receipt.mine.surfaceId||
        original.normalX!==receipt.mine.normalX||original.normalY!==receipt.mine.normalY))return false;
      if((original.stage==="flying"||detachedByCover(original,receipt.brokenCoverIds))&&(Math.abs(original.x-receipt.mine.x)>1400*elapsed+14||Math.abs(original.y-receipt.mine.y)>1400*elapsed+14))return false;
    }
  }
  for(const mine of current.mines){
    const previous=old?.mines.find(item=>item.id===mine.id);
    if(!previous){if(mine.id<oldNext)return false;}
    else if(previous.slot!==mine.slot||previous.damage!==mine.damage||previous.modelId!==mine.modelId||previous.stage!=="flying"&&!detachedByCover(previous,after.brokenPillarIds as string[])&&
      (mine.x!==previous.x||mine.y!==previous.y||mine.surfaceId!==previous.surfaceId||mine.stage==="flying"||
        mine.armRemainingSeconds>previous.armRemainingSeconds+SUPPORT_EPSILON_V14))return false;
  }
  for(const slot of [0,1] as const){
    if(config.loadout.weaponIds[slot]!=="laser-mine")continue;
    const gain=(newPlayer.weaponAmmo as number[])[slot]-(oldPlayer.weaponAmmo as number[])[slot];
    const recovered=newReceipts.filter(receipt=>receipt.mine.slot===slot).length;
    // Every native throw increments nextId and spends exactly one mine. Only
    // this equipped slot can create the network, so the inventory balance is exact.
    if(gain!==recovered-(current.nextId-oldNext))return false;
  }
  return true;
}

function checkpointMatches(cp: JsonObject, state: ShipBoardingNativeResumeV14): boolean {
  const authored = createIntegratedShipBoardingV14({direction:"attack", shipClassId:state.shipClassId, seed:state.seed, approach:state.approach},cp);
  if (authored.errors.length || authored.briefing.classFallback || huntCustomLevelResumeIssueV1(cp.customLevelV1, authored.level)) return false;
  const world = authored.level.world;
  const support=state.configuration.supportSortieV2,supplies=state.configuration.fieldSupplyFlightV3;
  const run=`boarding-v6:${state.tripId}:${state.contactId}`;
  if(support&&(!isHuntSupportFlightConfigurationV2(support,state.ownerCreatedAt,authored.mission.id)||support.lease.runId!==run)||
    supplies&&(!isFieldSupplyFlightV3(supplies,state.ownerCreatedAt,authored.mission.id)||supplies.lease.runId!==run))return false;
  const biomask = state.configuration.biomaskFlightV2;
  if (biomask ? !isBiomaskFlightV2(biomask, state.ownerCreatedAt, authored.mission.id) || biomask.lease.runId !== run ||
      !isBiomaskFlightV2(cp.biomaskFlightV2, state.ownerCreatedAt, authored.mission.id) || !sameBiomaskFlightV2(biomask, cp.biomaskFlightV2) ||
      !isObj(cp.player) || !biomaskCheckpointFromRuntimeV2(biomask, cp.player.biomaskV1, 0) : cp.biomaskFlightV2 !== undefined) return false;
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
      !isBiomaskRuntimeConsistentV1(cp.player.biomaskV1, cp.player.maskOn) ||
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
  if (!rites || !equipmentMatches(cp, state.configuration, world) || !nativeSupportMatchesV14(cp,state.configuration,world) ||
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
  const cargo = cp && isObj(cp.boardingReturnV13) && isObj(cp.boardingReturnV13.escape)
    ? cp.boardingReturnV13.escape.cargoLogV19 : null;
  if (isObj(cargo) && typeof cargo.version === "number" && cargo.version > 1) return future;
  if (cp && isObj(cp.arsenal) && typeof cp.arsenal.schemaVersion === "number" && cp.arsenal.schemaVersion > 1) return future;
  if(cp&&[cp.fieldGadgetsV1,cp.laserMineNetwork,isObj(cp.player)?cp.player.weaponMechanics:null].some(value=>
    isObj(value)&&typeof value.version==="number"&&value.version>1))return future;
  if(cp&&[...(Array.isArray(cp.traps)?cp.traps.flatMap(trap=>isObj(trap)?[trap.mimicryV275]:[]):[]),
    ...(Array.isArray(cp.motionSensorsV275)?cp.motionSensorsV275:[])].some(value=>
      isObj(value)&&typeof value.version==="number"&&value.version>1))return future;
  const rawMechanics=cp&&isObj(cp.player)&&isObj(cp.player.weaponMechanics)?cp.player.weaponMechanics:null;
  const deviceReceipts=cp&&isObj(cp.arsenal)?cp.arsenal.recoveredDevicesV276:null;
  if(Array.isArray(deviceReceipts)&&deviceReceipts.some(receipt=>isObj(receipt)&&typeof receipt.version==="number"&&receipt.version>1))return future;
  if(rawMechanics&&isObj(rawMechanics.scoutsV1)&&Object.values(rawMechanics.scoutsV1).some(value=>
    isObj(value)&&typeof value.version==="number"&&value.version>1))return future;

  if(isObj(raw.configuration)&&[
    [raw.configuration.supportSortieV2,2],[raw.configuration.fieldSupplyFlightV3,3],[raw.configuration.biomaskFlightV2,2],
    [cp?.supportLeaseV2,2],[cp?.fieldSupplyFlightV3,3],[cp?.biomaskFlightV2,2],
  ].some(([value,version])=>isObj(value)&&typeof value.version==="number"&&value.version>(version as number)))return future;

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
  if(!equal(before.customLevelV1,after.customLevelV1)||!equal(before.supportLeaseV2,after.supportLeaseV2)||
    !equal(before.fieldSupplyFlightV3,after.fieldSupplyFlightV3)||!equal(before.biomaskFlightV2,after.biomaskFlightV2)||!nativeSupportHistoryAdvancesV14(before,after,elapsed)||
    !nativeMineHistoryAdvancesV14(before,after,previous.configuration,elapsed))return false;
  const oldPlayer = before.player as JsonObject, newPlayer = after.player as JsonObject;
  if (isObj(oldPlayer.biomaskV1) && (newPlayer.biomaskV1 === undefined || !isObj(newPlayer.biomaskV1) ||
      newPlayer.biomaskV1.maskId !== oldPlayer.biomaskV1.maskId || Number(newPlayer.biomaskV1.condition) > Number(oldPlayer.biomaskV1.condition)) ||
      oldPlayer.biomaskV1 === null && newPlayer.biomaskV1 !== null) return false;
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
      !nativeDeviceRecoveryHistoryAdvancesV14(before, after, elapsed)) return false;
  for (const field of ["activeEffects", "traps"]) {
    const oldItems = (field === "activeEffects" ? oldArsenal.activeEffects : before.traps) as JsonObject[];
    const newItems = (field === "activeEffects" ? newArsenal.activeEffects : after.traps) as JsonObject[];
    if (newItems.some(item => {
      const old = oldItems.find(entry => entry.id === item.id);
      const sequence = typeof item.id === "string" ? Number(item.id.split(":").at(-1)) : -1;
      return old ? (item.remainingSeconds as number) > (old.remainingSeconds as number)+.01 : sequence < (oldArsenal.sequence as number);
    })) return false;
  }
  if (!nativeDeviceHistoryAdvancesV14(before, after)) return false;
  for (let slot=0; slot<2; slot++) {
    if(previous.configuration.loadout.weaponIds[slot]==="laser-mine"&&minesOfV14(after))continue;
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
