/**
 * Exile finale V1 · rules of the three Bad Blood endings (bible, « BB-E1 / BB-E2 / BB-E3 »).
 *
 * The bible fixes: the leader of the exiles betrays the hunter at the end of the prototype arc; beating him gives the
 * tribe and the ship; losing the final duel against the leader of the Enforcers kills the hunter without a claim by
 * the Black Warrior, the mask is destroyed and nothing is laid in the mausoleum; returning the prototype and
 * surrendering leads to a judgement, exile or repair, with a scratched mask in the archives.
 * Proposed here: the order of the scenes, the exclusion between the endings and the effects on open cases.
 *
 * Pure module: every command returns the fields to write, the caller persists them before announcing anything.
 */
import type { SaveGame } from "../types";
import { getJusticeStatus, normalizeJusticeProgress, settleExileVerdictV1 } from "./justice";
import { EXILE_CHIEF_DUEL_DEATH_V1, recordHardcoreDeathV155 } from "./hardcoreV155";
import { normalizeHeritageV152, sealLastHuntTestamentV1 } from "./heritageV152";
import { inspectWarpEpochsV165 } from "./warpEpochsV165";
import {
  EXILE_FINALE_VERSION_V1, EXILE_VERDICTS_V1, exileFinaleStatusV1, normalizeExileFinaleV1,
  type ExileFinaleStateV1, type ExileVerdictV1,
} from "./exileFinaleStateV1";

export type ExileDuelV1 = "chef" | "traque";
export type ExileDuelOutcomeV1 = "victoire" | "defaite";
/** Every command names the revision the player was looking at; 0 = before the rendezvous. */
export type ExileFinaleCommandV1 = { expectedRevision: number } & (
  | { type: "rendez-vous" }
  | { type: "duel"; duel: ExileDuelV1; outcome: ExileDuelOutcomeV1 }
  | { type: "reddition"; verdict: ExileVerdictV1 });
export type ExileFinaleUpdateV1 = Partial<Pick<SaveGame, "exileFinaleV1" | "justice" | "heritageV152" | "hardcoreV155">>;
export type ExileFinaleChangeV1 = { ok: true; update: ExileFinaleUpdateV1; message: string } | { ok: false; reason: string };

export interface ExileFinaleViewV1 {
  state: ExileFinaleStateV1 | null; revision: number;
  /** Empty when the panel may act. */
  blocked: string;
  canMeet: boolean; canFightChief: boolean; canSurrender: boolean; canFightEnforcer: boolean;
  endings: readonly { id: "BB-E1" | "BB-E2" | "BB-E3"; status: "ouverte" | "accomplie" | "ecartee" }[];
}

/** Why this hunter cannot enter the finale yet; empty when the way is open. */
export function exileFinaleBlockedV1(save: SaveGame): string {
  const status = exileFinaleStatusV1(save);
  if (status === "future") return "Ce récit vient d’une version plus récente du jeu ; il reste conservé.";
  if (status === "invalid") return "Le récit de l’exil est illisible ; rien n’est modifié.";
  if (status === "closed" || save.hardcoreV155?.death || save.blackGodV162?.sacrifice || save.lifePathsV1?.retirement)
    return "Cette chronique est close.";
  const justice = getJusticeStatus(save.justice);
  if (justice.declaration !== "bad-blood") return "Seul un chasseur déclaré Bad Blood est attendu par les exilés.";
  const warp = inspectWarpEpochsV165(save.warpEpochsV165, save.createdAt);
  if (warp.state?.prototypeSearchV10?.outcome !== "complete") return "Retrouve d’abord le prototype dans Saal et rapporte tes relevés.";
  if (justice.detained) return "Le prévôt te retient. Résous d’abord ta détention.";
  if (save.enforcerPursuitV5?.active) return "Une interception est en cours. Termine-la d’abord.";
  return "";
}

export function exileFinaleViewV1(save: SaveGame): ExileFinaleViewV1 {
  const state = normalizeExileFinaleV1(save.exileFinaleV1, save.createdAt), blocked = exileFinaleBlockedV1(save), open = !blocked;
  const judged = !!state?.surrender, leader = !!state?.chief.defeatedAt, free = !!state?.enforcerDefeatedAt, dead = !!state?.lastHunt;
  return { state, revision: state?.revision ?? 0, blocked,
    canMeet: open && !state,
    canFightChief: open && !!state && !leader && !judged,
    canSurrender: open && !!state && !leader && !judged && !free,
    canFightEnforcer: open && !!state && !judged && !free,
    endings: [
      { id: "BB-E1", status: leader ? "accomplie" : judged || dead ? "ecartee" : "ouverte" },
      { id: "BB-E2", status: dead ? "accomplie" : judged || free ? "ecartee" : "ouverte" },
      { id: "BB-E3", status: judged ? "accomplie" : leader || free || dead ? "ecartee" : "ouverte" },
    ] };
}

