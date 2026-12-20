/** The Isles V1 · mode profile `islesV1`, stored under its own local key. It never reads or
 * writes the campaign slots (decision of 21 November 2026: no effect on the campaign). */

import {altarCodexEntry, altarFragments} from "./islesAltarFragmentsV211.ts";
import {migrateIslesViePopulationV1, type IslesViePopulationSaveV1} from "./islesVieFaunaV1";
import {migrateIslesVieResidentsV1, type IslesVieResidentsSaveV1} from "./islesVieResidentsV1";
import {migrateIslesEcosystemeV2, type IslesEcosystemeSaveV2} from "./islesEcosystemeV2";
import {migrateIslesCivilsMemoireV1, type IslesCivilsMemoireStateV1} from "./islesCivilsMemoireV1";
import {migrateIslesRumeursV1, type IslesRumeursSaveV1} from "./islesRumeursV1";
import {normalizeIslesFieldcraftV268, type IslesFieldcraftPersistentV268} from "./islesFieldcraftV268";
import {ISLES_BIOMASK_UNAVAILABLE_V1, normalizeIslesBiomasksV1} from "./islesBiomaskV1";
import {normalizeIslesBibleSaveV1, type IslesBibleSaveV1} from "./islesBibleSaveV1";
import {normalizeIslesLegendaryMemoryV1, type IslesLegendaryMemoryV1} from "./islesLegendaryMindV1";
import {normalizeIslesBoucherCrimesV1, type IslesBoucherCrimesV1} from "./islesBoucherV1";
import {normalizeIslesSaisonsSaveV1, type IslesSaisonsSaveV1} from "./islesMeteoSaisonsV1";
import {normalizeIslesFilSaveV1, type IslesFilSaveV1} from "./islesFilDeChasseV1";
import {islesArmurerieVideV1, normalizeIslesArmurerieV1, type IslesArmurerieSaveV1} from "./islesArmurerieEchangesV1";
import {normalizeInfestationBestiaryV1, normalizeInfestationCareerV1, ISLES_INFESTATION_REWARD_RULES_V1,
  type InfestationBestiaryV1, type InfestationCareerV1, type InfestationCosmeticSlotV1} from "./islesInfestationRewardsV1";

export const ISLES_PROFILE_KEY_V1 = "yautja.isles.profile.v1";
export const ISLES_PROFILE_VERSION_V1 = 1;

export interface IslesTrophyV1 {
  id: string;
  /** Species or human type (jaguar, braconnier…). */
  kind: string;
  label: string;
  /** Honor of the kill, before the +20 % of the delivery. */
  honor: number;
  takenAtSeconds: number;
  place: string;
  named?: string;
}

export type IslesBossSpoilKindV1 = "kost" | "hale-mask";

/** One recoverable mission prize still in the field. */
export interface IslesBossSpoilV1 {
  kind: IslesBossSpoilKindV1;
  x: number;
  y: number;
  z: number;
  inside: "halcyon-manor" | null;
}

export function isIslesBossSpoilKindV1(value: unknown): value is IslesBossSpoilKindV1 {
  return value === "kost" || value === "hale-mask";
}

export type IslesReadyWeapon = "blade" | "plasma";

/** The board of the free hunt of the whole archipelago (islesArchipelagoHuntV1.ts): the contracts read on a game day of a
 * world (its seed), on an island, and how far they are. Absent from the profiles written before it. */
export interface IslesArchipelagoHuntSaveV1 {
  seed: number; day: number;
  /** Island whose contracts were read ("" before any reading). */
  island: string;
  accepted: string[]; done: string[]; progress: Record<string, number>;
}

