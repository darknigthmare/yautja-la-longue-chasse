import type { EarthFieldContract, EarthFieldPoint, EarthFieldView } from "./earthFieldContracts";
import { EARTH_FICHE_HUNT_CONTRACTS_V208 } from "./earthFieldHuntsFichesV208.ts";

export const EARTH_HUNT_ACTIONS = {
  strike: "Frapper à la lame",
  parry: "Parer la charge",
  dodge: "Esquiver",
  feint: "Feinter la garde",
  pursue: "Couper la fuite",
  spare: "Épargner et rompre l’affrontement",
  finish: "Conclure l’affrontement",
  identify: "Identifier la prise",
  harvest: "Prélever et sceller",
} as const;

export type EarthHuntAction = keyof typeof EARTH_HUNT_ACTIONS;
type CueKind = "charge" | "guard" | "danger" | "escape";
export type EarthCueSprite = "garde" | "danger" | "charge-tronconneuse";
type Cue = { kind: CueKind; line: string; sprite?: EarthCueSprite };
export type EarthFieldHunt = {
  sourceId: string;
  target: string;
  trophy?: string;
  rule: string;
  vitality: number;
  /** Non-lethal reserve encounter: targetHealth measures remaining resistance to the net. */
  captureMethod?: "net";
  cues: readonly Cue[];
  duel?: {
    yield: string; spare: string; defeat: string; surrenderRequired?: boolean; spareLabel?: string;
    /** Authored scene state, not a save field: the opponent has abandoned their
     * weapon before the player chooses the final act. Recording depends on equipment. */
    defenselessAtDecision?: boolean;
    /** The target never carried a weapon; do not narrate a disarmament or an armed duel. */
    unarmedAtDecision?: boolean;
  };
};
export type EarthFieldHuntView = {
  phase: "duel" | "decision" | "down" | "identified" | "secured" | "honored" | "escaped" | "defeated";
  playerHealth: number;
  targetHealth: number;
  exchange: number;
  opening: boolean;
  lastEvent: string;
};
export const EARTH_HUNT_HEALTH = 3;

const cue = (kind: CueKind, line: string): Cue => ({ kind, line });
const point = (x: number, lane: EarthFieldPoint["lane"]): EarthFieldPoint => ({ x, lane });

export const NORILSK_DUEL_HUNT = {
  sourceId: "T-CT-19A", target: "Mira Varga-Echeverría", trophy: "Insigne de Mira Varga-Echeverría",
  rule: "Affrontement dans les tunnels. Brise sa garde pour décider de l’issue.",
  vitality: 3,
  cues: [
    cue("danger", "Le fusil multispectral balaie le tunnel. Attends son tir puis quitte sa ligne."),
    cue("guard", "Mira garde le contrôle du tunnel derrière son fusil. Fais-la changer d’appui."),
    cue("charge", "Elle lâche le fusil et charge au couteau. Prépare la parade."),
  ],
  duel: {
    defenselessAtDecision: true,
    spareLabel: "Épargner Mira et offrir le gage",
    yield: "Mira tombe à genoux, lâche son couteau et ouvre les mains. Tu peux lui laisser le gage ; la frapper maintenant serait tuer une adversaire sans défense.",
    spare: "Tu retires ta lame et poses le gage. Mira laisse son couteau au sol, prend le gage et repart vivante. Ramène le rapport « Honorée » au dépôt.",
    defeat: "Mira te désarme. L’équipe ARGOS t’emporte en cellule.",
  },
} satisfies EarthFieldHunt;

