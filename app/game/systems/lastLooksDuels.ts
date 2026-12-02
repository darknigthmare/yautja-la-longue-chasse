import { advanceEarthHunt, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from "./earthFieldHunts";

type LookEnding = 0 | 1;
type DuelOutcome = {
  ending: LookEnding;
  lastAction: string;
  event?: string;
  closeAction: string;
};
export type LookDuel = {
  hunt: EarthFieldHunt;
  challengeAction?: string;
  lastOpening: string;
  outcomes: DuelOutcome[];
};
export type LookDuelState = EarthFieldHuntView & { ending?: LookEnding };

const challenges: Record<string, LookDuel | undefined> = {
  "regard-06": {
    challengeAction: "Sortir du camouflage devant le pilleur",
    hunt: {
      sourceId: "regard-06", target: "Le pilleur au brassard", vitality: 2,
      rule: "Vous sortez du camouflage. Le pilleur vous fait face et lève sa lame. Mara reste derrière la portière. Vess reste près du masque de son frère.",
      cues: [
        { kind: "charge", line: "Le pilleur lève la lame et charge depuis le pare-boue." },
        { kind: "guard", line: "Il ramène le brassard devant lui. Sa lame reste haute." },
      ],
      duel: {
        yield: "Le pilleur tombe au cours de sa seconde attaque, la lame à la main. Vess baisse la tête devant la marque de son frère.",
        spare: "Vous rengainez. Mara attend votre retrait.",
        defeat: "Vess vous tire à couvert derrière le camion. Le pilleur tient toujours sa lame.",
      },
    },
    lastOpening: "Le brassard s’écarte. Le pilleur repart à l’assaut, lame en avant. Sa main armée dépasse du brassard.",
    outcomes: [
      { ending: 0, lastAction: "Riposter à la seconde attaque", closeAction: "Rengainer devant Vess" },
      { ending: 1, lastAction: "Désarmer le pilleur", event: "La lame tombe. Le pilleur ouvre les mains. Mara attend derrière la portière.",
        closeAction: "Rengainer et laisser Mara approcher" },
    ],
  },
  "regard-08": {
    hunt: {
      sourceId: "regard-08", target: "Rolk", vitality: 3,
      rule: "Les aînés ouvrent le cercle sous le portique. Rolk vous offre le défi et vous y entrez devant eux. Éda reste à l’abri dans la scierie.",
      cues: [{ kind: "guard", line: "Rolk ferme sa garde en regardant le trophée." },
        { kind: "danger", line: "Un claquement de câble annonce le balancier de la scierie." },
        { kind: "charge", line: "Rolk quitte sa garde et bondit sous le portique." }],
      duel: { yield: "Rolk replie ses lames et renonce à sa prise. Vous abaissez le poignet.",
        spare: "Rolk sort du cercle vivant.", defeat: "Rolk garde le cercle. Les siens vous laissent vous relever." },
    },
    lastOpening: "Rolk a dépassé votre épaule. Vous pouvez lui barrer le retour vers le trophée.",
    outcomes: [{ ending: 0, lastAction: "Écarter Rolk du trophée", closeAction: "Recevoir la prise restituée" }],
  },
  "regard-29": {
    hunt: {
      sourceId: "regard-29", target: "Le porteur de la broche brisée", vitality: 3,
      rule: "La garde ouvre le cercle. Le porteur vous offre la reprise. Vous croisez les lames. Ser reste auprès de la garde.",
      cues: [{ kind: "danger", line: "Le porteur frappe du talon. Une branche morte tombe dans le cercle." },
        { kind: "charge", line: "Il charge depuis le pin fendu." },
        { kind: "guard", line: "Dos à l’écorce, il attend derrière son avant-bras." }],
      duel: { yield: "Le porteur abaisse ses lames et salue. La garde ouvre le cercle. Ser a vu la fin de cette passe.",
        spare: "Vous rendez son salut au porteur.", defeat: "La garde suspend la reprise. Ser vous aide à vous relever." },
    },
    lastOpening: "La garde de son poignet a cédé. Vous pouvez lui faire rompre le contact.",
    outcomes: [{ ending: 1, lastAction: "Forcer le porteur à rompre", closeAction: "Rendre le salut devant Ser" }],
  },
};

export function lastLookDuel(id: string): LookDuel | undefined {
  return Object.hasOwn(challenges, id) ? challenges[id] : undefined;
}

export function lastLookDuelOpening(state: LookDuelState) {
  return state.phase === "duel" && state.opening && state.targetHealth === 1;
}

/** One shared exchange until an armed opponent gives the hunter a final opening. */
export function advanceLookDuel(duel: LookDuel, state: LookDuelState, action: EarthHuntAction | LookEnding): LookDuelState | null {
  if (state.phase !== "duel") return null;
  if (typeof action === "number") {
    const outcome = duel.outcomes.find(candidate => candidate.ending === action);
    if (!outcome || !lastLookDuelOpening(state)) return null;
    const next = advanceEarthHunt(duel.hunt, state, "strike");
    return next && { ...next, ending: outcome.ending, lastEvent: outcome.event ?? next.lastEvent };
  }
  if (action === "strike" && lastLookDuelOpening(state)) return null;
  return advanceEarthHunt(duel.hunt, state, action);
}