export interface IslesProfileV1 {
  fieldcraftV268?: IslesFieldcraftPersistentV268;
  /** Isles-only sub-document. Unsupported/corrupt data stays opaque and intact
   * while other profile progress is saved; only the lifecycle may interpret it. */
  biomasksV1?: unknown;
  readyWeapon: IslesReadyWeapon;
  version: 1;
  honor: number;
  /** Reputation levels lost to grave faults, applied on top of the honor thresholds. */
  reputationPenalty: number;
  faults: number;
  worldSeconds: number;
  trophies: IslesTrophyV1[];
  bossSpoils?: IslesBossSpoilV1[];
  lairs: string[];
  fragments: string[];
  codex: string[];
  bountiesClaimed: string[];
  legendariesTaken: string[];
  trialBestSeconds: number | null;
  trialMedals: string[];
  missions: Record<string, "done">;
  contracts: {day: number; accepted: string[]; done: string[]; progress: Record<string, number>};
  /** Contracts of the whole archipelago; the ones of the map of Verdant stay in `contracts`. */
  archipelagoHunt?: IslesArchipelagoHuntSaveV1;
  /** The cordon of ARGOS (islesCordonV1.ts): the stage reached, the sabotages done and the flags of the world (end of the Hale
   * arc). Absent from the profiles written before it: the stage is then derived from the missions and lairs already held. */
  cordon?: IslesCordonProfileV1;
  /** The systems of the Bible (islesBibleSaveV1.ts): season, standing, reputation rewards, trophy room, ship, scenes, side
   * missions, tribunal, Grayhaven. Absent from the profiles written before it, and from those that never met them. */
  bibleV1?: IslesBibleSaveV1;
  /** The Bible suite of the world (islesBibleSuiteHostV1.ts: rewards, trials, rivals, Thar-Kesh, Grayhaven, settings,
   * onboarding, siege, island missions). Opaque here; only the host normalizes it. Absent from older profiles. */
  bibleSuiteV1?: unknown;
  /** The game of the « Infestation » mode under way (islesInfestationPlayV1.islesInfestationSessionSaveV1): a game without
   * a time limit, played over several sessions. Kept opaque here; absent from older profiles and once the game is over. */
  infestationV1?: unknown;
  /** The nights of the rare infestation event of the free hunt (islesInfestationKitChronologyV1.infestationFreeHuntRollV1):
   * the last night drawn and the last night it happened. Absent from older profiles: never drawn. */
  infestationFreeHuntV1?: {lastRollNight: number | null; lastEventNight: number | null};
  /** Populations of the ecosystem of the archipelago (islesVieFaunaV1): absent from the profiles written before them,
   * the balance of every island is then used. */
  ecosystemV1?: IslesViePopulationSaveV1;
  /** Zones of the ecosystem simulated around the hunter that are off balance (islesEcosystemeV2, lot H): optional and
   * additive, absent from older profiles (every zone then stands at its balance). */
  ecosystemeV2?: IslesEcosystemeSaveV2;
  /** What each island knows of the hunter and the residents dead by him (islesVieResidentsV1): absent from older profiles. */
  residentsV1?: IslesVieResidentsSaveV1;
  /** The last lair of the surface visited, where the hunter rises after a death (islesBibleSuite2V1, ISLES-FINITIONS-MONDE):
   * its text and its point. Absent from older profiles and before any lair is visited: he rises at his arrival point. */
  suite2RespawnV1?: {lair: string; x: number; z: number};
  /** What each legendary remembers of the hunter (islesLegendaryMindV1, Story ISLES-LOT-C): encounters, wounds, escapes.
   * Absent from older profiles and while no legendary has met him. */
  legendaryMemoryV1?: IslesLegendaryMemoryV1;
  /** The crimes of the Boucher de Calder told by the radio (islesBoucherV1, Story ISLES-LOT-AF): how many, and the last
   * night one was told. Absent from older profiles and before the first one. */
  boucherCrimesV1?: IslesBoucherCrimesV1;
  /** Thar-Kesh as a rival (islesBadBloodRivalV1, Story ISLES-LOT-G): his memory of the hunter, his growth, his signs and the
   * outcome of the duel. Opaque here; only that module normalizes it. Absent from older profiles and before he appears. */
  badBloodRivalV1?: unknown;
  /** The tension each zone keeps of the incidents that took place there (lot F, islesCivilsMemoireV1): absent from older profiles. */
  civilsMemoireV1?: IslesCivilsMemoireStateV1;
  /** The rumour each island keeps of the videos of the hunter (IA2, islesRumeursV1): absent from older profiles. */
  rumeursV1?: IslesRumeursSaveV1;
  /** Seconds of play the in-game seasons count (islesMeteoSaisonsV1, GD8 of ISLES_DECISIONS_DESIGN_20261215): absent from
   * older profiles, the cycle then starts with the first season. */
  saisonsV1?: IslesSaisonsSaveV1;
  /** Fil de chasse (islesFilDeChasseV1, ISLES-LOT-N, GD9) : arcs nés des chasses encore ouverts, leurs compteurs et les
   * derniers arcs clos. Absent des profils plus anciens : aucun arc ouvert. */
  filV1?: IslesFilSaveV1;
  /** Équipement et économie des Îles (islesArmurerieEchangesV1, Story ISLES-LOT-L, GD3 et GD5) : pièces acquises et portées,
   * faveurs dues par les clans voisins, échanges du jour, usure du vaisseau. Absent des anciens profils et d'un état neuf. */
  armurerieV1?: IslesArmurerieSaveV1;
  /** Manches « Humains contre yautja » jouées en salle (lot O, GD6, Story ISLES-LOT-O-ASYM) : jouées, gagnées côté yautja,
   * gagnées côté humain. Additif : absent des anciens profils et tant qu'aucune manche n'a eu de résultat. */
  asymRecordV1?: IslesAsymRecordV1;
  /** Marques de retour (lot V, Story ISLES-LOT-V) : humain rendu et épargné jusqu'à la fin d'une manche ; sa prochaine manche
   * gagnée comme humain les paie (islesAsymReturnV1). Additif : absent tant qu'il n'y en a aucune. Entier de 1 à 9. */
  asymReturnV1?: number;
  /** Mode « Infestation », lots I1 + I2 (islesInfestationRiteV1) : la carrière du rite (faits cumulés, cosmétiques donnés).
   * Additif : absent des anciens profils et tant qu'aucun rite n'a été clos. */
  infestationCareerV1?: InfestationCareerV1;
  /** Le bestiaire du rite (faits vus, pistés, tués, crânes pris par forme), lu par le carnet du Bio-mask. Additif. */
  infestationBestiaryV1?: InfestationBestiaryV1;
  /** Identifiants des dernières parties closes : une partie n'est créditée qu'une fois. Additif. */
  infestationRitesClosedV1?: string[];
  /** Drapeaux de campagne posés par le mode Infestation (islesInfestationKitChronologyV1) : `isles-infestation-rite` une
   * fois la Nuit du Semis tenue (doc section 2), lu par la chronologie de la campagne. Additif. */
  infestationCampaignFlagsV1?: string[];
  /** Cosmétiques du rite portés (emplacement → id), portables dans tous les modes des Îles. Additif. */
  infestationWornV1?: Partial<Record<InfestationCosmeticSlotV1, string>>;
}