export const EARTH_FIELD_HUNT_CONTRACTS: readonly EarthFieldContract[] = [
  {
    id: "T-CT-01B-chasse", title: "Le défi de Crinière-Noire", region: "Okavango", rank: "blooded",
    prerequisite: "T-CT-01B",
    briefing: "Utilise le relevé de la troupe. Écarte les lionnes, traverse l’eau montante et défie le vieux lion à découvert.",
    lanes: ["Levée", "Roselière", "Plaine inondée"],
    tiles: ["+++..+..+..", ".+..++..++.", "##...++.###"],
    start: point(0, 0), exits: [point(0, 0)],
    goals: [
      { id: "pride", label: "Lisière de la troupe", at: point(3, 1), mode: "movement", crouched: true,
        action: "Laisser passer les lionnes", report: "La troupe s’éloigne par la levée. Aucune lionne n’est blessée." },
      { id: "challenge", label: "Eau montante au pied des roseaux", at: point(7, 2), mode: "normal", crouched: false,
        action: "Défier Crinière-Noire à découvert", report: "Le vieux lion traverse l’eau et accepte l’affrontement." },
    ],
    hazards: [{ label: "Une vague remonte le bras d’eau", cells: [point(4, 2), point(5, 2), point(6, 2)], period: 4, active: [0, 1], alert: 1, cover: true }],
    hunt: {
      sourceId: "T-CT-01B", target: "Crinière-Noire", trophy: "Crâne de Crinière-Noire",
      rule: "Défi à la lame, à découvert. La troupe reste hors de l’affrontement.", vitality: 3,
      cues: [
        cue("charge", "Les roseaux s’ouvrent. Crinière-Noire charge à travers l’eau."),
        cue("danger", "Un tir des braconniers couvre le rugissement. Une gerbe d’eau annonce la ligne de tir."),
        cue("guard", "En furie, le lion se plaque aux roseaux et protège son encolure."),
      ],
    },
  },
  {
    id: "T-CT-02A-chasse", title: "Sahl sous les pilotis", region: "Sundarbans", rank: "blooded",
    prerequisite: "T-CT-02A",
    briefing: "Reprends l’accès sous les pilotis. La marée atteint les planches. Intercepte Sahl et son bateau avant qu’il allume les peaux.",
    lanes: ["Passerelle", "Plancher de l’entrepôt", "Chenal"],
    tiles: ["++.+..+..+.", "..+.+.++.+.", "##..+..++##"],
    start: point(0, 0), exits: [point(0, 0)],
    goals: [
      { id: "fishermen", label: "Sortie du ponton villageois", at: point(3, 0), crouched: true,
        action: "Laisser les pêcheurs quitter le chenal", report: "Les pêcheurs rejoignent les racines. Leurs embarcations restent hors du combat." },
      { id: "warehouse", label: "Pilotis inondés de l’entrepôt", at: point(5, 2), mode: "movement",
        window: { label: "Attends que la marée se retire sous les pilotis.", period: 6, open: [0, 1, 2] },
        action: "Passer sous les pilotis à marée basse", report: "La boue porte le chasseur jusqu’aux planches. Sahl arme sa garde." },
      { id: "sahl", label: "Caillebotis de l’entrepôt", at: point(8, 1), mode: "normal", crouched: false,
        action: "Intercepter Sahl", report: "L’eau atteint les planches. Sahl gagne le bateau par le ponton latéral." },
    ],
    hazards: [{ label: "La marée emporte les appuis sous les pilotis", cells: [point(4, 2), point(5, 2), point(6, 2)], period: 6, active: [3, 4, 5], alert: 1, cover: true }],
    hunt: {
      sourceId: "T-CT-02A", target: "Viktor Sahl", trophy: "Crâne de Viktor Sahl",
      rule: "Chasse à la lame. Aucun pêcheur dans la zone d’affrontement.", vitality: 3,
      cues: [
        cue("guard", "Derrière les caisses, Sahl garde son flanc sous le canon de son arme."),
        cue("danger", "Le bateau longe l’entrepôt. La garde tire vers les planches inondées."),
        cue("escape", "Sahl tente d’atteindre la sortie en allumant la réserve de peaux."),
      ],
    },
  },
  {
    id: "T-CT-03A-chasse", title: "La dernière traque de Rourke", region: "Pantanal", rank: "blooded",
    prerequisite: "T-CT-03A",
    briefing: "Remonte les traces de pneus depuis le bras d’eau. Contiens le foyer pour traverser la fumée et rejoins le pick-up.",
    lanes: ["Forêt-galerie", "Prairie enfumée", "Bras de rivière"],
    tiles: ["+++..+..++.", "..+.+..++..", ".+..++.+++."],
    start: point(0, 2), exits: [point(0, 2), point(10, 2)],
    visorModes: ["normal", "movement"],
    goals: [
      { id: "gate-water", label: "Vanne de la ferme", at: point(3, 1), mode: "normal",
        action: "Éteindre le foyer par le canal d’irrigation", report: "L’eau coupe le front de feu entre la ferme et la prairie." },
      { id: "truck", label: "Virage du pick-up", at: point(7, 1), mode: "movement", crouched: true,
        action: "Suivre les roues dans la fumée", report: "Le thermocapteur sature. La visée mouvement retrouve le pick-up par ses vibrations." },
      { id: "rourke", label: "Cercle de feu", at: point(9, 1), mode: "normal", crouched: false,
        action: "Engager Rourke avant qu’il démarre", report: "Rourke s’arme et cherche un passage vers son véhicule." },
    ],
    hazards: [{ label: "Le feu traverse la prairie", cells: [point(3, 1), point(4, 1), point(5, 1)], period: 4, active: [2, 3], alert: 1, until: "gate-water" }],
    hunt: {
      sourceId: "T-CT-03A", target: "Dalton Rourke", trophy: "Crâne de Dalton Rourke",
      rule: "Cercle de feu, modes normal et mouvement. Chasse à la lame.", vitality: 3,
      cues: [
        cue("guard", "Rourke utilise la portière comme abri et tient son arme contre sa poitrine."),
        cue("danger", "Il repousse les flammes vers la trajectoire du chasseur. Le feu se referme."),
        cue("escape", "Les roues patinent. Le pick-up va quitter le cercle de feu."),
      ],
    },
  },
  {
    id: "T-CT-03B-chasse", title: "Le bond de Nuit-Ronde", region: "Pantanal", rank: "blooded",
    prerequisite: "T-CT-03B",
    briefing: "Retrouve les caïmans de la rive, puis attire Nuit-Ronde hors de sa branche dans l’eau peu profonde.",
    lanes: ["Lisière haute", "Rive des caïmans", "Eau peu profonde"],
    tiles: ["+..++...++.", "..+.+.++.+.", "##...+..+.."],
    start: point(0, 1), exits: [point(0, 1), point(10, 1)],
    goals: [
      { id: "caiman-wake", label: "Remous des caïmans", at: point(3, 1), mode: "movement",
        action: "Lire le mouvement près de la branche", report: "Les caïmans fendent l’eau sous la branche. Le thermique ne distingue pas le jaguar." },
      { id: "night-round", label: "Sous la branche basse", at: point(8, 2), mode: "normal",
        window: { label: "Attends la fenêtre d’ombre sous la branche.", period: 5, open: [0, 3, 4] },
        action: "Attirer Nuit-Ronde vers l’eau", report: "Le jaguar quitte la branche et bondit vers l’eau peu profonde." },
    ],
    hazards: [{ label: "Les caïmans se referment sur le passage", cells: [point(5, 2), point(6, 2)], period: 5, active: [1, 2], alert: 1, cover: true }],
    hunt: {
      sourceId: "T-CT-03B", target: "Nuit-Ronde", trophy: "Crâne de Nuit-Ronde",
      rule: "Chasse en eau peu profonde. Mise à mort à la lame.", vitality: 3,
      cues: [
        cue("charge", "Le jaguar ramène ses pattes sous lui et bondit au ras de l’eau."),
        cue("guard", "À plat sous la branche, Nuit-Ronde présente ses griffes."),
        cue("danger", "Il projette de l’eau vers le masque et prépare un second bond de côté."),
      ],
    },
  },
  {
    id: "T-CT-04B-chasse", title: "La roulade du Fitzroy", region: "Kimberley", rank: "blooded",
    prerequisite: "T-CT-04B",
    briefing: "Reviens au billabong avant le passage du crocodile. Entre dans l’eau pour contrer sa roulade à portée de lame.",
    lanes: ["Crête", "Bord du billabong", "Eau trouble"],
    tiles: ["++..+...+..", "+.++.++.++.", "##..+.+.+.."],
    start: point(0, 1), exits: [point(0, 1), point(10, 1)],
    goals: [
      { id: "eddy", label: "Remous sous la berge", at: point(3, 1), mode: "movement",
        action: "Repérer le départ de la roulade", report: "La queue frappe le fond avant chaque demi-tour." },
      { id: "fitzroy", label: "Fenêtre dans le billabong", at: point(8, 2), mode: "normal",
        window: { label: "Attends que le Vieux expose son flanc.", period: 6, open: [0, 1, 2] },
        action: "Engager le Vieux du Fitzroy sous l’eau", report: "Le billabong brouille le camouflage. Le Vieux s’élance dans la passe." },
    ],
    hazards: [{ label: "Remous du crocodile sous le billabong", cells: [point(6, 2), point(7, 2)], period: 6, active: [3, 4, 5], alert: 1, cover: true }],
    hunt: {
      sourceId: "T-CT-04B", target: "Le Vieux du Fitzroy", trophy: "Crâne du Vieux du Fitzroy",
      rule: "Affrontement dans l’eau. Observe la roulade avant de frapper.", vitality: 4,
      cues: [
        cue("danger", "Le crocodile ferme ses mâchoires et amorce sa roulade mortelle."),
        cue("charge", "Il remonte gueule ouverte après sa roulade."),
        cue("guard", "Le dos cuirassé affleure et cache le ventre."),
        cue("escape", "Le Vieux regagne la zone profonde du billabong."),
      ],
    },
  },
  {
    id: "T-CT-20D-duel", title: "Le duel de l’arête", region: "Patagonie", rank: "elder",
    prerequisite: "T-CT-20D",
    briefing: "Suis la trace attestée du renégat au sommet. Le défi accepté se règle sur l’arête du glacier.",
    lanes: ["Arête", "Champ de glace", "Corniche"],
    tiles: ["###.+..+..+", ".+..+.+.++.", "+++...+..+."],
    start: point(0, 2), exits: [point(0, 2), point(10, 0)],
    goals: [
      { id: "ridge", label: "Traversée vers l’arête", at: point(6, 1), crouched: true, mode: "movement",
        action: "Éprouver la glace avant de traverser", report: "Les traces du renégat contournent la crevasse et mènent à l’arête." },
      { id: "thar-kesh", label: "Arête du glacier", at: point(9, 0), crouched: false, mode: "normal",
        action: "Honorer le défi de Thar-Kesh", report: "Thar-Kesh fait face au chasseur. Le glacier transmet chaque pas." },
    ],
    hazards: [{ label: "La bourrasque balaie la corniche", cells: [point(7, 0), point(8, 0), point(9, 0)], period: 5, active: [1, 2], alert: 1, cover: true }],
    hunt: {
      sourceId: "T-CT-20D", target: "Thar-Kesh", rule: "Duel de Yautja sur l’arête du glacier.", vitality: 4,
      cues: [
        cue("charge", "Thar-Kesh ferme la distance, lames du poignet en avant."),
        cue("guard", "Le renégat croise les lames et protège le passage sur la crête."),
        cue("danger", "Il pousse le combat vers la lèvre d’une crevasse."),
        cue("guard", "Ancré sur son pied arrière, le renégat attend une attaque directe."),
      ],
    },
  },
];

