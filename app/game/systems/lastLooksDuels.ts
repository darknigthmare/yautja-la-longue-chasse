import type { EarthFieldHunt } from "./earthFieldHunts";

export type LookDuel = {
  hunt: EarthFieldHunt;
  lastOpening: string;
  lastAction: string;
  closeAction: string;
};

const poacher: EarthFieldHunt = {
  sourceId: "regard-06", target: "Le pilleur au brassard", vitality: 2,
  rule: "Vous sortez du camouflage. Le pilleur vous fait face et lève sa lame. Mara reste près du camion, Vess hors du cercle.",
  cues: [
    { kind: "charge", line: "Le pilleur lève la lame et charge depuis le pare-boue." },
    { kind: "guard", line: "Il ramène le brassard devant lui. Sa lame reste haute." },
  ],
};

const challenges: Record<string, Partial<Record<number, LookDuel>>> = {
  "regard-06": {
    0: {
      hunt: { ...poacher, duel: {
        yield: "Le pilleur tombe au cours de sa seconde attaque, la lame à la main. Vess baisse la tête devant la marque de son frère.",
        spare: "Vess reste près du masque de son frère.", defeat: "Vess vous tire hors du cercle. Le pilleur tient toujours sa lame.",
      } },
      lastOpening: "Le brassard s’écarte. Le pilleur revient sur vous, lame en avant.",
      lastAction: "Riposter à la seconde attaque",
      closeAction: "Rengainer devant Vess",
    },
    1: {
      hunt: { ...poacher, duel: {
        yield: "La lame tombe. Le pilleur ouvre les mains. Mara sort de derrière le camion.",
        spare: "Vous rengainez. Mara attend votre retrait.", defeat: "Vess vous tire hors du cercle. Le pilleur tient toujours sa lame.",
      } },
      lastOpening: "Sa garde s’ouvre. La main qui tient la lame dépasse du brassard.",
      lastAction: "Désarmer le pilleur",
      closeAction: "Rengainer et laisser Mara approcher",
    },
  },
  "regard-08": {
    0: {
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
      lastAction: "Écarter Rolk du trophée",
      closeAction: "Recevoir la prise restituée",
    },
  },
  "regard-29": {
    1: {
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
      lastAction: "Forcer le porteur à rompre",
      closeAction: "Rendre le salut devant Ser",
    },
  },
};

export function lastLookDuel(id: string, ending: number): LookDuel | undefined {
  return challenges[id]?.[ending];
}