/** Cosmétiques portés relus : seulement un cosmétique connu, à son emplacement et déjà donné par la carrière. */
export function normalizeIslesInfestationWornV1(raw: unknown, career: InfestationCareerV1 | null): Partial<Record<InfestationCosmeticSlotV1, string>> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !career) return null;
  const worn: Partial<Record<InfestationCosmeticSlotV1, string>> = {};
  for (const [slot, id] of Object.entries(raw as Record<string, unknown>)) {
    const cosmetic = ISLES_INFESTATION_REWARD_RULES_V1.cosmetics.find(item => item.id === id);
    if (cosmetic && cosmetic.slot === slot && career.cosmetics.includes(cosmetic.id)) worn[cosmetic.slot] = cosmetic.id;
  }
  return Object.keys(worn).length ? worn : null;
}

/** What the profile keeps of the asymmetric matches of the rooms. */
export interface IslesAsymRecordV1 { played: number; wonYautja: number; wonHuman: number }

/** A stored record of asymmetric matches, or null when absent or unreadable (counts bounded, wins never above played). */
export function normalizeIslesAsymRecordV1(raw: unknown): IslesAsymRecordV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>, n = (item: unknown) => typeof item === "number" && Number.isFinite(item) ? Math.max(0, Math.min(1e6, Math.floor(item))) : 0;
  const played = n(value.played), wonYautja = Math.min(played, n(value.wonYautja)), wonHuman = Math.min(played - wonYautja, n(value.wonHuman));
  return played > 0 ? {played, wonYautja, wonHuman} : null;
}

