/**
 * V217 · O6-M27 « Les compagnons à leurs places » (classeur V6, scène D6-O6-M27) et raccord vers O6-M28.
 *
 * Source : app/game/data/dialoguesV6-201-300.json (D6-O6-M27 : situation, entrée, options A/B, conséquences).
 * - Situation : Yena et Tov présentent leurs projets ; le joueur les accompagne dans une activité concrète.
 * - Options : A « contribution ponctuelle », B « place volontaire dans un projet futur ».
 * - Conséquence : « Enregistrer O6-M27.resolved séparément de .success, puis O6-M27.choice » ;
 *   « seuls les volontaires rejoignent un éventuel navire réellement acquis ».
 * - O6-M28 a pour entrée « O6-M27 résolue » : les préparatifs de Saar (originHorizonsO6) ne s'ouvrent
 *   qu'après cette scène pour une partie qui ne les a pas commencés (verrou canonique ; les parties
 *   déjà engagées gardent leur suivi).
 * Proposé : les deux gestes (atelier de Yena, atelier de Tov) et l'issue partielle quand Tov refuse
 * (variante du classeur : « Je garde mon atelier ») lorsqu'on lui propose une place (B) sans l'avoir accompagné.
 * Les événements sont écrits dans originV151.consumed, une seule fois chacun.
 */
import type { OriginStateV151 } from "./originsV151";

export const O6_M27_STEPS = ["yena", "tov"] as const;
export type O6M27Step = typeof O6_M27_STEPS[number];
export type O6M27Choice = "A" | "B";
export const O6_M27_STEP_LABELS: Record<O6M27Step, string> = {
  yena: "Accompagner Yena à son atelier",
  tov: "Accompagner Tov à son atelier",
};
export const O6_M27_CHOICE_LABELS: Record<O6M27Choice, string> = {
  A: "Je propose une contribution ponctuelle, selon vos travaux.",
  B: "Une place pourra vous être proposée dans mon futur projet.",
};
export const O6_M27_RESOLVED = "O6-M27:resolved";
const stepEvent = (step: O6M27Step) => "O6-M27:step:" + step;
const choiceEvent = (choice: O6M27Choice) => "O6-M27:choice:" + choice;

export interface O6M27View {
  steps: O6M27Step[];
  resolved: boolean;
  success: boolean | null;
  choice: O6M27Choice | null;
}
type Change = { ok: true; state: OriginStateV151; message: string } | { ok: false; reason: string };

export function o6M27ViewV217(origin: Pick<OriginStateV151, "consumed"> | null | undefined): O6M27View {
  const consumed = origin?.consumed ?? [];
  const choice = consumed.includes(choiceEvent("A")) ? "A" : consumed.includes(choiceEvent("B")) ? "B" : null;
  const resolved = consumed.includes(O6_M27_RESOLVED);
  return {
    steps: O6_M27_STEPS.filter(step => consumed.includes(stepEvent(step))),
    resolved, choice,
    success: resolved ? consumed.includes("O6-M27:success") : null,
  };
}

/** La scène concerne la voie O6 choisie à la création, au rang Elite au moins (entrée : Elite réussie). */
export function o6M27OpenV217(origin: OriginStateV151 | null | undefined, eliteReached: boolean): boolean {
  return !!origin && origin.originId === "O6" && origin.source === "creation" && eliteReached && !o6M27ViewV217(origin).resolved;
}

/** Verrou canonique : les préparatifs O6-M28 attendent O6-M27, sauf s'ils sont déjà engagés. */
export function o6M28UnlockedV217(origin: Pick<OriginStateV151, "consumed" | "horizonsO6"> | null | undefined): boolean {
  return !!origin && (!!origin.horizonsO6 || origin.consumed.includes(O6_M27_RESOLVED));
}

export function o6M27StepV217(origin: OriginStateV151, step: O6M27Step, eliteReached: boolean): Change {
  if (!o6M27OpenV217(origin, eliteReached)) return { ok: false, reason: "La scène des compagnons n’est pas ouverte." };
  if (!O6_M27_STEPS.includes(step)) return { ok: false, reason: "Geste inconnu." };
  if (origin.consumed.includes(stepEvent(step))) return { ok: false, reason: "Déjà fait." };
  const state = { ...origin, consumed: [...origin.consumed, stepEvent(step)] };
  return { ok: true, state, message: step === "yena"
    ? "Yena montre son projet : « Mon projet avance ici. »" : "Tov t’ouvre son atelier et te prête un outil, avec ses conditions de retour." };
}

export function o6M27ChooseV217(origin: OriginStateV151, choice: O6M27Choice, eliteReached: boolean): Change {
  if (!o6M27OpenV217(origin, eliteReached)) return { ok: false, reason: "La scène des compagnons n’est pas ouverte." };
  if (choice !== "A" && choice !== "B") return { ok: false, reason: "Choix inconnu." };
  const view = o6M27ViewV217(origin);
  if (!view.steps.includes("yena")) return { ok: false, reason: "Accompagne d’abord Yena dans son activité." };
  // Proposé : sans être passé à l'atelier de Tov, la place proposée (B) n'obtient que l'accord de Yena.
  const success = choice === "A" || view.steps.includes("tov");
  const state = { ...origin, consumed: [...origin.consumed, choiceEvent(choice), ...(success ? ["O6-M27:success"] : []), O6_M27_RESOLVED] };
  const reply = choice === "A" ? "Yena : « Dis ce qui doit être fait et quand cela s’arrête. »"
    : "Yena : « Quand il existera, nous regarderons si nos routes s’y accordent. »";
  return { ok: true, state, message: success ? reply + " Saar t’attend sur la terrasse du Conseil (O6-M28)."
    : reply + " Tov : « Je garde mon atelier. » Issue partielle ; Saar t’attend sur la terrasse du Conseil (O6-M28)." };
}
