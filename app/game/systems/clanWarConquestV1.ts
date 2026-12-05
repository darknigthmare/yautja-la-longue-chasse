/**
 * Clan war — battle campaigns ("campagnes de bataille") against one enemy clan.
 *
 * Design record: user request of 2026-12-05 (clan war conquest) + Bible
 * `docs/campagne/BIBLE_DE_CAMPAGNE.md` (rank ladder, antagonists, arc G-1..G-8,
 * G-7 « Le duel des chefs » in The Pit). Every gameplay number lives in
 * `app/game/data/clanWarConquestV1.json`; this module only applies rules.
 *
 * Rules (documented formulas):
 * - controlPercent(region) = round(100 × donePoints / totalPoints). A region
 *   whose points are all done is 100 % and its owner becomes the player
 *   ("player"); a captured region is locked (counter-pressure never reopens it).
 * - Defeat on a point: attempts + 1, then counter-pressure reopens
 *   `counterPressure.reopenPointsOnDefeat` done points of the same region when
 *   enabled and the region is not captured. Retreat reopens `retreat.reopenPoints`.
 * - Chief duel unlock: capturedNonCapital / nonCapitalRegions ≥ chiefDuel.unlockShare.
 * - Winning the chief duel captures the capital region and ends the campaign
 *   (status "victory"). Losing the duel only counts an attempt (G-7 may be retried).
 *
 * The main SaveGame is never read or written here. Randomness is injected
 * (`entropy`, uint32) so that the UI can use crypto entropy and tests can pin it.
 */
import data from "../data/clanWarConquestV1.json";
import {
  DEFAULT_WAR_RECIPE_FOR_CONQUEST_V1, encodeWarPlanetV115, generatedWarPlanetV115,
  type GeneratedWarPlanetV115, type WarPlanetRecipeV115,
} from "./clanWarConquestPlanetV1";

export type ConquestModeFamilyV1 = "operation" | "hunt" | "duel" | "siege";
/** "command" is never stored in the mode catalogue or in a save: it is the real-time variant the player may pick
 * at launch for any mode whose engine is "rts" (see `conquestOffersCommandV1`). */
export type ConquestLauncherV1 = "v114" | "dispatch" | "v115" | "theatre" | "hunt" | "siege" | "pit" | "command" | "field";
export interface ConquestModeV1 {
  id: string; family: ConquestModeFamilyV1; launcher: ConquestLauncherV1; engine: string;
  label: string; source: string; templates?: readonly string[]; drawn?: boolean;
}
export type ConquestStatusV1 = "bible" | "bible-proposed" | "project";
export interface ConquestChiefV1 {
  name: string; rankId: string; status: ConquestStatusV1; statusNote?: string; title: string; pitFighterId: string;
}
export interface ConquestClanV1 {
  id: string; name: string; status: ConquestStatusV1; statusNote: string; sigil: string; homeRegionId?: string;
  chief: ConquestChiefV1; preferredBiomes: readonly string[]; modeWeights: Readonly<Record<string, number>>;
}
export interface ConquestTuningV1 {
  storagePrefix: string; regionCounts: readonly number[]; territoryCounts: readonly number[];
  pointsPerRegion: { min: number; max: number };
  difficulty: { min: number; max: number; capitalBonus: number };
  chiefDuel: { unlockShare: number; pointsInCapital: number };
  counterPressure: { enabled: boolean; reopenPointsOnDefeat: number };
  retreat: { reopenPoints: number };
  logLimit: number; receiptLimit: number;
  missionTickMs: { line: number; rts: number };
  dispatchSpeedDivisor: number;
  theatre: {
    maxCycles: Readonly<Record<string, number>>;
    assault: { fromId: string; targetId: string; detachment: number };
    convoy: { fromId: string; minimumLegs: number };
    evacuation: { fromId: string; targetId: string; patients: number };
    canyon: { fromId: string; passageId: string; guardFrom: string };
    dispatch: { fromId: string; targetId: string; detachment: number };
  };
}
export interface ConquestDataV1 {
  version: 1; tuning: ConquestTuningV1; modes: readonly ConquestModeV1[]; clans: readonly ConquestClanV1[];
  huntByBiome: Readonly<Record<string, string>>;
  duel: { arenaId: string; playerFighterId: string; note: string };
  ranks: Readonly<Record<string, { id: string; label: string; source: string; level?: number; note?: string }>>;
}

