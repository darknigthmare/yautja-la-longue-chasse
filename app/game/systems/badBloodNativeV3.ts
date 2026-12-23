/** Original adults and ambushes for La Longue Chasse. The native hunt host
 * owns combat; this module owns identities, durable facts and their aftermath. */
import { DIFFICULTY_BY_ID, MISSION_BY_ID } from "../data";
import type { DifficultyId, HunterAppearance, MissionDefinition, SaveGame } from "../types";
import { activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { chronicleRankAtLeast, getChronicleRank } from "./clanChronicle";
import { huntCustomLevelBindingV1, validateHuntCustomLevelV1, type HuntCustomLevelBindingV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import { normalizeJusticeProgress, recordYautjaPredationV2, type JusticePredationCaseV2 } from "./justice";
import { hardcoreStatusV155, isNativePredationDeathPlaceV3, normalizeHardcoreV155, recordHardcoreDeathV155,
  type NativePredationDeathPlaceV3 } from "./hardcoreV155";
import type { SurfaceMaterial } from "./worldBlueprints";

export const NATIVE_PREDATION_SNAPSHOT_MAX_BYTES_V3 = 192 * 1024;
export const NATIVE_PREDATION_ASSAULT_LOSS_V3 = 120;
export const NATIVE_PREDATION_MURDER_LOSS_V3 = 380;
export const NATIVE_PREDATION_TARGET_IDS_V3 = ["NBP-01", "NBP-02", "NBP-03", "NBP-04"] as const;
export type NativePredationTargetIdV3 = typeof NATIVE_PREDATION_TARGET_IDS_V3[number];
export interface NativePredationTargetV3 {
  id: NativePredationTargetIdV3; caseId: JusticePredationCaseV2; name: string; clan: string;
  role: string; place: string; brief: string; response: string; maxHealth: number; damage: number;
  moveSpeed: number; appearance: HunterAppearance; backdrop: NonNullable<HuntCustomLevelV1["backdrop"]>;
  material: SurfaceMaterial; accent: string;
}
const look = (bodyMorphId: HunterAppearance["bodyMorphId"], skinId: HunterAppearance["skinId"], biomaskId: HunterAppearance["biomaskId"],
  dreadStyleId: HunterAppearance["dreadStyleId"], armorStyleId: HunterAppearance["armorStyleId"],
  armorTintId: HunterAppearance["armorTintId"]): HunterAppearance => ({ presetId: "custom", bodyMorphId, skinId,
  headStyleId: "legacy-clan", biomaskId, dreadStyleId, dreadTintId: "obsidian", armorStyleId, armorTintId,
  trophyAdornmentId: "none", laserColorId: "amber" });
export const NATIVE_PREDATION_TARGETS_V3: readonly NativePredationTargetV3[] = [
  { id: "NBP-01", caseId: "predation-native01", name: "Tharak-Vel", clan: "Garde des Scories", role: "Veilleur adulte des relais",
    place: "Le relais des Trois Dalles", maxHealth: 420, damage: 19, moveSpeed: 155, material: "basalt", accent: "#d2a16a",
    appearance: look("young", "ochre-mottle", "clan-cuivre-remparts", "ringed", "city", "bronze"),
    backdrop: { variant: "ash-plain", palette: { sky: "#252127", far: "#423b3d", near: "#665346", accent: "#d2a16a" } },
    brief: "Tharak revient de la réparation des relais du col. Il garde ouverte la liaison de son masque avec son poste. Aucun duel, mandat ou guerre ne vous oppose. Tu peux traverser le secteur sans l’attaquer ; ton premier coup volontaire lui donnera un assaillant identifiable.",
    response: "Tharak transmet le coup au relais, déploie ses lames et reprend l’appui qui ferme ton approche." },
  { id: "NBP-02", caseId: "predation-native02", name: "Sha-Rek", clan: "Guetteurs du Ressac", role: "Porteuse adulte des haltes côtières",
    place: "La corniche du Goulet salé", maxHealth: 390, damage: 18, moveSpeed: 185, material: "sand", accent: "#8ab5b6",
    appearance: look("feral", "sand-mottle", "clan-os-grave", "feral", "feral", "bronze"),
    backdrop: { variant: "shore-cliffs", palette: { sky: "#243d48", far: "#4a6970", near: "#776c57", accent: "#8ab5b6" } },
    brief: "Sha-Rek suit le passage entre les haltes de la côte. Son masque relaie sa position à la station du goulet. Elle ne chasse pas les visiteurs de cette route. Attaquer pour ses pièces reste ton choix ; elle cherchera ensuite à reprendre de la distance pour te voir venir.",
    response: "Sha-Rek envoie sa détresse à la station du goulet. Elle se décale sur la corniche et suit ton dernier appui visible." },
  { id: "NBP-03", caseId: "predation-native03", name: "Orvash-Kel", clan: "Porteurs du Basalte", role: "Forgeron adulte de retour au clan",
    place: "La galerie des Supports fendus", maxHealth: 530, damage: 23, moveSpeed: 140, material: "stone", accent: "#af987b",
    appearance: look("super", "copper-mottle", "clan-entrelacs-forge", "braided", "super", "gunmetal"),
    backdrop: { variant: "high-massif", palette: { sky: "#202930", far: "#47545a", near: "#625950", accent: "#af987b" } },
    brief: "Orvash rentre aux forges par une galerie de maintenance. La liaison de son masque rejoint la borne de son atelier. Il ne te défie pas. Sa force ne vaut pas une autorisation de chasse ; après une agression il défendra le passage en choisissant les angles où ses lames portent.",
    response: "L’atelier reçoit la transmission d’Orvash. Il abaisse son centre de gravité et te barre le prochain appui." },
  { id: "NBP-04", caseId: "predation-native04", name: "Keshra-Tal", clan: "Veilleurs des Crêtes", role: "Guide adulte du passage haut",
    place: "Le col des Bannières usées", maxHealth: 450, damage: 20, moveSpeed: 175, material: "snow", accent: "#9bbdc8",
    appearance: look("huntress", "ivory-mottle", "clan-voile-argent", "huntress", "classic", "gunmetal"),
    backdrop: { variant: "high-massif", palette: { sky: "#273d50", far: "#667f91", near: "#a4aaa9", accent: "#9bbdc8" } },
    brief: "Keshra vérifie les passages du col avant le retour d’un groupe. Son masque reste relié à la halte haute. Elle laisse les chasseurs traverser. Si tu choisis de l’attaquer, sa réponse protège d’abord l’issue ; elle ne reçoit pas pour autant ta position derrière chaque paroi.",
    response: "Keshra appelle la halte haute et relève sa garde. Elle suit ce que ton mouvement et tes armes lui permettent réellement de percevoir." },
];
export const nativePredationTargetV3 = (id: string): NativePredationTargetV3 | null => NATIVE_PREDATION_TARGETS_V3.find(t => t.id === id) ?? null;
export function nativePredationAppearanceV3(id: string): HunterAppearance | null {
  const target = nativePredationTargetV3(id); return target ? { ...target.appearance } : null;
}
export interface NativePredationHuntV3 {
  target: NativePredationTargetV3; mission: MissionDefinition; level: HuntCustomLevelV1;
  encounterRun: 1; errors: readonly string[];
}
const huntCache = new Map<string, NativePredationHuntV3>();
/** Host MissionId is a mechanical envelope only. Never feed its result to
 * applyMissionResult: no campaign victory, prey credit or apprentice proof. */
export function createBadBloodNativeHuntV3(targetId: string): NativePredationHuntV3 | null {
  const target = nativePredationTargetV3(targetId); if (!target) return null;
  const cached = huntCache.get(targetId); if (cached) return cached;
  const index = NATIVE_PREDATION_TARGET_IDS_V3.indexOf(target.id), id = `bad-blood-native-v3-${index + 1}`;
  const width = 3920 + index * 160, arenaX = width - 1220, extractionX = width - 120;
  const base = MISSION_BY_ID["volcano-bad-blood"];
  const mission: MissionDefinition = { ...base, title: target.place, subtitle: `Approche libre · ${target.name}`,
    planetName: "Yautja Prime", targetName: target.name, targetKind: "yautja", briefing: target.brief,
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [], honorRules: [], enemyWaves: [],
    palette: { ...base.palette, sky: target.backdrop.palette!.sky!, haze: target.backdrop.palette!.far!,
      ground: target.backdrop.palette!.near!, platform: target.backdrop.palette!.near!, accent: target.accent, danger: "#d95d54" },
    objectives: [{ id: `${id}-return`, label: "Rejoindre la sortie du secteur", description: "Le retour reste possible sans agresser ce chasseur.", kind: "extract", required: true, targetCount: 1, honorBonus: 0 }],
    boss: { ...base.boss, name: target.name, title: target.role, maxHealth: target.maxHealth, moveSpeed: target.moveSpeed,
      color: target.accent, trophyWindowSeconds: 0,
      attacks: [{ id: `${id}-blades`, label: "Riposte aux lames", damage: target.damage, cooldownSeconds: 1.65,
        rangePx: 130, telegraphMs: 480, behavior: "melee" }],
      phases: [{ id: `${id}-defense`, label: "Défendre le passage", startsAtHealthRatio: 1,
        behavior: "Répondre à une agression établie en suivant les indices perçus.", hazard: "Les corniches et couverts restent ceux du terrain.", speedMultiplier: 1, damageMultiplier: 1 }] },
    trophy: { ...base.trophy, id: `${id}-no-legitimate-trophy`, name: "Aucun trophée légitime", targetName: target.name,
      description: "Cette rencontre n’attribue ni trophée de rite ni mérite de chasse." },
    debrief: { success: "Le retour a été constaté. Le registre conserve seulement les actes réellement accomplis.", failureHint: "La blessure du chasseur et le sort de la cible ne sont pas effacés par le rapport.", nextLead: "Les transmissions reçues suivent la procédure du clan." },
  };
  const ledges = [[690, 480, 300], [1180, 390, 350], [1710, 480, 330], [arenaX + 200, 465, 280]];
  const level: HuntCustomLevelV1 = { id, backdrop: target.backdrop, world: {
    missionId: mission.id, biome: mission.biome, width, height: 720, floorY: 624,
    spawn: { x: 160, y: 624 }, extraction: { x: extractionX, y: 624 },
    bossArena: { x: arenaX, y: 150, width: 900, height: 474 },
    wind: { seed: 301 + index, baseX: index === 1 ? -28 : 15, baseY: 0, gustStrength: 20 + index * 5, gustPeriodSeconds: 9, verticalTurbulence: 0 },
    platforms: ledges.map(([x, y, w], n) => ({ id: `${id}-ledge-${n}`, x: x + (n < 3 ? index * 45 : 0), y, width: w, height: 28,
      material: target.material, routeId: "ground", collision: "one-way", noiseMultiplier: 1, trackPersistence: 12 })),
    climbables: [{ id: `${id}-ascent`, kind: "rock-face", x: 1150 + index * 45, y: 390, width: 46, height: 234,
      routeId: "ground", climbSpeedMultiplier: 1, staminaPerSecond: 4, dismounts: [{ x: 1225 + index * 45, y: 390 }] }],
    hazards: [],
    covers: [920 + index * 40, 2140 + index * 30, arenaX + 575].map((x, n) => ({ id: `${id}-cover-${n}`, x, y: 550, width: 110, height: 74,
      routeId: "ground", protection: .8, approach: "either", destructible: false, solid: true })),
    surfaces: [{ id: `${id}-floor`, x: 0, y: 624, width, height: 96, material: target.material,
      footprintPersistenceSeconds: 18, scentRetention: .6, movementMultiplier: 1, baseNoise: .15, mudDepth: 0 }],
    routes: [{ id: "ground", label: "Passage et corniches", startX: 0, endX: width,
      waypointIds: [...ledges.map((_, n) => `${id}-ledge-${n}`), `${id}-ascent`], requirements: ["none"], advantages: ["high-ground", "stealth"], risk: 2 }], trapSockets: [],
  } };
  const result: NativePredationHuntV3 = { target, mission, level, encounterRun: 1,
    errors: validateHuntCustomLevelV1(level, { missionId: mission.id, recoverCount: 0, checkpointCount: 4, waveIds: [] }) };
  huntCache.set(targetId, result); return result;
}

export interface NativePredationStrikeV3 {
  targetId: NativePredationTargetIdV3; enemyId: "mission-boss"; attacker: "player";
  healthBefore: number; healthAfter: number; maxHealth: number; elapsed: number; consent: true;
}
export interface NativePredationPersistenceV3 { snapshot: JsonObject; retryCheckpoint: null; elapsed: number }
export interface NativePredationResultV3 {
  outcome: "success" | "failed" | "abandoned"; elapsedSeconds: number; extracted: boolean; targetHealth: number; playerHealth: number;
}
export interface NativePredationRecordV3 {
  runId: string; targetId: NativePredationTargetIdV3; difficultyId: DifficultyId; levelBinding: HuntCustomLevelBindingV1;
  maxHealth: number; assault: NativePredationStrikeV3 | null; murder: NativePredationStrikeV3 | null; result: NativePredationResultV3;
  /** Real recorded time of the player's terminal Hardcore death, if any. */
  hunterDiedAt?: string;
}
export interface NativePredationRunV3 extends Omit<NativePredationRecordV3, "result" | "hunterDiedAt"> {
  persistence: NativePredationPersistenceV3 | null; result: NativePredationResultV3 | null;
}
export type BadBloodNativeCommandV3 =
  | { type: "start"; targetId: NativePredationTargetIdV3; expectedRevision: number }
  | { type: "checkpoint"; runId: string; persistence: NativePredationPersistenceV3; expectedRevision: number }
  | { type: "strike"; runId: string; strike: NativePredationStrikeV3; persistence: NativePredationPersistenceV3; expectedRevision: number }
  | { type: "finish"; runId: string; result: NativePredationResultV3; persistence: NativePredationPersistenceV3; at?: string; expectedRevision: number }
  | { type: "settle"; runId: string; expectedRevision: number };
export interface BadBloodNativeStateV3 {
  version: 3; ownerCreatedAt: string; revision: number; active: NativePredationRunV3 | null;
  records: NativePredationRecordV3[]; peacefulReturns: number; lastCommand: BadBloodNativeCommandV3;
}
type NativeSave = SaveGame & { badBloodNativeV3?: BadBloodNativeStateV3 | null };
export type BadBloodNativeResultV3 = { ok: true; save: SaveGame; message: string } | { ok: false; message: string };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const int = (v: unknown): v is number => finite(v) && Number.isSafeInteger(v);
const keys = (v: Record<string, unknown>, names: readonly string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const difficulty = (v: unknown): v is DifficultyId => typeof v === "string" && Object.hasOwn(DIFFICULTY_BY_ID, v);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const iso = (v: unknown): v is string => typeof v === "string" && v.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v));
export const nativePredationDeathPlaceV3 = (targetId: NativePredationTargetIdV3): NativePredationDeathPlaceV3 =>
  `native-predation-${targetId.toLowerCase()}` as NativePredationDeathPlaceV3;
function archiveRun(run: NativePredationRunV3, hunterDiedAt?: string): NativePredationRecordV3 {
  return { runId: run.runId, targetId: run.targetId, difficultyId: run.difficultyId,
    levelBinding: clone(run.levelBinding), maxHealth: run.maxHealth, assault: clone(run.assault), murder: clone(run.murder),
    result: clone(run.result!), ...(hunterDiedAt === undefined ? {} : { hunterDiedAt }) };
}
function validStrike(v: unknown, run: Pick<NativePredationRunV3, "targetId" | "maxHealth">): v is NativePredationStrikeV3 {
  return plain(v) && keys(v, ["targetId", "enemyId", "attacker", "healthBefore", "healthAfter", "maxHealth", "elapsed", "consent"]) &&
    v.targetId === run.targetId && v.enemyId === "mission-boss" && v.attacker === "player" && v.consent === true &&
    v.maxHealth === run.maxHealth && finite(v.healthBefore) && v.healthBefore > 0 && v.healthBefore <= run.maxHealth &&
    finite(v.healthAfter) && v.healthAfter < v.healthBefore && finite(v.elapsed) && v.elapsed <= 86400;
}
function validResult(v: unknown, run: Pick<NativePredationRunV3, "maxHealth" | "assault" | "murder">): v is NativePredationResultV3 {
  if (!plain(v) || !keys(v, ["outcome", "elapsedSeconds", "extracted", "targetHealth", "playerHealth"]) ||
    !["success", "failed", "abandoned"].includes(v.outcome as string) || !finite(v.elapsedSeconds) || v.elapsedSeconds > 86400 ||
    typeof v.extracted !== "boolean" || !finite(v.targetHealth) || v.targetHealth > run.maxHealth || !finite(v.playerHealth)) return false;
  if ((v.targetHealth === 0) !== !!run.murder || !run.assault && v.targetHealth !== run.maxHealth) return false;
  if (v.outcome === "success") return v.extracted && v.playerHealth > 0;
  if (v.extracted) return false;
  return v.outcome === "failed" ? v.playerHealth === 0 : v.playerHealth > 0;
}
/** Checks the native body's identity and causal facts. HuntCanvas additionally
 * validates its complete physics snapshot before mounting/resuming it. */
export function nativePredationPersistenceValidV3(raw: unknown, run: NativePredationRunV3): raw is NativePredationPersistenceV3 {
  if (!isBoundedJsonValue(raw) || !plain(raw) || !keys(raw, ["snapshot", "retryCheckpoint", "elapsed"]) ||
    raw.retryCheckpoint !== null || !finite(raw.elapsed) || raw.elapsed > 86400 || !plain(raw.snapshot) ||
    new TextEncoder().encode(JSON.stringify(raw)).byteLength > NATIVE_PREDATION_SNAPSHOT_MAX_BYTES_V3) return false;
  const s = raw.snapshot, c = s.checkpoint;
  if (s.version !== 1 || !int(s.nextCheckpointIndex) || !plain(c) ||
    s.checksum !== activeHuntSnapshotChecksum(JSON.stringify(c)) || c.elapsed !== raw.elapsed ||
    !same(c.customLevelV1, run.levelBinding) || !plain(c.badBloodNativeV3) || !plain(c.boss) || !plain(c.player)) return false;
  const marker = c.badBloodNativeV3, boss = c.boss, player = c.player;
  if (marker.runId !== run.runId || marker.targetId !== run.targetId || typeof marker.consent !== "boolean" ||
    marker.assault !== !!run.assault || marker.killed !== !!run.murder || boss.id !== "mission-boss" ||
    boss.maxHealth !== run.maxHealth || !finite(boss.health) || boss.health > run.maxHealth || boss.alive !== (boss.health > 0) ||
    !finite(player.health) || !finite(player.maxHealth) || player.maxHealth <= 0 || player.health > player.maxHealth ||
    !finite(player.x) || !finite(player.y) || !finite(player.width) || !finite(player.height)) return false;
  if (!run.assault && boss.health !== run.maxHealth || run.assault && (!marker.consent || boss.health > run.assault.healthAfter) ||
    (boss.health === 0) !== !!run.murder || raw.elapsed < (run.murder?.elapsed ?? run.assault?.elapsed ?? 0)) return false;
  return true;
}
function validRun(raw: unknown, owner: string, active: true): raw is NativePredationRunV3;
function validRun(raw: unknown, owner: string, active: false): raw is NativePredationRecordV3;
function validRun(raw: unknown, owner: string, active: boolean): raw is NativePredationRunV3 | NativePredationRecordV3 {
  if (!plain(raw) || !keys(raw, ["runId", "targetId", "difficultyId", "levelBinding", "maxHealth", "assault", "murder", "result", ...(active ? ["persistence"] : raw.hunterDiedAt === undefined ? [] : ["hunterDiedAt"])]) ||
    typeof raw.targetId !== "string" || !nativePredationTargetV3(raw.targetId) || typeof raw.runId !== "string" ||
    !raw.runId.startsWith(`bbn3-${activeHuntSnapshotChecksum(owner)}-`) || raw.runId.length > 100 || !difficulty(raw.difficultyId)) return false;
  const hunt = createBadBloodNativeHuntV3(raw.targetId)!;
  if (!same(raw.levelBinding, huntCustomLevelBindingV1(hunt.level)) || raw.maxHealth !== hunt.target.maxHealth * DIFFICULTY_BY_ID[raw.difficultyId].enemyHealthMultiplier) return false;
  const run = raw as unknown as NativePredationRunV3;
  if (raw.assault !== null && (!validStrike(raw.assault, run) || raw.assault.healthBefore !== run.maxHealth)) return false;
  if (raw.murder !== null && (!run.assault || !validStrike(raw.murder, run) || raw.murder.healthAfter !== 0 ||
    raw.murder.elapsed < run.assault.elapsed || raw.murder.healthBefore > run.assault.healthAfter && !same(raw.murder, raw.assault))) return false;
  if (run.assault?.healthAfter === 0 && !same(run.assault, run.murder)) return false;
  if (raw.result !== null && (!validResult(raw.result, run) || raw.result.elapsedSeconds < (run.murder?.elapsed ?? run.assault?.elapsed ?? 0))) return false;
  if (!active && (!run.result || !run.assault && raw.hunterDiedAt === undefined)) return false;
  if (!active && raw.hunterDiedAt !== undefined && (!iso(raw.hunterDiedAt) || !run.result || run.result.outcome !== "failed" || run.result.playerHealth !== 0)) return false;
  if (active && raw.persistence !== null && !nativePredationPersistenceValidV3(raw.persistence, run)) return false;
  if (active && (run.assault || run.result) && raw.persistence === null) return false;
  return true;
}
function validCommand(raw: unknown): raw is BadBloodNativeCommandV3 {
  if (!isBoundedJsonValue(raw) || !plain(raw) || !int(raw.expectedRevision)) return false;
  if (raw.type === "start") return keys(raw, ["type", "targetId", "expectedRevision"]) && typeof raw.targetId === "string" && !!nativePredationTargetV3(raw.targetId);
  if (typeof raw.runId !== "string") return false;
  if (raw.type === "settle") return keys(raw, ["type", "runId", "expectedRevision"]);
  if (raw.type === "checkpoint") return keys(raw, ["type", "runId", "persistence", "expectedRevision"]);
  if (raw.type === "strike") return keys(raw, ["type", "runId", "strike", "persistence", "expectedRevision"]);
  return raw.type === "finish" && keys(raw, ["type", "runId", "result", "persistence", "expectedRevision", ...(raw.at === undefined ? [] : ["at"])]) &&
    (raw.at === undefined || iso(raw.at));
}
// Read from unknown so the JSON index signature does not intersect the command
// discriminant or erase its typed persistence object during control-flow analysis.
const readCommand = (raw: unknown): BadBloodNativeCommandV3 | null => validCommand(raw) ? raw : null;
const readRecord = (raw: unknown, owner: string): NativePredationRecordV3 | null => validRun(raw, owner, false) ? raw : null;
const readActiveRun = (raw: unknown, owner: string): NativePredationRunV3 | null => validRun(raw, owner, true) ? raw : null;
export function inspectBadBloodNativeV3(raw: unknown, ownerCreatedAt: string): { status: "absent" | "valid" | "future-version" | "invalid-save"; state: BadBloodNativeStateV3 | null } {
  if (raw == null) return { status: "absent", state: null };
  const invalid = { status: "invalid-save" as const, state: null };
  if (!isBoundedJsonValue(raw) || !plain(raw)) return invalid;
  if (typeof raw.version === "number" && raw.version > 3) return { status: "future-version", state: null };
  const command = readCommand(raw.lastCommand);
  if (!keys(raw, ["version", "ownerCreatedAt", "revision", "active", "records", "peacefulReturns", "lastCommand"]) ||
    raw.version !== 3 || raw.ownerCreatedAt !== ownerCreatedAt || !int(raw.revision) || raw.revision < 1 ||
    !int(raw.peacefulReturns) || !command || command.expectedRevision !== raw.revision - 1 ||
    !Array.isArray(raw.records) || raw.records.length > 4) return invalid;
  const seen = new Set<string>(), records: NativePredationRecordV3[] = [];
  for (const candidate of raw.records) {
    const record = readRecord(candidate, ownerCreatedAt);
    if (!record || seen.has(record.targetId)) return invalid;
    seen.add(record.targetId); records.push(record);
  }
  const active = raw.active === null ? null : readActiveRun(raw.active, ownerCreatedAt);
  if (raw.active !== null && (!active || seen.has(active.targetId))) return invalid;
  const terminal = records.filter(record => record.hunterDiedAt !== undefined);
  if (terminal.length) {
    const record = terminal[0];
    if (terminal.length !== 1 || active !== null || command.type !== "finish" || command.runId !== record.runId ||
        command.at !== record.hunterDiedAt || !same(command.result, record.result) ||
        !nativePredationPersistenceValidV3(command.persistence, { ...record, persistence: command.persistence }) ||
        command.persistence.elapsed !== record.result.elapsedSeconds ||
        ((command.persistence.snapshot.checkpoint as JsonObject).player as JsonObject).health !== 0 ||
        ((command.persistence.snapshot.checkpoint as JsonObject).boss as JsonObject).health !== record.result.targetHealth) return invalid;
  }
  const state: BadBloodNativeStateV3 = { version: 3, ownerCreatedAt, revision: raw.revision, active, records,
    peacefulReturns: raw.peacefulReturns, lastCommand: command };
  return { status: "valid", state: clone(state) };
}
const closed = (save: SaveGame) => !!save.hardcoreV155?.death || !!save.blackGodV162?.sacrifice || !!save.exileFinaleV1?.lastHunt || !!save.lifePathsV1?.retirement;
const competingActivity = (save: SaveGame) => !!(save.lifePathsV1?.active || save.apprenticeMentorshipV2?.active || save.badBloodPredationV2?.active ||
  save.spaceRoutesV159?.trip || save.planetArrivalRun || save.reserveHuntV1?.active ||
  save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== "settled" ||
  save.companionResidence?.members.some(member => member.deployment));
function startReason(save: NativeSave, state: BadBloodNativeStateV3 | null): string | null {
  if (closed(save)) return "Cette vie est close ; ses actes restent dans la chronique.";
  if (["invalid", "future"].includes(hardcoreStatusV155(save))) return "Le registre Hardcore doit être relu avant une sortie.";
  if (state?.active) return "Termine la sortie native déjà engagée.";
  if (normalizeJusticeProgress(save.justice).detention) return "La détention ne permet pas ce départ.";
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.acquiredRankIdV166 ?? save.profile.rankId;
  if (!chronicleRankAtLeast(rank, "blooded")) return "Le rite Blooded doit être reconnu avant une sortie autonome.";
  if (competingActivity(save)) return "Termine la sortie, le voyage ou l’accompagnement en cours.";
  return null;
}
export function getBadBloodNativeViewV3(save: SaveGame) {
  const inspection = inspectBadBloodNativeV3((save as NativeSave).badBloodNativeV3, save.createdAt), state = inspection.state;
  const lockedReason = inspection.status === "future-version" ? "Ce parcours appartient à une version plus récente." :
    inspection.status === "invalid-save" ? "Le parcours est protégé ; aucune rencontre ne sera remplacée." : null;
  const reason = lockedReason ?? startReason(save, state);
  return { state, revision: state?.revision ?? 0, active: state?.active ?? null, lockedReason, startReason: reason,
    targets: NATIVE_PREDATION_TARGETS_V3.map(target => { const record = state?.records.find(r => r.targetId === target.id);
      const current = state?.active?.targetId === target.id ? state.active : null;
      return { ...target, available: !reason && !record, outcome: record ? record.murder ? "killed" : record.assault ? "survived" : "unharmed" : current?.murder ? "killed" : current?.assault ? "active" : "unmet",
        reason: record ? record.murder ? "Ce chasseur est mort. Aucun nouvel exemplaire ne réapparaît." : record.assault ? "Ce chasseur a quitté le passage sous protection." : "Ta vie s’est achevée dans ce passage sans agression contre cette personne." : reason }; }),
    assaults: (state?.records.filter(r => r.assault).length ?? 0) + (state?.active?.assault ? 1 : 0),
    murders: (state?.records.filter(r => r.murder).length ?? 0) + (state?.active?.murder ? 1 : 0),
  };
}
export function actBadBloodNativeV3(rawSave: SaveGame, command: BadBloodNativeCommandV3): BadBloodNativeResultV3 {
  const save = rawSave as NativeSave, refuse = (message: string): BadBloodNativeResultV3 => ({ ok: false, message });
  if (!validCommand(command)) return refuse("Ordre de sortie native invalide.");
  const inspected = inspectBadBloodNativeV3(save.badBloodNativeV3, save.createdAt), previous = inspected.state;
  if (!["absent", "valid"].includes(inspected.status)) return refuse("Le parcours sauvegardé est protégé.");
  if (command.expectedRevision !== (previous?.revision ?? 0)) return refuse("La situation a changé ; relis la dernière sauvegarde.");
  if ((previous?.revision ?? 0) >= Number.MAX_SAFE_INTEGER - 1) return refuse("La chronique ne peut plus recevoir cette action.");
  const state: BadBloodNativeStateV3 = previous ? { ...clone(previous), revision: previous.revision + 1, lastCommand: clone(command) } :
    { version: 3, ownerCreatedAt: save.createdAt, revision: 1, active: null, records: [], peacefulReturns: 0, lastCommand: clone(command) };
  let next: NativeSave = { ...save, badBloodNativeV3: state };
  const done = (message: string): BadBloodNativeResultV3 => ({ ok: true, save: next, message });
  if (command.type === "start") {
    const reason = startReason(save, previous); if (reason) return refuse(reason);
    if (previous?.records.some(r => r.targetId === command.targetId)) return refuse("La rencontre de cette personne est close.");
    const hunt = createBadBloodNativeHuntV3(command.targetId)!;
    const levelBinding = huntCustomLevelBindingV1(hunt.level);
    if (hunt.errors.length || !levelBinding) return refuse("Le terrain ne permet pas ce départ.");
    const difficultyId = save.settings.difficultyId;
    state.active = { targetId: command.targetId, runId: `bbn3-${activeHuntSnapshotChecksum(save.createdAt)}-${state.revision}-${command.targetId.toLowerCase()}`,
      difficultyId, levelBinding, maxHealth: hunt.target.maxHealth * DIFFICULTY_BY_ID[difficultyId].enemyHealthMultiplier,
      assault: null, murder: null, persistence: null, result: null };
    return done(`Approche de ${hunt.target.name}. La présence seule n’est pas un crime. Le premier coup exigera ton choix.`);
  }
  const run = state.active;
  if (!run || run.runId !== command.runId) return refuse("Cette commande ne correspond pas à la sortie active.");
  if (command.type === "settle") {
    if (!run.result) return refuse("Le retour ou l’échec doit être constaté avant le compte rendu.");
    if (run.assault) state.records.push(archiveRun(run));
    else if (run.result.extracted) state.peacefulReturns++;
    state.active = null;
    return done(run.assault ? "Le sort du chasseur et les faits transmis restent au registre. Aucun mérite de chasse ni trophée de rite n’est attribué." : "Sortie close sans agression. Aucun crime ni butin n’a été créé.");
  }
  if (run.result) return refuse("Le rapport attend son enregistrement ; le terrain ne peut plus avancer.");
  if (closed(save) && command.type !== "finish") return refuse("Cette vie ne peut plus poursuivre une sortie.");
  if (command.type !== "finish" && (competingActivity(save) || normalizeJusticeProgress(save.justice).detention))
    return refuse("La sortie est suspendue par une autre activité ou une détention ; seul son retour peut être consigné.");
  const previousElapsed = run.persistence?.elapsed ?? 0;
  if (command.type === "strike") {
    const hit = command.strike;
    if (!validStrike(hit, run) || hit.elapsed < previousElapsed || run.murder ||
      (!run.assault && hit.healthBefore !== run.maxHealth) || (run.assault && hit.healthAfter !== 0)) return refuse("Ce coup ne correspond pas à une première agression ou à une mort réelle.");
    if (run.persistence) {
      const oldBoss = run.persistence.snapshot.checkpoint as JsonObject;
      const health = (oldBoss.boss as JsonObject).health as number;
      if (hit.healthBefore > health) return refuse("Le coup ne peut pas restaurer une résistance déjà perdue.");
    }
    const first = !run.assault;
    if (first) run.assault = clone(hit);
    if (hit.healthAfter === 0) run.murder = clone(hit);
    if (!nativePredationPersistenceValidV3(command.persistence, run) ||
      ((command.persistence.snapshot.checkpoint as JsonObject).boss as JsonObject).health !== hit.healthAfter || command.persistence.elapsed !== hit.elapsed)
      return refuse("Le relevé du coup ne correspond pas au corps et au terrain sauvegardés.");
    run.persistence = clone(command.persistence);
    const target = nativePredationTargetV3(run.targetId)!;
    next = { ...next, justice: recordYautjaPredationV2(save.justice, { caseId: target.caseId, context: "unprovoked-ambush", result: run.murder ? "killed" : "attacked" }),
      profile: { ...save.profile, honor: Math.max(0, save.profile.honor - (first ? NATIVE_PREDATION_ASSAULT_LOSS_V3 : 0) - (run.murder ? NATIVE_PREDATION_MURDER_LOSS_V3 : 0)) } };
    return done(run.murder ? `${target.name} est mort. La transmission du masque conserve l’auteur du coup.` : target.response);
  }
  if (!nativePredationPersistenceValidV3(command.persistence, run) || command.persistence.elapsed < previousElapsed)
    return refuse("Le relevé natif est incohérent ou antérieur au dernier état conservé.");
  if (run.persistence) {
    const old = run.persistence.snapshot.checkpoint as JsonObject, current = command.persistence.snapshot.checkpoint as JsonObject;
    if (((current.boss as JsonObject).health as number) > ((old.boss as JsonObject).health as number)) return refuse("La cible ne peut pas récupérer une résistance perdue par une reprise.");
  }
  run.persistence = clone(command.persistence);
  if (command.type === "checkpoint") return done("Position et actes conservés dans le même parcours.");
  const report = command.result, cp = command.persistence.snapshot.checkpoint as JsonObject;
  const boss = cp.boss as JsonObject, player = cp.player as JsonObject;
  if (!validResult(report, run) || report.elapsedSeconds !== command.persistence.elapsed || report.targetHealth !== boss.health || report.playerHealth !== player.health)
    return refuse("Le rapport ne correspond pas aux corps du dernier relevé.");
  if (report.extracted) {
    const world = createBadBloodNativeHuntV3(run.targetId)!.level.world;
    const marker = cp.badBloodNativeV3 as JsonObject;
    if (marker.extracted !== true || Math.abs((player.x as number) + (player.width as number) / 2 - world.extraction.x) > 160)
      return refuse("La sortie physique du secteur n’a pas été constatée.");
  }
  run.result = clone(report);
  if (report.outcome === "failed" && save.hardcoreV155 != null) {
    if (hardcoreStatusV155(save) !== "alive" || !iso(command.at))
      return refuse("La mort Hardcore exige le registre vivant et l’horodatage réel de ce rapport.");
    const recorded = recordHardcoreDeathV155(save, nativePredationDeathPlaceV3(run.targetId), command.at);
    if (!recorded.ok) return refuse(recorded.reason);
    state.records.push(archiveRun(run, command.at)); state.active = null;
    next = { ...next, hardcoreV155: recorded.hardcore };
    return done("Mort définitive constatée dans ce passage. La sortie est close ; les actes et le sort de chaque personne restent dans la chronique.");
  }
  return done(report.extracted ? "Sortie atteinte. Le compte rendu attend encore son enregistrement." : "L’opération s’arrête ; les actes déjà transmis restent inscrits.");
}
export function nativePredationJusticeConsistentV3(save: SaveGame): boolean {
  const inspection = inspectBadBloodNativeV3((save as NativeSave).badBloodNativeV3, save.createdAt);
  const death = normalizeHardcoreV155(save.hardcoreV155, save.createdAt)?.death;
  if (inspection.status === "absent") return !isNativePredationDeathPlaceV3(death?.missionId);
  if (inspection.status !== "valid") return false;
  const state = inspection.state!, justice = normalizeJusticeProgress(save.justice);
  const terminal = state.records.filter(record => record.hunterDiedAt !== undefined);
  if (terminal.length > 1 || terminal.length && (state.active !== null || !death ||
      death.missionId !== nativePredationDeathPlaceV3(terminal[0].targetId) || death.diedAt !== terminal[0].hunterDiedAt) ||
      isNativePredationDeathPlaceV3(death?.missionId) && terminal.length !== 1) return false;
  for (const run of [...state.records, ...(state.active ? [state.active] : [])]) {
    if (!run.assault) continue;
    const target = nativePredationTargetV3(run.targetId)!;
    if (justice.declaration !== "bad-blood" || !justice.incidents.some(i => i.id === target.caseId && i.actualOffender === "player" && i.kind === (run.murder ? "yautja-murder" : "yautja-premeditated-assault")) ||
      !justice.evidence.some(e => e.incidentId === target.caseId && e.kind === "victim-mask-record" && e.reliability === "authentic" && e.transmittedTo.includes("homeworld")) ||
      !justice.warrants.some(w => w.incidentId === target.caseId)) return false;
  }
  return true;
}
export function badBloodNativeSuccessorV3(previous: SaveGame, requested: SaveGame): boolean {
  const before = (previous as NativeSave).badBloodNativeV3 ?? null, after = (requested as NativeSave).badBloodNativeV3 ?? null;
  const stable = (expected: SaveGame) => {
    const { playTimeSeconds: previousClock, ...a } = expected.profile;
    const { playTimeSeconds: requestedClock, ...b } = requested.profile;
    return finite(requestedClock) && requestedClock >= previousClock && same(a, b) &&
      same(expected.hardcoreV155, requested.hardcoreV155) &&
      (["inventory", "loadout", "appearance", "statistics", "trophies", "codex", "missionProgress"] as const).every(k => same(expected[k], requested[k]));
  };
  if (same(before, after)) return before === null || nativePredationJusticeConsistentV3(requested) && (!before.active || stable(previous));
  const inspection = inspectBadBloodNativeV3(after, previous.createdAt);
  if (!inspection.state || requested.createdAt !== previous.createdAt) return false;
  const applied = actBadBloodNativeV3(previous, inspection.state.lastCommand);
  return applied.ok && same((applied.save as NativeSave).badBloodNativeV3, inspection.state) && stable(applied.save) &&
    same(normalizeJusticeProgress(applied.save.justice), normalizeJusticeProgress(requested.justice)) && nativePredationJusticeConsistentV3(requested);
}