const refuse = (reason: string): ExileFinaleChangeV1 => ({ ok: false, reason });

/**
 * Applies one command. Nothing is written here; a refusal changes nothing.
 *
 * @example
 * const change = actExileFinaleV1(save, { type: "rendez-vous", expectedRevision: 0 }, new Date().toISOString());
 * if (change.ok) persist(change.update);
 */
export function actExileFinaleV1(save: SaveGame, command: ExileFinaleCommandV1, now: string): ExileFinaleChangeV1 {
  const view = exileFinaleViewV1(save);
  if (view.blocked) return refuse(view.blocked);
  if (command.expectedRevision !== view.revision) return refuse("Le récit a changé depuis cet écran. Relis-le avant de choisir.");
  if (typeof now !== "string" || !Number.isFinite(Date.parse(now)) || view.state && Date.parse(now) < Date.parse(view.state.metAt))
    return refuse("L’heure de cet appareil précède le récit déjà inscrit.");
  if (command.type === "rendez-vous") {
    if (!view.canMeet) return refuse("Le rendez-vous a déjà eu lieu.");
    return { ok: true, message: "Tu es monté à bord du prototype. Les exilés connaissent ton nom.",
      update: { exileFinaleV1: { version: EXILE_FINALE_VERSION_V1, ownerCreatedAt: save.createdAt, revision: 1, metAt: now,
        chief: { losses: 0, defeatedAt: null }, enforcerDefeatedAt: null, surrender: null, lastHunt: null } } };
  }
  if (!view.state) return refuse("Rejoins d’abord le prototype.");
  const next: ExileFinaleStateV1 = { ...view.state, revision: view.revision + 1 };
  if (command.type === "reddition") {
    if (!view.canSurrender) return refuse("Cette voie est refermée : tu as choisi autrement.");
    if (!EXILE_VERDICTS_V1.includes(command.verdict)) return refuse("Ce jugement n’existe pas.");
    return { ok: true, update: { exileFinaleV1: { ...next, surrender: { at: now, verdict: command.verdict } },
      justice: settleExileVerdictV1(normalizeJusticeProgress(save.justice)) },
      message: command.verdict === "exil" ? "L’Adjudicator prononce l’exil. Plus aucun mandat ne te poursuit." :
        "L’Adjudicator te confie la réparation. Plus aucun mandat ne te poursuit." };
  }
  if (command.outcome !== "victoire" && command.outcome !== "defaite") return refuse("Ce duel n’a pas d’issue.");
  if (command.duel === "chef") {
    if (!view.canFightChief) return refuse("Ce duel est déjà tranché.");
    if (command.outcome === "victoire") return { ok: true, message: "Le chef des exilés est tombé. La bande et le prototype te suivent.",
      update: { exileFinaleV1: { ...next, chief: { ...next.chief, defeatedAt: now } } } };
    const lost = { ...next, chief: { ...next.chief, losses: next.chief.losses + 1 } };
    if (save.hardcoreV155) {
      const death = recordHardcoreDeathV155(save, EXILE_CHIEF_DUEL_DEATH_V1, now);
      return death.ok ? { ok: true, message: death.message, update: { exileFinaleV1: lost, hardcoreV155: death.hardcore } } : refuse(death.reason);
    }
    return { ok: true, message: "Tu as perdu ce duel. Le maître d’armes te traîne hors de la coque ; tu peux revenir.", update: { exileFinaleV1: lost } };
  }
  if (command.duel !== "traque" || !view.canFightEnforcer) return refuse("Ce duel est déjà tranché.");
  if (command.outcome === "victoire") return { ok: true, message: "Le chef des Enforcers est tombé. Les siens savent désormais ce que coûte ta piste.",
    update: { exileFinaleV1: { ...next, enforcerDefeatedAt: now } } };
  // Terminal in every mode, and only here: a Hardcore death is not recorded on top of it.
  const lost = { ...next, lastHunt: { diedAt: now } };
  const heritage = save.heritageV152 == null ? null : normalizeHeritageV152(save.heritageV152, save.createdAt);
  if (heritage?.testament) return { ok: true, message: "La dernière traque s’achève. Seule ta légende demeure.", update: { exileFinaleV1: lost } };
  const sealed = sealLastHuntTestamentV1(save, now);
  return sealed.ok ? { ok: true, message: "La dernière traque s’achève. Seule ta légende demeure.",
    update: { exileFinaleV1: lost, heritageV152: sealed.state } } : refuse(sealed.reason);
}