/** Validated tuning data shipped with the game. */
export const CONQUEST_DATA_V1 = data as unknown as ConquestDataV1;
export const CONQUEST_CLANS_V1: readonly ConquestClanV1[] = CONQUEST_DATA_V1.clans;
export const CONQUEST_MODES_V1: readonly ConquestModeV1[] = CONQUEST_DATA_V1.modes;
export const CHIEF_DUEL_MODE_ID_V1 = "chief-duel";

export type ConquestOutcomeV1 = "victory" | "defeat" | "retreat";
/** Unified result every launcher maps its own callback shape to. */
export interface ConquestMissionResultV1 { pointId: string; outcome: ConquestOutcomeV1 }
export type ConquestPointStatusV1 = "open" | "done";
export interface ConquestPointV1 {
  id: string; regionId: string; territoryId: string; longitude: number; latitude: number;
  modeId: string; difficulty: number; status: ConquestPointStatusV1; attempts: number;
  /** Real-time detached operation (V114 dispatch) start/due, ms epoch. */
  dispatch: { startedAt: number; dueAt: number } | null;
}
export interface ConquestRegionV1 {
  id: string; name: string; capital: boolean; owner: "player" | "enemy"; controlPercent: number;
  territoryIds: string[]; points: ConquestPointV1[];
}
export interface ConquestLogV1 { at: number; text: string }
export interface ConquestCampaignV1 {
  version: 1; context: "conquest"; clanId: string; entropy: number; planetId: string;
  createdAt: number; revision: number; status: "active" | "victory";
  regions: ConquestRegionV1[]; log: ConquestLogV1[]; receipts: string[];
}
export interface ConquestUpdateV1 { campaign: ConquestCampaignV1; accepted: boolean; message: string }

const uint32 = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** Deterministic [0,1) draw from (entropy, salt): the same hash as the V103 planet generator. */
export function conquestRandomV1(entropy: number, salt: number): number {
  let value = Math.imul(entropy ^ Math.imul(salt + 1, 0x9e3779b1), 0x85ebca6b);
  value = Math.imul(value ^ value >>> 13, 0xc2b2ae35);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
}
const pick = <T,>(items: readonly T[], entropy: number, salt: number): T => items[Math.floor(conquestRandomV1(entropy, salt) * items.length)];

/** Clan dossier lookup; undefined for an unknown id. */
export function conquestClanV1(id: string): ConquestClanV1 | undefined { return CONQUEST_CLANS_V1.find(clan => clan.id === id); }
/** Mode catalogue lookup; undefined for an unknown id. */
export function conquestModeV1(id: string): ConquestModeV1 | undefined { return CONQUEST_MODES_V1.find(mode => mode.id === id); }
/** Rank label from the Bible ladder in the data file. */
export function conquestRankLabelV1(rankId: string): string {
  return Object.values(CONQUEST_DATA_V1.ranks).find(rank => rank.id === rankId)?.label ?? rankId;
}
/** One fenced localStorage slot per enemy clan campaign. */
export function conquestStorageKeyV1(clanId: string): string { return CONQUEST_DATA_V1.tuning.storagePrefix + clanId; }

/** Weighted draw of a mission mode among the drawable catalogue entries. */
export function drawConquestModeV1(clan: ConquestClanV1, entropy: number, salt: number): ConquestModeV1 {
  const pool = CONQUEST_MODES_V1.filter(mode => mode.drawn !== false && (clan.modeWeights[mode.id] ?? 0) > 0);
  const total = pool.reduce((sum, mode) => sum + clan.modeWeights[mode.id], 0);
  let roll = conquestRandomV1(entropy, salt) * total;
  for (const mode of pool) { roll -= clan.modeWeights[mode.id]; if (roll < 0) return mode; }
  return pool[pool.length - 1];
}

/** RANDOM world recipe for a clan (V103 recipe randomizer + V115 advanced
 * shapes/materials), biased to one of the clan's preferred biomes. */
export function conquestPlanetRecipeV1(clan: ConquestClanV1, entropy: number): WarPlanetRecipeV115 {
  if (!uint32(entropy)) throw new RangeError("Entropie de campagne invalide.");
  const tuning = CONQUEST_DATA_V1.tuning;
  const regionCount = pick(tuning.regionCounts, entropy, 11);
  const territoryCount = pick(tuning.territoryCounts.filter(count => count >= regionCount * 3), entropy, 12);
  return DEFAULT_WAR_RECIPE_FOR_CONQUEST_V1({
    entropy, regionCount, territoryCount, landBiome: pick(clan.preferredBiomes, entropy, 13),
  });
}

