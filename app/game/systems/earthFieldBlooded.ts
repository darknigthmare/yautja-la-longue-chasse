import type { EarthFieldChoice, EarthFieldContract, EarthFieldGoal, EarthFieldHazard, EarthFieldLane } from "./earthFieldContracts";

const point = (x: number, lane: EarthFieldLane) => ({ x, lane });
const phase = (label: string, period: number, ...open: number[]) => ({ label, period, open });
const goal = (id: string, x: number, lane: EarthFieldLane, label: string, action: string, report: string,
  requirements: Pick<EarthFieldGoal, "mode" | "crouched" | "window" | "beforeTurn" | "choices" | "contact"> = {}): EarthFieldGoal =>
  ({ id, at: point(x, lane), label, action, report, ...requirements });
const choice = (id: string, label: string, report: string): EarthFieldChoice => ({ id, label, report });
const hazard = (label: string, cells: EarthFieldHazard["cells"], period: number, active: EarthFieldHazard["active"],
  options: Partial<Pick<EarthFieldHazard, "alert" | "cover" | "until" | "discretionEvidence" | "device">> = {}): EarthFieldHazard =>
  ({ label, cells, period, active, alert: 1, ...options });

const tides = phase("Attends que la marée recouvre le chenal (marée haute).", 6, 3, 4, 5);
const storm = phase("Attends que le grain masque le passage.", 6, 3, 4, 5);
const night = phase("La ligne d’ombre n’est pas encore dégagée.", 5, 0, 3, 4);
const eastBank = ["Lisière haute", "Rive", "Eau peu profonde"] as const;

