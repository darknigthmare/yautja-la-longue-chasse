import type { EarthFieldContract, EarthFieldLane, EarthFieldPoint } from "./earthFieldContracts";
import { THAR_KESH_SIGHTING } from "./earthFieldTharKesh.ts";
import { NORILSK_DUEL_HUNT } from "./earthFieldHunts.ts";

const at = (x: number, lane: EarthFieldLane): EarthFieldPoint => ({ x, lane });
const patagonia = "Patagonie";
const arrival = at(0, 2);
const glacierExit = at(14, 0);
const glacialLanes = ["Arête du glacier", "Champ de glace", "Fjord et berges"] as const;
const glacialTiles = ["#########.+...+", "##..+..+...+...", "....+..+..#####"] as const;

const windbreak = {
  label: "Attends que le vent tombe.",
  period: 4,
  open: [0, 1],
} as const;

export const ELDER_FIELD_CONTRACTS = [
  {
    id: "T-CT-19A", title: "Le piège", region: "Norilsk", rank: "elder",
    era: "E4", requiresDiscretion: "counter-hunt",
    briefing: "ARGOS verrouille les dômes. Neutralise ses trois relais depuis les toits, traverse le quartier brouillé puis rejoins Varga dans les tunnels de service.",
    lanes: ["Toits sous dôme", "Rue des usines", "Tunnels de service"],
    tiles: ["..+..+..+#######", "##.....+..+..###", "############.+.+"],
    start: at(0, 0), exits: [at(15, 2)],
    gates: [
      { at: at(9, 1), after: "relais-est" },
      { at: at(12, 1), after: "trouee-scan" },
      { at: at(12, 2), after: "vague-argos" },
    ],
    hazards: [
      { label: "La caméra ouest transmet une image.", device: "Caméra ouest", cells: [at(2, 0), at(3, 0)],
        period: 4, active: [0, 1], alert: 1, until: "relais-ouest", cover: true, discretionEvidence: true },
      { label: "La caméra du dôme transmet une image.", device: "Caméra du dôme", cells: [at(5, 0), at(6, 0)],
        period: 4, active: [1, 2], alert: 1, until: "relais-dome", cover: true, discretionEvidence: true },
      { label: "La caméra est transmet une image.", device: "Caméra est", cells: [at(8, 0)],
        period: 4, active: [2, 3], alert: 1, until: "relais-est", cover: true, discretionEvidence: true },
      { label: "La patrouille ferme la rue.", cells: [at(9, 1), at(10, 1), at(11, 1)],
        period: 4, active: [2], alert: 1, until: "vague-argos", cover: true, argosDamage: 25 },
    ],
    alertLimit: 7,
    goals: [
      { id: "relais-ouest", label: "Toits · relais ouest", at: at(2, 0), crouched: true,
        action: "Neutraliser le premier relais", report: "Le relais des toits s’éteint. Le passage civil reste dégagé." },
      { id: "relais-dome", label: "Toits · relais du dôme", at: at(5, 0), crouched: true,
        action: "Neutraliser le relais du dôme", report: "Deux relais sont hors service. La patrouille garde la rue." },
      { id: "relais-est", label: "Toits · relais est", at: at(8, 0), crouched: true,
        action: "Neutraliser le troisième relais", report: "Le troisième relais s’éteint. Rejoins la rue au-dessous des dômes." },
      { id: "trouee-scan", label: "Le piège · intervalle des brouilleurs", at: at(10, 1), mode: "normal", crouched: true,
        window: { label: "Le balayage ferme la cour. Attends son intervalle.", period: 4, open: [0, 3] },
        action: "Franchir l’intervalle à découvert", report: "Tu passes sans camouflage dans l’intervalle et atteins l’abri de l’usine." },
      { id: "vague-argos", label: "Le piège · sortie des patrouilles", at: at(12, 1), mode: "movement",
        contact: { name: "Patrouille ARGOS", mark: "specialist" },
        action: "Repérer la relève d’ARGOS", report: "La relève libère l’accès aux tunnels de service." },
      { id: "duel-garde", label: "Le duel · entrée du tunnel", at: at(13, 2), mode: "normal", crouched: false,
        action: "Avancer au grand jour", report: "Varga quitte son couvert et pose son arme. Le duel se règle face à face." },
      { id: "issue-duel", label: "Le duel · décision du chasseur", at: at(14, 2), mode: "normal", crouched: false,
        action: "Consigner l’issue", report: "Le duel de Norilsk a une issue consignée.",
        choices: [
          { id: "honorer", label: "Épargner Varga et offrir un gage", report: "Varga repart vivante. Le registre conserve le gage offert à la cheffe d’ARGOS." },
          { id: "conclure", label: "Conclure le duel", report: "Varga tombe en combat loyal. Le registre conserve l’issue du duel." },
        ] },
    ],
  },
  {
    id: "T-CT-20A", title: "La disciple", region: patagonia, rank: "elder",
    requiresChoice: { contractId: "T-CT-19A", goalId: "issue-duel", choiceIds: ["honorer"] },
    briefing: "Le gage remis à Varga a traversé les années. La disciple t’attend sur la glace, avec une équipe qui ferme les voies du fjord.",
    lanes: glacialLanes, tiles: glacialTiles, start: arrival, exits: [glacierExit],
    gates: [{ at: at(9, 0), after: "trouee-glacier" }],
    hazards: [
      { label: "L’équipe de la disciple observe la moraine.", cells: [at(4, 1), at(5, 1)], period: 4, active: [0, 1], alert: 1, cover: true },
      { label: "Une rafale rase le champ de glace.", cells: [at(8, 1), at(9, 1), at(10, 1)], period: 4, active: [2, 3], alert: 1, cover: true },
    ],
    goals: [
      { id: "gage", label: "Fjord · marque de la disciple", at: at(4, 2), mode: "movement",
        action: "Lire le rendez-vous", report: "Le signe reprend celui du gage de Norilsk. L’équipe attend plus haut." },
      { id: "trouee-glacier", label: "Glacier · intervalle du vent", at: at(7, 1), crouched: true, window: windbreak,
        action: "Attendre le retrait de l’escorte", report: "Le champ est dégagé. La disciple monte seule sur l’arête." },
      { id: "salut", label: "Arête · face à la disciple", at: at(12, 0), mode: "normal", crouched: false,
        action: "Accepter le face-à-face", report: "Face-à-face loyal confirmé. Le rapport se ferme au refuge." },
    ],
  },
  {
    id: "T-CT-20B", title: "Le survivant", region: patagonia, rank: "elder",
    requiresChoice: { contractId: "T-CT-17A", goalId: "strand", choiceIds: ["epargne", "honore"] },
    briefing: "Le guide du Nord a laissé un héritier. Dans la forêt australe, ses repères dévoilent la contre-piste avant que tu rejoignes son abri.",
    lanes: ["Lisière de crête", "Forêt australe", "Fjord boisé"],
    tiles: ["#####...+...+..", "#..+...+..+....", "......+..+....."],
    start: arrival, exits: [at(14, 2)],
    gates: [{ at: at(8, 0), after: "contre-piste" }],
    hazards: [
      { label: "Le guet de la lisière te suit.", cells: [at(7, 1), at(8, 1), at(9, 1)], period: 4, active: [1, 2], alert: 1, cover: true },
    ],
    goals: [
      { id: "trace-strand", label: "Fjord · signe du guide", at: at(6, 2), mode: "thermal",
        action: "Distinguer la marque de Strand", report: "La marque se répète à rebours. Quelqu’un suit tes propres traces." },
      { id: "contre-piste", label: "Forêt · affût sous les branches", at: at(7, 1), mode: "movement", crouched: true,
        action: "Recouper la contre-piste", report: "Le détour des branches évite son guet. Rejoins la lisière." },
      { id: "abri", label: "Crête · abri de l’héritier", at: at(12, 0), mode: "normal",
        action: "Signaler ta présence", report: "L’héritier répond par le même signe que Strand. Tu emportes la preuve de son identité." },
    ],
  },
  {
    id: "T-CT-20C", title: "Le puma", region: patagonia, rank: "elder",
    requiresDiscretion: "never-exposed", visorModes: ["normal"],
    briefing: "Sous les falaises, tu descends sans vision augmentée. Le vent tourne, le plus grand puma du site garde le replat.",
    lanes: glacialLanes, tiles: glacialTiles, start: arrival, exits: [arrival, glacierExit],
    hazards: [
      { label: "La rafale emporte ton odeur vers la proie.", cells: [at(6, 1), at(7, 1), at(8, 1)], period: 4, active: [1, 3], alert: 1, cover: true },
    ],
    goals: [
      { id: "trace-feuilles", label: "Fjord · traces dans le bois humide", at: at(4, 2), crouched: true,
        action: "Examiner les griffures à la main", report: "Les marques sont fraîches. Suis la proie à contrevent." },
      { id: "souffle", label: "Glacier · abri du vent", at: at(7, 1), crouched: true, window: windbreak,
        action: "Choisir le moment sans rafale", report: "Ta piste cesse de porter vers le replat. Tu peux te rapprocher à couvert." },
      { id: "puma", label: "Glacier · dernier couvert", at: at(11, 1), crouched: true, mode: "normal",
        action: "Identifier le puma à vue", report: "Tu reconnais son passage sans équipement actif. Le relevé doit rejoindre le refuge." },
    ],
  },
  {
    id: "T-CT-20D", title: "Le renégat", region: patagonia, rank: "elder",
    prerequisite: THAR_KESH_SIGHTING.id,
    briefing: "Le registre te remémore le passage de Thar-Kesh sur Terre. Il a choisi l’arête et les crevasses pour fixer le dernier rendez-vous.",
    lanes: glacialLanes, tiles: glacialTiles, start: arrival, exits: [glacierExit],
    gates: [{ at: at(9, 0), after: "prise-arrete" }],
    hazards: [
      { label: "La crevasse gronde sous la glace.", cells: [at(9, 0), at(11, 0), at(12, 0)], period: 4, active: [2, 3], alert: 1, cover: true },
    ],
    goals: [
      { id: "trace-renegat", label: "Fjord · marque du renégat", at: at(4, 2), mode: "thermal",
        action: "Reconnaître la trace de Thar-Kesh", report: "La marque pointe le col au-dessus du glacier." },
      { id: "prise-arrete", label: "Glacier · accès à la crête", at: at(7, 1), crouched: true, window: windbreak,
        action: "Attendre l’ouverture de la corniche", report: "L’arête est atteignable entre deux bourrasques." },
      { id: "declaration", label: "Arête · défi du renégat", at: at(13, 0), mode: "normal", crouched: false,
        action: "Présenter le défi à Thar-Kesh", report: "Le renégat accepte le face-à-face. Tu fixes la preuve du rendez-vous." },
    ],
  },
  {
    id: "T-CT-20E", title: "Toutes les proies", region: patagonia, rank: "elder",
    briefing: "Depuis le fjord, lis le bois, le champ de glace et l’arête. Deux sorties permettent de ramener les relevés de la chasse libre.",
    lanes: ["Arête et refuge", "Glacier", "Fjord et forêt australe"],
    tiles: ["#####...+...+..", "#..+...+..+....", "......+..+....."],
    start: arrival, exits: [arrival, glacierExit],
    hazards: [
      { label: "Les vents resserrent l’arête.", cells: [at(9, 0), at(10, 0), at(11, 0)], period: 4, active: [2], alert: 1 },
    ],
    goals: [
      { id: "bois", label: "Forêt australe · traces croisées", at: at(6, 2), mode: "thermal",
        action: "Relever les pistes des bois", report: "Plusieurs pistes convergent vers le lac. Il reste à lire le glacier." },
      { id: "glace", label: "Glacier · traversée mobile", at: at(10, 1), mode: "movement", crouched: true,
        action: "Cartographier l’intervalle", report: "Le glacier devient praticable pendant le prochain calme." },
      { id: "refuge", label: "Arête · choix de l’extraction", at: at(12, 0), mode: "normal", window: windbreak,
        action: "Marquer le refuge", report: "Le refuge ou le fjord peuvent recevoir le même registre." },
    ],
  },
] satisfies readonly EarthFieldContract[];

export const EARTH_FIELD_ARGOS_DUEL: EarthFieldContract = {
  ...ELDER_FIELD_CONTRACTS[0],
  argosDuel: true,
  briefing: "Éteins les relais d’ARGOS sur les toits, franchis le quartier brouillé puis affronte Mira Varga-Echeverría dans les tunnels de service.",
  goals: [
    ...ELDER_FIELD_CONTRACTS[0].goals.slice(0, 5),
    { id: "duel-garde", label: "Le duel · entrée du tunnel", at: at(13, 2), mode: "normal", crouched: false,
      action: "Avancer au grand jour", report: "La relève se retire. Mira te laisse entrer seule dans le tunnel." },
    { id: "engager-mira", label: "Le duel · tunnel de service", at: at(14, 2), mode: "normal", crouched: false,
      action: "Engager le duel avec Mira", report: "Mira ferme la grille et oriente son fusil multispectral vers le tunnel." },
  ],
  hunt: NORILSK_DUEL_HUNT,
};
