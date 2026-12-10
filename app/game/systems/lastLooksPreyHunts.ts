import type { LookDuel } from "./lastLooksDuels";

/** Enna is still armed at the last opening, and previously accepted Valek's pass. */
export const ennaDuel: LookDuel = {
  hunt: {
    sourceId: "regard-11", target: "Enna, à la fourche des largages", vitality: 2,
    rule: "Tu as rejoint la fourche à découvert. Enna frappe une fois le bois du plat de sa lame. Les évadés sont déjà partis.",
    cues: [
      { kind: "danger", line: "La branche plie sous Enna. La voile libre revient avec le vent et te balaye la fourche." },
      { kind: "charge", line: "La toile retombe. Au travers des trois trous, tu vois le jour se déplacer avec la lame. Enna bondit d’elle-même sur ta branche." },
    ],
    duel: {
      yield: "Ta riposte arrête Enna pendant son assaut. Elle tombe sur la fourche, sa lame encore en main.",
      spare: "Enna repart avec sa lame.", defeat: "Le choc t’arrache à la fourche. La voile de retour te retient. Enna garde sa branche.",
    },
  },
  lastOpening: "La pointe à trois trous repasse devant toi. Enna ramène son bras pour le second coup du masque.",
  outcomes: [{ ending: 0, lastAction: "Riposter au second coup d’Enna", closeAction: "Redescendre auprès de Valek" }],
};

export const canopyWind = [
  "Le vent couche la voile basse contre la fourche. Le pan du haut flotte au-delà de la branche.",
  "Le tissu du bas s’éloigne et celui d’en haut n’est pas encore à portée. La fourche se dessine dans le vide entre eux.",
  "Le bord de la voile haute frôle la fourche. La voile basse pend dans le vide.",
  "Les deux pans repartent. Leurs ourlets battent de part et d’autre de la branche sans la toucher.",
] as const;

export type FordAction = "wait" | "cross" | "call" | "answer";
type Beast = "circling" | "turning" | "charging" | "down";
export interface FordHunt {
  stone: number;
  tide: number;
  beast: Beast;
  report: string;
}
export const fordStart: FordHunt = {
  stone: 0, tide: 2, beast: "circling",
  report: "Du bord, tu entends un sabot derrière le remous. Rhul reste auprès de Vassa.",
};
export const tideSigns = [
  "Eau basse. La roche des deux dalles est sèche entre les remous.",
  "L’eau monte. La dalle haute porte encore, une nappe blanche couvre déjà la dalle basse.",
  "Pleine poussée. Même le sommet de la dalle haute disparaît dans l’écume.",
  "L’eau redescend. La dalle haute émerge, l’eau tire encore les roseaux sur la dalle basse.",
] as const;
export const fordStone = ["La berge de Rhul", "La dalle haute", "La dalle basse"] as const;

export function moveAtFord(state: FordHunt, action: FordAction): FordHunt {
  if (state.beast === "down") return state;
  const next = { ...state, tide: (state.tide + 1) % tideSigns.length };
  if (state.beast === "charging") {
    if (action === "answer") return { ...next, beast: "down", report: "La pointe blanche traverse l’écume devant ton masque. Tu rencontres la charge à la lame. Le mâle tombe dans le bassin. Les roseaux restent debout sur la rive du troupeau." };
    return { ...next, beast: "circling", stone: 1, report: "Le mâle te déloge en passant. Tu retrouves la dalle haute. Sa corne décrit déjà un nouveau sillage dans le bassin." };
  }
  if (state.beast === "turning") {
    if (action === "wait") return { ...next, beast: "charging", report: "La pointe avait disparu au tournant. Elle revient droit sur toi. Les sabots martèlent la pierre, comme dans le masque de Vassa." };
    return { ...next, beast: "circling", report: "Ta lame ne rencontre que le premier remous. La corne passe au large. Le mâle reprend son cercle." };
  }
  if (action === "cross" && state.stone < 2) {
    const exposed = state.stone === 0 ? state.tide !== 2 : state.tide === 0;
    if (exposed) return { ...next, stone: state.stone + 1, report: state.stone === 0
      ? "Tes griffes accrochent la dalle haute. Plus loin, la dalle basse ne découvre toute sa surface qu’au creux de la poussée."
      : "Tu prends pied sur la dalle basse. À chaque retour de la corne, le vieux mâle lève les yeux vers cette pierre." };
    return { ...next, report: "Ton pied rencontre l’eau qui court encore sur la pierre. Tu reprends ton appui. La nappe change de hauteur contre la grille." };
  }
  if (action === "call" && state.stone === 2) {
    if (state.tide === 2) return { ...next, report: "Le fracas de la grille couvre ton appel. L’écume retombe et le mâle poursuit son cercle." };
    return { ...next, beast: "turning", report: "Le mâle entend ton appel de chasse. Sa corne fend l’eau de côté, puis disparaît. Un premier remous atteint la dalle vide." };
  }
  return { ...next, report: "Tu gardes ton appui. L’eau bat la grille et se déplace autour des deux pierres." };
}