/** The record after one match with a result, `side` being the side that won. */
export function recordIslesAsymMatchV1(record: IslesAsymRecordV1 | undefined, won: "yautja" | "human" | null): IslesAsymRecordV1 {
  const base = normalizeIslesAsymRecordV1(record) ?? {played: 0, wonYautja: 0, wonHuman: 0};
  return {played: Math.min(1e6, base.played + 1), wonYautja: base.wonYautja + (won === "yautja" ? 1 : 0), wonHuman: base.wonHuman + (won === "human" ? 1 : 0)};
}

/** Reads the stored last lair; anything that is not one gives none. */
function migrateSuite2Respawn(raw: unknown): {lair: string; x: number; z: number} | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.lair !== "string" || !value.lair || value.lair.length > 120) return null;
  if (typeof value.x !== "number" || typeof value.z !== "number" || !Number.isFinite(value.x) || !Number.isFinite(value.z)) return null;
  return {lair: value.lair, x: value.x, z: value.z};
}

/** What the profile keeps of the cordon. */
export interface IslesCordonProfileV1 { stage: number; sabotages: string[]; flags: string[] }

/** Reads the stored cordon; anything that is not one gives none. Stage 1 to 6, ids of at most 40 characters. */
function migrateCordon(raw: unknown): IslesCordonProfileV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  const ids = (list: unknown, limit: number) => strings(list, limit).filter(item => item.length <= 40);
  const stage = Number.isSafeInteger(value.stage) ? Math.min(6, Math.max(1, value.stage as number)) : 1;
  const sabotages = ids(value.sabotages, 10), flags = ids(value.flags, 20);
  return stage > 1 || sabotages.length || flags.length ? {stage, sabotages, flags} : null;
}

export function defaultIslesProfileV1(): IslesProfileV1 {
  return {version: 1, readyWeapon: "blade", honor: 0, reputationPenalty: 0, faults: 0, worldSeconds: 0, trophies: [], lairs: [], fragments: [], codex: [],
    bountiesClaimed: [], legendariesTaken: [], trialBestSeconds: null, trialMedals: [], missions: {}, contracts: {day: -1, accepted: [], done: [], progress: {}}};
}

const strings = (value: unknown, limit = 500, maxLength = 80): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.length <= maxLength))].slice(0, limit) : [];
const count = (value: unknown, max = 1e9) => typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : 0;

/** Reads the stored board of the archipelago's hunt; anything that is not one gives none. */
function migrateArchipelagoHunt(raw: unknown): IslesArchipelagoHuntSaveV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(value.seed) || !Number.isSafeInteger(value.day) || (value.day as number) < 0 || typeof value.island !== "string" || value.island.length > 40) return null;
  const progress: Record<string, number> = {};
  if (value.progress && typeof value.progress === "object") {
    for (const [key, amount] of Object.entries(value.progress as Record<string, unknown>).slice(0, 60)) if (key.length <= 80) progress[key] = count(amount, 100);
  }
  return {seed: value.seed as number, day: value.day as number, island: value.island, accepted: strings(value.accepted, 20), done: strings(value.done, 60), progress};
}

