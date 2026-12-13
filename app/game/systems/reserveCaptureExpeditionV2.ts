import { ARMOR_BY_ID, GEAR_BY_ID, MISSION_BY_ID, WEAPON_BY_ID } from '../data';
import type { Loadout, MissionDefinition, MissionId, SaveGame } from '../types';
import { activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { huntCustomLevelBindingV1, type HuntCustomLevelV1 } from './huntCustomLevelV1';
import { worldBlueprintFor } from './worldBlueprints';
import { DROP_SHIP_TIMING, stepDropShip, type DropShipState } from './trophyRitual';
import { shipReceiptV161 } from './shipReceiptV161';
import { firstInterstellarInFlightV173 } from './firstInterstellarV173';
import { activeLifeActivityV2 } from './lifeActivitiesV2';
import { evaluateChronicleAccess, getChronicleRank } from './clanChronicle';
import { isFieldSupplyIdV3 } from './fieldSupplyV3';
import { reserveHuntMedicalViewV1 } from './reserveHuntMedicalV1';
import { inspectPlayerProstheticsV1, recordPlayerSevereInjuryV1, type PlayerInjuryModeV1 } from './playerProstheticsV1';
import { applyHeavyWearV146, emptyCustomizationV146 } from './hunterCustomizationV146';
import { huntCaptureHeavyPiecesV2, readHuntCaptureReturnV2, type HuntCaptureReturnV2 } from './huntCaptureReturnV2';
import { decodeHuntCaptureNativeCheckpointV2 } from './huntCaptureCheckpointCodecV2';
import { createArsenalRuntime } from './arsenal';
import { RESERVE_CAPTURE_PROFILES_V2, reserveCaptureDefinitionV2 } from './reserveCaptureCatalogueV2';
import { acceptReserveCaptureBatchV2, reserveCapturePendingCapacityV2 } from './reserveCaptureIntakeV2';
import { createHuntCaptureConfigV2, normalizeHuntCaptureRuntimeV2, readHuntCaptureConfigV2, readHuntCaptureDeliveryV2, huntCaptureTickV2, HUNT_CAPTURE_TICKS_V2,
  type HuntCaptureDeliveryV2, type HuntCaptureProfileSourceV2, type HuntCaptureResultV2, type ReserveCaptureExpeditionConfigV2 } from './huntCaptureV2';
import { checkpointReserveCaptureBiomaskV3, finishReserveCaptureBiomaskV3, normalizeReserveCaptureBiomaskV3,
  prepareReserveCaptureBiomaskV3, reserveCaptureBiomaskAppearanceV3, type ReserveCaptureBiomaskV3 } from './biomaskReserveCaptureV3';
import type { BiomaskLifecycleV1 } from './biomaskLifecycleV1';
import type { BiomaskSortieReportV2 } from './biomaskCampaignV2';
import { normalizeReserveCaptureBiomaskReconciliationV4, prepareReserveCaptureBiomaskReconciliationV4,
  repeatedReserveCaptureBiomaskReconciliationV4, type ReserveCaptureBiomaskReconciliationV4,
  type ReserveCaptureBiomaskReconcileCommandV4 } from './biomaskReserveReconciliationV4';

export interface ReserveCaptureRecoveryV2 {
  version: 2; departedAt: string; dossierRevision: number; mode: PlayerInjuryModeV1; moveSpeedMultiplier: 1 | 0.97 | 0.94;
}
export interface ReserveCaptureExpeditionSessionV2 {
  version: 2; ownerCreatedAt: string; revision: number; config: ReserveCaptureExpeditionConfigV2; loadout: Loadout;
  recoveryV2: ReserveCaptureRecoveryV2; returnReportV2: HuntCaptureReturnV2 | null;
  biomaskV3?: ReserveCaptureBiomaskV3;
  biomaskReconciliationV4?: ReserveCaptureBiomaskReconciliationV4;
  status: 'active' | 'terminal' | 'settled'; outcome: 'captured' | 'failed' | 'abandoned' | null;
  snapshot: JsonObject | null; retryCheckpoint: null; elapsed: number;
  pendingDelivery: HuntCaptureDeliveryV2 | null;
  lastCommand: { type: 'start' | 'checkpoint' | 'finish' | 'settle' | 'reconcile-biomask-v4'; expectedRevision: number; commandId: string; checksum?: string };
}
type CommandBase = { expectedRevision: number; commandId: string };
export type ReserveCaptureExpeditionCommandV2 = CommandBase & (
  | { type: 'start'; profileSource: HuntCaptureProfileSourceV2; profileDefinitionId: string }
  | { type: 'checkpoint'; snapshot: JsonObject; elapsed: number }
  | { type: 'finish'; outcome: 'captured' | 'failed' | 'abandoned'; delivery: HuntCaptureDeliveryV2 | null; returnReportV2: HuntCaptureReturnV2 | null;
      biomaskCampaignV2?: BiomaskSortieReportV2; biomaskRuntimeV1?: BiomaskLifecycleV1 | null }
  | { type: 'settle' }
  | ReserveCaptureBiomaskReconcileCommandV4
);
export type ReserveCaptureExpeditionResultV2 = { ok: false; message: string } | {
  ok: true; message: string; update: Partial<SaveGame>; session: ReserveCaptureExpeditionSessionV2; repeated?: boolean;
};
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const integer = (value: unknown, min = 0): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= 1_000_000_000;
const commandIdValid = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9:_.-]{2,119}$/.test(value);
const onlyKeys = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).every(key => keys.includes(key));
const SOURCE_MISSIONS: Readonly<Record<string, MissionId>> = Object.freeze({
  'oseris-iv': 'jungle-vey', 'nivalis-k': 'ice-cryostalker', 'cinder-12': 'volcano-bad-blood', 'naraka-delta': 'swamp-hydra',
  'serekh-9': 'desert-sandmaw', 'pelagos-m': 'ocean-leviathan', 'mycora-v': 'fungal-hivemind', 'acheron-sigma': 'ruins-ancient-guardian',
  earth: 'jungle-vey', 'badlands-prime-coast': 'desert-sandmaw',
  'homeworld-glass-desert': 'desert-sandmaw', 'homeworld-ash-marches': 'volcano-bad-blood', 'homeworld-pillar-jungle': 'jungle-vey',
  'homeworld-luminous-marshes': 'swamp-hydra', 'homeworld-storm-chain': 'jungle-vey', 'homeworld-leviathan-coast': 'ocean-leviathan',
  'homeworld-cold-crown': 'ice-cryostalker', 'homeworld-thermal-caves': 'volcano-bad-blood',
  'homeworld-first-city-ruins': 'ruins-ancient-guardian', 'homeworld-forbidden-reserve': 'jungle-vey',
  'isles-archipelago': 'jungle-vey', 'isles-verdant': 'fungal-hivemind', 'war-clans-frontier': 'ruins-ancient-guardian',
  'legacy-vharuun': 'jungle-vey', 'legacy-avar-kesh': 'volcano-bad-blood', 'legacy-khar-duun': 'desert-sandmaw',
  'legacy-iskhel': 'ice-cryostalker', 'legacy-reserve-approach': 'jungle-vey',
  'amengi-strata-coast': 'jungle-vey',
});
function modelMissionId(config: ReserveCaptureExpeditionConfigV2): MissionId | undefined {
  const profile = reserveCaptureDefinitionV2(config.profileSource, config.profileDefinitionId);
  return SOURCE_MISSIONS[config.sourceLocationId] && profile?.sourcePhysical.waterOnly ? 'ocean-leviathan' : SOURCE_MISSIONS[config.sourceLocationId];
}

/** A distinct authored approach uses the native hunt terrain and actor engine.
 * Its model mission's objectives, boss, trophy and rewards are never settled. */
