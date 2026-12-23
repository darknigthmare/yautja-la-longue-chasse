/** Original campaign encounters. Bad Blood is a social declaration; serial
 * predation is one chosen conduct within it, never a phenotype or diagnosis. */
import type { SaveGame } from "../types";
import { chronicleRankAtLeast, getChronicleRank } from "./clanChronicle";
import { normalizeJusticeProgress, recordYautjaPredationV2, type JusticePredationCaseV2 } from "./justice";

export const PREDATION_ACTIONS_V2 = ["up", "down", "left", "right", "observe", "attack", "strike", "guard", "jam", "wait", "extract", "withdraw"] as const;
export type PredationActionV2 = typeof PREDATION_ACTIONS_V2[number];
export const PREDATION_TURN_LIMIT_V2 = 120;
export const PREDATION_ASSAULT_HONOR_LOSS_V2 = 120;
export const PREDATION_MURDER_HONOR_LOSS_V2 = 380;
type Point = { x: number; y: number };
export interface PredationTargetV2 {
  id: string; caseId: JusticePredationCaseV2; name: string; clan: string; role: string;
  place: string; brief: string; reaction: string; health: number; damage: number;
  patrol: readonly Point[]; walls: readonly Point[]; cover: readonly Point[];
  cadence: number; accent: string;
}
const terrainA = [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 4, y: 4 }];
const terrainB = [{ x: 2, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 6, y: 4 }];
const patrolA = [{ x: 6, y: 1 }, { x: 6, y: 2 }, { x: 5, y: 2 }, { x: 5, y: 1 }];
const patrolB = [{ x: 5, y: 1 }, { x: 6, y: 1 }, { x: 6, y: 2 }, { x: 5, y: 2 }];
export const PREDATION_TARGETS_V2: readonly PredationTargetV2[] = [
  { id: "BP-01", caseId: "predation-bp01", name: "Khar-Zek", clan: "Garde des Scories", role: "Veilleur adulte du relais",
    place: "Relais des Dalles brisées", health: 6, damage: 2, cadence: 2, patrol: patrolA, walls: terrainA, cover: [{ x: 2, y: 3 }, { x: 5, y: 4 }], accent: "#d39b66",
    brief: "Khar-Zek répare les balises qui ramènent les chasseurs au col. Aucun duel ni conflit ne vous oppose. Tu peux étudier son passage, l’attaquer délibérément ou repartir sans l’affronter.",
    reaction: "Khar-Zek se tourne vers la borne puis lève sa garde. Son masque a transmis l’agression et l’identité de l’assaillant." },
  { id: "BP-02", caseId: "predation-bp02", name: "Tha-Ra", clan: "Lames des Dunes", role: "Pisteuse adulte de caravane",
    place: "Passage des Vents rouges", health: 7, damage: 2, cadence: 1, patrol: patrolB, walls: terrainB, cover: [{ x: 2, y: 4 }, { x: 5, y: 3 }], accent: "#d4b377",
    brief: "Tha-Ra vérifie le dernier passage avant le retour d’une caravane. Elle n’est ni ton ennemie ni une prise désignée. Sa course change rapidement ; son signal rejoint le relais de son clan.",
    reaction: "Tha-Ra signale ta position puis raccourcit ses appuis. Elle cherche à te tenir loin du trajet de la caravane." },
  { id: "BP-03", caseId: "predation-bp03", name: "Rekh-Or", clan: "Garde des Scories", role: "Vétéran adulte porteur des archives",
    place: "Cour des Stèles muettes", health: 9, damage: 3, cadence: 3, patrol: patrolA, walls: terrainB, cover: [{ x: 1, y: 3 }, { x: 5, y: 4 }], accent: "#9ba6b7",
    brief: "Rekh-Or apporte à son clan les masques de deux chasseurs disparus. Il ne te défie pas. L’abattre pour ses pièces transforme cette rencontre en meurtre ; aucune de leurs chasses ne te sera attribuée.",
    reaction: "Rekh-Or écarte les masques de sa ligne de combat. Sa transmission identifie l’agression ; sa riposte protège le dépôt." },
  { id: "BP-04", caseId: "predation-bp04", name: "Yss-Kel", clan: "Veilleurs de l’Orbite", role: "Cartographe adulte des couloirs",
    place: "Antenne du Ciel fendu", health: 8, damage: 2, cadence: 2, patrol: patrolB, walls: terrainA, cover: [{ x: 1, y: 2 }, { x: 5, y: 4 }], accent: "#80b7bd",
    brief: "Yss-Kel attend le relevé d’une navette au pied de l’antenne. Son équipement est tentant, mais aucun mandat ne l’a déclaré proie. Ses alliés recevront directement le premier appel de son masque.",
    reaction: "Yss-Kel coupe le relevé et émet l’appel de détresse. Le canal a déjà transmis ton identité quand il déploie sa lame." },
];
export const predationTargetV2 = (id: string) => PREDATION_TARGETS_V2.find(target => target.id === id) ?? null;
export interface PredationFieldRunV2 extends Point {
  turn: number; health: number; target: Point; targetHealth: number; observed: boolean;
  attacked: boolean; killed: boolean; opening: boolean; cells: number; pressure: number;
  phase: "field" | "complete" | "withdrawn" | "failed"; log: string; history: PredationActionV2[];
}
export interface PredationEncounterV2 {
  targetId: string; heatAtStart: number; cellsAtStart: number; history: PredationActionV2[];
}
export type BadBloodPredationCommandV2 =
  | { type: "start"; targetId: string; acknowledge: true; expectedRevision: number }
  | { type: "field"; action: PredationActionV2; expectedRevision: number }
  | { type: "settle"; expectedRevision: number }
  | { type: "withdraw"; expectedRevision: number };