/** Reads any stored value (missing, older, damaged) into a valid profile; never throws. */
export function migrateIslesProfileV1(raw: unknown): IslesProfileV1 {
  const base = defaultIslesProfileV1();
  if (!raw || typeof raw !== "object") return base;
  const value = raw as Record<string, unknown>;
  const trophies = Array.isArray(value.trophies) ? value.trophies.flatMap(item => {
    const t = item as Record<string, unknown>;
    return t && typeof t.id === "string" && typeof t.kind === "string" && typeof t.label === "string"
      ? [{id: t.id.slice(0, 80), kind: t.kind.slice(0, 40), label: t.label.slice(0, 80), honor: count(t.honor, 10000), takenAtSeconds: count(t.takenAtSeconds),
        place: typeof t.place === "string" ? t.place.slice(0, 80) : "Verdant", ...(typeof t.named === "string" ? {named: t.named.slice(0, 80)} : {})}]
      : [];
  }).slice(0, 2000) : [];
  const bossSpoils: IslesBossSpoilV1[] = [];
  if (Array.isArray(value.bossSpoils)) {
    for (const item of value.bossSpoils) {
      if (!item || typeof item !== "object") continue;
      const {kind, x, y, z, inside} = item as Record<string, unknown>;
      if (!isIslesBossSpoilKindV1(kind) || bossSpoils.some(spoil => spoil.kind === kind)) continue;
      if (trophies.some(trophy => trophy.kind === kind)) continue;
      if (typeof x !== "number" || !Number.isFinite(x) || x < 0 || x > 100000 ||
          typeof z !== "number" || !Number.isFinite(z) || z < 0 || z > 100000 ||
          typeof y !== "number" || !Number.isFinite(y) || Math.abs(y) > 10000 ||
          inside !== (kind === "kost" ? "halcyon-manor" : null)) continue;
      bossSpoils.push({kind, x, y, z, inside: kind === "kost" ? "halcyon-manor" : null});
    }
  }
  const fragments = strings(value.fragments, 100);
  const codex = strings(value.codex, 200, 1000);
  // Early profiles kept the fragment IDs but discarded inscriptions longer than 80 characters.
  for (const fragment of altarFragments) {
    if (fragments.includes(fragment.id)) {
      const entry = altarCodexEntry(fragment);
      if (!codex.includes(entry)) codex.push(entry);
    }
  }
  const contracts = (value.contracts ?? {}) as Record<string, unknown>;
  const progress: Record<string, number> = {};
  if (contracts.progress && typeof contracts.progress === "object") {
    for (const [key, amount] of Object.entries(contracts.progress as Record<string, unknown>)) if (key.length <= 80) progress[key] = count(amount, 100);
  }
  const archipelagoHunt = migrateArchipelagoHunt(value.archipelagoHunt);
  const cordon = migrateCordon(value.cordon);
  const bible = normalizeIslesBibleSaveV1(value.bibleV1);
  const missions: Record<string, "done"> = {};
  if (value.missions && typeof value.missions === "object") {
    for (const [key, state] of Object.entries(value.missions as Record<string, unknown>)) if (state === "done" && key.length <= 40) missions[key] = "done";
  }
  const ecosystem = migrateIslesViePopulationV1(value.ecosystemV1);
  const residents = migrateIslesVieResidentsV1(value.residentsV1);
  const suite2Respawn = migrateSuite2Respawn(value.suite2RespawnV1);
  const legendaryMemory = normalizeIslesLegendaryMemoryV1(value.legendaryMemoryV1);
  const ecosystemeV2 = migrateIslesEcosystemeV2(value.ecosystemeV2);
  const civilsMemoire = migrateIslesCivilsMemoireV1(value.civilsMemoireV1);
  const rumeurs = migrateIslesRumeursV1(value.rumeursV1);
  const fieldcraft=normalizeIslesFieldcraftV268(value.fieldcraftV268);
  const biomasks=normalizeIslesBiomasksV1(value.biomasksV1);
  const saisons = normalizeIslesSaisonsSaveV1(value.saisonsV1);
  const fil = normalizeIslesFilSaveV1(value.filV1);
  const armurerie = value.armurerieV1 === undefined ? null : normalizeIslesArmurerieV1(value.armurerieV1);
  const asymRecord = normalizeIslesAsymRecordV1(value.asymRecordV1);
  const asymReturn = typeof value.asymReturnV1 === "number" && Number.isFinite(value.asymReturnV1) ? Math.max(0, Math.min(9, Math.floor(value.asymReturnV1))) : 0;
  const infestationCareer = normalizeInfestationCareerV1(value.infestationCareerV1);
  const infestationBestiary = normalizeInfestationBestiaryV1(value.infestationBestiaryV1);
  const ritesClosed = strings(value.infestationRitesClosedV1, 32, 64);
  const campaignFlags = strings(value.infestationCampaignFlagsV1, 8, 64);
  const infestationWorn = normalizeIslesInfestationWornV1(value.infestationWornV1, infestationCareer);
  return {
    version: 1,
    ...(fieldcraft ? {fieldcraftV268:fieldcraft} : {}),
    ...(value.biomasksV1 !== undefined ? {biomasksV1:biomasks ?? value.biomasksV1} : {}),
    readyWeapon: value.readyWeapon === "plasma" ? "plasma" : "blade",
    honor: count(value.honor),
    reputationPenalty: Math.round(count(value.reputationPenalty, 9)),
    faults: Math.round(count(value.faults, 1e6)),
    worldSeconds: count(value.worldSeconds),
    trophies,
    ...(bossSpoils.length ? {bossSpoils} : {}),
    lairs: strings(value.lairs, 50), fragments, codex,
    bountiesClaimed: strings(value.bountiesClaimed, 50), legendariesTaken: strings(value.legendariesTaken, 50),
    trialBestSeconds: typeof value.trialBestSeconds === "number" && Number.isFinite(value.trialBestSeconds) && value.trialBestSeconds > 0 ? value.trialBestSeconds : null,
    trialMedals: strings(value.trialMedals, 10), missions,
    contracts: {day: Number.isSafeInteger(contracts.day) ? contracts.day as number : -1, accepted: strings(contracts.accepted, 10), done: strings(contracts.done, 10), progress},
    ...(archipelagoHunt ? {archipelagoHunt} : {}),
    ...(cordon ? {cordon} : {}),
    ...(bible ? {bibleV1: bible} : {}),
    ...(value.bibleSuiteV1 && typeof value.bibleSuiteV1 === "object" && !Array.isArray(value.bibleSuiteV1) ? {bibleSuiteV1: value.bibleSuiteV1} : {}),
    ...(isInfestationSave(value.infestationV1) ? {infestationV1: value.infestationV1} : {}),
    ...(isFreeHuntNights(value.infestationFreeHuntV1) ? {infestationFreeHuntV1: {...(value.infestationFreeHuntV1 as {lastRollNight: number | null; lastEventNight: number | null})}} : {}),
    ...(ecosystem ? {ecosystemV1: ecosystem} : {}),
    ...(ecosystemeV2 ? {ecosystemeV2} : {}),
    ...(residents ? {residentsV1: residents} : {}),
    ...(suite2Respawn ? {suite2RespawnV1: suite2Respawn} : {}),
    ...(legendaryMemory ? {legendaryMemoryV1: legendaryMemory} : {}),
    ...(normalizeIslesBoucherCrimesV1(value.boucherCrimesV1) ? {boucherCrimesV1: normalizeIslesBoucherCrimesV1(value.boucherCrimesV1)} : {}),
    ...(value.badBloodRivalV1 && typeof value.badBloodRivalV1 === "object" && !Array.isArray(value.badBloodRivalV1) ? {badBloodRivalV1: value.badBloodRivalV1} : {}),
    ...(civilsMemoire ? {civilsMemoireV1: civilsMemoire} : {}),
    ...(rumeurs ? {rumeursV1: rumeurs} : {}),
    ...(saisons ? {saisonsV1: saisons} : {}),
    ...(fil ? {filV1: fil} : {}),
    ...(armurerie && !islesArmurerieVideV1(armurerie) ? {armurerieV1: armurerie} : {}),
    ...(asymRecord ? {asymRecordV1: asymRecord} : {}),
    ...(asymReturn ? {asymReturnV1: asymReturn} : {}),
    ...(infestationCareer ? {infestationCareerV1: infestationCareer} : {}),
    ...(infestationBestiary ? {infestationBestiaryV1: infestationBestiary} : {}),
    ...(ritesClosed.length ? {infestationRitesClosedV1: ritesClosed} : {}),
    ...(campaignFlags.length ? {infestationCampaignFlagsV1: campaignFlags} : {}),
    ...(infestationWorn ? {infestationWornV1: infestationWorn} : {}),
  };
}