export function createEarthHunt(hunt: EarthFieldHunt): EarthFieldHuntView {
  return { phase: "duel", playerHealth: EARTH_HUNT_HEALTH, targetHealth: hunt.vitality, exchange: 0, opening: false,
    lastEvent: "L’affrontement commence." };
}

export function earthHuntCue(hunt: EarthFieldHunt, state: EarthFieldHuntView): string {
  if (state.opening) return hunt.captureMethod === "net" ? "La cible est à portée du filet. Tends ses mailles avant qu’elle se dégage."
    : "L’ouverture est brève. La cible est à portée de lame.";
  return currentHuntCue(hunt, state).line;
}

/** V208 — nature de la posture affichée (pour la scène d'affrontement). */
export function earthHuntCueKindV208(hunt: EarthFieldHunt, state: EarthFieldHuntView): CueKind {
  return currentHuntCue(hunt, state).kind;
}

export function currentHuntCue(hunt: EarthFieldHunt, state: EarthFieldHuntView) {
  const index = hunt.duel ? hunt.vitality - state.targetHealth : state.exchange;
  return hunt.cues[index % hunt.cues.length];
}

const tactic: Record<CueKind, EarthHuntAction> = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
const success: Record<CueKind, string> = {
  charge: "La parade écarte la charge et ouvre le flanc.",
  guard: "La feinte déplace la garde. Le flanc se découvre.",
  danger: "L’esquive évite le danger et place le chasseur à portée.",
  escape: "Le débouché est fermé. La cible est forcée de se retourner.",
};