export interface BadBloodPredationStateV2 {
  version: 2; ownerCreatedAt: string; revision: number; encounters: PredationEncounterV2[];
  active: PredationEncounterV2 | null; peacefulWithdrawals: number; lastCommand: BadBloodPredationCommandV2;
}
type PredationSourceV2 = SaveGame & { badBloodPredationV2?: BadBloodPredationStateV2 | null; apprenticeMentorshipV2?: { active?: unknown } | null; badBloodNativeV3?: { active?: unknown } | null };
export type BadBloodPredationResultV2 = { ok: true; save: SaveGame; message: string } | { ok: false; message: string };
const pointEquals = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const integer = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(key => Object.hasOwn(v, key));
const isAction = (value: unknown): value is PredationActionV2 => PREDATION_ACTIONS_V2.some(action => action === value);
const blocked = (target: PredationTargetV2, p: Point) => p.x < 0 || p.y < 0 || p.x >= 8 || p.y >= 6 || target.walls.some(w => pointEquals(w, p));
const DELTAS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
function pursuitStep(target: PredationTargetV2, from: Point, to: Point): Point {
  const queue = [{ ...from, first: from }], visited = new Set([`${from.x},${from.y}`]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const here = queue[cursor];
    if (distance(here, to) <= 1) return here.first;
    for (const [dx, dy] of DELTAS) {
      const next = { x: here.x + dx, y: here.y + dy }, key = `${next.x},${next.y}`;
      if (blocked(target, next) || visited.has(key)) continue;
      visited.add(key); queue.push({ ...next, first: cursor === 0 ? next : here.first });
    }
  }
  return from;
}
export function predationFieldStartV2(target: PredationTargetV2, cells = 0): PredationFieldRunV2 {
  return { x: 0, y: 5, turn: 0, health: 8, target: { ...target.patrol[0] }, targetHealth: target.health,
    observed: false, attacked: false, killed: false, opening: false, cells, pressure: 0,
    phase: "field", log: target.brief, history: [] };
}
/** Deterministic short encounter with an initially neutral hunter. Every hit,
 * victim, defensive response and consumed decoy can be replayed after reload. */
