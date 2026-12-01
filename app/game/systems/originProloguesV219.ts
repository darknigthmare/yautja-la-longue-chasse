/**
 * V219 · Prologues jouables des voies O1 à O5 (Ox-M01 → Ox-M06).
 *
 * Source : classeur V6, « Missions des six voies » et dialogues D6-Ox-M01..M06
 * (data/originProloguesV219.json, généré par scripts/gen-origin-prologues-v219.mjs) :
 * - entrée de Ox-M01 : « Voie Ox choisie ; prologue commun terminé » ; chaque mission suivante a pour
 *   entrée la précédente « résolue » ; Homeworld, aucune mobilité interstellaire ;
 * - conséquence commune : « Enregistrer Ox-Myy.resolved séparément de .success, puis Ox-Myy.choice ».
 * La voie O6 a déjà ses scènes propres (originFirstShockO6, originCohortRaceO6, originTownBellO6,
 * originRivalRaceO6, originLittleTrailO6, originSoloReturnO6).
 *
 * Chaque mission se joue : on choisit l'intention (A, B ou C du classeur), puis on traverse un terrain
 * en vue de dessus 2,5D (grille) qui reprend la situation de la fiche : obstacles, dangers rythmés
 * (jarres brûlantes, vapeur, rafales, fissures), rondes et cibles mobiles, objets à examiner, pousser,
 * ouvrir, prendre, personnes à appeler. Les plans, rythmes et limites sont « proposés ».
 * Échec : réplique ECHEC, puis reprise (REPRISE) ou renoncement (résolue sans succès).
 */
import data from "../data/originProloguesV219.json" with { type: "json" };
import { ORIGIN_PROLOGUE_LAYOUTS_V219, type PrologueLayoutV219 } from "./originPrologueLayoutsV219";

export const ORIGIN_PROLOGUE_IDS_V219 = ["O1", "O2", "O3", "O4", "O5"] as const;
export type PrologueOriginV219 = typeof ORIGIN_PROLOGUE_IDS_V219[number];
export type PrologueChoiceV219 = "A" | "B" | "C";
export const PROLOGUE_ACTIONS_V219 = ["up", "down", "left", "right", "act", "wait"] as const;
export type PrologueActionV219 = typeof PROLOGUE_ACTIONS_V219[number];
/** Proposé : alertes, coups et ordres tolérés. */
export const PROLOGUE_LIMITS_V219 = { alarms: 3, hits: 3, turns: 70 } as const;

interface SceneLine { phase: string; choice: string; speaker: string; text: string }
export interface PrologueSceneV219 {
  title: string; participants: string; situation: string;
  lines: SceneLine[]; choices: { id: PrologueChoiceV219; action: string; consequence: string }[];
}
const SCENES = (data as unknown as { scenes: Record<string, PrologueSceneV219> }).scenes;

export const prologueMissionIdsV219 = (origin: PrologueOriginV219) =>
  [1, 2, 3, 4, 5, 6].map(n => origin + "-M0" + n);
export function prologueSceneV219(missionId: string): PrologueSceneV219 | null { return SCENES[missionId] ?? null; }
export function prologueLinesV219(missionId: string, phase: string, choice: string = "-"): SceneLine[] {
  return (SCENES[missionId]?.lines ?? []).filter(l => l.phase === phase && l.choice === choice);
}

export interface PrologueRunV219 {
  missionId: string; choice: PrologueChoiceV219;
  x: number; y: number; turn: number; alarms: number; hits: number; attempts: number;
  done: string[]; opened: string[]; disabled: string[];
  /** Ordres joués depuis le départ de cette tentative : l'issue est rejouée avant d'être inscrite. */
  history: PrologueActionV219[];
  phase: "play" | "success" | "failed";
  log: string;
}

const layoutOf = (missionId: string): PrologueLayoutV219 => {
  const l = ORIGIN_PROLOGUE_LAYOUTS_V219[missionId];
  if (!l) throw new Error("Plan absent : " + missionId);
  return l;
};
const at = (l: PrologueLayoutV219, x: number, y: number) => l.rows[y]?.[x] ?? "#";