export function earthHuntActions(state: EarthFieldHuntView, hunt?: EarthFieldHunt): readonly EarthHuntAction[] {
  switch (state.phase) {
    case "duel": return ["strike", "parry", "dodge", "feint", "pursue"];
    case "decision": return hunt?.captureMethod === "net" || hunt?.duel?.surrenderRequired ? ["spare"] : ["spare", "finish"];
    case "down": return ["identify"];
    case "identified": return ["harvest"];
    default: return [];
  }
}

export function earthHuntActionLabel(hunt: EarthFieldHunt, action: EarthHuntAction): string {
  if (action === "parry" && hunt.captureMethod === "net") return "Détourner la charge";
  if (action === "strike" && hunt.captureMethod === "net") return "Lancer et tendre le filet";
  if (action === "finish" && hunt.duel?.unarmedAtDecision) return "Tuer une personne sans défense";
  if (action === "spare" && hunt.duel?.spareLabel) return hunt.duel.spareLabel;
  if (action === "finish" && hunt.duel?.defenselessAtDecision) return "Tuer après désarmement";
  if (action === "harvest" && !hunt.trophy) return "Sceller la preuve du duel";
  return EARTH_HUNT_ACTIONS[action];
}

export function advanceEarthHunt(hunt: EarthFieldHunt, state: EarthFieldHuntView, action: EarthHuntAction): EarthFieldHuntView | null {
  if (!earthHuntActions(state, hunt).includes(action)) return null;
  if (action === "spare") return hunt.duel ? { ...state, phase: "honored", lastEvent: hunt.duel.spare } : null;
  if (action === "finish") return hunt.duel ? { ...state, phase: "down", lastEvent: hunt.duel.unarmedAtDecision
    ? "Tu tues " + hunt.target + ", qui ne porte aucune arme. Aucune victoire de chasse n’est reconnue."
    : hunt.duel.defenselessAtDecision
    ? "Tu frappes " + hunt.target + " après son désarmement. Son arme reste au sol."
    : hunt.target + " tombe au terme de l’affrontement." } : null;
  if (action === "identify") return { ...state, phase: "identified", lastEvent: "Tu compares la prise aux repères de l’affrontement. " + hunt.target + " · " + hunt.sourceId + "." };
  if (action === "harvest") return { ...state, phase: "secured", lastEvent: hunt.trophy
    ? hunt.trophy + " prélevé et placé en coffre. Rejoins un dépôt pour l’archiver."
    : "La preuve du duel est scellée. Rejoins le dépôt de l’arête." };
  if (state.opening) {
    if (action !== "strike") return { ...state, opening: false, lastEvent: hunt.captureMethod === "net"
      ? "La cible échappe aux mailles. Reprends ton placement." : "La fenêtre se referme avant le coup." };
    const targetHealth = state.targetHealth - 1;
    if (targetHealth) return { ...state, targetHealth, opening: false, lastEvent: hunt.captureMethod === "net"
      ? "Les mailles accrochent. La proie tire encore sur le filet ; garde-la dans ta ligne." : "La lame touche. La cible se ressaisit." };
    if (hunt.duel) return { ...state, targetHealth, opening: false, phase: "decision", lastEvent: hunt.duel.yield };
    return { ...state, targetHealth, opening: false, phase: hunt.trophy ? "down" : "identified",
      lastEvent: hunt.target + " tombe. La zone est dégagée." };
  }
  const cue = currentHuntCue(hunt, state).kind;
  const exchange = state.exchange + 1;
  if (action === tactic[cue]) return { ...state, exchange, opening: true, lastEvent: success[cue] };
  if (cue === "escape") return { ...state, phase: "escaped", lastEvent: hunt.target + " s’échappe. Repli sans prise." };
  if (action === "dodge") return { ...state, exchange, lastEvent: "À couvert. La cible conserve sa garde." };
  const playerHealth = state.playerHealth - 1;
  return { ...state, exchange, playerHealth, phase: playerHealth ? "duel" : "defeated",
    lastEvent: playerHealth ? "Le chasseur encaisse le coup. Lis la posture suivante."
      : hunt.duel?.defeat ?? "Le chasseur est à terre. Repli sans prise." };
}