export function predationFieldStepV2(target: PredationTargetV2, prior: PredationFieldRunV2, action: PredationActionV2, heat = 0): PredationFieldRunV2 | null {
  if (!isAction(action) || prior.phase !== "field" || prior.history.length >= PREDATION_TURN_LIMIT_V2) return null;
  const next: PredationFieldRunV2 = { ...prior, target: { ...prior.target }, turn: prior.turn + 1,
    history: [...prior.history, action], opening: false, log: "" };
  if (action === "withdraw") {
    next.phase = "withdrawn"; next.log = prior.attacked ? "Tu romps le contact sans butin. Les faits transmis et le sort de la cible restent inscrits." : "Tu quittes le secteur sans avoir attaqué ce chasseur. Aucun crime ni butin n’est créé.";
    return next;
  }
  if (action === "extract") {
    if (prior.x !== 0 || prior.y !== 5) return null;
    next.phase = prior.killed ? "complete" : "withdrawn";
    next.log = prior.killed ? "Tu rejoins la sortie avec les circuits récupérés. Le compte rendu doit encore être enregistré." : "Tu repars sans prise. Les faits déjà commis ne disparaissent pas.";
    return next;
  }
  if (["up", "down", "left", "right"].includes(action)) {
    const [dx, dy] = action === "up" ? [0, -1] : action === "down" ? [0, 1] : action === "left" ? [-1, 0] : [1, 0];
    const position = { x: prior.x + dx, y: prior.y + dy };
    if (blocked(target, position) || !prior.killed && pointEquals(prior.target, position)) return null;
    next.x = position.x; next.y = position.y; next.log = "Tu changes d’appui.";
  } else if (action === "observe") {
    if (prior.observed || prior.killed || distance(prior, prior.target) > 4) return null;
    next.observed = true; next.log = `${target.name} est identifié. Aucun duel ni mandat. Son biomasque transmettra toute agression au relais.`;
  } else if (action === "attack") {
    if (prior.attacked || !prior.observed || distance(prior, prior.target) !== 1) return null;
    next.attacked = true; next.targetHealth = Math.max(0, prior.targetHealth - 2); next.log = target.reaction;
  } else if (action === "strike") {
    if (!prior.attacked || prior.killed || distance(prior, prior.target) !== 1) return null;
    const damage = prior.opening ? 3 : 1;
    next.targetHealth = Math.max(0, prior.targetHealth - damage);
    next.log = prior.opening ? "Tu frappes pendant l’ouverture de sa garde." : "Ta frappe heurte sa garde ; il reste capable de riposter.";
  } else if (action === "guard") next.log = "Tu places ta garde et lis son prochain appui.";
  else if (action === "jam") {
    if (!prior.attacked || prior.cells < 1 || prior.pressure < 1) return null;
    next.cells--; next.pressure = Math.max(0, prior.pressure - 8);
    next.log = "Un circuit alimente un leurre de signal. Le balayage se décale ; les dossiers transmis restent intacts.";
  } else next.log = "Tu observes le mouvement de la cible.";
  next.killed = next.attacked && next.targetHealth === 0;
  if (next.killed && !prior.killed) next.log += ` ${target.name} tombe. Sa mort est transmise ; aucune gloire de chasse n’est attribuée.`;
  if (!next.attacked) {
    const destination = target.patrol[Math.floor(next.turn / target.cadence) % target.patrol.length];
    if (!pointEquals(destination, next) && !blocked(target, destination)) next.target = { ...destination };
  } else {
    next.pressure++;
    if (!next.killed) {
      if (distance(next, next.target) > 1) next.target = pursuitStep(target, next.target, next);
      else if (next.turn % 3 === 0) {
        if (action === "guard") { next.opening = true; next.log += " Sa lame rencontre ta garde ; une ouverture apparaît."; }
        else { next.health = Math.max(0, next.health - target.damage); next.log += " Sa riposte atteint ton appui."; }
      } else if (next.turn % 3 === 2) next.log += " Il arme sa riposte pour le prochain temps.";
    }
    const threshold = Math.max(6, 18 - heat * 3);
    if (next.pressure >= threshold && next.turn % 4 === 0 && !target.cover.some(c => pointEquals(c, next))) {
      if (action !== "jam") { next.health = Math.max(0, next.health - 1); next.log += " Le balayage du détachement Enforcer ferme un appui découvert."; }
    }
  }
  if (next.health === 0 || next.turn >= PREDATION_TURN_LIMIT_V2) {
    next.phase = "failed"; next.log += " L’opération cesse. Aucun butin n’est récupéré ; aucun décès du joueur n’est simulé.";
  }
  return next;
}
export function replayPredationFieldV2(targetId: string, history: unknown, heat = 0, cells = 0): PredationFieldRunV2 | null {
  const target = predationTargetV2(targetId);
  if (!target || !Array.isArray(history) || history.length > PREDATION_TURN_LIMIT_V2 || !integer(heat) || heat > 4 || !integer(cells) || cells > 8) return null;
  let run = predationFieldStartV2(target, cells);
  for (const action of history) {
    if (!isAction(action)) return null;
    const next = predationFieldStepV2(target, run, action, heat);
    if (!next) return null; run = next;
  }
  return run;
}
function validCommand(raw: unknown): raw is BadBloodPredationCommandV2 {
  if (!plain(raw) || !integer(raw.expectedRevision)) return false;
  if (raw.type === "start") return exact(raw, ["type", "targetId", "acknowledge", "expectedRevision"]) && typeof raw.targetId === "string" && !!predationTargetV2(raw.targetId) && raw.acknowledge === true;
  if (raw.type === "field") return exact(raw, ["type", "action", "expectedRevision"]) && isAction(raw.action);
  return ["settle", "withdraw"].includes(raw.type as string) && exact(raw, ["type", "expectedRevision"]);
}
export function inspectBadBloodPredationV2(raw: unknown, ownerCreatedAt: string): { status: "absent" | "valid" | "future-version" | "invalid-save"; state: BadBloodPredationStateV2 | null } {
  if (raw == null) return { status: "absent", state: null };
  const invalid = { status: "invalid-save" as const, state: null };
  if (!plain(raw)) return invalid;
  if (typeof raw.version === "number" && raw.version > 2) return { status: "future-version", state: null };
  if (!exact(raw, ["version", "ownerCreatedAt", "revision", "encounters", "active", "peacefulWithdrawals", "lastCommand"]) || raw.version !== 2 || raw.ownerCreatedAt !== ownerCreatedAt || !integer(raw.revision) || raw.revision < 1 || !integer(raw.peacefulWithdrawals) || !validCommand(raw.lastCommand) || raw.lastCommand.expectedRevision !== raw.revision - 1 || !Array.isArray(raw.encounters) || raw.encounters.length > 4) return invalid;
  const encounters: PredationEncounterV2[] = [];
  let cells = 0, attacks = 0, kills = 0;
  function readEncounter(value: unknown): { encounter: PredationEncounterV2; run: PredationFieldRunV2 } | null {
    if (!plain(value) || !exact(value, ["targetId", "heatAtStart", "cellsAtStart", "history"]) || typeof value.targetId !== "string" || encounters.some(e => e.targetId === value.targetId) || value.cellsAtStart !== cells || value.heatAtStart !== Math.min(4, kills + Math.floor(attacks / 2))) return null;
    const run = replayPredationFieldV2(value.targetId, value.history, value.heatAtStart as number, cells);
    return run ? { encounter: { targetId: value.targetId, heatAtStart: value.heatAtStart as number, cellsAtStart: cells, history: run.history }, run } : null;
  }
  for (const entry of raw.encounters) {
    const parsed = readEncounter(entry);
    if (!parsed || parsed.run.phase === "field" || !parsed.run.attacked) return invalid;
    encounters.push(parsed.encounter); attacks++; if (parsed.run.killed) kills++;
    cells = parsed.run.cells + (parsed.run.phase === "complete" && parsed.run.killed ? 2 : 0);
  }
  let active: PredationEncounterV2 | null = null;
  if (raw.active !== null) {
    const parsed = readEncounter(raw.active);
    if (!parsed) return invalid; active = parsed.encounter;
  }
  return { status: "valid", state: { version: 2, ownerCreatedAt, revision: raw.revision,
    encounters, active, peacefulWithdrawals: raw.peacefulWithdrawals, lastCommand: { ...raw.lastCommand } } };
}
function fieldOf(entry: PredationEncounterV2) { return replayPredationFieldV2(entry.targetId, entry.history, entry.heatAtStart, entry.cellsAtStart)!; }
function factsOf(state: BadBloodPredationStateV2 | null) {
  const all = [...(state?.encounters ?? []), ...(state?.active ? [state.active] : [])];
  const runs = all.map(fieldOf), settled = (state?.encounters ?? []).map(fieldOf);
  const last = settled.at(-1);
  return { attacks: runs.filter(r => r.attacked).length, kills: runs.filter(r => r.killed).length,
    cells: last ? last.cells + (last.phase === "complete" && last.killed ? 2 : 0) : 0 };
}
function closed(save: SaveGame) { return !!save.hardcoreV155?.death || !!save.blackGodV162?.sacrifice || !!save.exileFinaleV1?.lastHunt || !!save.lifePathsV1?.retirement; }
function startReason(save: PredationSourceV2, state: BadBloodPredationStateV2 | null): string | null {
  if (closed(save)) return "Cette vie est close. La chronique demeure consultable.";
  if (state?.active) return "Termine ou abandonne l’approche déjà engagée.";
  if (normalizeJusticeProgress(save.justice).detention) return "Résous d’abord la détention en cours.";
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.acquiredRankIdV166 ?? save.profile.rankId;
  if (!chronicleRankAtLeast(rank, "blooded")) return "Le rite Blooded doit être reconnu avant une sortie autonome.";
  if (save.lifePathsV1?.active || save.apprenticeMentorshipV2?.active || save.badBloodNativeV3?.active || save.spaceRoutesV159?.trip || save.planetArrivalRun || save.reserveHuntV1?.active || save.companionResidence?.members.some(member => member.deployment)) return "Termine la sortie, l’accompagnement ou le voyage engagé avant cette approche solitaire.";
  return null;
}
export function getBadBloodPredationViewV2(rawSave: SaveGame) {
  const save = rawSave as PredationSourceV2, inspection = inspectBadBloodPredationV2(save.badBloodPredationV2, save.createdAt);
  const state = inspection.state, facts = factsOf(state);
  const protectedReason = inspection.status === "future-version" ? "Ce journal appartient à une version plus récente." : inspection.status === "invalid-save" ? "Le journal de prédation est protégé ; récupère une copie valide." : null;
  const reason = protectedReason ?? startReason(save, state);
  const active = state?.active ? { encounter: state.active, target: predationTargetV2(state.active.targetId)!, run: fieldOf(state.active) } : null;
  const justice = normalizeJusticeProgress(save.justice);
  return { state, revision: state?.revision ?? 0, lockedReason: protectedReason, startReason: reason, ...facts,
    label: facts.kills >= 3 ? "Prédation répétée contre les Yautja" : facts.kills > 0 ? "Meurtre de congénère établi" : facts.attacks > 0 ? "Agression délibérée établie" : justice.declaration === "bad-blood" ? "Bad Blood · conduite à choisir" : "Aucun acte de prédation",
    active, targets: PREDATION_TARGETS_V2.map(target => {
      const entry = state?.encounters.find(e => e.targetId === target.id), run = entry ? fieldOf(entry) : null;
      return { ...target, available: !reason && !entry, reason: entry ? run?.killed ? "Ce chasseur est mort. Sa mort n’est pas rejouable." : "Ce chasseur s’est retiré sous protection. Il ne revient pas comme cible." : reason,
        outcome: run?.killed ? "killed" : entry ? "escaped" : "unmet" };
    }),
    consequences: ["L’agression préméditée suspend les charges de clan et le mentorat officiel.",
      "Chaque premier assaut coûte jusqu’à 120 d’honneur ; une mort ajoute jusqu’à 380. Les rangs acquis restent conservés.",
      "La victime transmet une preuve identifiée. Mandats de capture et pression s’appliquent aux territoires qui reçoivent le dossier.",
      "Après deux morts, les mandats de cette série atteignent aussi la frontière. Les ports neutres n’en héritent pas automatiquement.",
      "Deux circuits clandestins par extraction aboutie alimentent des leurres pendant les approches suivantes. Aucune marque de clan ni gloire n’est gagnée."],
  };
}
/** Actions return a complete immutable save so justice, honour and the journal
 * are committed together. The UI advances only after the parent acknowledges. */