/** Objets exigés pour l'intention choisie (sans liste = commun à toutes). */
export function prologueRequiredV219(missionId: string, choice: PrologueChoiceV219): string[] {
  return Object.entries(layoutOf(missionId).objects).filter(([, o]) => !o.forbidden && (!o.choices || o.choices.includes(choice))).map(([k]) => k);
}
export function prologueStartV219(missionId: string, choice: PrologueChoiceV219, attempts = 0): PrologueRunV219 {
  const l = layoutOf(missionId);
  const y = l.rows.findIndex(r => r.includes("S")), x = l.rows[y].indexOf("S");
  return { missionId, choice, x, y, turn: 0, alarms: 0, hits: 0, attempts, done: [], opened: [], disabled: [], history: [], phase: "play",
    log: l.brief };
}
export function prologueObjectAtV219(l: PrologueLayoutV219, x: number, y: number): string | null {
  const c = at(l, x, y);
  return c in l.objects ? c : null;
}
export function prologueHazardActiveV219(l: PrologueLayoutV219, x: number, turn: number): boolean {
  const h = l.hazard ?? { period: 4, on: 2 };
  return (turn + x) % h.period < h.on;
}
export function prologuePatrolPosV219(l: PrologueLayoutV219, id: string, turn: number): [number, number] | null {
  const p = l.patrols?.[id];
  return p ? p.path[turn % p.path.length] : null;
}
function blocked(l: PrologueLayoutV219, run: PrologueRunV219, x: number, y: number): boolean {
  const c = at(l, x, y);
  if (c === "#") return true;
  if (c === "=" || c === "+") return !run.opened.includes(c);
  return false;
}

export function prologueActV219(run: PrologueRunV219, action: PrologueActionV219): PrologueRunV219 {
  if (run.phase !== "play") return run;
  const l = layoutOf(run.missionId);
  const next: PrologueRunV219 = { ...run, done: [...run.done], opened: [...run.opened], disabled: [...run.disabled], history: [...run.history, action], turn: run.turn + 1 };
  const required = prologueRequiredV219(run.missionId, run.choice);
  if (action === "act") {
    const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => prologueObjectAtV219(l, run.x + dx, run.y + dy))
      .filter((k): k is string => !!k && !run.done.includes(k) && (required.includes(k) || !!l.objects[k].forbidden));
    const key = near.find(k => !l.objects[k].forbidden) ?? near[0];
    if (!key) return { ...run, log: "Rien à faire ici." };
    const o = l.objects[key];
    if (o.forbidden) { next.alarms += 1; next.done.push(key); next.log = o.label + " : " + (o.forbiddenText ?? "geste interdit.") ; }
    else {
      const missing = (o.after ?? []).filter(k => required.includes(k) && !run.done.includes(k));
      if (missing.length) return { ...run, log: "D’abord : " + l.objects[missing[0]].label + "." };
      if (o.cue && (run.turn % o.cue.period) >= o.cue.on) return { ...next, log: o.label + " : " + (o.cue.wait ?? "pas encore, observe le rythme.") };
      next.done.push(key);
      if (o.opens && !next.opened.includes(o.opens)) next.opened.push(o.opens);
      if (o.disables && !next.disabled.includes(o.disables)) next.disabled.push(o.disables);
      next.log = o.label + " : fait.";
    }
  } else if (action !== "wait") {
    const [dx, dy] = action === "up" ? [0, -1] : action === "down" ? [0, 1] : action === "left" ? [-1, 0] : [1, 0];
    const nx = run.x + dx, ny = run.y + dy;
    if (nx < 0 || ny < 0 || ny >= l.rows.length || nx >= l.rows[0].length || blocked(l, run, nx, ny)) return { ...run, log: "Passage fermé." };
    next.x = nx; next.y = ny; next.log = "";
  } else next.log = "Tu observes.";
  if (at(l, next.x, next.y) === "~" && prologueHazardActiveV219(l, next.x, next.turn)) { next.hits += 1; next.log += " " + (l.hazardText ?? "Danger : tu recules, touché."); }
  for (const id of Object.keys(l.patrols ?? {})) {
    if (next.disabled.includes(id)) continue;
    const [px, py] = prologuePatrolPosV219(l, id, next.turn)!;
    if (Math.abs(px - next.x) + Math.abs(py - next.y) <= 1) { next.alarms += 1; next.log += " " + l.patrols![id].label + " te repère."; }
  }
  const finished = required.every(k => next.done.includes(k));
  if (finished && at(l, next.x, next.y) === "G") { next.phase = "success"; next.log = "Objectif atteint."; }
  else if (next.alarms >= PROLOGUE_LIMITS_V219.alarms || next.hits >= PROLOGUE_LIMITS_V219.hits || next.turn >= PROLOGUE_LIMITS_V219.turns) next.phase = "failed";
  return next;
}