export function readEarthHuntAction(value: unknown): EarthHuntAction | null {
  return typeof value === "string" && Object.hasOwn(EARTH_HUNT_ACTIONS, value) ? value as EarthHuntAction : null;
}

export function earthFieldHuntTrophies(archives: Readonly<Record<string, EarthFieldView>>) {
  const contracts: readonly Pick<EarthFieldContract, "id" | "region" | "hunt">[] = [
    ...EARTH_FIELD_HUNT_CONTRACTS, ...EARTH_FICHE_HUNT_CONTRACTS_V208,
    { id: NORILSK_DUEL_HUNT.sourceId, region: "Norilsk", hunt: NORILSK_DUEL_HUNT },
  ];
  return contracts.flatMap(contract => {
    const hunt = contract.hunt;
    const view = archives[contract.id];
    if (!hunt?.trophy || view?.stage !== "archived") return [];
    const recovered = hunt.duel?.surrenderRequired ? "honored" : "secured";
    if (view.hunt?.phase !== recovered) return [];
    if (contract.id === NORILSK_DUEL_HUNT.sourceId && (!view.argosDuel || view.choices["issue-duel"] !== "conclure")) return [];
    return [{ id: contract.id, sourceId: hunt.sourceId, region: contract.region, target: hunt.target, title: hunt.trophy,
      ...(hunt.duel?.defenselessAtDecision && view.hunt.phase === "secured" ? { contested: true as const } : {}) }];
  });
}