export function actBadBloodPredationV2(rawSave: SaveGame, command: BadBloodPredationCommandV2): BadBloodPredationResultV2 {
  const save = rawSave as PredationSourceV2;
  const refuse = (message: string): BadBloodPredationResultV2 => ({ ok: false, message });
  if (!validCommand(command)) return refuse("Ordre de prédation invalide.");
  const inspection = inspectBadBloodPredationV2(save.badBloodPredationV2, save.createdAt), prior = inspection.state;
  if (!["absent", "valid"].includes(inspection.status)) return refuse("Ce journal est protégé ; aucune progression n’est remplacée.");
  if (command.expectedRevision !== (prior?.revision ?? 0)) return refuse("La situation a changé. Relis le dossier avant ce geste.");
  if ((prior?.revision ?? 0) >= Number.MAX_SAFE_INTEGER - 1 || closed(save)) return refuse("Cette chronique ne peut plus recevoir cette action.");
  const next: BadBloodPredationStateV2 = prior ? { ...prior, encounters: [...prior.encounters], revision: prior.revision + 1, lastCommand: { ...command } }
    : { version: 2, ownerCreatedAt: save.createdAt, revision: 1, encounters: [], active: null, peacefulWithdrawals: 0, lastCommand: { ...command } };
  let nextSave: PredationSourceV2 = { ...save, badBloodPredationV2: next };
  const done = (message: string): BadBloodPredationResultV2 => ({ ok: true, save: nextSave, message });
  if (command.type === "start") {
    const reason = startReason(save, prior);
    if (reason) return refuse(reason);
    if (prior?.encounters.some(e => e.targetId === command.targetId)) return refuse("Cette rencontre est close. Aucune cible ni récompense ne réapparaît.");
    const facts = factsOf(prior);
    next.active = { targetId: command.targetId, heatAtStart: Math.min(4, facts.kills + Math.floor(facts.attacks / 2)), cellsAtStart: facts.cells, history: [] };
    return done("L’approche solitaire commence. Entrer dans le secteur ne crée pas de crime ; attaquer délibérément ce Yautja en crée un.");
  }
  if (!prior?.active) return refuse("Aucune approche n’est engagée.");
  const target = predationTargetV2(prior.active.targetId)!, run = fieldOf(prior.active);
  const archive = (ended: PredationFieldRunV2) => {
    if (ended.attacked) next.encounters.push({ ...prior.active!, history: [...ended.history] });
    else next.peacefulWithdrawals = Math.min(Number.MAX_SAFE_INTEGER - 1, next.peacefulWithdrawals + 1);
    next.active = null;
  };
  if (command.type === "withdraw") {
    const ended = run.phase === "field" ? predationFieldStepV2(target, run, "withdraw", prior.active.heatAtStart)! : { ...run, phase: "withdrawn" as const };
    // A completed extraction is not silently discarded; settle its exact tape.
    if (run.phase === "complete") return refuse("Le retour est acquis. Enregistre son compte rendu avant une autre sortie.");
    archive(ended);
    return done("Approche terminée sans butin. Les actes déjà commis et leurs conséquences restent inscrits.");
  }
  if (normalizeJusticeProgress(save.justice).detention) return refuse("La détention suspend l’approche. Tu peux toujours la clôturer sans butin.");
  if (command.type === "settle") {
    if (run.phase === "field") return refuse("Rejoins la sortie ou romps le contact avant le compte rendu.");
    archive(run);
    return done(run.phase === "complete" ? "Deux circuits clandestins récupérés. Aucun honneur, rang, trophée légitime ou marque de clan n’est attribué." : "Rencontre close sans butin. Les actes déjà transmis restent au dossier.");
  }
  const advanced = predationFieldStepV2(target, run, command.action, prior.active.heatAtStart);
  if (!advanced) return refuse("Ce geste n’est pas possible ici. Observe, approche à portée et lis la riposte annoncée.");
  next.active = { ...prior.active, history: [...advanced.history] };
  const firstAssault = advanced.attacked && !run.attacked, firstMurder = advanced.killed && !run.killed;
  if (firstAssault || firstMurder) {
    const justice = recordYautjaPredationV2(save.justice, { caseId: target.caseId, context: "unprovoked-ambush", result: firstMurder ? "killed" : "attacked" });
    const penalty = (firstAssault ? PREDATION_ASSAULT_HONOR_LOSS_V2 : 0) + (firstMurder ? PREDATION_MURDER_HONOR_LOSS_V2 : 0);
    nextSave = { ...nextSave, justice, profile: { ...save.profile, honor: Math.max(0, save.profile.honor - penalty) } };
  }
  return done(advanced.log);
}
/** Validated imports must preserve each causal judicial record. This check is
 * also applied when a non-predation command writes an otherwise unchanged tape. */