// ——— Registre (originV151.consumed) ———
type Consumed = { consumed: string[]; originId: string; source: string };
export interface PrologueMissionStateV219 { missionId: string; resolved: boolean; success: boolean; choice: PrologueChoiceV219 | null }
export function prologueMissionStateV219(origin: Pick<Consumed, "consumed"> | null | undefined, missionId: string): PrologueMissionStateV219 {
  const c = origin?.consumed ?? [];
  const choice = (["A", "B", "C"] as const).find(k => c.includes(missionId + ":choice:" + k)) ?? null;
  return { missionId, resolved: c.includes(missionId + ":resolved"), success: c.includes(missionId + ":success"), choice };
}
/** Mission courante de la voie (première non résolue), ou null si le prologue de voie est terminé / fermé. */
export function prologueCurrentV219(origin: Consumed | null | undefined, commonPrologueDone: boolean): string | null {
  if (!origin || !commonPrologueDone || origin.source !== "creation" || !(ORIGIN_PROLOGUE_IDS_V219 as readonly string[]).includes(origin.originId)) return null;
  return prologueMissionIdsV219(origin.originId as PrologueOriginV219).find(id => !prologueMissionStateV219(origin, id).resolved) ?? null;
}
export type PrologueChangeV219<T> = { ok: true; state: T; message: string } | { ok: false; reason: string };
/** Inscrit l'issue d'une mission jouée (succès) ou abandonnée après échec (résolue sans succès). */
export function recordPrologueV219<T extends Consumed>(origin: T, run: PrologueRunV219, commonPrologueDone: boolean, giveUp = false): PrologueChangeV219<T> {
  if (prologueCurrentV219(origin, commonPrologueDone) !== run.missionId) return { ok: false, reason: "Cette mission n’est pas la suivante de ta voie." };
  if (run.phase === "play" || (run.phase === "failed" && !giveUp) || (run.phase === "success" && giveUp)) return { ok: false, reason: "La mission n’est pas terminée." };
  if (!(["A", "B", "C"] as string[]).includes(run.choice) || !(SCENES[run.missionId]?.choices ?? []).some(c => c.id === run.choice))
    return { ok: false, reason: "Intention inconnue." };
  // Le parcours est rejoué depuis le départ : seule l'issue recalculée compte.
  const replayed = replayPrologueV219(run.missionId, run.choice, run.history);
  if (replayed.phase !== run.phase) return { ok: false, reason: "Parcours incohérent : rien n’est inscrit." };
  const success = replayed.phase === "success";
  const add = [run.missionId + ":choice:" + run.choice, ...(success ? [run.missionId + ":success"] : []), run.missionId + ":resolved"];
  const state = { ...origin, consumed: [...origin.consumed, ...add] };
  const line = prologueLinesV219(run.missionId, success ? "SUCCES" : "VARIANTE")[0] ?? prologueLinesV219(run.missionId, "SUCCES")[0];
  return { ok: true, state, message: (line ? line.speaker + " : « " + line.text + " »" : "") + (success ? "" : " Issue partielle : la mission est résolue sans succès.") };
}
/** Rejoue une suite d'ordres (tests, vérification). */
export function replayPrologueV219(missionId: string, choice: PrologueChoiceV219, actions: readonly PrologueActionV219[]): PrologueRunV219 {
  return actions.reduce(prologueActV219, prologueStartV219(missionId, choice));
}
