/**
 * V216 · Abordage : mission courte à l'intérieur du vaisseau abordé.
 *
 * Source : docs/campagne/BIBLE_DE_CAMPAGNE.md, « Événements dans un système » (proposés) : une rencontre
 * se règle en évitant, en combattant ou en abordant (« mission courte en 2,5D à l'intérieur du vaisseau
 * abordé »). Le plan (coursive de 8 sections sur 3 ponts), les gardes, le camouflage et la limite
 * d'alertes sont proposés. Déterministe : l'état se rejoue à partir des ordres.
 */
import type { ClanShipSpaceKind } from "./clanShipSpaceEncounter";

export const SPACE_BOARDING_ACTIONS_V216 = ["forward", "back", "up", "down", "cloak", "strike", "take", "wait"] as const;
export type SpaceBoardingActionV216 = typeof SPACE_BOARDING_ACTIONS_V216[number];
/** Proposé : le sas initial et l’objectif visible occupent chacun une cellule du pont central. */
export const SPACE_BOARDING_TUNING_V216 = { length: 8, decks: 3, alarmLimit: 3, turnLimit: 32, sight: 2, airlockDeck: 1, objectiveDeck: 1 } as const;

export interface SpaceBoardingGuardV216 { id: string; x: number; deck: number; down: boolean }
export interface SpaceBoardingViewV216 {
  kind: ClanShipSpaceKind;
  x: number; deck: number; turn: number; cloaked: boolean;
  alarms: number; taken: boolean;
  guards: SpaceBoardingGuardV216[];
  phase: "inside" | "success" | "failed";
  log: string;
}

const DECKS = ["Pont inférieur", "Coursive", "Pont supérieur"] as const;
export const spaceBoardingDeckLabelV216 = (deck: number) => DECKS[deck] ?? "";
const OBJECTIVE: Record<ClanShipSpaceKind, string> = {
  interception: "Relevés de la passerelle", recovery: "Capsule", escort: "Aucun",
};
export const spaceBoardingObjectiveV216 = (kind: ClanShipSpaceKind) => OBJECTIVE[kind];

function guards(kind: ClanShipSpaceKind): SpaceBoardingGuardV216[] {
  const extra = kind === "interception" ? [{ id: "g4", x: 6, deck: 2, down: false }] : [];
  return [{ id: "g1", x: 3, deck: 1, down: false }, { id: "g2", x: 5, deck: 0, down: false }, { id: "g3", x: 6, deck: 1, down: false }, ...extra];
}

export function createSpaceBoardingV216(kind: ClanShipSpaceKind): SpaceBoardingViewV216 {
  return { kind, x: 0, deck: SPACE_BOARDING_TUNING_V216.airlockDeck, turn: 0, cloaked: true, alarms: 0, taken: false, guards: guards(kind), phase: "inside",
    log: "Sas forcé. Camouflage actif. Objectif : " + OBJECTIVE[kind] + " au fond de la coursive, puis retour au sas." };
}

/** Le garde patrouille d'un pont à l'autre selon le tour (proposé). */
export function spaceBoardingGuardDeckV216(guard: SpaceBoardingGuardV216, turn: number): number {
  const cycle = [guard.deck, Math.min(2, guard.deck + 1), guard.deck, Math.max(0, guard.deck - 1)];
  return cycle[(turn + Number(guard.id.slice(1))) % cycle.length];
}

export function actSpaceBoardingV216(view: SpaceBoardingViewV216, action: SpaceBoardingActionV216): SpaceBoardingViewV216 {
  if (view.phase !== "inside") return view;
  const T = SPACE_BOARDING_TUNING_V216;
  const next: SpaceBoardingViewV216 = { ...view, guards: view.guards.map(g => ({ ...g })), turn: view.turn + 1 };
  const here = (g: SpaceBoardingGuardV216, turn: number) => !g.down && spaceBoardingGuardDeckV216(g, turn) === next.deck;
  if (action === "forward" || action === "back") {
    const x = view.x + (action === "forward" ? 1 : -1);
    if (x < 0 || x >= T.length) return { ...view, log: "La cloison bloque le passage." };
    if (view.guards.some(g => here(g, view.turn) && g.x === x)) return { ...view, log: "Un garde barre la section : frappe-le ou change de pont." };
    next.x = x; next.log = "Section " + (x + 1) + " / " + T.length + ".";
  } else if (action === "up" || action === "down") {
    const deck = view.deck + (action === "up" ? 1 : -1);
    if (deck < 0 || deck >= T.decks) return { ...view, log: "Pas d'échelle de ce côté." };
    next.deck = deck; next.log = DECKS[deck] + ".";
  } else if (action === "cloak") {
    next.cloaked = !view.cloaked; next.log = next.cloaked ? "Camouflage actif." : "Camouflage coupé.";
  } else if (action === "strike") {
    const target = next.guards.find(g => here(g, view.turn) && Math.abs(g.x - view.x) === 1);
    if (!target) return { ...view, log: "Aucun garde à portée de lame." };
    target.down = true; next.cloaked = false; next.log = "Garde abattu. Le coup a trahi ta silhouette.";
  } else if (action === "take") {
    if (view.taken || view.x !== T.length - 1 || view.deck !== T.objectiveDeck) return { ...view, log: "L'objectif est au fond de la coursive." };
    next.taken = true; next.log = OBJECTIVE[view.kind] + " en main. Retour au sas.";
  } else next.log = "Tu laisses passer la ronde.";
  const seen = next.guards.some(g => here(g, next.turn) && Math.abs(g.x - next.x) <= T.sight && !next.cloaked);
  if (seen) { next.alarms += 1; next.log += " Repéré : alerte " + next.alarms + " / " + T.alarmLimit + "."; }
  if (next.taken && next.x === 0 && next.deck === T.airlockDeck) { next.phase = "success"; next.log = "Sas refermé. L'équipe rentre avec l'objectif."; }
  else if (next.alarms >= T.alarmLimit) { next.phase = "failed"; next.log = "Alerte générale : retraite au sas, l'abordage échoue."; }
  else if (next.turn >= T.turnLimit) { next.phase = "failed"; next.log = "Le vaisseau se verrouille : retraite."; }
  else if (next.taken && next.x === 0) next.log += " Le sas de retour est sur la coursive centrale.";
  return next;
}

export function replaySpaceBoardingV216(kind: ClanShipSpaceKind, actions: readonly SpaceBoardingActionV216[]): SpaceBoardingViewV216 {
  return actions.reduce(actSpaceBoardingV216, createSpaceBoardingV216(kind));
}