export function reserveCaptureExpeditionSceneV2(raw: ReserveCaptureExpeditionConfigV2): { mission: MissionDefinition; level: HuntCustomLevelV1 } | null {
  const config = readHuntCaptureConfigV2(raw);
  if (!config) return null;
  const profile = reserveCaptureDefinitionV2(config.profileSource, config.profileDefinitionId)!;
  const missionId = modelMissionId(config);
  if (!missionId) return null;
  const model = MISSION_BY_ID[missionId];
  const mission: MissionDefinition = { ...model, title: 'Expédition de capture · ' + profile.name, subtitle: config.origin,
    planetName: config.origin, targetName: profile.name, prerequisiteMissionId: null,
    briefing: 'Une nouvelle rencontre répétable. Approche la cible, immobilise-la avec le filet, puis sécurise-la à portée avant de regagner le vaisseau. Une seule prise peut être transportée.',
    baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [], enemyWaves: [], honorRules: [],
    objectives: [{ id: `${model.id}-capture-extract-v2`, kind: 'extract', required: true, targetCount: 1,
      label: 'Embarquer avec la prise', description: 'Revenir physiquement au vaisseau avec cette même occurrence sécurisée.', honorBonus: 0 }],
    boss: { ...model.boss, name: profile.name },
  };
  const world = structuredClone(worldBlueprintFor(missionId));
  // This fresh approach returns to the actual landing area. The model's long
  // quest route and eastern boss extraction are not this expedition's goal.
  const approachEnd = world.spawn.x + 1_450;
  world.extraction = { x: world.spawn.x + 100, y: world.floorY };
  world.platforms = world.platforms.filter(item => item.x >= approachEnd || item.x + item.width <= world.spawn.x);
  world.covers = world.covers.filter(item => item.x >= approachEnd || item.x + item.width <= world.spawn.x);
  world.hazards = world.hazards.filter(item => item.x >= approachEnd || item.x + item.width <= world.spawn.x);
  world.pits = world.pits?.filter(item => item.x >= approachEnd || item.x + item.width <= world.spawn.x);
  const geometry = [...world.platforms, ...world.climbables, ...world.hazards, ...world.covers, ...world.surfaces, ...world.trapSockets, ...(world.pits ?? [])];
  const names = new Map(geometry.map(item => [item.id, `capture-v2-${config.sourceBatch}-${item.id}`]));
  world.routes = world.routes.flatMap(route => {
    const retained = route.waypointIds.filter(id => names.has(id));
    const physical = retained.length ? retained : geometry.filter(item => 'routeId' in item && item.routeId === route.id).map(item => item.id);
    return physical.length ? [{ ...route, waypointIds: physical.map(id => names.get(id)!) }] : [];
  });
  // A hosted encounter never inherits props/triggers from the campaign's
  // original geometry IDs. References and actual bodies share the namespace.
  for (const item of geometry) item.id = names.get(item.id)!;
  const aquatic = profile.sourcePhysical.waterOnly === true || profile.sourcePhysical.swims === true;
  const level: HuntCustomLevelV1 = { id: `reserve-capture-expedition-v2-${config.sourceBatch}`, world,
    ...(aquatic ? { terrain: { waters: [{ id: 'capture-native-water-v2', x: world.spawn.x + 440, width: 820, depth: 110, movementMultiplier: 0.62 }] } } : {}) };
  return { mission, level };
}

/** Native health/damage/motion are transferred explicitly. V7/V8 inherit their
 * ordinary host wave's base statistics and the same catalogue scaling. */
export function reserveCaptureActorStatsV2(config: ReserveCaptureExpeditionConfigV2) {
  const profile = reserveCaptureDefinitionV2(config.profileSource, config.profileDefinitionId)!;
  const model = MISSION_BY_ID[modelMissionId(config)!].enemyWaves[0];
  const p = profile.sourcePhysical, animal = profile.bodyKind === 'animal' || profile.bodyKind === 'flora';
  return {
    width: p.width ?? (p.radius !== undefined ? p.radius * 2 : animal ? 104 : profile.bodyKind === 'yautja' ? 74 : 66),
    height: p.height ?? (p.radius !== undefined ? p.radius * 2 : animal ? 84 : profile.bodyKind === 'yautja' ? 112 : 94),
    maxHealth: p.maxHealth ?? (model?.health ?? 100) * (p.healthScale ?? 1),
    damage: p.damage ?? (model?.damage ?? 8) * (p.damageScale ?? 1),
    moveSpeed: p.mobility === 'stationary' ? 0 : p.speed !== undefined
      ? p.speed * (p.speedUnit === 'metres-per-second' ? p.projectionUnitsPerMetre ?? 60 : 1)
      : (model?.moveSpeed ?? 80) * (p.speedScale ?? 1),
  };
}

function readLoadout(raw: unknown): Loadout | null {
  if (!record(raw) || !onlyKeys(raw, ['armorId', 'weaponIds', 'gearIds']) || typeof raw.armorId !== 'string' || !Object.hasOwn(ARMOR_BY_ID, raw.armorId) ||
      !Array.isArray(raw.weaponIds) || raw.weaponIds.length !== 2 || !raw.weaponIds.every(id => typeof id === 'string' && Object.hasOwn(WEAPON_BY_ID, id)) ||
      !Array.isArray(raw.gearIds) || raw.gearIds.length !== 2 || !raw.gearIds.includes('netgun') ||
      !raw.gearIds.every(id => typeof id === 'string' && Object.hasOwn(GEAR_BY_ID, id) && !isFieldSupplyIdV3(id)) || raw.gearIds[0] === raw.gearIds[1]) return null;
  return { armorId: raw.armorId as Loadout['armorId'], weaponIds: [...raw.weaponIds] as Loadout['weaponIds'], gearIds: [...raw.gearIds] as Loadout['gearIds'] };
}
export function reserveCaptureExpeditionLoadoutV2(save: Pick<SaveGame, 'loadout' | 'inventory'>): Loadout | null {
  if (!save.inventory.unlockedGearIds.includes('netgun') || !save.inventory.unlockedArmorIds.includes(save.loadout.armorId) ||
      !save.loadout.weaponIds.every(id => save.inventory.unlockedWeaponIds.includes(id))) return null;
  const companion = [...save.loadout.gearIds, ...save.inventory.unlockedGearIds]
    .find(id => id !== 'netgun' && !isFieldSupplyIdV3(id) && save.inventory.unlockedGearIds.includes(id));
  if (!companion) return null;
  const gearIds: Loadout['gearIds'] = save.loadout.gearIds[0] === 'netgun' ? ['netgun', companion] : [companion, 'netgun'];
  return readLoadout({ ...save.loadout, gearIds });
}

/** One physical hunter has one scene owner. Used before departure and before
 * importing an in-progress session; this reads facts, not fabricated access. */