/** Regenerates the campaign world from its stored recipe code (deterministic). */
export function conquestPlanetV1(planetId: string): GeneratedWarPlanetV115 | undefined { return generatedWarPlanetV115(planetId); }

/** controlPercent formula: round(100 × done / total); a region without points is 0 % unless captured. */
export function regionControlPercentV1(region: Pick<ConquestRegionV1, "points" | "owner">): number {
  if (!region.points.length) return region.owner === "player" ? 100 : 0;
  return Math.round(100 * region.points.filter(point => point.status === "done").length / region.points.length);
}

/**
 * Creates a battle campaign with a RANDOM world. `entropy` must come from a
 * crypto source in the UI; tests inject fixed values. Pure and deterministic per entropy.
 */
export function createConquestCampaignV1(clanId: string, entropy: number, now: number): ConquestCampaignV1 {
  const clan = conquestClanV1(clanId);
  if (!clan) throw new RangeError("Clan ennemi inconnu.");
  if (!uint32(entropy) || !finite(now) || now < 0) throw new RangeError("Entropie ou horodatage invalide.");
  const tuning = CONQUEST_DATA_V1.tuning;
  const planetId = encodeWarPlanetV115(conquestPlanetRecipeV1(clan, entropy));
  const planet = generatedWarPlanetV115(planetId);
  if (!planet) throw new RangeError("Monde de campagne impossible à générer.");
  const capitalIndex = Math.floor(conquestRandomV1(entropy, 21) * planet.regions.length);
  let salt = 100;
  const regions: ConquestRegionV1[] = planet.regions.map((region, regionIndex) => {
    const capital = regionIndex === capitalIndex;
    const territories = planet.territories.filter(territory => territory.regionId === region.id);
    const span = tuning.pointsPerRegion.max - tuning.pointsPerRegion.min + 1;
    const count = capital ? tuning.chiefDuel.pointsInCapital
      : tuning.pointsPerRegion.min + Math.floor(conquestRandomV1(entropy, salt++) * span);
    const order = territories.map((territory, index) => ({ territory, key: conquestRandomV1(entropy, 300 + regionIndex * 97 + index) }))
      .sort((a, b) => a.key - b.key).map(item => item.territory);
    const points: ConquestPointV1[] = Array.from({ length: count }, (_, index) => {
      const territory = order[index % Math.max(1, order.length)];
      const mode = capital && index === 0 ? conquestModeV1(CHIEF_DUEL_MODE_ID_V1)! : drawConquestModeV1(clan, entropy, salt++);
      const range = tuning.difficulty.max - tuning.difficulty.min + 1;
      const base = tuning.difficulty.min + Math.floor(conquestRandomV1(entropy, salt++) * range);
      return {
        id: `${region.id}-P${String(index + 1).padStart(2, "0")}`, regionId: region.id,
        territoryId: territory?.id ?? region.territoryIds[0],
        longitude: territory?.longitude ?? region.longitude, latitude: territory?.latitude ?? region.latitude,
        modeId: mode.id, difficulty: Math.min(tuning.difficulty.max, base + (capital ? tuning.difficulty.capitalBonus : 0)),
        status: "open", attempts: 0, dispatch: null,
      };
    });
    return { id: region.id, name: region.name, capital, owner: "enemy", controlPercent: 0, territoryIds: [...region.territoryIds], points };
  });
  return {
    version: 1, context: "conquest", clanId, entropy, planetId, createdAt: Math.floor(now), revision: 0, status: "active", regions,
    log: [{ at: Math.floor(now), text: `Guerre déclarée au ${clan.name}. Monde de bataille : ${planet.name}.` }], receipts: [],
  };
}

