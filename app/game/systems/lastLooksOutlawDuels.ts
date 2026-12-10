import type { LookDuel } from "./lastLooksDuels";

export const outlawEchoDuel: LookDuel = {
  sceneLabel: "Interception au pavillon",
  challengeAction: "Répondre à l’attaque de Khelt",
  hunt: {
    sourceId: "regard-36", target: "Khelt, le voleur de voix", vitality: 3,
    rule: "Ven ramène les siens de l’autre côté du seuil. Khelt sort sa lame pour lui barrer le passage. Tu t’interposes. L’Enforcer tient la sortie de la crête.",
    cues: [
      { kind: "danger", line: "Le manteau de Khelt s’efface dans l’éclat de la vasque. Une dalle bascule sous tes pieds." },
      { kind: "guard", line: "Le camouflage de Khelt grésille. Il s’immobilise derrière le pavillon et garde sa lame contre lui." },
      { kind: "charge", line: "Le pavillon roule de côté. Khelt te saute dessus, lame sortie." },
    ],
    duel: {
      yield: "Khelt tombe pendant son assaut. L’Enforcer abaisse le bras quand sa lame s’éteint.",
      spare: "Khelt est désarmé. L’Enforcer prend son poignet.",
      defeat: "Dah referme le volet de bronze entre Khelt et toi. Ven reste derrière la pierre. De son côté, tu entends encore la lame heurter le volet.",
    },
  },
  lastOpening: "Le tranchant qui a frappé Sorr se rallume au poignet de Khelt. Il se jette vers toi une dernière fois.",
  outcomes: [
    { ending: 0, lastAction: "Riposter à la lame de Khelt", closeAction: "Porter le biomasque de Sorr à Dah" },
    { ending: 1, lastAction: "Briser la lame de Khelt", event: "La lame se brise. Khelt ouvre ses deux mains. L’Enforcer les referme elle-même dans le lien de garde.", closeAction: "Laisser Khelt à l’Enforcer" },
  ],
};