export function reserveCaptureSceneConflictV2(raw: unknown): string | null {
  if (!record(raw)) return 'La campagne est illisible.';
  const keys = ['reserveHuntV1', 'gameReserveV66', 'reserveSurvey', 'endgameV213', 'planetArrival', 'planetArrivalRun',
    'wolfCastle', 'clanShipDocking', 'spaceRoutesV159', 'spaceBoardingResumeV4', 'buriedCradle', 'mobilityV1', 'firstInterstellarV173',
    'lifePathsV1', 'apprenticeMentorshipV2', 'badBloodPredationV2', 'amengiCampaignV1'] as const;
  if (keys.some(key => raw[key] != null && !record(raw[key]))) return 'Un propriétaire de scène est illisible.';
  const reserve = raw.reserveHuntV1 as Record<string, unknown> | null | undefined;
  const legacy = raw.gameReserveV66 as Record<string, unknown> | null | undefined;
  const survey = raw.reserveSurvey as Record<string, unknown> | null | undefined;
  const endgame = raw.endgameV213 as Record<string, unknown> | null | undefined;
  const arrival = raw.planetArrival as Record<string, unknown> | null | undefined;
  const castle = raw.wolfCastle as Record<string, unknown> | null | undefined;
  const docking = raw.clanShipDocking as Record<string, unknown> | null | undefined;
  const routes = raw.spaceRoutesV159 as Record<string, unknown> | null | undefined;
  const cradle = raw.buriedCradle as Record<string, unknown> | null | undefined;
  const mobility = raw.mobilityV1 as Record<string, unknown> | null | undefined;
  const amengi = raw.amengiCampaignV1 as Record<string, unknown> | null | undefined;
  const life = raw.lifePathsV1 as Record<string, unknown> | null | undefined;
  if (life?.retirement) return 'La chronique de ce chasseur est close ; aucune nouvelle capture ne peut commencer.';
  if (activeLifeActivityV2(raw as unknown as SaveGame)) return 'Termine l’activité de vie, de mentorat ou de prédation avant la capture.';
  if (amengi?.activeRun) return 'Termine la sortie Amengi engagée avant la capture.';
  if (reserve?.active || legacy?.status === 'active' || survey?.phase === 'field')
    return 'Rapporte et clôture la sortie Réserve ou la prospection déjà engagée.';
  if (endgame?.capture || endgame?.intrusion || endgame?.arena) return 'Termine la rencontre Endgame avant une nouvelle expédition.';
  if (cradle?.status === 'active' || cradle?.status === 'suspended')
    return 'Rejoins une balise de repli du Berceau pour rentrer au vaisseau avant la capture.';
  if (mobility?.active) return 'Remise au hangar ou retour de sécurité requis avant la capture.';
  if (typeof raw.createdAt === 'string' && firstInterstellarInFlightV173(raw.firstInterstellarV173, raw.createdAt))
    return 'Termine le premier trajet interstellaire et son retour à bord avant la capture.';
  if (arrival && arrival.status !== 'complete' || raw.planetArrivalRun || castle && castle.status !== 'departed' ||
      docking && docking.status !== 'free-flight' || routes?.trip || raw.spaceBoardingResumeV4)
    return 'Termine le trajet, l’insertion, l’abordage ou le désamarrage avant de préparer la capture.';
  return null;
}

export function reserveCaptureExpeditionAccessIssueV2(save: SaveGame): string | null {
  if (!reserveHuntMedicalViewV1(save).available) return 'Le dossier médical doit être lisible avant le départ.';
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.acquiredRankIdV166 ?? save.profile.rankId;
  if (!['elite', 'elder', 'ancient'].includes(rank ?? '')) return 'La capture destinée aux mondes Réserve attend la reconnaissance Élite.';
  if (!save.clanLeaderV212?.leads || !save.clanLeaderV212.reserveCeded) return 'La Réserve doit avoir été reçue par le Clan Leader.';
  const receipt = shipReceiptV161(save).receipt;
  if (!receipt) return 'Un vaisseau personnel réellement acquis et disponible est requis.';
  if (save.prologue) {
    const access = evaluateChronicleAccess(save.prologue.chronicle, 'reserve-hunt', { personalShipAvailable: true });
    if (!access.allowed) return access.missing.map(item => item.label).join(' · ');
  }
  return reserveCaptureSceneConflictV2(save);
}

/** Every physical device belongs to one paid arsenal event. Only the native
 * recovery ledger can refund a non-net device; its paid serial is never reused. */
function captureArsenalAccountingV2(point: JsonObject): { spent: number[]; recoveries: JsonObject[] } | null {
  if (!record(point.arsenal) || !Array.isArray(point.arsenal.slots) || point.arsenal.slots.length !== 2 ||
      !integer(point.arsenal.sequence) || !Array.isArray(point.traps) || !Array.isArray(point.projectiles)) return null;
  const arsenal = point.arsenal, slots = arsenal.slots as JsonObject[], recoveries = (arsenal.recoveredDevicesV276 ?? []) as JsonObject[];
  if (!Array.isArray(recoveries)) return null;
  const refunds = [0, 0], paid = new Map<number, string>();
  const paidId = (id: unknown, gearId: string): id is string => {
    if (typeof id !== 'string') return false;
    const serialText = id.slice(gearId.length + 1), serial = Number(serialText);
    if (!/^(0|[1-9][0-9]{0,8})$/.test(serialText) || id !== `${gearId}:${serialText}` || serial >= (arsenal.sequence as number) ||
        paid.has(serial) || !slots.some(slot => slot.gearId === gearId)) return false;
    paid.set(serial, id); return true;
  };
  for (const row of recoveries) {
    if (!record(row) || !record(row.device) || ![0, 1].includes(row.slotIndex as number)) return null;
    const slot = slots[row.slotIndex as number], id = row.device.id, gearId = slot.gearId;
    if (typeof gearId !== 'string' || !['audio-decoy', 'snare', 'motion-sensor'].includes(gearId) || !paidId(id, gearId)) return null;
    refunds[row.slotIndex as number]++;
  }
  const devices = [
    ...point.traps.map(trap => record(trap) ? { id: trap.id, kind: trap.kind } : null),
    ...(Array.isArray(point.motionSensorsV275) ? point.motionSensorsV275.map(sensor => record(sensor) ? { id: sensor.id, kind: 'motion-sensor' } : null) : []),
    ...point.projectiles.flatMap(projectile => record(projectile) && record(projectile.netCaptureV275)
      ? [{ id: projectile.netCaptureV275.captureEffectIdV2, kind: 'netgun' }] : []),
  ];
  for (const device of devices) {
    if (!device || typeof device.kind !== 'string' || !paidId(device.id, device.kind)) return null;
  }
  if (record(point.reserveCaptureV2) && record(point.reserveCaptureV2.net)) {
    if (!paidId(point.reserveCaptureV2.net.trapId, 'netgun')) return null;
  }
  const spent = slots.map((slot, index) => {
    if (!integer(slot.charges) || !integer(slot.maxCharges, 1) || slot.charges > slot.maxCharges) return NaN;
    return slot.maxCharges - slot.charges + refunds[index];
  });
  if (spent.some(value => !Number.isSafeInteger(value)) || spent[0] + spent[1] !== arsenal.sequence) return null;
  for (let index = 0; index < slots.length; index++) {
    const gearId = slots[index].gearId as string;
    if ([...paid.values()].filter(id => id.startsWith(`${gearId}:`)).length > spent[index]) return null;
  }
  return { spent, recoveries };
}

/** Source-specific checks supplement HuntCanvas's full native checkpoint
 * decoder. An imported body must belong to this factory and this occurrence. */