/** Share of non-capital regions the player holds at 100 %. */
export function conquestHeldShareV1(campaign: ConquestCampaignV1): number {
  const others = campaign.regions.filter(region => !region.capital);
  return others.length ? others.filter(region => region.owner === "player").length / others.length : 1;
}
/** The G-7 chief duel unlocks once the held share reaches the data threshold. */
export function chiefDuelUnlockedV1(campaign: ConquestCampaignV1): boolean {
  return campaign.status === "active" && conquestHeldShareV1(campaign) >= CONQUEST_DATA_V1.tuning.chiefDuel.unlockShare;
}
/** Whether a given point may be launched now (open, campaign active, duel gate). */
export function conquestPointLaunchIssueV1(campaign: ConquestCampaignV1, pointId: string): string | null {
  const point = campaign.regions.flatMap(region => region.points).find(item => item.id === pointId);
  if (!point) return "Point de mission inconnu.";
  if (campaign.status !== "active") return "La campagne est terminée.";
  if (point.status === "done") return "Ce point est déjà accompli.";
  if (point.modeId === CHIEF_DUEL_MODE_ID_V1 && !chiefDuelUnlockedV1(campaign)) return "Le chef ne relève le défi qu’une fois les autres régions tenues.";
  return null;
}

function recompute(region: ConquestRegionV1): ConquestRegionV1 {
  const controlPercent = regionControlPercentV1(region);
  return { ...region, controlPercent, owner: controlPercent === 100 ? "player" : region.owner === "player" ? "player" : "enemy" };
}
function reopen(region: ConquestRegionV1, count: number, exceptId: string): ConquestRegionV1 {
  if (region.owner === "player" || count <= 0) return region;
  let left = count;
  const points = [...region.points].reverse().map(point => {
    if (left > 0 && point.status === "done" && point.id !== exceptId) { left--; return { ...point, status: "open" as const }; }
    return point;
  }).reverse();
  return { ...region, points };
}

/** Applies one mission result. Idempotent per (point, attempt) receipt. */
export function applyConquestMissionResultV1(campaign: ConquestCampaignV1, result: ConquestMissionResultV1, now: number): ConquestUpdateV1 {
  const reject = (message: string): ConquestUpdateV1 => ({ campaign, accepted: false, message });
  if (!result || !["victory", "defeat", "retreat"].includes(result.outcome) || !finite(now)) return reject("Résultat de mission invalide.");
  const issue = conquestPointLaunchIssueV1(campaign, result.pointId);
  if (issue) return reject(issue);
  const tuning = CONQUEST_DATA_V1.tuning;
  const clan = conquestClanV1(campaign.clanId);
  const region = campaign.regions.find(item => item.points.some(point => point.id === result.pointId))!;
  const point = region.points.find(item => item.id === result.pointId)!;
  const receipt = `${point.id}#${point.attempts + 1}`;
  if (campaign.receipts.includes(receipt)) return reject("Ce résultat est déjà consigné.");
  const mode = conquestModeV1(point.modeId);
  let nextRegion: ConquestRegionV1 = { ...region, points: region.points.map(item => item.id === point.id
    ? { ...item, attempts: item.attempts + 1, dispatch: null, status: result.outcome === "victory" ? "done" as const : item.status } : item) };
  let text: string;
  if (result.outcome === "victory") {
    nextRegion = recompute(nextRegion);
    text = `${region.name} : ${mode?.label ?? point.modeId} remporté. Contrôle ${nextRegion.controlPercent} %.`;
    if (nextRegion.owner === "player" && region.owner !== "player") text += ` ${region.name} passe sous notre bannière.`;
  } else {
    const reopenCount = result.outcome === "defeat"
      ? (tuning.counterPressure.enabled ? tuning.counterPressure.reopenPointsOnDefeat : 0) : tuning.retreat.reopenPoints;
    nextRegion = recompute(reopen(nextRegion, reopenCount, point.id));
    text = result.outcome === "defeat"
      ? `${region.name} : ${mode?.label ?? point.modeId} perdu. Le ${clan?.name ?? "clan adverse"} reprend du terrain (${nextRegion.controlPercent} %).`
      : `${region.name} : repli ordonné sur ${mode?.label ?? point.modeId}. Contrôle ${nextRegion.controlPercent} %.`;
  }
  const regions = campaign.regions.map(item => item.id === region.id ? nextRegion : item);
  let status = campaign.status;
  if (point.modeId === CHIEF_DUEL_MODE_ID_V1 && result.outcome === "victory") {
    status = "victory";
    text = `Duel des chefs remporté contre ${clan?.chief.name ?? "le chef adverse"}. Le monde est conquis ; le ${clan?.name ?? "clan adverse"} s’incline.`;
  }
  const at = Math.floor(now);
  return {
    accepted: true, message: text,
    campaign: {
      ...campaign, regions, status, revision: campaign.revision + 1,
      log: [...campaign.log, { at, text }].slice(-tuning.logLimit),
      receipts: [...campaign.receipts, receipt].slice(-tuning.receiptLimit),
    },
  };
}