export function predationJusticeConsistentV2(save: SaveGame): boolean {
  const source = save as PredationSourceV2, inspection = inspectBadBloodPredationV2(source.badBloodPredationV2, save.createdAt);
  if (inspection.status === "absent") return true;
  if (inspection.status !== "valid") return false;
  const justice = normalizeJusticeProgress(save.justice), state = inspection.state!;
  for (const entry of [...state.encounters, ...(state.active ? [state.active] : [])]) {
    const run = fieldOf(entry); if (!run.attacked) continue;
    const target = predationTargetV2(entry.targetId)!;
    if (justice.declaration !== "bad-blood" || !justice.incidents.some(i => i.id === target.caseId && i.actualOffender === "player" && i.kind === (run.killed ? "yautja-murder" : "yautja-premeditated-assault")) || !justice.evidence.some(e => e.incidentId === target.caseId && e.kind === "victim-mask-record" && e.reliability === "authentic" && e.transmittedTo.includes("homeworld")) || !justice.warrants.some(w => w.incidentId === target.caseId)) return false;
  }
  return true;
}
export function badBloodPredationSuccessorV2(previous: SaveGame, requested: SaveGame): boolean {
  const before = (previous as PredationSourceV2).badBloodPredationV2 ?? null, after = (requested as PredationSourceV2).badBloodPredationV2 ?? null;
  const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
  const sameProfile = (expected: SaveGame) => {
    const { playTimeSeconds: previousClock, ...expectedProfile } = expected.profile;
    const { playTimeSeconds: requestedClock, ...requestedProfile } = requested.profile;
    return integer(requestedClock) && requestedClock >= previousClock && same(expectedProfile, requestedProfile);
  };
  const sameCarriedState = (expected: SaveGame) => sameProfile(expected) &&
    (["inventory", "loadout", "statistics", "trophies", "codex"] as const).every(key => same(expected[key], requested[key]));
  if (same(before, after)) return before === null || predationJusticeConsistentV2(requested) && (!before.active || sameCarriedState(previous));
  const inspection = inspectBadBloodPredationV2(after, previous.createdAt);
  if (!inspection.state || inspection.status !== "valid" || requested.createdAt !== previous.createdAt) return false;
  const result = actBadBloodPredationV2(previous, inspection.state.lastCommand);
  if (!result.ok) return false;
  return same((result.save as PredationSourceV2).badBloodPredationV2, inspection.state) &&
    same(normalizeJusticeProgress(result.save.justice), normalizeJusticeProgress(requested.justice)) && sameCarriedState(result.save) && predationJusticeConsistentV2(requested);
}
