export const WGB_GREYBACK_LIMIT = 18;
export const WGB_GREYBACK_STAGES = ["observed", "matched", "freed", "traced", "returned"] as const;

export type WarpGreybackStage = typeof WGB_GREYBACK_STAGES[number];
export type WarpGreybackFlash = "court" | "long";
export type WarpGreybackSignals = readonly [WarpGreybackFlash, WarpGreybackFlash];
export type WarpGreybackAction = {
  kind: WarpGreybackStage;
  at: number;
  crouched: boolean;
  signals?: WarpGreybackSignals;
};
export type WarpGreybackRecord = { tripId: string; stage: WarpGreybackStage };

export const WGB_GREYBACK_SIGNAL: WarpGreybackSignals = ["court", "long"];

export const WGB_GREYBACK_STOPS = {
  observed: {
    position: 4,
    landmark: "Rocher de marée",
    instruction: "Observe la crique depuis le rocher avant d’approcher du ponton.",
    action: "Observer la crique",
    message: "La chaloupe s’éloigne à marée basse. Son veilleur répond à deux éclats, d’abord court, puis long.",
    cover: false,
  },
  matched: {
    position: 9,
    landmark: "Lanterne du ponton",
    instruction: "À l’abri de la lanterne, règle les deux éclats selon l’ordre observé. Reste accroupi pour les envoyer.",
    action: "Envoyer le signal",
    message: "Le veilleur regarde vers l’entrée de la crique. Le passage bas mène à la porte de service.",
    cover: true,
  },
  freed: {
    position: 14,
    landmark: "Porte de service",
    instruction: "Ouvre la porte de service sous le ponton. La messagère Inés Belmonte pourra quitter la cale à couvert.",
    action: "Ouvrir l’issue d’Inés",
    message: "Inés rejoint la chaloupe sous le ponton. Elle a laissé sa copie du registre dans la niche au sec.",
    cover: true,
  },
  traced: {
    position: 17,
    landmark: "Niche du registre",
    instruction: "Rejoins la niche à couvert et relève le signe. Laisse la copie du registre dans sa cache.",
    action: "Relever le signe",
    message: "Le dessin du registre concorde avec le signe que Greyback a transmis. Rapporte le relevé à l’ancre.",
    cover: true,
  },
  returned: {
    position: 0,
    landmark: "Ancre Warp",
    instruction: "Reviens à pied jusqu’à l’ancre pour remettre ton relevé.",
    action: "Franchir la fenêtre avec le relevé",
    message: "Le relevé de la crique et la piste de Greyback sont archivés à bord.",
    cover: false,
  },
} as const;

export function warpGreybackNextStage(stage: WarpGreybackStage | undefined): WarpGreybackStage | undefined {
  return WGB_GREYBACK_STAGES[stage ? WGB_GREYBACK_STAGES.indexOf(stage) + 1 : 0];
}

export function warpGreybackMessage(stage: WarpGreybackStage): string {
  return WGB_GREYBACK_STOPS[stage].message;
}

export function warpGreybackAccepts(stage: WarpGreybackStage, action: WarpGreybackAction): boolean {
  const stop = WGB_GREYBACK_STOPS[stage];
  if (!stop || stage !== action.kind || action.at !== stop.position || typeof action.crouched !== "boolean" ||
      (stop.cover && !action.crouched)) return false;
  return stage !== "matched" || (Array.isArray(action.signals) && action.signals.length === WGB_GREYBACK_SIGNAL.length &&
    action.signals.every((flash, index) => flash === WGB_GREYBACK_SIGNAL[index]));
}

export function warpGreybackReplay(stage: WarpGreybackStage): WarpGreybackAction {
  const stop = WGB_GREYBACK_STOPS[stage];
  return {
    kind: stage,
    at: stop.position,
    crouched: stop.cover,
    ...(stage === "matched" ? { signals: WGB_GREYBACK_SIGNAL } : {}),
  };
}

export function warpGreybackNeedsCover(position: number): boolean {
  return position >= WGB_GREYBACK_STOPS.matched.position && position <= WGB_GREYBACK_STOPS.traced.position;
}

export function warpGreybackWalk(stage: WarpGreybackStage, at: number, direction: -1 | 1, crouched: boolean): number {
  const next = at + direction;
  const limit = stage === "returned" ? WGB_GREYBACK_LIMIT : WGB_GREYBACK_STOPS[stage].position;
  if (next < 0 || next > limit || (warpGreybackNeedsCover(next) && !crouched)) return at;
  return next;
}