/** Records the real-time start of a detached (dispatch) point. */
export function startConquestDispatchV1(campaign: ConquestCampaignV1, pointId: string, now: number, durationMs: number): ConquestUpdateV1 {
  const issue = conquestPointLaunchIssueV1(campaign, pointId);
  if (issue || !finite(now) || !finite(durationMs) || durationMs <= 0) return { campaign, accepted: false, message: issue ?? "Durée invalide." };
  const regions = campaign.regions.map(region => ({ ...region, points: region.points.map(point => point.id === pointId && !point.dispatch
    ? { ...point, dispatch: { startedAt: Math.floor(now), dueAt: Math.floor(now + durationMs) } } : point) }));
  return { campaign: { ...campaign, regions, revision: campaign.revision + 1 }, accepted: true, message: "Détachement en route ; le rapport arrivera à l’échéance." };
}

const ID = /^[A-Za-z0-9#_.:-]{1,96}$/;
/** Strict validator for stored campaigns: unknown, future or inconsistent data → null. */
export function readConquestCampaignV1(value: unknown, clanId: string): ConquestCampaignV1 | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const c = value as Partial<ConquestCampaignV1>;
  const tuning = CONQUEST_DATA_V1.tuning;
  if (c.version !== 1 || c.context !== "conquest" || c.clanId !== clanId || !conquestClanV1(clanId)) return null;
  if (!uint32(c.entropy) || typeof c.planetId !== "string" || c.planetId.length > 64 || !finite(c.createdAt) || c.createdAt < 0) return null;
  if (!Number.isSafeInteger(c.revision) || (c.revision ?? -1) < 0 || (c.status !== "active" && c.status !== "victory")) return null;
  if (!Array.isArray(c.regions) || c.regions.length < 1 || c.regions.length > 16) return null;
  if (c.regions.filter(region => region?.capital === true).length !== 1) return null;
  const pointIds = new Set<string>();
  for (const region of c.regions) {
    if (!region || typeof region !== "object" || typeof region.id !== "string" || !ID.test(region.id) || typeof region.name !== "string" || region.name.length > 120) return null;
    if (typeof region.capital !== "boolean" || (region.owner !== "player" && region.owner !== "enemy")) return null;
    if (!Array.isArray(region.territoryIds) || !region.territoryIds.every(id => typeof id === "string" && ID.test(id))) return null;
    if (!Array.isArray(region.points) || region.points.length > 12) return null;
    for (const point of region.points) {
      if (!point || typeof point !== "object" || typeof point.id !== "string" || !ID.test(point.id) || pointIds.has(point.id)) return null;
      pointIds.add(point.id);
      if (point.regionId !== region.id || typeof point.territoryId !== "string" || !finite(point.longitude) || !finite(point.latitude)) return null;
      if (!conquestModeV1(point.modeId) || !Number.isInteger(point.difficulty) || point.difficulty < tuning.difficulty.min || point.difficulty > tuning.difficulty.max) return null;
      if ((point.status !== "open" && point.status !== "done") || !Number.isSafeInteger(point.attempts) || point.attempts < 0) return null;
      if (point.dispatch !== null && (!point.dispatch || !finite(point.dispatch.startedAt) || !finite(point.dispatch.dueAt) || point.dispatch.dueAt <= point.dispatch.startedAt)) return null;
    }
    if (region.controlPercent !== regionControlPercentV1(region)) return null;
    if (region.controlPercent === 100 && region.owner !== "player") return null;
    if (region.owner === "player" && region.controlPercent !== 100) return null;
  }
  if (!Array.isArray(c.log) || c.log.length > tuning.logLimit || !c.log.every(entry => entry && finite(entry.at) && typeof entry.text === "string" && entry.text.length <= 600)) return null;
  if (!Array.isArray(c.receipts) || c.receipts.length > tuning.receiptLimit || !c.receipts.every(id => typeof id === "string" && ID.test(id))) return null;
  if (!generatedWarPlanetV115(c.planetId)) return null;
  if (c.status === "victory" && c.regions.some(region => region.capital && region.owner !== "player")) return null;
  return c as ConquestCampaignV1;
}