export function reserveCaptureCheckpointValidV2(raw: unknown, config: ReserveCaptureExpeditionConfigV2): raw is JsonObject {
  if (!record(raw) || raw.version !== 1 || !record(raw.checkpoint) || typeof raw.checksum !== 'string' ||
      !isBoundedJsonValue(raw) || activeHuntSnapshotChecksum(JSON.stringify(raw.checkpoint)) !== raw.checksum) return false;
  const point = raw.checkpoint, runtime = normalizeHuntCaptureRuntimeV2(point.reserveCaptureV2, config), scene = reserveCaptureExpeditionSceneV2(config);
  if (!scene || !decodeHuntCaptureNativeCheckpointV2(raw as JsonObject, scene.level)) return false;
  if (!captureArsenalAccountingV2(point)) return false;
  if (!runtime || !scene || !same(point.customLevelV1, huntCustomLevelBindingV1(scene.level)) || !record(point.huntRites) ||
      point.huntRites.runId !== `${scene.mission.id}:${config.sourceBatch}` || !record(point.bossMechanics) || point.bossMechanics.missionId !== scene.mission.id ||
      !record(point.boss) || point.boss.active !== false || !Array.isArray(point.enemies) || point.enemies.length !== 1 ||
      !record(point.player) || typeof point.player.health !== 'number' || point.player.health <= 0 ||
      typeof point.elapsed !== 'number' || !Number.isFinite(point.elapsed) || point.elapsed < 0 ||
      !['target', 'extraction'].includes(String(point.phase)) || point.trophyCarried !== false || point.trophyClaim !== null) return false;
  const actor = point.enemies[0];
  if (!record(actor) || actor.id !== config.actorId || actor.archetype !== config.profileDefinitionId || actor.boss !== false ||
      typeof actor.health !== 'number' || typeof actor.maxHealth !== 'number' || !Number.isFinite(actor.health) ||
      !Number.isFinite(actor.maxHealth) || actor.health < 0 || actor.health > actor.maxHealth || actor.maxHealth <= 0 || actor.alive !== (actor.health > 0)) return false;
  if (Object.entries(reserveCaptureActorStatsV2(config)).some(([key, value]) => actor[key] !== value)) return false;
  const profile = reserveCaptureDefinitionV2(config.profileSource, config.profileDefinitionId)!;
  if (profile.sourcePhysical.runtimeKind && actor.kind !== profile.sourcePhysical.runtimeKind) return false;
  if (profile.sourcePhysical.waterOnly) {
    const water = scene.level.terrain?.waters?.[0];
    if (!water || runtime.net && (runtime.net.x < water.x || runtime.net.x > water.x + water.width ||
        runtime.net.y < scene.level.world.floorY - 40 || runtime.net.y > scene.level.world.floorY + (water.depth ?? 44))) return false;
    if (!runtime.secure && (typeof actor.x !== 'number' || typeof actor.y !== 'number' || actor.x < water.x ||
        actor.x + (actor.width as number) > water.x + water.width || actor.y + (actor.height as number) < scene.level.world.floorY - 40)) return false;
  }
  const tick = huntCaptureTickV2(point.elapsed);
  if (runtime.net && (runtime.net.tick > tick || runtime.net.targetMaxHealth !== actor.maxHealth) || runtime.hostility && runtime.hostility.tick > tick) return false;
  if (runtime.net) {
    const arsenal = point.arsenal as JsonObject, netSlot = (arsenal.slots as JsonObject[]).find(slot => slot.gearId === 'netgun');
    const event = /^netgun:(0|[1-9][0-9]*)$/.exec(runtime.net.trapId);
    if (!netSlot || !event || Number(event[1]) >= (arsenal.sequence as number) || (netSlot.charges as number) >= (netSlot.maxCharges as number) ||
        typeof actor.restrainedUntil !== 'number' || huntCaptureTickV2(actor.restrainedUntil) < runtime.net.expiresTick ||
        (actor.health as number) > runtime.net.targetHealth) return false;
  }
  if (runtime.secure && (runtime.secure.tick > tick || actor.active !== false || actor.health !== runtime.secure.targetHealth ||
      point.phase !== 'extraction' || point.retreatRequestedV1 !== true)) return false;
  return true;
}

function readRecovery(raw: unknown): ReserveCaptureRecoveryV2 | null {
  if (!record(raw) || !onlyKeys(raw, ['version', 'departedAt', 'dossierRevision', 'mode', 'moveSpeedMultiplier']) || raw.version !== 2 ||
      typeof raw.departedAt !== 'string' || !Number.isFinite(Date.parse(raw.departedAt)) || !integer(raw.dossierRevision) ||
      !['assisted', 'standard', 'severe'].includes(String(raw.mode)) || ![1, 0.97, 0.94].includes(raw.moveSpeedMultiplier as number) ||
      raw.mode === 'assisted' && raw.moveSpeedMultiplier !== 1) return null;
  return { version: 2, departedAt: raw.departedAt, dossierRevision: raw.dossierRevision, mode: raw.mode as PlayerInjuryModeV1,
    moveSpeedMultiplier: raw.moveSpeedMultiplier as ReserveCaptureRecoveryV2['moveSpeedMultiplier'] };
}
function medicalDepartureMatches(save: SaveGame, recovery: ReserveCaptureRecoveryV2): boolean {
  const medical = reserveHuntMedicalViewV1(save);
  return medical.available && medical.dossierRevision === recovery.dossierRevision && medical.mode === recovery.mode &&
    medical.moveSpeedMultiplier === recovery.moveSpeedMultiplier;
}
function returnReportMatches(report: HuntCaptureReturnV2, config: ReserveCaptureExpeditionConfigV2, loadout: Loadout,
  snapshot: JsonObject | null, elapsed: number, outcome: ReserveCaptureExpeditionSessionV2['outcome'], delivery: HuntCaptureDeliveryV2 | null): boolean {
  if (report.sourceRunId !== config.sourceRunId || report.tick < huntCaptureTickV2(elapsed) || report.tick - huntCaptureTickV2(elapsed) > HUNT_CAPTURE_TICKS_V2 * 60 ||
      report.outcome !== (outcome === 'failed' ? 'failed' : 'abandoned') || report.gearSlots.some((slot, index) => slot.gearId !== loadout.gearIds[index]) ||
      delivery && (!report.physicallyExtracted || report.tick !== delivery.extractionTick || report.health !== delivery.witness.board.hunterHealth)) return false;
  if (!snapshot) return !delivery && report.tick === 0;
  const point = snapshot.checkpoint as JsonObject, player = point.player as JsonObject, arsenal = point.arsenal as JsonObject;
  if (!record(player) || !record(arsenal) || !Array.isArray(arsenal.slots) || arsenal.slots.length !== 2 ||
      report.maxHealth !== player.maxHealth || report.maxEnergy !== player.maxEnergy || report.medicomps > (player.medicomps as number) ||
      point.secondWindUsed === true && !report.secondWindUsed) return false;
  for (let index = 0; index < 2; index++) {
    const before = arsenal.slots[index], slot = report.gearSlots[index];
    if (!record(before) || before.gearId !== slot.gearId || before.maxCharges !== slot.maxCharges || typeof before.charges !== 'number' || slot.charges > before.charges) return false;
  }
  const beforeWear = huntCaptureHeavyPiecesV2(Array.isArray(point.heavyWearHitsV146) ? point.heavyWearHitsV146 as HuntCaptureReturnV2['heavyPieces'] : []);
  return beforeWear.every((id, index) => report.heavyPieces[index] === id);
}

/** Shared by live finish and raw imports. The persisted native departure must
 * carry the same restrained body, and its remaining ship animation must reach
 * completion at the recorded extraction tick. A terminal label alone is empty. */
