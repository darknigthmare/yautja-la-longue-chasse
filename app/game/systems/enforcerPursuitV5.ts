/** Original, bounded interception at an identified clan departure. Justice
 * owns the crimes and warrants; native Canvas owns the physical encounter. */
import { DIFFICULTY_BY_ID, MISSION_BY_ID } from "../data";
import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
import { isShipId, type ShipId } from "../shipCatalogue";
import type { DifficultyId, HunterAppearance, MissionDefinition, MissionId, SaveGame } from "../types";
import { activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { hardcoreStatusV155 } from "./hardcoreV155";
import { huntCustomLevelBindingV1, validateHuntCustomLevelV1, type HuntCustomLevelBindingV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import { applyJusticeAction, normalizeJusticeProgress, type JusticeProgress } from "./justice";
import { createSpaceRoutesV159, normalizeSpaceRoutesV159, spacePersonalShipV159, spaceRouteV159, spaceTripIdV159, SPACE_ROUTES_V159 } from "./spaceRoutesV159";

export const ENFORCER_PURSUIT_LEVEL_ID_V5 = "enforcer-pursuit-v5-clan-departure";
export const ENFORCER_CONTACT_LOSS_SECONDS_V5 = 2;
export const ENFORCER_PURSUIT_SNAPSHOT_LIMIT_V5 = 192 * 1024;
export const ENFORCER_PURSUIT_PROTECTION_V5 = 320;
export const ENFORCER_PURSUIT_NAME_V5 = "Shaal-Keth";
export type EnforcerPursuitDestinationV5 =
  | { kind: "hunt"; originSystemId: string; missionId: MissionId; encounterRun: number }
  | { kind: "space-route"; routeId: string; fromSystemId: string; toSystemId: string; shipId: ShipId; hullInstanceId: string; tripSequence: number };
export type EnforcerPursuitOutcomeV5 = "escaped" | "captured" | "surrendered";
export interface EnforcerPursuitNativeConfigV5 { runId: string; contextKey: string; maxProtection: number }
export interface EnforcerPursuitMarkerV5 extends EnforcerPursuitNativeConfigV5 {
  protection: number; contactLostSeconds: number; retreatSeconds: number; outcome: EnforcerPursuitOutcomeV5 | null;
}
export interface EnforcerPursuitPersistenceV5 { snapshot: JsonObject; retryCheckpoint: null; elapsed: number }
export interface EnforcerPursuitResultV5 {
  outcome: EnforcerPursuitOutcomeV5; elapsedSeconds: number; playerHealth: number;
  protection: number; contactLostSeconds: number; extracted: boolean;
}
export interface EnforcerPursuitRecordV5 {
  runId: string; contextKey: string; destination: EnforcerPursuitDestinationV5; jurisdictionId: "clan-core";
  warrantIds: string[]; warrantFingerprint: string; difficultyId: DifficultyId; maxProtection: number;
  levelBinding: HuntCustomLevelBindingV1; result: EnforcerPursuitResultV5;
}
export interface EnforcerPursuitRunV5 extends Omit<EnforcerPursuitRecordV5, "result"> {
  entered: boolean; persistence: EnforcerPursuitPersistenceV5 | null; result: EnforcerPursuitResultV5 | null;
}
export interface EnforcerPursuitPassageV5 {
  runId: string; destination: EnforcerPursuitDestinationV5; warrantFingerprint: string; consumedBy: string | null;
}
export type EnforcerPursuitCommandV5 =
  | { type: "start"; destination: EnforcerPursuitDestinationV5; expectedRevision: number }
  | { type: "enter"; runId: string; expectedRevision: number }
  | { type: "surrender"; runId: string; expectedRevision: number }
  | { type: "settle"; runId: string; expectedRevision: number }
  | { type: "checkpoint"; runId: string; persistence: EnforcerPursuitPersistenceV5; expectedRevision: number }
  | { type: "finish"; runId: string; result: EnforcerPursuitResultV5; persistence: EnforcerPursuitPersistenceV5; expectedRevision: number }
  | { type: "consume"; destination: EnforcerPursuitDestinationV5; departureRunId: string; expectedRevision: number };
export interface EnforcerPursuitStateV5 {
  version: 5; ownerCreatedAt: string; revision: number; active: EnforcerPursuitRunV5 | null;
  records: EnforcerPursuitRecordV5[]; settledCount: number; passage: EnforcerPursuitPassageV5 | null;
  lastCommand: EnforcerPursuitCommandV5;
}
export type EnforcerPursuitActionResultV5 = { ok: true; save: SaveGame; message: string } | { ok: false; message: string };
type PursuitSave = SaveGame & { enforcerPursuitV5?: EnforcerPursuitStateV5 };
const plain = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, expected: readonly string[]) => Object.keys(value).length === expected.length && expected.every(k => Object.hasOwn(value, k));
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
const integer = (value: unknown): value is number => finite(value) && Number.isSafeInteger(value);
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 160;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const difficulty = (value: unknown): value is DifficultyId => typeof value === "string" && Object.hasOwn(DIFFICULTY_BY_ID, value);
const system = (value: unknown): value is string => typeof value === "string" && GALAXY_SYSTEM_REGISTRY.some(entry => entry.id === value);
const outcome = (value: unknown): value is EnforcerPursuitOutcomeV5 => value === "escaped" || value === "captured" || value === "surrendered";
const closed = (save: SaveGame) => !!save.hardcoreV155?.death || !!save.blackGodV162?.sacrifice || !!save.exileFinaleV1?.lastHunt || !!save.lifePathsV1?.retirement;

export const enforcerAppearanceV5 = (): HunterAppearance => ({ presetId: "custom", bodyMorphId: "classic", skinId: "copper-mottle",
  headStyleId: "legacy-clan", biomaskId: "clan-cuivre-remparts", dreadStyleId: "ringed", dreadTintId: "obsidian",
  armorStyleId: "city", armorTintId: "gunmetal", trophyAdornmentId: "none", laserColorId: "amber" });
let cachedHunt: { mission: MissionDefinition; level: HuntCustomLevelV1; encounterRun: 1; errors: readonly string[] } | null = null;
export function createEnforcerPursuitHuntV5() {
  if (cachedHunt) return cachedHunt;
  const base = MISSION_BY_ID["volcano-bad-blood"], id = ENFORCER_PURSUIT_LEVEL_ID_V5;
  const mission: MissionDefinition = { ...base, title: "La sortie du relais", subtitle: "Interception d’un départ identifié",
    planetName: "Relais des routes alliées", targetName: ENFORCER_PURSUIT_NAME_V5, targetKind: "yautja", prerequisiteMissionId: null,
    briefing: "Le relais a reçu un mandat et identifié ton transpondeur de départ. Shaal-Keth présente les faits, puis cherche à te capturer vivant. Sa protection de capture peut être neutralisée ; sa retraite ne vaut pas une mort. La sortie reste à ta portée si tu romps le contact.",
    baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [], honorRules: [], enemyWaves: [],
    palette: { ...base.palette, sky: "#26313b", haze: "#46535a", ground: "#5d625f", platform: "#71736b", accent: "#b0c5cc", danger: "#dc9463" },
    objectives: [{ id: `${id}-escape`, label: "Atteindre la sortie hors contact", description: "Rejoins le seuil droit après deux secondes sans contact visuel ou thermique, ou accepte la capture vivante.", kind: "extract", required: true, targetCount: 1, honorBonus: 0 }],
    boss: { ...base.boss, name: ENFORCER_PURSUIT_NAME_V5, title: "Prévôt-capteur du relais · protection de capture", maxHealth: ENFORCER_PURSUIT_PROTECTION_V5,
      moveSpeed: 178, color: "#b0c5cc", trophyWindowSeconds: 0,
      attacks: [{ id: `${id}-capture`, label: "Prise de capture", damage: 23, cooldownSeconds: 1.65, rangePx: 130, telegraphMs: 650, behavior: "melee" }],
      phases: [{ id: `${id}-live-capture`, label: "Capture vivante", startsAtHealthRatio: 1, behavior: "Suivre les indices perçus et présenter une prise de capture.", hazard: "La reddition reste recevable ; perdre le contact ouvre la sortie.", speedMultiplier: 1, damageMultiplier: 1 }] },
    trophy: { ...base.trophy, id: `${id}-no-trophy`, name: "Aucun trophée", targetName: ENFORCER_PURSUIT_NAME_V5, description: "Cette intervention ne crée aucune prise de chasse." },
    debrief: { success: "La sortie physique est constatée ; les mandats restent actifs.", failureHint: "La capture ouvre la procédure existante sans confisquer l’équipement.", nextLead: "Le passage éventuel appartient à ce départ précis." } };
  const level: HuntCustomLevelV1 = { id, backdrop: { variant: "ash-plain", palette: { sky: "#26313b", far: "#46535a", near: "#5d625f", accent: "#b0c5cc" } }, world: {
    missionId: mission.id, biome: mission.biome, width: 3920, height: 720, floorY: 624,
    spawn: { x: 160, y: 624 }, extraction: { x: 3800, y: 624 }, bossArena: { x: 2700, y: 150, width: 1000, height: 474 },
    wind: { seed: 551, baseX: 12, baseY: 0, gustStrength: 16, gustPeriodSeconds: 10, verticalTurbulence: 0 },
    platforms: [[760, 466, 310], [1370, 384, 350], [2020, 466, 310]].map(([x, y, width], index) => ({ id: `${id}-ledge-${index}`, x, y, width, height: 28, material: "stone", routeId: "ground", collision: "one-way", noiseMultiplier: 1, trackPersistence: 12 })),
    climbables: [{ id: `${id}-ascent`, kind: "rock-face", x: 1334, y: 384, width: 46, height: 240, routeId: "ground", climbSpeedMultiplier: 1, staminaPerSecond: 4, dismounts: [{ x: 1420, y: 384 }] }],
    covers: [950, 1840, 2780].map((x, index) => ({ id: `${id}-cover-${index}`, x, y: 518, width: 118, height: 106, routeId: "ground", protection: .95, approach: "either", destructible: false, solid: true })),
    hazards: [], surfaces: [{ id: `${id}-floor`, x: 0, y: 624, width: 3920, height: 96, material: "stone", footprintPersistenceSeconds: 14, scentRetention: .4, movementMultiplier: 1, baseNoise: .15, mudDepth: 0 }],
    routes: [{ id: "ground", label: "Sortie entre les contrevents", startX: 0, endX: 3920, waypointIds: [0, 1, 2].map(n => `${id}-ledge-${n}`), requirements: ["none"], advantages: ["high-ground", "stealth"], risk: 2 }], trapSockets: [],
  } };
  cachedHunt = { mission, level, encounterRun: 1, errors: validateHuntCustomLevelV1(level, { missionId: mission.id, recoverCount: 0, checkpointCount: 4, waveIds: [] }) };
  return cachedHunt;
}

export function validEnforcerDestinationV5(raw: unknown): raw is EnforcerPursuitDestinationV5 {
  if (!plain(raw)) return false;
  if (raw.kind === "hunt") return keys(raw, ["kind", "originSystemId", "missionId", "encounterRun"]) && system(raw.originSystemId) &&
    typeof raw.missionId === "string" && Object.hasOwn(MISSION_BY_ID, raw.missionId) && integer(raw.encounterRun);
  const route = spaceRouteV159(raw.routeId);
  return raw.kind === "space-route" && keys(raw, ["kind", "routeId", "fromSystemId", "toSystemId", "shipId", "hullInstanceId", "tripSequence"]) &&
    !!route && route.type === "clan" && raw.fromSystemId !== raw.toSystemId && route.systems.includes(raw.fromSystemId as string) &&
    route.systems.includes(raw.toSystemId as string) && isShipId(raw.shipId) && text(raw.hullInstanceId) && integer(raw.tripSequence) && raw.tripSequence > 0 && raw.tripSequence <= 10000;
}
export function enforcerHuntDepartureV5(save: SaveGame, missionId: MissionId): EnforcerPursuitDestinationV5 | null {
  if (!Object.hasOwn(MISSION_BY_ID, missionId) || !save.missionProgress[missionId] || save.missionProgress[missionId].status === "locked") return null;
  const routes = save.spaceRoutesV159 == null ? createSpaceRoutesV159(save.createdAt) : normalizeSpaceRoutesV159(save.spaceRoutesV159, save.createdAt);
  if (!routes || routes.trip || !integer(save.missionProgress[missionId].attempts)) return null;
  return { kind: "hunt", originSystemId: routes.currentSystemId, missionId, encounterRun: save.missionProgress[missionId].attempts };
}
export function enforcerSpaceDepartureV5(save: SaveGame, routeId: string): EnforcerPursuitDestinationV5 | null {
  const route = spaceRouteV159(routeId), ship = spacePersonalShipV159(save);
  const routes = save.spaceRoutesV159 == null ? createSpaceRoutesV159(save.createdAt) : normalizeSpaceRoutesV159(save.spaceRoutesV159, save.createdAt);
  if (!route || route.type !== "clan" || !routes || routes.trip || routes.location.kind !== "system" || !route.systems.includes(routes.currentSystemId) ||
    !ship.owned || !ship.shipId || !ship.instanceId || routes.tripSequence >= 10000) return null;
  return { kind: "space-route", routeId, fromSystemId: routes.currentSystemId, toSystemId: route.systems.find(id => id !== routes.currentSystemId)!,
    shipId: ship.shipId, hullInstanceId: ship.instanceId, tripSequence: routes.tripSequence + 1 };
}
function currentDestination(save: SaveGame, destination: EnforcerPursuitDestinationV5) {
  return same(destination, destination.kind === "hunt" ? enforcerHuntDepartureV5(save, destination.missionId) : enforcerSpaceDepartureV5(save, destination.routeId));
}
function applicableFacts(justice: JusticeProgress) {
  const received = justice.warrants.filter(w => w.status === "active" && w.policy === "capture-alive" && w.jurisdictionIds.includes("clan-core"));
  const warrants = received.filter(w =>
    justice.incidents.some(i => i.id === w.incidentId && !i.resolved && i.actualOffender === "player" &&
      justice.evidence.some(e => e.incidentId === i.id && e.reliability === "authentic" && e.transmittedTo.includes("clan-core"))));
  const ids = warrants.map(w => w.id).sort();
  // Only proven acts trigger the encounter. Its passage nevertheless binds
  // every warrant already presented here: a later allegation cannot silently
  // borrow clearance earned against a different judicial dossier.
  const facts = received.map(w => ({ id: w.id, incident: justice.incidents.find(i => i.id === w.incidentId),
    evidence: justice.evidence.filter(e => e.incidentId === w.incidentId).map(e => ({ id: e.id, kind: e.kind, reliability: e.reliability, transmittedTo: [...e.transmittedTo].sort() })).sort((a, b) => a.id.localeCompare(b.id)) })).sort((a, b) => a.id.localeCompare(b.id));
  return { ids, fingerprint: activeHuntSnapshotChecksum(JSON.stringify(facts)) };
}
const contextKey = (destination: EnforcerPursuitDestinationV5, warrantFingerprint: string) => activeHuntSnapshotChecksum(JSON.stringify({ destination, jurisdictionId: "clan-core", warrantFingerprint }));
function competing(save: SaveGame) {
  return !!(save.lifePathsV1?.active || save.apprenticeMentorshipV2?.active || save.badBloodPredationV2?.active || save.badBloodNativeV3?.active ||
    save.spaceRoutesV159?.trip || save.planetArrivalRun || save.reserveHuntV1?.active ||
    save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== "settled" || save.companionResidence?.members.some(member => member.deployment));
}
export function enforcerPursuitGateV5(save: SaveGame, destination: EnforcerPursuitDestinationV5): {
  kind: "clear" | "clearance" | "intercept" | "active" | "blocked"; reason: string;
} {
  const inspection = inspectEnforcerPursuitV5((save as PursuitSave).enforcerPursuitV5, save.createdAt);
  if (!["absent", "valid"].includes(inspection.status)) return { kind: "blocked", reason: "Le registre d’interception est protégé ; aucune rencontre ne sera remplacée." };
  if (inspection.state?.active) return { kind: "active", reason: "Reprends l’interception déjà engagée avant un nouveau départ." };
  if (!validEnforcerDestinationV5(destination) || !currentDestination(save, destination)) return { kind: "blocked", reason: "Le départ ne correspond plus à la destination, à la tentative ou à la coque présente." };
  if (closed(save) || ["invalid", "future"].includes(hardcoreStatusV155(save))) return { kind: "blocked", reason: "Cette vie ne permet pas un nouveau départ." };
  const justice = normalizeJusticeProgress(save.justice), facts = applicableFacts(justice);
  if (justice.detention) return { kind: "blocked", reason: "La procédure de détention doit être résolue avant un départ." };
  if (destination.kind === "hunt" && !SPACE_ROUTES_V159.some(route => route.type === "clan" && route.systems.includes(destination.originSystemId)))
    return { kind: "clear", reason: "Ce système n’a pas de liaison clanique dans le réseau connu. Aucun capteur du relais allié n’y est créé." };
  if (!facts.ids.length) return { kind: "clear", reason: "Aucun mandat étayé d’un acte réel n’est applicable à ce relais." };
  if (competing(save)) return { kind: "blocked", reason: "Achève la sortie ou l’accompagnement en cours avant cette interception." };
  if (justice.intervention.stage !== "none" && justice.intervention.jurisdictionId !== "clan-core") return { kind: "blocked", reason: "Une procédure judiciaire est déjà engagée ailleurs." };
  const passage = inspection.state?.passage;
  if (passage && !passage.consumedBy && same(passage.destination, destination) && passage.warrantFingerprint === facts.fingerprint)
    return { kind: "clearance", reason: "La fuite a ouvert ce seul départ. Le mandat reste actif ; le passage sera consommé au départ réel." };
  if (justice.intervention.stage === "none" && (justice.intervention.cooldownTicks > 0 || justice.intervention.remainingBudget < 1))
    return { kind: "clear", reason: "Le détachement a rompu l’intervention pour le moment. Les mandats transmis restent actifs." };
  return { kind: "intercept", reason: "Le relais a reçu le mandat et repéré le transpondeur de ce départ. Une interception de capture vivante est annoncée." };
}

export function validEnforcerMarkerV5(raw: unknown): raw is EnforcerPursuitMarkerV5 {
  return plain(raw) && keys(raw, ["runId", "contextKey", "maxProtection", "protection", "contactLostSeconds", "retreatSeconds", "outcome"]) &&
    text(raw.runId) && text(raw.contextKey) && finite(raw.maxProtection) && raw.maxProtection > 0 && finite(raw.protection) && raw.protection <= raw.maxProtection &&
    finite(raw.contactLostSeconds) && raw.contactLostSeconds <= 86400 && finite(raw.retreatSeconds) && raw.retreatSeconds <= 86400 &&
    (raw.outcome === null || outcome(raw.outcome));
}
function validResult(raw: unknown, run: Pick<EnforcerPursuitRunV5, "maxProtection">): raw is EnforcerPursuitResultV5 {
  return plain(raw) && keys(raw, ["outcome", "elapsedSeconds", "playerHealth", "protection", "contactLostSeconds", "extracted"]) && outcome(raw.outcome) &&
    finite(raw.elapsedSeconds) && raw.elapsedSeconds <= 86400 && finite(raw.playerHealth) && raw.playerHealth > 0 &&
    finite(raw.protection) && raw.protection <= run.maxProtection && finite(raw.contactLostSeconds) && raw.contactLostSeconds <= raw.elapsedSeconds + 1e-8 &&
    raw.extracted === (raw.outcome === "escaped") && (raw.outcome !== "escaped" || raw.contactLostSeconds + 1e-8 >= ENFORCER_CONTACT_LOSS_SECONDS_V5) &&
    (raw.outcome !== "captured" || raw.playerHealth === 1);
}
export function enforcerPursuitPersistenceValidV5(raw: unknown, run: EnforcerPursuitRunV5): raw is EnforcerPursuitPersistenceV5 {
  if (!isBoundedJsonValue(raw) || !plain(raw) || !keys(raw, ["snapshot", "retryCheckpoint", "elapsed"]) || raw.retryCheckpoint !== null || !finite(raw.elapsed) || raw.elapsed > 86400 ||
    !plain(raw.snapshot) || new TextEncoder().encode(JSON.stringify(raw)).byteLength > ENFORCER_PURSUIT_SNAPSHOT_LIMIT_V5) return false;
  const snapshot = raw.snapshot, c = snapshot.checkpoint;
  if (snapshot.version !== 1 || !integer(snapshot.nextCheckpointIndex) || !plain(c) || c.elapsed !== raw.elapsed ||
    snapshot.checksum !== activeHuntSnapshotChecksum(JSON.stringify(c)) || !same(c.customLevelV1, run.levelBinding) || !validEnforcerMarkerV5(c.enforcerPursuitV5) ||
    !plain(c.player) || !plain(c.boss) || c.badBloodNativeV3 !== undefined ||
    c.insertion !== undefined && (!plain(c.insertion) || !plain(c.insertion.plan) || c.insertion.plan.team !== "solo" ||
      !Array.isArray(c.insertion.companions) || c.insertion.companions.length !== 0 || c.insertion.mortalityV4 !== undefined)) return false;
  const marker = c.enforcerPursuitV5, player = c.player, boss = c.boss;
  if (marker.runId !== run.runId || marker.contextKey !== run.contextKey || marker.maxProtection !== run.maxProtection ||
    marker.contactLostSeconds > raw.elapsed + 1e-8 || marker.retreatSeconds > raw.elapsed + 1e-8 || marker.outcome !== (run.result?.outcome ?? null) ||
    !finite(player.health) || player.health <= 0 || !finite(player.maxHealth) || player.maxHealth <= 0 || player.health > player.maxHealth ||
    !finite(player.x) || !finite(player.y) || !finite(player.width) || !finite(player.height) ||
    boss.id !== "mission-boss" || boss.alive !== true || boss.health !== run.maxProtection || boss.maxHealth !== run.maxProtection) return false;
  if (run.result && (!validResult(run.result, run) || raw.elapsed !== run.result.elapsedSeconds || player.health !== run.result.playerHealth || marker.protection !== run.result.protection || marker.contactLostSeconds !== run.result.contactLostSeconds)) return false;
  const exit = createEnforcerPursuitHuntV5().level.world.extraction;
  if (marker.outcome === "escaped" && (Math.abs(player.x + player.width / 2 - exit.x) > 160 || Math.abs(player.y + player.height - exit.y) > 170)) return false;
  return true;
}
function validDestinationCommand(raw: Record<string, unknown>) {
  return validEnforcerDestinationV5(raw.destination) && (raw.type !== "consume" || text(raw.departureRunId));
}
function validCommand(raw: unknown): raw is EnforcerPursuitCommandV5 {
  if (!isBoundedJsonValue(raw) || !plain(raw) || !integer(raw.expectedRevision)) return false;
  if (raw.type === "start" || raw.type === "consume") return keys(raw, ["type", "destination", "expectedRevision", ...(raw.type === "consume" ? ["departureRunId"] : [])]) && validDestinationCommand(raw);
  if (!text(raw.runId)) return false;
  if (["enter", "surrender", "settle"].includes(raw.type as string)) return keys(raw, ["type", "runId", "expectedRevision"]);
  if (raw.type === "checkpoint") return keys(raw, ["type", "runId", "persistence", "expectedRevision"]);
  return raw.type === "finish" && keys(raw, ["type", "runId", "result", "persistence", "expectedRevision"]);
}
function validRun(raw: unknown, owner: string, active: true): raw is EnforcerPursuitRunV5;
function validRun(raw: unknown, owner: string, active: false): raw is EnforcerPursuitRecordV5;
function validRun(raw: unknown, owner: string, active: boolean): raw is EnforcerPursuitRunV5 | EnforcerPursuitRecordV5 {
  if (!plain(raw) || !keys(raw, ["runId", "contextKey", "destination", "jurisdictionId", "warrantIds", "warrantFingerprint", "difficultyId", "maxProtection", "levelBinding", "result", ...(active ? ["entered", "persistence"] : [])]) ||
    !text(raw.runId) || !raw.runId.startsWith(`enf5-${activeHuntSnapshotChecksum(owner)}-`) || !validEnforcerDestinationV5(raw.destination) || raw.jurisdictionId !== "clan-core" ||
    !text(raw.warrantFingerprint) || raw.contextKey !== contextKey(raw.destination, raw.warrantFingerprint) || !difficulty(raw.difficultyId) ||
    raw.maxProtection !== ENFORCER_PURSUIT_PROTECTION_V5 * DIFFICULTY_BY_ID[raw.difficultyId].enemyHealthMultiplier ||
    !Array.isArray(raw.warrantIds) || !raw.warrantIds.length || raw.warrantIds.length > 16 || !raw.warrantIds.every(text) || new Set(raw.warrantIds).size !== raw.warrantIds.length ||
    !same(raw.levelBinding, huntCustomLevelBindingV1(createEnforcerPursuitHuntV5().level))) return false;
  const run = raw as unknown as EnforcerPursuitRunV5;
  if (raw.result !== null && !validResult(raw.result, run) || !active && raw.result === null) return false;
  if (active && (typeof raw.entered !== "boolean" || raw.persistence !== null && !enforcerPursuitPersistenceValidV5(raw.persistence, run) ||
    !raw.entered && raw.persistence !== null || raw.entered && raw.result && raw.persistence === null || !raw.entered && run.result?.outcome !== undefined && run.result.outcome !== "surrendered")) return false;
  return true;
}
const readEnforcerRecordV5 = (raw: unknown, owner: string): EnforcerPursuitRecordV5 | null => validRun(raw, owner, false) ? raw : null;
const readEnforcerRunV5 = (raw: unknown, owner: string): EnforcerPursuitRunV5 | null => validRun(raw, owner, true) ? raw : null;
export function inspectEnforcerPursuitV5(raw: unknown, ownerCreatedAt: string): {
  status: "absent" | "valid" | "future-version" | "invalid-save"; state: EnforcerPursuitStateV5 | null;
} {
  if (raw == null) return { status: "absent", state: null };
  const invalid = { status: "invalid-save" as const, state: null };
  if (!isBoundedJsonValue(raw) || !plain(raw)) return invalid;
  if (typeof raw.version === "number" && raw.version > 5) return { status: "future-version", state: null };
  if (!keys(raw, ["version", "ownerCreatedAt", "revision", "active", "records", "settledCount", "passage", "lastCommand"]) || raw.version !== 5 || raw.ownerCreatedAt !== ownerCreatedAt ||
    !integer(raw.revision) || raw.revision < 1 || !integer(raw.settledCount) || !validCommand(raw.lastCommand) || raw.lastCommand.expectedRevision !== raw.revision - 1 ||
    !Array.isArray(raw.records) || raw.records.length > 64 || raw.records.length !== Math.min(64, raw.settledCount) ||
    raw.records.some(record => !validRun(record, ownerCreatedAt, false)) || raw.active !== null && !validRun(raw.active, ownerCreatedAt, true)) return invalid;
  const records: EnforcerPursuitRecordV5[] = [];
  for (const candidate of raw.records) {
    const record = readEnforcerRecordV5(candidate, ownerCreatedAt); if (!record) return invalid;
    records.push(record);
  }
  const active = raw.active === null ? null : readEnforcerRunV5(raw.active, ownerCreatedAt);
  if (raw.active !== null && !active) return invalid;
  if (new Set(records.map(record => record.runId)).size !== records.length || active && records.some(record => record.runId === active.runId)) return invalid;
  if (raw.passage !== null) {
    const passage = raw.passage;
    if (!plain(passage) || !keys(passage, ["runId", "destination", "warrantFingerprint", "consumedBy"]) || !validEnforcerDestinationV5(passage.destination) ||
      !text(passage.runId) || !text(passage.warrantFingerprint) || passage.consumedBy !== null && !text(passage.consumedBy)) return invalid;
    const record = records.find(item => item.runId === passage.runId);
    if (!record || record.result.outcome !== "escaped" || record.warrantFingerprint !== passage.warrantFingerprint || !same(record.destination, passage.destination)) return invalid;
  }
  return { status: "valid", state: clone(raw as unknown as EnforcerPursuitStateV5) };
}
function archive(run: EnforcerPursuitRunV5): EnforcerPursuitRecordV5 {
  return { runId: run.runId, contextKey: run.contextKey, destination: run.destination, jurisdictionId: run.jurisdictionId,
    warrantIds: run.warrantIds, warrantFingerprint: run.warrantFingerprint, difficultyId: run.difficultyId,
    maxProtection: run.maxProtection, levelBinding: run.levelBinding, result: run.result! };
}
function resolveJustice(justice: JusticeProgress, result: EnforcerPursuitOutcomeV5): JusticeProgress | null {
  if (justice.intervention.jurisdictionId !== "clan-core" || !["summoned", "identity-requested"].includes(justice.intervention.stage)) return null;
  const reply = applyJusticeAction(justice, { type: "answer-control", response: result === "escaped" ? "evade" : "surrender" });
  return reply.ok && (result === "escaped" || reply.progress.detention) ? reply.progress : null;
}
export function actEnforcerPursuitV5(rawSave: SaveGame, command: EnforcerPursuitCommandV5): EnforcerPursuitActionResultV5 {
  const save = rawSave as PursuitSave, refuse = (message: string): EnforcerPursuitActionResultV5 => ({ ok: false, message });
  if (!validCommand(command)) return refuse("Ordre d’interception invalide.");
  const inspected = inspectEnforcerPursuitV5(save.enforcerPursuitV5, save.createdAt), previous = inspected.state;
  if (!["absent", "valid"].includes(inspected.status)) return refuse("Le registre d’interception est protégé.");
  if (command.expectedRevision !== (previous?.revision ?? 0) || command.expectedRevision >= Number.MAX_SAFE_INTEGER - 1) return refuse("La situation a changé ; relis la dernière sauvegarde.");
  const state: EnforcerPursuitStateV5 = previous ? { ...clone(previous), revision: previous.revision + 1, lastCommand: clone(command) } :
    { version: 5, ownerCreatedAt: save.createdAt, revision: 1, active: null, records: [], settledCount: 0, passage: null, lastCommand: clone(command) };
  const next: PursuitSave = { ...save, enforcerPursuitV5: state };
  const done = (message: string): EnforcerPursuitActionResultV5 => ({ ok: true, save: next, message });
  if (command.type === "start") {
    const gate = enforcerPursuitGateV5(save, command.destination); if (gate.kind !== "intercept") return refuse(gate.reason);
    let justice = normalizeJusticeProgress(save.justice);
    if (justice.intervention.stage === "none") { const requested = applyJusticeAction(justice, { type: "request-control", jurisdictionId: "clan-core" }); if (!requested.ok) return refuse(requested.message); justice = requested.progress; }
    const identified = applyJusticeAction(justice, { type: "answer-control", response: "cooperate" });
    if (!identified.ok || identified.progress.intervention.stage !== "summoned") return refuse("Le mandat n’a pas pu être présenté à l’identité de ce départ.");
    const facts = applicableFacts(identified.progress), hunt = createEnforcerPursuitHuntV5(), levelBinding = huntCustomLevelBindingV1(hunt.level);
    if (!facts.ids.length || hunt.errors.length || !levelBinding) return refuse("Le relais ne peut pas ouvrir cette intervention.");
    next.justice = identified.progress; state.passage = null;
    state.active = { runId: `enf5-${activeHuntSnapshotChecksum(save.createdAt)}-${state.revision}`, contextKey: contextKey(command.destination, facts.fingerprint),
      destination: clone(command.destination), jurisdictionId: "clan-core", warrantIds: facts.ids, warrantFingerprint: facts.fingerprint,
      difficultyId: save.settings.difficultyId, maxProtection: ENFORCER_PURSUIT_PROTECTION_V5 * DIFFICULTY_BY_ID[save.settings.difficultyId].enemyHealthMultiplier,
      levelBinding, entered: false, persistence: null, result: null };
    return done("Le prévôt présente les faits transmis. Tu peux te rendre ou chercher physiquement une sortie du relais.");
  }
  if (command.type === "consume") {
    if (enforcerPursuitGateV5(save, command.destination).kind !== "clearance" || !state.passage || state.active) return refuse("Aucun passage non consommé ne correspond à ce départ.");
    state.passage.consumedBy = command.departureRunId;
    return done("Le passage a été attaché à ce départ réel ; le mandat demeure au dossier.");
  }
  const run = state.active;
  if (!run || run.runId !== command.runId) return refuse("La commande ne correspond pas à l’interception active.");
  if (command.type === "settle") {
    if (!run.result) return refuse("Le résultat doit être constaté avant le compte rendu.");
    state.records = [...state.records, archive(run)].slice(-64); state.settledCount++;
    state.passage = run.result.outcome === "escaped" ? { runId: run.runId, destination: clone(run.destination), warrantFingerprint: run.warrantFingerprint, consumedBy: null } : null;
    state.active = null;
    return done(run.result.outcome === "escaped" ? "Ce départ peut reprendre une seule fois. La fuite n’a effacé aucun mandat." : "La capture vivante est consignée. La procédure judiciaire propose ses issues sans attente réelle.");
  }
  if (run.result || closed(save) || competing(save)) return refuse("L’interception ne peut plus avancer dans cette situation.");
  const facts = applicableFacts(normalizeJusticeProgress(save.justice));
  if (facts.fingerprint !== run.warrantFingerprint || !same(facts.ids, run.warrantIds)) return refuse("Le dossier transmis a changé ; reprends sa lecture avant cette intervention.");
  if (command.type === "enter") {
    if (run.entered) return refuse("Le passage est déjà engagé.");
    run.entered = true; return done("La poursuite commence au relais. Les couverts interrompent les perceptions ; la reddition reste possible.");
  }
  if (command.type === "surrender") {
    if (run.entered || run.persistence) return refuse("Sur le terrain, la reddition doit conserver le point de reprise physique.");
    const justice = resolveJustice(normalizeJusticeProgress(save.justice), "surrendered"); if (!justice) return refuse("La capture n’a pas été acceptée par la procédure.");
    next.justice = justice; run.result = { outcome: "surrendered", elapsedSeconds: 0, playerHealth: 1, protection: run.maxProtection, contactLostSeconds: 0, extracted: false };
    return done("Reddition acceptée. Aucun combat n’a eu lieu ; ton équipement est retenu intact dans la procédure.");
  }
  if (!run.entered) return refuse("La poursuite doit d’abord être engagée.");
  if (command.type === "finish") {
    if (!validResult(command.result, run)) return refuse("Le résultat ne correspond pas à une sortie ou à une capture vivante.");
    run.result = clone(command.result);
  }
  if (!enforcerPursuitPersistenceValidV5(command.persistence, run) || command.persistence.elapsed < (run.persistence?.elapsed ?? 0)) return refuse("Le relevé ne correspond pas au terrain et au départ suivis.");
  const nextMarker = command.persistence.snapshot.checkpoint as JsonObject;
  const marker = nextMarker.enforcerPursuitV5 as unknown as EnforcerPursuitMarkerV5;
  const previousMarker = run.persistence?.snapshot.checkpoint as JsonObject | undefined;
  const oldProtection = previousMarker ? (previousMarker.enforcerPursuitV5 as unknown as EnforcerPursuitMarkerV5).protection : run.maxProtection;
  if (marker.protection > oldProtection) return refuse("La protection neutralisée ne peut pas être restaurée par une ancienne reprise.");
  run.persistence = clone(command.persistence);
  if (command.type === "finish") {
    const justice = resolveJustice(normalizeJusticeProgress(save.justice), command.result.outcome); if (!justice) return refuse("La procédure n’a pas confirmé le résultat de l’interception.");
    next.justice = justice;
    return done(command.result.outcome === "escaped" ? "La sortie hors contact est constatée. Les faits et mandats restent transmis." : "Capture vivante confirmée. Cette intervention n’a pas tué le chasseur.");
  }
  return done("La progression physique de l’interception est conservée.");
}
export function consumeEnforcerClearanceV5(save: SaveGame, destination: EnforcerPursuitDestinationV5, departureRunId: string): EnforcerPursuitActionResultV5 {
  const gate = enforcerPursuitGateV5(save, destination);
  if (gate.kind === "clear") return { ok: true, save, message: gate.reason };
  if (gate.kind !== "clearance") return { ok: false, message: gate.reason };
  return actEnforcerPursuitV5(save, { type: "consume", destination, departureRunId, expectedRevision: (save as PursuitSave).enforcerPursuitV5?.revision ?? 0 });
}
export function enforcerPursuitJusticeConsistentV5(save: SaveGame): boolean {
  const inspected = inspectEnforcerPursuitV5((save as PursuitSave).enforcerPursuitV5, save.createdAt);
  if (inspected.status === "absent") return true;
  if (!inspected.state) return false;
  const justice = normalizeJusticeProgress(save.justice), state = inspected.state;
  const hasTrueCase = (id: string) => justice.warrants.some(w => w.id === id && justice.incidents.some(i => i.id === w.incidentId && i.actualOffender === "player") &&
    justice.evidence.some(e => e.incidentId === w.incidentId && e.reliability === "authentic" && e.transmittedTo.includes("clan-core")));
  if ([...state.records, ...(state.active ? [state.active] : [])].some(run => !run.warrantIds.every(hasTrueCase))) return false;
  const run = state.active;
  if (!run) return true;
  if (!currentDestination(save, run.destination) || competing(save) || closed(save)) return false;
  const facts = applicableFacts(justice);
  if (run.result?.outcome === "captured" || run.result?.outcome === "surrendered") return !!justice.detention && justice.detention.jurisdictionId === run.jurisdictionId && run.warrantIds.every(id => justice.detention!.warrantIds.includes(id));
  if (facts.fingerprint !== run.warrantFingerprint || !same(facts.ids, run.warrantIds)) return false;
  return run.result?.outcome === "escaped" ? !justice.detention : justice.intervention.jurisdictionId === run.jurisdictionId && justice.intervention.stage === "summoned";
}
function consumptionMatches(previous: SaveGame, requested: SaveGame, command: Extract<EnforcerPursuitCommandV5, { type: "consume" }>) {
  const destination = command.destination;
  if (destination.kind === "hunt") {
    const arrival = requested.planetArrival;
    return !!arrival && previous.planetArrival?.runId !== command.departureRunId && arrival.runId === command.departureRunId &&
      arrival.missionId === destination.missionId && arrival.encounterRun === destination.encounterRun;
  }
  const trip = requested.spaceRoutesV159?.trip;
  return !!trip && previous.spaceRoutesV159?.trip?.tripId !== command.departureRunId && trip.tripId === command.departureRunId && trip.tripId === spaceTripIdV159(destination.tripSequence) &&
    trip.routeId === destination.routeId && trip.fromSystemId === destination.fromSystemId && trip.toSystemId === destination.toSystemId && trip.manifest.shipId === destination.shipId &&
    requested.spaceRoutesV159?.tripSequence === destination.tripSequence && spacePersonalShipV159(requested).instanceId === destination.hullInstanceId;
}
export function enforcerPursuitSuccessorV5(previous: SaveGame, requested: SaveGame): boolean {
  const before = (previous as PursuitSave).enforcerPursuitV5 ?? null, after = (requested as PursuitSave).enforcerPursuitV5 ?? null;
  const stable = () => {
    const { playTimeSeconds: aClock, ...a } = previous.profile, { playTimeSeconds: bClock, ...b } = requested.profile;
    return finite(bClock) && bClock >= aClock && same(a, b) && same(previous.hardcoreV155, requested.hardcoreV155) &&
      (["inventory", "loadout", "appearance", "statistics", "trophies", "codex", "missionProgress"] as const).every(k => same(previous[k], requested[k]));
  };
  if (same(before, after)) return before === null || enforcerPursuitJusticeConsistentV5(requested) && (!before.active || stable());
  const inspected = inspectEnforcerPursuitV5(after, previous.createdAt);
  if (!inspected.state || requested.createdAt !== previous.createdAt) return false;
  const command = inspected.state.lastCommand, applied = actEnforcerPursuitV5(previous, command);
  return applied.ok && same((applied.save as PursuitSave).enforcerPursuitV5, inspected.state) && same(normalizeJusticeProgress(applied.save.justice), normalizeJusticeProgress(requested.justice)) &&
    (command.type === "consume" ? consumptionMatches(previous, requested, command) : stable()) && enforcerPursuitJusticeConsistentV5(requested);
}
