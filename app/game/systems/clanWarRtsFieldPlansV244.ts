import type { WarRtsPointV234 as Point } from "./clanWarRts25dV234";
import type { WarRtsMissionDeviceV239 } from "./clanWarRtsTraversalMissionsV239";

// W3, scenarios I–M and maps F–L supply the roles, choices and objectives.
// Positions, seconds, local group sizes and the two lift stops are exercise tuning.
export type FieldChoice = 0 | 1;
export interface FieldTask extends Point {
  key: string;
  label: string;
  role: string;
  seconds: number;
  after: string[];
  branch?: FieldChoice;
  maintain?: boolean;
  kind?: WarRtsMissionDeviceV239["kind"];
  action?: "carry" | "deliver" | "lift" | "challenge" | "cool" | "calm";
  cargo?: string;
}
export interface FieldItem extends Point {
  key: string;
  label: string;
  load: number;
  person?: boolean;
  tracked?: boolean;
  branch?: FieldChoice;
}
export interface FieldWave extends Point {
  key: string;
  label: string;
  after: string[];
  delay: number;
  branch?: FieldChoice;
  tracked?: boolean;
}
interface Wall extends Point { width: number; height: number; opens?: string }
interface FieldPlan {
  map: string;
  exit: Point;
  briefing: string;
  choices: [string, string];
  walls: Wall[];
  tasks: FieldTask[];
  items: FieldItem[];
  waves: FieldWave[];
  rivals: Point;
  probe: Point;
  probeAt: number;
}
const point = (x: number, y: number) => ({ x, y });
const wall = (x: number, y: number, width: number, height: number, opens?: string): Wall => ({ x, y, width, height, opens });
function job(key: string, label: string, role: string, x: number, y: number, seconds: number, after: string[], options: Partial<FieldTask> = {}): FieldTask {
  return { key, label, role: "W3-U" + role, x, y, seconds, after, ...options };
}
const guard = { kind: "guard-post", maintain: true } as const;
const hull = [
  wall(690, 0, 68, 705), wall(690, 705, 68, 176, "hatch"), wall(690, 881, 68, 703),
  wall(1060, 320, 520, 80), wall(1110, 1000, 580, 80), wall(1630, 530, 80, 140),
];
const airlock = [
  job("pressure", "Équilibrer la pression du sas", "26", 395, 792, 3, [], { kind: "valve" }),
  job("hatch", "Ouvrir la cloison intérieure", "26", 615, 792, 3, ["pressure"], { kind: "panel" }),
];
const hot = [wall(680, 555, 330, 85), wall(1160, 1180, 470, 95)];
const balcony = [wall(1230, 300, 70, 800), wall(1230, 1350, 70, 700)];
export const FIELD_PLANS_V244: Record<string, FieldPlan> = {
  "W3-RTS10": {
    map: "W3-MAP05", exit: point(1080, 1840),
    briefing: "Deux pisteurs peuvent se partager les postes. Ce clan reconnaît le défi du duelliste ou la garde de la trouée. La proie ne tranche pas leur différend.",
    choices: ["Tenir la trouée", "Relever le défi du meneur"],
    walls: [wall(0, 1260, 950, 85), wall(950, 1260, 260, 85, "snare"), wall(1210, 1260, 1238, 85), wall(760, 750, 105, 165), wall(1460, 845, 85, 140)],
    tasks: [
      job("west", "Lire la piste depuis la racine ouest", "01", 815, 1460, 3, [], { kind: "observation" }),
      job("east", "Recouper la piste au second poste", "01", 1330, 1500, 3, [], { kind: "observation" }),
      job("snare", "Dégager la trouée sous les branches", "01", 1080, 1395, 3, ["west", "east"]),
      job("corridor", "Couvrir le retour sans quitter la ligne", "07", 1080, 1120, 12, ["snare"], { branch: 0, kind: "guard-post" }),
      job("challenge", "Tenir le cercle face au meneur", "08", 1170, 800, 4, ["snare"], { branch: 1, action: "challenge" }),
    ],
    items: [], waves: [], rivals: point(1260, 675), probe: point(1050, 1090), probeAt: 55,
  },
  "W3-RTS18": {
    map: "W3-MAP09", exit: point(1110, 1750),
    briefing: "Le messager vérifie le sud. Gardez une personne à l’entrée pour accueillir la relève. Ramenez le blessé derrière la cloison avant de quitter la halte.",
    choices: ["Accueillir la première relève", "Attendre aussi les retardataires"],
    walls: [wall(210, 1150, 715, 65), wall(1220, 1150, 560, 65), wall(1780, 1150, 240, 65, "wind"), wall(2020, 1150, 284, 65), wall(1250, 1400, 335, 65)],
    tasks: [
      job("scout", "Vérifier la sortie sous le vent", "28", 790, 1590, 3, [], { kind: "observation" }),
      job("watch", "Tenir l’entrée pendant les retours", "07", 1000, 1260, 3, ["scout"], guard),
      job("wounded", "Porter le blessé du refuge", "17", 1430, 1530, 4, ["scout"], { action: "carry" }),
      job("depart", "Confirmer le départ dans une accalmie", "28", 860, 1430, 3, ["watch", "waves"], { action: "calm" }),
    ],
    items: [{ key: "wounded", label: "Blessé de la halte", x: 1430, y: 1530, person: true, tracked: true, load: 2 }],
    waves: [
      { key: "first", label: "Relève du refuge", x: 1060, y: 870, after: ["watch"], delay: 0 },
      { key: "last", label: "Dernier messager annoncé", x: 1160, y: 725, after: ["watch"], delay: 24, branch: 1 },
    ],
    rivals: point(1890, 370), probe: point(1850, 1310), probeAt: 22,
  },
  "W3-RTS19": {
    map: "W3-MAP10", exit: point(270, 940),
    briefing: "Les jets coupent le travail aux vannes. Confiez la pièce au récupérateur et gardez le carrefour jusqu’à la remise en marche. Le circuit choisi ouvre une seule porte.",
    choices: ["Ouvrir la coursive médiane", "Dégager la galerie haute"],
    walls: [...hot, wall(1010, 0, 70, 235), wall(1010, 235, 70, 210, "detour"), wall(1010, 445, 70, 405), wall(1010, 850, 70, 180, "short"), wall(1010, 1030, 70, 842)],
    tasks: [
      job("read", "Lire les conduites du vestibule", "20", 485, 710, 2, [], { kind: "observation" }),
      job("valve", "Fermer la vanne entre les jets", "20", 690, 930, 4, ["read"], { kind: "valve", action: "cool" }),
      job("fork", "Garder le carrefour des conduites", "07", 740, 800, 2, ["read"], guard),
      job("part", "Prendre la pièce au dépôt", "19", 370, 1070, 2, ["read"], { action: "carry" }),
      job("fit", "Poser la pièce dans le circuit", "19", 895, 775, 3, ["valve", "fork"], { action: "deliver", cargo: "part" }),
      job("short", "Alimenter la porte médiane", "20", 950, 940, 3, ["fit", "fork"], { kind: "circuit", action: "cool", branch: 0 }),
      job("detour", "Réchauffer le détour haut", "20", 925, 350, 5, ["fit", "fork"], { kind: "circuit", branch: 1 }),
      job("test", "Franchir la porte et vérifier la circulation", "20", 1250, 805, 2, ["fit"], { kind: "panel" }),
    ],
    items: [{ key: "part", label: "Pièce de circulation", x: 370, y: 1070, load: 2 }],
    waves: [], rivals: point(1770, 560), probe: point(1260, 950), probeAt: 72,
  },
  "W3-RTS20": {
    map: "W3-MAP10", exit: point(275, 930),
    briefing: "Les deux sentinelles doivent rester aux fermetures pendant le retour. La créature avance dès que le cordon cède. Scellez la réserve sur place ou ramenez le contenant.",
    choices: ["Sceller la réserve", "Rapporter le contenant"],
    walls: [...hot, wall(970, 0, 85, 740), wall(970, 740, 85, 335, "screen"), wall(970, 1075, 85, 797)],
    tasks: [
      job("outer", "Maintenir la fermeture froide", "27", 670, 800, 2, [], guard),
      job("screen", "Déplacer l’écran jusqu’au seuil", "20", 895, 930, 4, ["outer"], { action: "cool", kind: "panel" }),
      job("inner", "Maintenir la fermeture chaude", "27", 1150, 1020, 2, ["screen"], guard),
      job("team", "Prendre en charge l’équipe bloquée", "17", 1350, 810, 3, ["outer", "inner"], { action: "carry" }),
      job("seal", "Sceller la réserve dans le secteur chaud", "20", 1410, 1010, 4, ["outer", "inner"], { branch: 0, action: "cool", kind: "valve" }),
      job("case", "Ramener le dernier contenant", "20", 1410, 1010, 3, ["outer", "inner"], { branch: 1, action: "carry" }),
      job("close", "Verrouiller le cordon après le retour", "17", 560, 945, 3, ["outer", "inner", "home"], { kind: "panel" }),
    ],
    items: [
      { key: "team", label: "Équipe de confinement", x: 1350, y: 810, load: 2, tracked: true, person: true },
      { key: "case", label: "Contenant de réserve", x: 1410, y: 1010, load: 2, branch: 1 },
    ],
    waves: [], rivals: point(1825, 610), probe: point(1290, 880), probeAt: 85,
  },
  "W3-RTS21": {
    map: "W3-MAP11", exit: point(440, 1750),
    briefing: "Le treuil reste à découvert. Déposez le relais sur la plateforme, laissez un artisan au poste et reprenez le même lot au palier haut. Par la galerie, un second porteur doit tenir le relais du passage.",
    choices: ["Prendre l’ascenseur de charge", "Passer par la galerie intérieure"],
    walls: [...balcony, wall(1230, 1100, 70, 250, "stairs")],
    tasks: [
      job("watch", "Occuper le balcon inférieur", "12", 935, 1350, 2, [], guard),
      job("stairs", "Sécuriser l’escalier des opérateurs", "12", 1130, 1190, 3, ["watch"], { kind: "panel" }),
      job("winch", "Tenir le poste de commande", "20", 925, 1530, 3, ["watch"], { ...guard, branch: 0 }),
      job("relay", "Charger le relais de liaison", "19", 620, 1610, 3, [], { action: "carry" }),
      job("lift", "Embarquer le relais et le monter seul", "19", 1120, 1430, 2, ["watch", "winch", "stairs"], { action: "lift", cargo: "relay", branch: 0 }),
      job("porter", "Relayer le portage en haut de la galerie", "19", 1430, 360, 3, ["watch", "stairs"], { ...guard, branch: 1 }),
      job("install", "Installer le relais au port", "19", 1540, 990, 4, ["stairs"], { action: "deliver", cargo: "relay", kind: "antenna" }),
      job("test", "Vérifier la liaison au port", "20", 1600, 1080, 3, ["install"], { kind: "circuit" }),
    ],
    items: [{ key: "relay", label: "Relais de liaison", x: 620, y: 1610, load: 3, tracked: true }],
    waves: [], rivals: point(2110, 670), probe: point(1390, 1190), probeAt: 158,
  },
  "W3-RTS22": {
    map: "W3-MAP11", exit: point(600, 1600),
    briefing: "Le mandat local s’arrête aux deux portes. La coalition traverse sous sa propre conduite. Gardez la réserve au treuil et évitez d’entraîner les gardes vers le port.",
    choices: ["Tenir les seuils", "Envoyer une escorte au défi"],
    walls: [...balcony, wall(935, 0, 60, 1200), wall(935, 1540, 60, 764)],
    tasks: [
      job("mark", "Faire reconnaître la limite du mandat", "28", 815, 1460, 3, [], { kind: "marker" }),
      job("lower", "Garder la porte inférieure", "07", 895, 1290, 2, ["mark"], guard),
      job("upper", "Garder la porte supérieure", "07", 1180, 1145, 2, ["mark"], guard),
      job("reserve", "Conserver la réserve au treuil", "29", 1080, 1500, 2, ["mark"], guard),
      job("challenge", "Se présenter seul au meneur du port", "07", 1570, 1010, 4, ["lower", "upper", "reserve"], { action: "challenge", branch: 1 }),
      job("accord", "Confirmer la traversée de la coalition", "28", 785, 1390, 3, ["waves", "lower", "upper", "reserve"]),
    ],
    items: [],
    waves: [
      { key: "first", label: "Délégation du haut palier", x: 1450, y: 1090, after: ["lower", "upper", "reserve"], delay: 0, tracked: true },
      { key: "last", label: "Arrière-garde de la coalition", x: 1500, y: 1120, after: ["lower", "upper", "reserve"], delay: 8 },
    ],
    rivals: point(1690, 905), probe: point(1400, 1210), probeAt: 55,
  },
  "W3-RTS23": {
    map: "W3-MAP12", exit: point(240, 790),
    briefing: "Le groupe léger reconnaît la coursive avant l’entrée des porteurs. Une garde tient le sas jusqu’au retour du groupe d’abordage.",
    choices: ["Préparer un second repli", "Pousser jusqu’au meneur"],
    walls: hull,
    tasks: [
      ...airlock,
      job("scout", "Reconnaître la coursive en groupe léger", "27", 950, 635, 3, ["hatch"], { kind: "observation" }),
      job("watch", "Tenir le sas pendant le retour", "26", 560, 690, 2, ["hatch"], guard),
      job("shelter", "Établir le repli intérieur", "27", 1160, 860, 5, ["scout"], { branch: 0, kind: "marker" }),
      job("challenge", "Atteindre le meneur sur la coursive", "26", 1615, 800, 2, ["scout"], { branch: 1, action: "challenge" }),
      job("team", "Ramener le groupe d’abordage blessé", "17", 1320, 650, 3, ["watch", "scout"], { action: "carry" }),
      job("return", "Contrôler le sas au retour", "27", 420, 890, 2, ["watch", "home"], { kind: "panel" }),
    ],
    items: [{ key: "team", label: "Groupe d’abordage", x: 1320, y: 650, load: 2, person: true, tracked: true }],
    waves: [], rivals: point(1900, 800), probe: point(605, 790), probeAt: 77,
  },
  "W3-RTS24": {
    map: "W3-MAP12", exit: point(235, 790),
    briefing: "Le gardien rend leur liberté aux témoins. Ils repartent par le sas sous la protection du seuil. Identifiez les lots en soute et organisez le second départ.",
    choices: ["Témoins puis premier lot", "Témoins et chargement complet"],
    walls: hull,
    tasks: [
      ...airlock,
      job("watch", "Protéger le seuil de la gaine", "26", 860, 865, 2, ["hatch"], guard),
      job("free", "Identifier et libérer les témoins", "29", 1270, 805, 4, ["watch"], { kind: "observation" }),
      job("inventory", "Faire reconnaître les pièces en soute", "29", 1430, 725, 3, ["free"], { kind: "panel" }),
      job("lot", "Prendre le lot attribué", "19", 1490, 830, 2, ["inventory", "waves"], { action: "carry" }),
      job("reserve", "Porter la caisse lourde de réserve", "19", 1580, 920, 4, ["inventory", "waves"], { action: "carry", branch: 1 }),
    ],
    items: [
      { key: "lot", label: "Lot de la soute", x: 1490, y: 830, load: 1 },
      { key: "reserve", label: "Caisse de réserve", x: 1580, y: 920, load: 3, branch: 1 },
    ],
    waves: [
      { key: "first", label: "Témoin de la soute", x: 1240, y: 780, after: ["free", "watch"], delay: 0, tracked: true },
      { key: "last", label: "Propriétaire du lot", x: 1320, y: 840, after: ["free", "watch"], delay: 5 },
    ],
    rivals: point(2190, 845), probe: point(1450, 865), probeAt: 93,
  },
};

// Reconstruct the authored plan from the W3 identifier for every load.
export function fieldPlanV244(id: string): FieldPlan | null {
  return Object.prototype.hasOwnProperty.call(FIELD_PLANS_V244, id)
    ? FIELD_PLANS_V244[id as keyof typeof FIELD_PLANS_V244] : null;
}