export function reserveCapturePhysicalReturnValidV2(snapshot: unknown, elapsed: number,
  config: ReserveCaptureExpeditionConfigV2, delivery: HuntCaptureDeliveryV2): boolean {
  if (!reserveCaptureCheckpointValidV2(snapshot, config) || !record(snapshot.checkpoint)) return false;
  const point = snapshot.checkpoint, runtime = normalizeHuntCaptureRuntimeV2(point.reserveCaptureV2, config);
  const scene = reserveCaptureExpeditionSceneV2(config), rawShip = point.dropShip;
  if (!runtime?.secure || !scene || !same({ ...runtime, board: delivery.witness.board }, delivery.witness) ||
      !same(delivery.witness.config, config) || point.phase !== 'extraction' || point.elapsed !== elapsed ||
      !record(rawShip) || !onlyKeys(rawShip, ['phase', 'phaseElapsedSeconds', 'totalElapsedSeconds']) || rawShip.phase !== 'departure' ||
      typeof rawShip.phaseElapsedSeconds !== 'number' || !Number.isFinite(rawShip.phaseElapsedSeconds) || rawShip.phaseElapsedSeconds < 0 ||
      rawShip.phaseElapsedSeconds >= DROP_SHIP_TIMING.departureSeconds || typeof rawShip.totalElapsedSeconds !== 'number' ||
      !Number.isFinite(rawShip.totalElapsedSeconds) || rawShip.totalElapsedSeconds < DROP_SHIP_TIMING.approachSeconds + DROP_SHIP_TIMING.boardingSeconds ||
      rawShip.totalElapsedSeconds > elapsed + 1 / HUNT_CAPTURE_TICKS_V2 ||
      delivery.witness.board.extractionX !== scene.level.world.extraction.x || delivery.witness.board.extractionY !== scene.level.world.extraction.y) return false;
  const advance = (delivery.extractionTick - huntCaptureTickV2(elapsed)) / HUNT_CAPTURE_TICKS_V2;
  return advance >= 0 && advance <= DROP_SHIP_TIMING.departureSeconds + 2 / HUNT_CAPTURE_TICKS_V2 &&
    stepDropShip(rawShip as unknown as DropShipState, { deltaSeconds: advance + 1 / HUNT_CAPTURE_TICKS_V2,
      playerAtBeacon: false, requestBoarding: false }).completed;
}
export function normalizeReserveCaptureExpeditionV2(raw: unknown, owner: string): ReserveCaptureExpeditionSessionV2 | null {
  if (!record(raw) || !onlyKeys(raw, ['version', 'ownerCreatedAt', 'revision', 'config', 'loadout', 'recoveryV2', 'returnReportV2', 'status', 'outcome', 'snapshot', 'retryCheckpoint',
    'elapsed', 'pendingDelivery', 'lastCommand', 'biomaskV3', 'biomaskReconciliationV4']) || raw.version !== 2 || raw.ownerCreatedAt !== owner || !integer(raw.revision, 1) ||
      !['active', 'terminal', 'settled'].includes(String(raw.status)) || !record(raw.lastCommand) ||
      !onlyKeys(raw.lastCommand, raw.lastCommand.type === 'checkpoint' ? ['type', 'expectedRevision', 'commandId', 'checksum'] : ['type', 'expectedRevision', 'commandId']) || raw.lastCommand.expectedRevision !== raw.revision - 1 ||
      !commandIdValid(raw.lastCommand.commandId) || !['start', 'checkpoint', 'finish', 'settle', 'reconcile-biomask-v4'].includes(String(raw.lastCommand.type)) ||
      raw.retryCheckpoint !== null || typeof raw.elapsed !== 'number' || !Number.isFinite(raw.elapsed) || raw.elapsed < 0) return null;
  const config = readHuntCaptureConfigV2(raw.config), loadout = readLoadout(raw.loadout), recovery = readRecovery(raw.recoveryV2);
  const returnReport = raw.returnReportV2 === null ? null : readHuntCaptureReturnV2(raw.returnReportV2);
  if (!config || config.ownerCreatedAt !== owner || !loadout || !recovery || !reserveCaptureExpeditionSceneV2(config) || raw.returnReportV2 !== null && !returnReport) return null;
  if (raw.snapshot !== null && !reserveCaptureCheckpointValidV2(raw.snapshot, config)) return null;
  if (record(raw.snapshot) && record(raw.snapshot.checkpoint) && record(raw.snapshot.checkpoint.arsenal) &&
      (raw.snapshot.checkpoint.arsenal.slots as JsonObject[]).some((slot, index) => slot.gearId !== loadout.gearIds[index])) return null;
  const delivery = raw.pendingDelivery === null ? null : readHuntCaptureDeliveryV2(raw.pendingDelivery);
  if (raw.pendingDelivery !== null && (!delivery || !same(delivery.witness.config, config))) return null;
  if (raw.status === 'active' && (raw.outcome !== null || delivery || returnReport || !['start', 'checkpoint', 'reconcile-biomask-v4'].includes(String(raw.lastCommand.type)))) return null;
  if (raw.status === 'terminal' && (raw.lastCommand.type !== 'finish' || !['captured', 'failed', 'abandoned'].includes(String(raw.outcome)) ||
      (raw.outcome === 'captured') !== !!delivery)) return null;
  if (raw.status === 'terminal' && delivery && !reserveCapturePhysicalReturnValidV2(raw.snapshot, raw.elapsed, config, delivery)) return null;
  if (raw.status === 'terminal' && (!returnReport || !returnReportMatches(returnReport, config, loadout, raw.snapshot as JsonObject | null,
    raw.elapsed, raw.outcome as ReserveCaptureExpeditionSessionV2['outcome'], delivery))) return null;
  if (raw.status === 'settled' && (raw.lastCommand.type !== 'settle' || raw.snapshot !== null || delivery || !['captured', 'failed', 'abandoned'].includes(String(raw.outcome)))) return null;
  if (raw.status === 'settled' && (!returnReport || returnReport.sourceRunId !== config.sourceRunId ||
      returnReport.outcome !== (raw.outcome === 'failed' ? 'failed' : 'abandoned') || raw.outcome === 'captured' && !returnReport.physicallyExtracted)) return null;
  if (raw.lastCommand.type === 'checkpoint' && (!record(raw.snapshot) || raw.lastCommand.checksum !== raw.snapshot.checksum)) return null;
  if (raw.lastCommand.type !== 'checkpoint' && raw.lastCommand.checksum !== undefined) return null;
  if (raw.lastCommand.type === 'start' && (raw.snapshot !== null || raw.elapsed !== 0)) return null;
  if (record(raw.snapshot) && record(raw.snapshot.checkpoint) && raw.elapsed !== raw.snapshot.checkpoint.elapsed) return null;
  const biomaskV3 = raw.biomaskV3 === undefined ? undefined : normalizeReserveCaptureBiomaskV3(raw.biomaskV3, owner,
    config.sourceRunId, modelMissionId(config)!, raw.status as ReserveCaptureExpeditionSessionV2['status'], raw.snapshot as JsonObject | null);
  if (biomaskV3 === null) return null;
  if (biomaskV3?.terminal && biomaskV3.terminal.outcome !== (raw.outcome === 'failed' ? 'failed' : returnReport?.physicallyExtracted ? 'extracted' : 'abandoned')) return null;
  const reconciliation = raw.biomaskReconciliationV4 === undefined ? undefined : biomaskV3?.flight
    ? normalizeReserveCaptureBiomaskReconciliationV4(raw.biomaskReconciliationV4, { ownerCreatedAt: owner,
      revision: raw.revision, config, flight: biomaskV3.flight }) : null;
  if (reconciliation === null || raw.lastCommand.type === 'reconcile-biomask-v4' && (!reconciliation ||
      reconciliation.appliedRevision !== raw.revision || raw.lastCommand.commandId !== reconciliation.command.commandId) ||
      reconciliation && raw.lastCommand.type !== 'reconcile-biomask-v4' && raw.revision <= reconciliation.appliedRevision) return null;
  return { version: 2, ownerCreatedAt: owner, revision: raw.revision, config, loadout, recoveryV2: recovery, returnReportV2: returnReport,
    ...(biomaskV3 === undefined ? {} : { biomaskV3 }),
    ...(reconciliation === undefined ? {} : { biomaskReconciliationV4: reconciliation }),
    status: raw.status as ReserveCaptureExpeditionSessionV2['status'], outcome: raw.outcome as ReserveCaptureExpeditionSessionV2['outcome'],
    snapshot: raw.snapshot as JsonObject | null, retryCheckpoint: null, elapsed: raw.elapsed, pendingDelivery: delivery,
    lastCommand: { type: raw.lastCommand.type as ReserveCaptureExpeditionSessionV2['lastCommand']['type'],
      expectedRevision: raw.lastCommand.expectedRevision as number, commandId: raw.lastCommand.commandId,
      ...(raw.lastCommand.type === 'checkpoint' ? { checksum: raw.lastCommand.checksum as string } : {}) } };
}