/** A stored game of the « Infestation » mode: an object of version 1 that names its island (the mode checks the rest when it resumes). */
function isFreeHuntNights(raw: unknown): boolean {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const value = raw as Record<string, unknown>, night = (item: unknown) => item === null || (typeof item === "number" && Number.isInteger(item) && Math.abs(item) < 1e7);
  return night(value.lastRollNight) && night(value.lastEventNight);
}
function isInfestationSave(raw: unknown): boolean {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const value = raw as Record<string, unknown>;
  return value.version === 1 && typeof value.islandId === "string" && value.islandId.length <= 40 && !!value.game && typeof value.game === "object";
}

/** Reputation level 1 to 10 from the honor thresholds, less the levels lost to grave faults. */
export function islesReputationV1(profile: IslesProfileV1, thresholds: number[]): number {
  let level = 0;
  thresholds.forEach((threshold, index) => { if (profile.honor >= threshold) level = index + 1; });
  return Math.max(1, level - profile.reputationPenalty);
}

/** Minimal storage interface (window.localStorage in the game, a map in the tests). */
export interface IslesStorageV1 { getItem(key: string): string | null; setItem(key: string, value: string): void }

export function loadIslesProfileV1(storage: IslesStorageV1 | null): {profile: IslesProfileV1; warning: string | null} {
  if (!storage) return {profile: defaultIslesProfileV1(), warning: "Stockage local indisponible : la progression des Îles ne sera pas gardée."};
  try {
    const text = storage.getItem(ISLES_PROFILE_KEY_V1);
    if (!text) return {profile: defaultIslesProfileV1(), warning: null};
    const profile = migrateIslesProfileV1(JSON.parse(text));
    return {profile, warning: profile.biomasksV1 !== undefined && !normalizeIslesBiomasksV1(profile.biomasksV1)
      ? ISLES_BIOMASK_UNAVAILABLE_V1 : null};
  } catch {
    return {profile: defaultIslesProfileV1(), warning: "Profil des Îles illisible : une nouvelle progression commence."};
  }
}

export function saveIslesProfileV1(storage: IslesStorageV1 | null, profile: IslesProfileV1): boolean {
  if (!storage) return false;
  try {
    const text = JSON.stringify(migrateIslesProfileV1(profile));
    storage.setItem(ISLES_PROFILE_KEY_V1, text);
    // A storage shim may silently drop a write or fail during confirmation.
    // Only the exact durable document permits the host to clear its dirty flag.
    return storage.getItem(ISLES_PROFILE_KEY_V1) === text;
  } catch {
    return false;
  }
}