export const BLOODED_FIELD_CONTRACTS: readonly EarthFieldContract[] = [
  {
    id: "T-CT-01C", title: "L’héritier de Lisle", region: "Okavango", rank: "blooded", era: "E3",
    prerequisite: "T-CT-01A", lanes: ["Baobabs", "Canal à sec", "Ancien marais"],
    briefing: "Quatre drones couvrent les chenaux desséchés. Passe sous le couvert, rejoins le poste au baobab et rapporte la preuve en échappant à la surveillance.",
    start: point(0, 1), exits: [point(0, 1)],
    tiles: ["..+..+..+..+.", "+++.+.++.+.+.", ".##...#...##."],
    goals: [
      goal("relay", 2, 1, "Premier passage sous drones", "Relever la boucle des drones", "Les quatre drones alternent couverts et passages découverts.", { mode: "movement", crouched: true }),
      goal("baobab", 8, 0, "Veille du baobab", "Isoler la piste du poste", "La piste mène au poste climatisé de l’héritier.", { mode: "movement", crouched: true }),
      goal("dossier", 12, 1, "Poste de l’héritier", "Emporter le dossier", "Le dossier rattache le poste et le réseau de drones à l’héritier de Lisle.", { mode: "normal" }),
    ],
    hazards: [
      hazard("Drone du chenal · image transmise", [point(2, 1), point(3, 1)], 5, [1, 2], { cover: true, discretionEvidence: true }),
      hazard("Drone de la rive · image transmise", [point(5, 0), point(6, 0)], 5, [2, 3], { cover: true, discretionEvidence: true }),
      hazard("Drone de la veille · image transmise", [point(7, 0), point(8, 0)], 5, [3, 4], { cover: true, discretionEvidence: true }),
      hazard("Drone du poste · image transmise", [point(9, 1), point(10, 1), point(11, 1)], 5, [0, 4], { cover: true, discretionEvidence: true }),
    ],
    alertLimit: 1,
  },
  {
    id: "T-CT-02B", title: "La marée haute", region: "Sundarbans", rank: "blooded",
    prerequisite: "T-CT-02A", lanes: ["Racines", "Ponton", "Bateaux"],
    briefing: "Trois bateaux reprennent la route du stock. Passe des plates-formes aux bateaux par le chenal, à marée haute, avant que le dernier ne gagne la mer.",
    start: point(0, 0), exits: [point(0, 0), point(12, 1)],
    tiles: ["++..#..#+.+++","..+.+.+.+.+..","###+.+.+.+.##"],
    goals: [
      goal("boat-one", 3, 2, "Premier bateau · ponton", "Mettre le premier bateau hors de jeu", "Le premier bateau s’immobilise sous le ponton.", { window: tides }),
      goal("boat-two", 7, 2, "Deuxième bateau · milieu du chenal", "Mettre le deuxième bateau hors de jeu", "Le deuxième bateau dérive vers le stock.", { window: tides }),
      goal("boat-three", 10, 2, "Dernier bateau · bord de mer", "Immobiliser le dernier bateau", "La fuite vers la mer est interrompue. Le passage du stock est coupé.", { window: tides, beforeTurn: 34 }),
    ],
    hazards: [
      hazard("Le retrait de la marée secoue le bateau", [3, 4, 5, 6, 7, 8, 9, 10].map(x => point(x, 2)), 6, [0, 1, 2], { cover: true }),
      hazard("Veille du dernier équipage", [point(9, 2), point(10, 2)], 6, [3], { cover: true, until: "boat-three" }),
    ],
  },
  {
    id: "T-CT-02C", title: "Celle-des-Racines", region: "Sundarbans", rank: "blooded",
    prerequisite: "T-CT-02A", lanes: ["Canopée", "Racines", "Boue"],
    briefing: "La tigresse s’élance à marée haute. Lis ses traces et choisis de la laisser vivre en retrait. Le couvert garde la piste hors de portée.",
    start: point(0, 0), exits: [point(0, 0), point(12, 0)],
    tiles: ["++.++.+.++.++","+.+..+..++.++","##..++..+..##"],
    goals: [
      goal("tracks", 3, 0, "Traces entre les racines", "Lire les empreintes", "La piste reste dans le territoire de la tigresse.", { mode: "movement", crouched: true }),
      goal("emergence", 6, 2, "Lisière de la mare", "Observer le surgissement", "La tigresse remonte de l’eau. Ses passages suivent la marée haute.", { window: tides, crouched: true }),
      goal("decision", 9, 0, "Belvédère hors de portée", "Consigner la décision", "La chasseuse reste dans son territoire.", { mode: "normal", choices: [
        choice("spared", "Laisser vivre Celle-des-Racines", "Celle-des-Racines reste libre. La Marée est consignée dans le rapport."),
      ] }),
    ],
    hazards: [hazard("Charge territoriale de la tigresse", [point(5, 2), point(6, 2), point(7, 2)], 6, [3, 4], { cover: true })],
  },
  {
    id: "T-CT-03B", title: "Nuit-Ronde", region: "Pantanal", rank: "blooded",
    prerequisite: "T-CT-03A", lanes: eastBank,
    briefing: "Le jaguar mélanique se confond avec la rive, même en thermique. Observe le mouvement des caïmans, puis rejoins sa zone de bond à faible profondeur.",
    start: point(0, 1), exits: [point(0, 1), point(12, 1)],
    tiles: ["+..++...++.++","..+.+.++.+.++","##...+..+..##"],
    goals: [
      goal("caimans", 2, 1, "Rive des caïmans", "Suivre les remous", "Les caïmans délaissent la branche qui avance sur l’eau.", { mode: "movement" }),
      goal("branch", 5, 2, "Sous la branche", "Déjouer le bond", "Nuit-Ronde retombe dans l’eau et se découvre un instant.", { mode: "movement", crouched: true, window: night }),
      goal("strike", 8, 2, "Fenêtre à faible profondeur", "Repérer la fenêtre de mêlée", "Nuit-Ronde regagne sa branche. Le recul du jaguar indique où reprendre la chasse.", { mode: "normal", window: night }),
    ],
    hazards: [hazard("Bond de Nuit-Ronde au ras de l’eau", [point(5, 2), point(6, 2), point(7, 2), point(8, 2)], 5, [1, 2], { cover: true, until: "strike" })],
  },
  {
    id: "T-CT-03C", title: "Terres brûlées", region: "Pantanal", rank: "blooded", era: "E3",
    prerequisite: "T-CT-03A", lanes: ["Cendres", "Piste", "Bras de rivière"],
    briefing: "Les drones longent ce qui reste des bâtiments. Rejoins les bidons avant l’allumage, puis remonte la piste jusqu’au rendez-vous de l’héritier.",
    start: point(0, 2), exits: [point(0, 2), point(12, 2)],
    tiles: ["....+....++..","..+..+..+..+.","+++.+....+..."],
    goals: [
      goal("ignition", 5, 1, "Bidons à la lisière de cendres", "Interrompre l’allumage", "Le départ de feu est stoppé.", { mode: "normal", beforeTurn: 12 }),
      goal("surveillance", 8, 1, "Entrée du bâtiment brûlé", "Lire la ronde des drones", "Les drones se croisent devant l’ancienne ferme.", { mode: "movement", crouched: true }),
      goal("heir", 10, 0, "Point de rendez-vous", "Consigner la présence de l’héritier", "Le rapport confirme la présence de l’héritier sur la piste de cendres."),
    ],
    hazards: [
      hazard("Image de drone transmise depuis la piste", [point(6, 1), point(7, 1), point(8, 1)], 5, [1, 2, 3], { cover: true, discretionEvidence: true }),
      hazard("Braises poussées sur le bras de rivière", [point(5, 2), point(6, 2)], 6, [0, 1], { until: "ignition" }),
    ],
  },
  {
    id: "T-CT-04A", title: "Le pilote", region: "Kimberley", rank: "blooded",
    lanes: ["Plateau de grès", "Gorge", "Crique"],
    briefing: "Carver cache sa cargaison sur la côte. Descends par la gorge, passe avec le grain et rejoins l’hydravion. Après la reddition, rapporte les caisses.",
    start: point(0, 0), exits: [point(0, 0), point(12, 0)],
    tiles: ["+++.##.#+.+++","#.+++.+.++..+","###.++.++.+.."],
    goals: [
      goal("rope", 3, 1, "Rappel dans la gorge", "Installer le passage vers la crique", "Le passage rejoint les traces de cargaison."),
      goal("crates", 5, 2, "Empreintes des caisses", "Relever la cargaison", "Les traces convergent vers les flotteurs de Carver.", { mode: "movement" }),
      goal("seaplane", 8, 2, "Flotteurs pendant le grain", "Aborder l’hydravion", "Carver lâche son arme sur les flotteurs.", { contact: { name: "Carver armé", mark: "principal" }, window: storm }),
      goal("surrender", 10, 1, "Piste de Carver", "Accepter la reddition et confirmer les caisses", "Carver est épargné. Les caisses sont consignées.", { contact: { name: "Carver désarmé", mark: "civilian" }, choices: [choice("spared", "Épargner Carver et emporter les caisses", "Les caisses restent la prise de ce contrat. Carver repart vivant."),
        choice("spared-flintlock", "Épargner Carver et mettre le vieux silex de la cargaison à part", "Carver abandonne ses caisses. Le chasseur emballe le pistolet à silex pour le retour.")] }),
    ],
    gates: [{ at: point(5, 2), after: "rope" }],
    hazards: [hazard("Rafale sur la rive exposée", [point(6, 2), point(7, 2), point(8, 2)], 6, [4, 5], { cover: true })],
  },
  {
    id: "T-CT-04B", title: "Le Vieux du Fitzroy", region: "Kimberley", rank: "blooded", prerequisite: "T-CT-04A",
    lanes: ["Crête", "Bord du billabong", "Eau"],
    briefing: "Le crocodile tourne sous le billabong. Observe son cercle, engage-le dans l’eau et choisis le moment où sa roulade découvre le flanc.",
    start: point(0, 1), exits: [point(0, 1), point(12, 1)],
    tiles: ["++..+...+.+++","+.++.++.++..+","##..+.+.+..##"],
    goals: [
      goal("circle", 3, 1, "Cercle du billabong", "Lire le remous du crocodile", "La queue frappe le fond avant chaque roulade.", { mode: "movement" }),
      goal("water", 6, 2, "Dans l’eau trouble", "Attirer le Vieux du Fitzroy", "Il plonge sur la silhouette au bord du billabong.", { mode: "normal" }),
      goal("roll", 8, 2, "Fenêtre après la roulade", "Contrer la roulade à la mêlée", "La roulade est contrée dans l’eau.", { window: phase("Attends qu’il expose son flanc.", 6, 0, 1, 2) }),
    ],
    hazards: [hazard("Roulade du Vieux du Fitzroy", [point(6, 2), point(7, 2), point(8, 2)], 6, [3, 4, 5], { cover: true, until: "roll" })],
  },
  {
    id: "T-CT-04C", title: "Le port automatisé", region: "Kimberley", rank: "blooded", era: "E4",
    prerequisite: "T-CT-04A", lanes: ["Grues", "Aire de fret", "Passage technique"],
    briefing: "Le port occupe l’ancienne crique. Traverse la surveillance, neutralise les images stockées au serveur et retourne au dépôt avec le relevé du chef.",
    start: point(0, 2), exits: [point(0, 2), point(12, 2)],
    tiles: ["..+..+...+.+.","+.+..+.+..+..","++.++..+.+.++"],
    goals: [
      goal("cameras", 3, 2, "Chemin des rondes de caméras", "Repérer les angles morts", "Les images convergent vers le nœud du serveur.", { mode: "movement", crouched: true }),
      goal("server", 7, 2, "Serveur du secteur", "Neutraliser la conservation des images", "Les images du secteur disparaissent de la mémoire du port.", { crouched: true }),
      goal("chief", 10, 1, "Route de la sécurité", "Identifier le chef de la sécurité", "Le relevé localise la ronde du chef de la sécurité.", { mode: "movement" }),
    ],
    hazards: [
      hazard("Caméra de quai · image transmise", [point(3, 1), point(4, 1), point(5, 1)], 5, [1, 2], { device: "Caméra de quai", until: "server", cover: true, discretionEvidence: true }),
      hazard("Caméra de fret · image transmise", [point(6, 2), point(7, 2)], 5, [0, 3], { device: "Caméra de fret", until: "server", cover: true, discretionEvidence: true }),
    ],
    alertLimit: 1,
  },
  {
    id: "T-CT-05A", title: "Le canal", region: "Everglades", rank: "blooded",
    lanes: ["Rives de carex", "Îlots du canal", "Motel inondé"],
    briefing: "La livraison de Tolliver traverse le canal jusqu’au motel. Neutralise la caméra à la cabane, poursuis l’hydroglisseur par les îlots et rejoins le dépôt distant. La panthère reste hors de la chasse.",
    start: point(0, 0), exits: [point(0, 0), point(12, 1)],
    tiles: ["++...+..++.++","...+..+.+.+++","###..+.++..##"],
    goals: [
      goal("hut", 3, 0, "Cabane des guetteurs", "Neutraliser la caméra de chasse", "La caméra de la cabane cesse d’enregistrer."),
      goal("boat", 6, 1, "Îlots du canal", "Suivre l’hydroglisseur", "La livraison se poursuit vers le motel.", { mode: "movement", window: phase("Attends le retour de l’hydroglisseur dans le bras principal.", 5, 0, 3, 4) }),
      goal("tolliver", 9, 2, "Passage inondé du motel", "Intercepter Tolliver", "Tolliver est isolé au bord de l’eau. La piste de la panthère a été laissée libre.", { mode: "normal", crouched: true }),
    ],
    hazards: [
      hazard("Caméra de la cabane · image transmise", [point(2, 0), point(3, 0)], 5, [2, 3], { device: "Caméra de chasse de la cabane", cover: true, until: "hut", discretionEvidence: true }),
      hazard("Témoin près du motel", [point(8, 1), point(9, 1), point(9, 2)], 4, [1, 2], { cover: true, discretionEvidence: true }),
    ],
  },
  {
    id: "T-CT-05B", title: "La Reine du Canal", region: "Everglades", rank: "blooded", prerequisite: "T-CT-05A",
    lanes: ["Auvent du motel", "Couloir", "Chambres noyées"],
    briefing: "Le python s’abrite sous un motel. Remonte les ondulations, dégage la main du chasseur enterré sous les débris et affronte la Reine de près.",
    start: point(0, 1), exits: [point(0, 1), point(12, 1)],
    tiles: ["+..++...++.++","..+.+.++.+.++","##...+..+..##"],
    goals: [
      goal("ripples", 2, 1, "Trace de la Reine", "Lire les ondulations", "Les mouvements du python viennent de la chambre noyée.", { mode: "movement" }),
      goal("fallen", 5, 2, "Débris près du chasseur", "Dégager le passage", "Le passage se libère vers la chambre.", { crouched: true }),
      goal("queen", 8, 2, "Chambre de la Reine", "Engager à la mêlée", "La Reine du Canal est arrêtée sans arme à distance.", { mode: "normal", window: phase("Attends que le python quitte l’enroulement.", 5, 0, 3, 4) }),
    ],
    hazards: [hazard("Le python resserre le passage", [point(6, 2), point(7, 2), point(8, 2)], 5, [1, 2], { cover: true, until: "queen" })],
  },
  {
    id: "T-CT-05C", title: "La ville gagne", region: "Everglades", rank: "blooded", era: "E4",
    prerequisite: "T-CT-05A", lanes: ["Toits", "Façades", "Rues noyées"],
    briefing: "Le lotissement remonte sur le marais. Suis le gang depuis les toitures et quitte la bordure sans témoin.",
    start: point(0, 0), exits: [point(0, 0), point(12, 0)],
    tiles: ["++..++..++.++","+.++.+.++.++.",".##..+...+#.."],
    goals: [
      goal("roofs", 4, 0, "Toiture dissimulée", "Repérer les guetteurs", "Le gang surveille les rues depuis les façades.", { mode: "movement", crouched: true }),
      goal("watch", 7, 1, "Passage entre deux façades", "Suivre le chef du gang", "La ronde du chef s’écarte de la rive.", { mode: "movement", crouched: true }),
      goal("report", 10, 0, "Sortie sur le toit", "Emporter le relevé du chef", "Le relevé distingue le chef et ses guetteurs."),
    ],
    hazards: [hazard("Témoin de la bordure urbaine · double transmission", [point(4, 0), point(6, 1), point(7, 1), point(8, 1), point(9, 0)], 5, [0, 1, 2], { cover: true, discretionEvidence: true, alert: 2 })],
    alertLimit: 1,
  },
  {
    id: "T-CT-06A", title: "La scierie", region: "Carpates", rank: "blooded",
    lanes: ["Crête", "Gorge brumeuse", "Coupe"],
    briefing: "Traverse la gorge jusqu’à la scierie. Les trois pièges à loups doivent être ouverts avant le passage du hangar. Les ouvriers sont hors du contrat.",
    start: point(0, 0), exits: [point(0, 0), point(12, 0)],
    tiles: ["++.+.++..++..","..+.+.++.+.++","##.+..+..+..."],
    goals: [
      goal("wolf-one", 2, 1, "Premier piège · gorge", "Libérer le premier loup", "Le premier loup rejoint la forêt.", { crouched: true }),
      goal("wolf-two", 6, 2, "Deuxième piège · coupe", "Libérer le deuxième loup", "Le deuxième loup s’écarte du camp."),
      goal("wolf-three", 9, 1, "Troisième piège · hangar", "Libérer le dernier loup", "Les trois loups sont en liberté.", { crouched: true }),
      goal("forester", 11, 2, "Accès de la scierie", "Ramener le témoignage du garde forestier", "Le témoignage décrit l’exploitation et les pièges.", { choices: [
        choice("honored", "Reconnaître Ilie Popa", "Ilie Popa a aidé à signaler la piste de la scierie. Tu le reconnais comme témoin."),
        choice("spared", "Laisser le garde forestier repartir", "Ilie Popa quitte le chantier en vie. Sa déclaration rejoint le rapport."),
      ] }),
    ],
    hazards: [hazard("Ronde de la scierie dans le brouillard", [point(3, 1), point(4, 1), point(7, 2), point(8, 2)], 6, [0, 1, 2], { cover: true })],
    gates: [{ at: point(11, 2), after: "wolf-three" }],
  },
  {
    id: "T-CT-06B", title: "Brise-Hêtre", region: "Carpates", rank: "blooded", prerequisite: "T-CT-06A",
    lanes: ["Arête", "Grotte", "Boyau"],
    briefing: "Dans la grotte étroite, seul le thermique révèle Brise-Hêtre. Repère son souffle puis utilise le boyau quand la charge découvre l’ouverture de mêlée.",
    start: point(0, 1), exits: [point(0, 1), point(12, 1)],
    tiles: ["++..#..+#.+..","...+.+..+..++","##.++.+..+.##"],
    goals: [
      goal("warmth", 3, 1, "Souffle à l’entrée", "Lire la chaleur dans la grotte", "La trace chaude mène au boyau.", { mode: "thermal" }),
      goal("narrow", 6, 2, "Refuge du boyau", "Attendre la charge à couvert", "Le passage laissé par la charge est dégagé.", { mode: "thermal", crouched: true }),
      goal("brise-hetre", 9, 2, "Fenêtre de mêlée", "Contrer Brise-Hêtre", "La confrontation à la mêlée est consignée.", { mode: "thermal", window: phase("L’ours couvre encore l’ouverture du boyau.", 5, 0, 1, 4) }),
    ],
    hazards: [hazard("Charge de Brise-Hêtre", [point(5, 2), point(6, 2), point(8, 2), point(9, 2)], 5, [2, 3], { cover: true, until: "brise-hetre" })],
  },
  {
    id: "T-CT-06C", title: "La réserve", region: "Carpates", rank: "blooded", era: "E3",
    prerequisite: "T-CT-06A", requiresChoice: { contractId: "T-CT-06A", goalId: "forester", choiceIds: ["honored", "spared"] },
    lanes: ["Clairière", "Sentier forestier", "Limite de réserve"],
    briefing: "Ilie Popa a quitté la scierie vivant. Les gardes forestiers surveillent la nouvelle réserve avec des drones. Recueille la balise du garde puis vérifie les limites avant de repartir.",
    start: point(0, 0), exits: [point(0, 0), point(12, 0)],
    tiles: ["++..+..++.+++", "+.++..+...+.#", ".#..+++..+..#"],
    goals: [
      goal("ranger", 3, 1, "Balise d’Ilie Popa", "Recueillir le signal du garde", "Le signal du garde confirme l’accès à la limite protégée.", { mode: "movement", crouched: true }),
      goal("reserve", 6, 2, "Limite de la réserve", "Relever les passages sous surveillance", "Le relevé distingue les patrouilles de la faune protégée.", { mode: "movement", crouched: true }),
      goal("exit", 10, 0, "Corniche hors de la réserve", "Sceller le relevé", "Le passage est archivé à la mémoire d’Ilie Popa."),
    ],
    hazards: [hazard("Drone des gardes · image transmise", [point(3, 1), point(4, 1), point(6, 2), point(7, 2)], 5, [1, 2, 3], { cover: true, discretionEvidence: true })],
  },
];