export function reserveCaptureExpeditionReadoutV2(save: SaveGame) {
  const session = save.reserveCaptureExpeditionV2, capacity = reserveCapturePendingCapacityV2(save);
  const reason = reserveCaptureExpeditionAccessIssueV2(save) ?? (!reserveCaptureExpeditionLoadoutV2(save) ? 'Possède le lance-filet avant de préparer une capture.'
    : capacity < 1 ? 'Les prises en attente doivent être admises avant une nouvelle sortie.' : null);
  return { session: session ?? null, pendingCapacity: capacity, issue: reason, medical: reserveHuntMedicalViewV1(save),
    profiles: RESERVE_CAPTURE_PROFILES_V2.map(profile => {
      const config = createHuntCaptureConfigV2(save.createdAt, (save.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1, profile.source, profile.definitionId);
      const hasScene = !!config && !!SOURCE_MISSIONS[config.sourceLocationId];
      return { ...profile, available: !reason && hasScene,
        reason: reason ?? (!config ? profile.eligibilityReason : !hasScene ? 'Cette approche physique n’est pas encore définie.' :
          profile.eligibility === 'requires-combat-proof' ? 'L’individu doit manifester une hostilité réelle avant sa capture.' : '') };
    }) };
}
export function createReserveCaptureExpeditionV2(save: SaveGame, profileSource: HuntCaptureProfileSourceV2,
  profileDefinitionId: string, commandId = `capture-start:${(save.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1}`): ReserveCaptureExpeditionResultV2 {
  return runReserveCaptureExpeditionCommandV2(save, { type: 'start', profileSource, profileDefinitionId,
    expectedRevision: save.reserveCaptureExpeditionV2?.revision ?? 0, commandId });
}
export function reserveCaptureCheckpointCommandV2(session: ReserveCaptureExpeditionSessionV2, payload: { snapshot: JsonObject; elapsed: number }): ReserveCaptureExpeditionCommandV2 {
  return { type: 'checkpoint', expectedRevision: session.revision,
    commandId: `capture-point:${session.config.sourceBatch}:${session.revision}:${String(payload.snapshot.checksum)}`, snapshot: payload.snapshot, elapsed: payload.elapsed };
}
export function reserveCaptureFinishCommandV2(session: ReserveCaptureExpeditionSessionV2, result: HuntCaptureResultV2): ReserveCaptureExpeditionCommandV2 {
  const delivery = result.reserveCaptureDeliveryV2 ?? null;
  return { type: 'finish', expectedRevision: session.revision, commandId: `capture-finish:${session.config.sourceBatch}:${session.revision}`,
    outcome: delivery ? 'captured' : result.outcome === 'failed' ? 'failed' : 'abandoned', delivery,
    returnReportV2: result.reserveCaptureReturnV2 ?? null,
    ...(result.biomaskCampaignV2 === undefined ? {} : { biomaskCampaignV2: result.biomaskCampaignV2 }),
    ...(result.biomaskRuntimeV1 === undefined ? {} : { biomaskRuntimeV1: result.biomaskRuntimeV1 }) };
}
export function runReserveCaptureExpeditionCommandV2(save: SaveGame, command: ReserveCaptureExpeditionCommandV2): ReserveCaptureExpeditionResultV2 {
  const no = (message: string): ReserveCaptureExpeditionResultV2 => ({ ok: false, message });
  const keys = { start: ['profileSource', 'profileDefinitionId'], checkpoint: ['snapshot', 'elapsed'],
    finish: ['outcome', 'delivery', 'returnReportV2', 'biomaskCampaignV2', 'biomaskRuntimeV1'], settle: [],
    'reconcile-biomask-v4': ['ownerCreatedAt', 'runId', 'expectedLedgerRevision', 'expectedSnapshotChecksum', 'maskId', 'expectedCondition'] };
  if (!record(command) || !Object.hasOwn(keys, command.type) ||
      !onlyKeys(command, ['type', 'expectedRevision', 'commandId', ...keys[command.type]])) return no('Cette commande de capture est inconnue.');
  const old = save.reserveCaptureExpeditionV2 == null ? null : normalizeReserveCaptureExpeditionV2(save.reserveCaptureExpeditionV2, save.createdAt);
  if (old && command.type === 'reconcile-biomask-v4' && repeatedReserveCaptureBiomaskReconciliationV4(old, command))
    return { ok: true, repeated: true, message: 'Cette reprise a déjà été confirmée.', update: {}, session: old };
  if (save.reserveCaptureExpeditionV2 != null && !old || !commandIdValid(command.commandId) || !integer(command.expectedRevision) ||
      command.expectedRevision !== (old?.revision ?? 0) || command.expectedRevision >= 1_000_000_000) return no('Cette commande ne correspond plus à l’expédition en cours.');
  const lastCommand = { type: command.type, expectedRevision: command.expectedRevision, commandId: command.commandId };
  let session: ReserveCaptureExpeditionSessionV2, update: Partial<SaveGame> = {};
  if (command.type === 'start') {
    const config = createHuntCaptureConfigV2(save.createdAt, (save.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1, command.profileSource, command.profileDefinitionId);
    const profile = reserveCaptureDefinitionV2(command.profileSource, command.profileDefinitionId);
    if (!config && profile?.eligibility === 'excluded') return no(profile.eligibilityReason);
    const loadout = reserveCaptureExpeditionLoadoutV2(save);
    if (old && old.status !== 'settled' || reserveCaptureExpeditionAccessIssueV2(save) ||
        !config || !loadout || !reserveCaptureExpeditionSceneV2(config) || reserveCapturePendingCapacityV2(save) < 1)
      return no('Cette sortie nécessite une source admissible, le lance-filet et une place pour son retour.');
    const medical = reserveHuntMedicalViewV1(save);
    const recoveryV2: ReserveCaptureRecoveryV2 = { version: 2, departedAt: save.updatedAt, dossierRevision: medical.dossierRevision,
      mode: medical.mode, moveSpeedMultiplier: medical.moveSpeedMultiplier };
    const biomask = prepareReserveCaptureBiomaskV3(save, config.sourceRunId, modelMissionId(config)!);
    if (!biomask.ok || !biomask.contract || !biomask.state) return no(biomask.message);
    update.biomaskCampaignV2 = biomask.state;
    session = { version: 2, ownerCreatedAt: save.createdAt, revision: command.expectedRevision + 1, config, loadout, recoveryV2, returnReportV2: null,
      biomaskV3: biomask.contract, status: 'active', outcome: null, snapshot: null, retryCheckpoint: null, elapsed: 0, pendingDelivery: null, lastCommand };
  } else {
    if (!old || old.config.sourceBatch !== (save.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1) return no('Le lot de cette expédition est déjà clôturé.');
    if (command.type === 'reconcile-biomask-v4')
      return prepareReserveCaptureBiomaskReconciliationV4(save, reserveCaptureBiomaskAppearanceV3(save), command);
    if (command.type === 'checkpoint') {
      if (old.status !== 'active' || !reserveCaptureCheckpointValidV2(command.snapshot, old.config) ||
          command.elapsed !== (command.snapshot.checkpoint as JsonObject).elapsed || command.elapsed < old.elapsed) return no('Le point de reprise ne correspond pas à cette occurrence.');
      const before = old.snapshot?.checkpoint as JsonObject | undefined, after = command.snapshot.checkpoint as JsonObject;
      const previousRuntime = before && normalizeHuntCaptureRuntimeV2(before.reserveCaptureV2, old.config);
      const nextRuntime = normalizeHuntCaptureRuntimeV2(after.reserveCaptureV2, old.config)!;
      const currentArsenal = after.arsenal as JsonObject;
      const initialArsenal = createArsenalRuntime({ loadout: old.loadout, inventory: save.inventory, difficultyId: save.settings.difficultyId });
      if (currentArsenal.difficultyId !== initialArsenal.difficultyId || (currentArsenal.slots as JsonObject[]).some((slot, index) =>
        slot.gearId !== initialArsenal.slots[index].gearId || slot.upgradeLevel !== initialArsenal.slots[index].upgradeLevel ||
        slot.maxCharges !== initialArsenal.slots[index].maxCharges)) return no('Le paquetage de ce point de reprise diffère de celui du départ.');
      if (!before && (command.elapsed !== 0 || nextRuntime.net || nextRuntime.secure || nextRuntime.hostility || currentArsenal.sequence !== 0 ||
          (currentArsenal.slots as JsonObject[]).some(slot => slot.charges !== slot.maxCharges))) return no('Le premier point de reprise doit conserver le départ réel avant ses gestes.');
      if (before) {
        const oldMask = record(before.player) ? before.player.biomaskV1 : undefined;
        const nextMask = record(after.player) ? after.player.biomaskV1 : undefined;
        if (record(oldMask) && (!record(nextMask) || oldMask.maskId !== nextMask.maskId || Number(nextMask.condition) > Number(oldMask.condition)) ||
            oldMask === null && nextMask !== null) return no('Le point de reprise ne répare ni ne remplace le biomask déjà engagé.');
        const previousArsenal = before.arsenal as JsonObject;
        const previousAccounting = captureArsenalAccountingV2(before), currentAccounting = captureArsenalAccountingV2(after);
        if (!previousAccounting || !currentAccounting || currentAccounting.recoveries.length < previousAccounting.recoveries.length ||
            previousAccounting.recoveries.some((row, index) => !same(row, currentAccounting.recoveries[index])) ||
            currentAccounting.recoveries.slice(previousAccounting.recoveries.length).some(row => (row.recoveredAtSeconds as number) < old.elapsed) ||
            currentAccounting.spent.some((spent, index) => spent < previousAccounting.spent[index]))
          return no('Seule la récupération physique d’un dispositif intact peut rembourser sa charge déjà payée.');
        if ((currentArsenal.sequence as number) < (previousArsenal.sequence as number) ||
            ((after.enemies as JsonObject[])[0].health as number) > ((before.enemies as JsonObject[])[0].health as number) ||
            ((after.player as JsonObject).medicomps as number) > ((before.player as JsonObject).medicomps as number)) return no('Un point de reprise ne recharge pas les charges déjà dépensées.');
        if (previousRuntime?.hostility && !same(previousRuntime.hostility, nextRuntime.hostility) ||
            previousRuntime?.net && !nextRuntime.net || previousRuntime?.net && nextRuntime.net && !same(previousRuntime.net, nextRuntime.net) &&
              (nextRuntime.net.tick < huntCaptureTickV2(old.elapsed) || Number(nextRuntime.net.trapId.slice(7)) <= Number(previousRuntime.net.trapId.slice(7))) ||
            !previousRuntime?.net && nextRuntime.net && nextRuntime.net.tick < huntCaptureTickV2(old.elapsed) ||
            !previousRuntime?.secure && nextRuntime.secure && nextRuntime.secure.tick < huntCaptureTickV2(old.elapsed))
          return no('Le journal du filet et de la sécurisation ne peut pas reculer.');
      }
      if (previousRuntime?.secure && !same(previousRuntime, nextRuntime)) return no('Une prise sécurisée ne peut pas être effacée par un point de reprise.');
      const biomask = checkpointReserveCaptureBiomaskV3(save, old, command.snapshot);
      if (!biomask.ok) return no(biomask.message);
      if (biomask.state) update.biomaskCampaignV2 = biomask.state;
      session = { ...old, revision: old.revision + 1, snapshot: structuredClone(command.snapshot), elapsed: command.elapsed,
        lastCommand: { ...lastCommand, checksum: String(command.snapshot.checksum) } };
    } else if (command.type === 'finish') {
      if (old.status !== 'active' || !['captured', 'failed', 'abandoned'].includes(command.outcome)) return no('Cette sortie attend déjà son règlement.');
      const delivery = command.delivery === null ? null : readHuntCaptureDeliveryV2(command.delivery);
      const report = readHuntCaptureReturnV2(command.returnReportV2);
      if (command.delivery !== null && !delivery || (command.outcome === 'captured') !== !!delivery) return no('Le retour ne contient pas une capture vérifiable.');
      if (!report || !returnReportMatches(report, old.config, old.loadout, old.snapshot, old.elapsed, command.outcome, delivery) ||
          !medicalDepartureMatches(save, old.recoveryV2)) return no('Le corps, les charges et le dossier médical du retour ne correspondent pas au départ enregistré.');
      if (delivery && !reserveCapturePhysicalReturnValidV2(old.snapshot, old.elapsed, old.config, delivery))
        return no('La prise attend un embarquement physique confirmé depuis son dernier point de reprise.');
      if (report.heavyPieces.length) update.customizationV146 = applyHeavyWearV146(save.customizationV146 ?? emptyCustomizationV146(), report.heavyPieces);
      if (report.outcome === 'failed' && report.secondWindUsed) {
        const time = new Date(Date.parse(old.recoveryV2.departedAt) + Math.round(report.tick * 1000 / HUNT_CAPTURE_TICKS_V2));
        if (!Number.isFinite(time.getTime())) return no('Le temps de cette incapacité ne peut pas être enregistré.');
        const medical = recordPlayerSevereInjuryV1(save.prostheticsV1, save.createdAt, {
          id: `trauma:${old.config.sourceRunId}`, sessionId: old.config.sourceRunId, missionId: `capture:${old.config.sourceLocationId}`,
          slot: 'torso', source: 'severe-incapacitation', severity: 'serious', at: time.toISOString(),
        }, { confirmedSevere: true, protectedEncounter: false });
        if (!medical.ok) return no('Le dossier médical refuse cette incapacité : ' + medical.reason);
        if (medical.state) update.prostheticsV1 = medical.state;
      }
      const biomask = finishReserveCaptureBiomaskV3(save, old, modelMissionId(old.config)!, command.outcome,
        report.physicallyExtracted, command.biomaskCampaignV2, command.biomaskRuntimeV1);
      if (!biomask.ok) return no(biomask.message);
      if (biomask.state) update.biomaskCampaignV2 = biomask.state;
      session = { ...old, ...(biomask.contract ? { biomaskV3: biomask.contract } : {}), revision: old.revision + 1,
        status: 'terminal', outcome: command.outcome, pendingDelivery: delivery, returnReportV2: report, lastCommand };
    } else {
      if (old.status !== 'terminal') return no('Le retour doit être confirmé avant son admission.');
      const accepted = acceptReserveCaptureBatchV2(save, { kind: 'hunt', sourceBatch: old.config.sourceBatch, sourceRunId: old.config.sourceRunId,
        deliveries: old.pendingDelivery ? [old.pendingDelivery] : [],
        proof: { version: 2, sessionId: old.config.sourceRunId, sourceBatch: old.config.sourceBatch, terminalRevision: old.revision } });
      if (!accepted.ok) return no(accepted.message);
      update = accepted.update;
      session = { ...old, revision: old.revision + 1, status: 'settled', snapshot: null, pendingDelivery: null, lastCommand };
    }
  }
  const normalized = normalizeReserveCaptureExpeditionV2(session, save.createdAt);
  if (!normalized) return no('Cette transition d’expédition ne peut pas être conservée.');
  return { ok: true, message: session.status === 'settled' ? 'Retour consigné. La prise éventuelle attend son admission en stase.'
    : session.status === 'terminal' ? 'Retour confirmé ; le règlement peut être rejoué sans doubler la prise.' : 'Expédition conservée.',
    session: normalized, update: { ...update, reserveCaptureExpeditionV2: normalized } };
}

/** These inputs are frozen by the mounted native scene. The writer must keep
 * the same campaign body, cargo, departure and equipment while it owns them;
 * sound/accessibility/display preferences remain independently adjustable. */
export function reserveCaptureCampaignProjectionV2(save: SaveGame): Record<string, unknown> {
  const keys = ['profile', 'prologue', 'loadout', 'inventory', 'appearance', 'exploration', 'prostheticsV1', 'customizationV146',
    'clanLeaderV212', 'endgameV213', 'reserveHuntV1', 'reserveSurvey', 'gameReserveV66', 'reserveCaptureIntakeV2',
    'shipAcquisitionV89', 'shipPreparationV88', 'shipInsertionEnergy', 'clanShipDocking', 'clanShipOperations',
    'planetArrival', 'planetArrivalRun', 'wolfCastle', 'spaceRoutesV159', 'spaceBoardingResumeV4', 'buriedCradle', 'mobilityV1',
    'firstInterstellarV173', 'fieldSupplyV3', 'huntSupportV2', 'lifePathsV1', 'apprenticeMentorshipV2',
    'badBloodPredationV2', 'badBloodNativeV3', 'amengiCampaignV1', 'biomaskCampaignV2'] as const;
  const raw = save as unknown as Record<string, unknown>;
  return { ...Object.fromEntries(keys.map(key => [key, raw[key] ?? null])), difficultyId: save.settings.difficultyId,
    shipReceipt: shipReceiptV161(save).receipt ?? null };
}

/** The writer replays the exact source command. Checkpoints retain their
 * canonical payload once, in snapshot; lastCommand keeps only its checksum. */
export function reserveCaptureExpeditionSuccessorV2(previous: SaveGame, next: SaveGame): boolean {
  const a = previous.reserveCaptureExpeditionV2, b = next.reserveCaptureExpeditionV2;
  if (!a && !b) return true;
  if (previous.createdAt !== next.createdAt || !b) return false;
  const before = a && normalizeReserveCaptureExpeditionV2(a, previous.createdAt), after = normalizeReserveCaptureExpeditionV2(b, next.createdAt);
  if (a && !before || !after) return false;
  const ownsScene = before?.status === 'active' || before?.status === 'terminal' || after.status === 'active' || after.status === 'terminal';
  if (same(before, after)) return !ownsScene || same(reserveCaptureCampaignProjectionV2(previous), reserveCaptureCampaignProjectionV2(next));
  const last = after.lastCommand;
  let command: ReserveCaptureExpeditionCommandV2;
  if (last.type === 'start') command = { ...last, type: 'start', profileSource: after.config.profileSource, profileDefinitionId: after.config.profileDefinitionId };
  else if (last.type === 'reconcile-biomask-v4') {
    if (!after.biomaskReconciliationV4) return false;
    command = after.biomaskReconciliationV4.command;
  }
  else if (last.type === 'checkpoint') {
    if (!after.snapshot) return false;
    command = { type: 'checkpoint', expectedRevision: last.expectedRevision, commandId: last.commandId, snapshot: after.snapshot, elapsed: after.elapsed };
  } else if (last.type === 'finish') {
    if (!after.outcome) return false;
    command = { ...last, type: 'finish', outcome: after.outcome, delivery: after.pendingDelivery, returnReportV2: after.returnReportV2,
      ...(after.biomaskV3?.flight ? { biomaskCampaignV2: after.biomaskV3.terminal! } : {}),
      ...(after.biomaskV3?.terminal ? { biomaskRuntimeV1: after.biomaskV3.terminal.runtime } : {}) };
  } else command = { ...last, type: 'settle' };
  const replay = runReserveCaptureExpeditionCommandV2(previous, command);
  return replay.ok && same(replay.session, after) &&
    (!ownsScene || same(reserveCaptureCampaignProjectionV2({ ...previous, ...replay.update }), reserveCaptureCampaignProjectionV2(next))) &&
    (last.type !== 'settle' || same(replay.update.reserveCaptureIntakeV2, next.reserveCaptureIntakeV2)) &&
    (last.type !== 'finish' || same(replay.update.prostheticsV1 ?? previous.prostheticsV1, next.prostheticsV1) &&
      same(replay.update.customizationV146 ?? previous.customizationV146, next.customizationV146));
}

/** Import/restore boundary, before any normalization can discard the source. */
export function reserveCaptureExpeditionSaveValidV2(raw: unknown): boolean {
  if (!record(raw)) return false;
  const ledger = raw.reserveCaptureIntakeV2;
  const closed = record(ledger) && record(ledger.batches) ? ledger.batches.hunt : ledger == null ? 0 : null;
  if (!integer(closed)) return false;
  if (raw.reserveCaptureExpeditionV2 == null) return closed === 0;
  if (typeof raw.createdAt !== 'string') return false;
  const session = normalizeReserveCaptureExpeditionV2(raw.reserveCaptureExpeditionV2, raw.createdAt);
  if (!session) return false;
  if (session.status !== 'settled') {
    if (reserveCaptureSceneConflictV2(raw)) return false;
    // The mounted native scene requires this same owned hull receipt. V161
    // also reads campaign rank for its diagnostics; malformed raw input must
    // remain an import refusal rather than throwing before normalization.
    try { if (!shipReceiptV161(raw as unknown as SaveGame).receipt) return false; }
    catch { return false; }
  }
  if (session.status === 'active' && !medicalDepartureMatches(raw as unknown as SaveGame, session.recoveryV2)) return false;
  if (session.returnReportV2?.outcome === 'failed' && session.returnReportV2.secondWindUsed) {
    const medical = inspectPlayerProstheticsV1(raw.prostheticsV1, raw.createdAt);
    if (!medical.state?.traumas.some(event => event.sessionId === session.config.sourceRunId && event.source === 'severe-incapacitation' && event.slot === 'torso')) return false;
  }
  if (session.status !== 'settled') return session.config.sourceBatch === closed + 1;
  if (session.config.sourceBatch !== closed) return false;
  if (record(ledger) && record(ledger.lastCommand) && ledger.lastCommand.type === 'accept-batch') {
    const last = ledger.lastCommand, proof = last.proof;
    if (!record(proof) || proof.sessionId !== session.config.sourceRunId || proof.sourceBatch !== session.config.sourceBatch ||
        proof.terminalRevision !== session.revision - 1 || last.sourceRunId !== session.config.sourceRunId ||
        last.sourceBatch !== session.config.sourceBatch || last.acceptedCount !== (session.outcome === 'captured' ? 1 : 0)) return false;
    if (session.outcome === 'captured') {
      const lastReceipt = Array.isArray(ledger.pending) ? ledger.pending.find(item => record(item) && item.sourceBatch === session.config.sourceBatch) : null;
      if (!record(lastReceipt) || lastReceipt.sourceRunId !== session.config.sourceRunId || lastReceipt.actorId !== session.config.actorId ||
          lastReceipt.profileSource !== session.config.profileSource || lastReceipt.profileDefinitionId !== session.config.profileDefinitionId ||
          lastReceipt.extractionTick !== session.returnReportV2?.tick) return false;
    }
  }
  return true;
}
