export const W05_AIRFIELD_BRANCH = "W-05";
export const W05_AIRFIELD_LIMIT = 18;
export const W05_AIRFIELD_STAGES = ["observed", "powered", "logged", "launched", "cloud", "wake", "ridge", "landed", "returned"] as const;
export type WarpAirfieldStage = typeof W05_AIRFIELD_STAGES[number];
export type WarpAirfieldRecord = { tripId: string; stage: WarpAirfieldStage };
export type WarpAirfieldLane = "bas" | "milieu" | "haut";
export type WarpAirfieldDial = "trait" | "anneau" | "croix";
export type WarpAirfieldAction = {
  kind: WarpAirfieldStage;
  at: number;
  lane?: WarpAirfieldLane;
  dial?: WarpAirfieldDial;
};

type AirfieldStop = {
  position: number;
  instruction: string;
  action: string;
  message: string;
  lane?: WarpAirfieldLane;
  dial?: WarpAirfieldDial;
};

export const W05_AIRFIELD_STOPS: Readonly<Record<WarpAirfieldStage, AirfieldStop>> = {
  observed: { position: 4, instruction: "Lis les signaux depuis l’abri. Leur code ouvre le carnet du hangar.", action: "Observer les signaux",
    message: "Le troisième feu dessine un anneau. Garde ce repère pour le carnet." },
  powered: { position: 8, instruction: "Rejoins la génératrice et alimente la table de relevé.", action: "Alimenter la table",
    message: "La table de relevé s’allume. Le carnet se trouve au poste suivant." },
  logged: { position: 12, instruction: "Règle le cadran du carnet sur le signe lu à l’abri.", action: "Relever le carnet", dial: "anneau",
    message: "Les notes indiquent trois repères aériens. Rejoins l’aire de départ à couvert." },
  launched: { position: 18, instruction: "Traverse la piste accroupi en profitant du battement sombre.", action: "Décoller",
    message: "Le module de reconnaissance est en vol. Cherche le premier passage sous la nappe." },
  cloud: { position: 18, instruction: "Passe bas sous la nappe de nuages.", action: "Franchir le premier repère", lane: "bas",
    message: "Premier repère inscrit. Monte au-dessus du sillage." },
  wake: { position: 18, instruction: "Prends le couloir haut au-dessus du sillage.", action: "Franchir le deuxième repère", lane: "haut",
    message: "Deuxième repère inscrit. Recentre-toi devant la ligne de crête." },
  ridge: { position: 18, instruction: "Tiens le couloir central pour suivre la ligne de crête.", action: "Franchir le troisième repère", lane: "milieu",
    message: "Le relevé aérien est complet. Descends pour rejoindre la piste." },
  landed: { position: 18, instruction: "Descends dans le couloir bas pour rejoindre l’aire d’arrivée.", action: "Atterrir", lane: "bas",
    message: "Le module est revenu. Regagne l’ancre avec les deux relevés." },
  returned: { position: 0, instruction: "L’ancre ramène le chasseur et le module au vaisseau.", action: "Archiver à l’ancre",
    message: "Le carnet du hangar et les trois repères aériens sont archivés." },
};

export function warpAirfieldNextStage(stage?: WarpAirfieldStage) {
  return W05_AIRFIELD_STAGES[stage ? W05_AIRFIELD_STAGES.indexOf(stage) + 1 : 0];
}

export function warpAirfieldAccepts(stage: WarpAirfieldStage, action: WarpAirfieldAction) {
  const stop = W05_AIRFIELD_STOPS[stage];
  return action.kind === stage && action.at === stop.position &&
    (stop.lane === undefined || action.lane === stop.lane) && (stop.dial === undefined || action.dial === stop.dial);
}

export interface WarpAirfieldFoot { at: number; covered: boolean; phase: number }

export function arriveWarpAirfieldFoot(at: number): WarpAirfieldFoot {
  return { at, covered: false, phase: 0 };
}

export function waitWarpAirfieldFoot(foot: WarpAirfieldFoot): WarpAirfieldFoot {
  return { ...foot, phase: (foot.phase + 1) % 3 };
}

export function walkWarpAirfieldFoot(foot: WarpAirfieldFoot, direction: -1 | 1): WarpAirfieldFoot {
  const at = Math.max(0, Math.min(W05_AIRFIELD_LIMIT, foot.at + direction));
  const crossesBeam = (foot.at === 13 && at === 14) || (foot.at === 16 && at === 15);
  if (crossesBeam && (!foot.covered || foot.phase !== 2)) return foot;
  return { ...waitWarpAirfieldFoot(foot), at };
}
