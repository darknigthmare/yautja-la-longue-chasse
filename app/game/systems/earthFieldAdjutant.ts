import { CONGO_VOICE_CHOICES } from "./earthCongoVoice.ts";
import type {
  EarthFieldContract, EarthFieldGoal, EarthFieldLane, EarthFieldPoint, EarthFieldWindow,
} from "./earthFieldContracts";

const p = (x: number, lane: EarthFieldLane): EarthFieldPoint => ({ x, lane });
const goal = (
  id: string, label: string, at: EarthFieldPoint, action: string, report: string,
  condition: Pick<EarthFieldGoal, "mode" | "legacyMode" | "allowLegacyInteract" | "crouched" | "window" | "beforeTurn" | "choices" | "contact"> = {},
): EarthFieldGoal => ({ id, label, at, action, report, ...condition });
const cycle = (label: string, period: number, ...open: number[]): EarthFieldWindow => ({ label, period, open });

const congo = {
  region: "Congo", rank: "adjutant",
  lanes: ["Canopée", "Rive et clairières", "Bras du fleuve"],
  tiles: ["+++.+++.+++++", "....##..++...", "...+++..#...+"],
  start: p(0, 1), exits: [p(0, 1), p(12, 2)],
} as const;
const borneo = {
  region: "Bornéo", rank: "adjutant",
  lanes: ["Couronnes", "Passerelles de branche", "Sol des machines"],
  tiles: ["++++.##.+++++", ".++++.++++++.", "#############"],
  start: p(0, 0), exits: [p(0, 0), p(12, 0)],
} as const;
const guinee = {
  region: "Nouvelle-Guinée", rank: "adjutant",
  lanes: ["Crête et passerelles", "Village et galerie", "Galerie basse"],
  tiles: ["++..++..+++..", "...##.+...+..", "##+++..++++.+"],
  start: p(0, 0), exits: [p(0, 0), p(12, 2)],
} as const;
const kamtchatka = {
  region: "Kamtchatka", rank: "adjutant",
  lanes: ["Vires", "Rives et sources", "Basalte des chutes"],
  tiles: ["+++.++...++++", "....+.....+..", "##.++++.++..+"],
  start: p(0, 1), exits: [p(0, 1), p(12, 0)],
} as const;
const namib = {
  region: "Namib", rank: "adjutant",
  lanes: ["Dune et passerelle", "Plage et pont du cargo", "Cales"],
  tiles: ["++...++..++++", "....##....+..", "#####+..++..+"],
  start: p(0, 0), exits: [p(0, 0), p(12, 1)],
} as const;
const tibesti = {
  region: "Tibesti", rank: "adjutant",
  lanes: ["Escarpement et toits", "Piste du convoi", "Ravin"],
  tiles: ["++....+++.+++", "...+........+", "###++++.+++.."],
  start: p(0, 0), exits: [p(0, 0), p(12, 2)],
} as const;

export const ADJUTANT_FIELD_CONTRACTS: readonly EarthFieldContract[] = [
  {
    ...congo, id: "T-CT-07A", title: "Deux milices",
    visorModes: ["normal", "thermal", "movement", "analysis", "em"],
    briefing: "Écoute les deux fréquences. Observe l’affrontement depuis la canopée et poursuis Dray au village sans viser les porteurs.",
    gates: [{ at: p(10, 1), after: "clairiere" }, { at: p(11, 1), after: "emplacement" }],
    hazards: [
      { label: "La veille radio transmet ta position", cells: [p(3, 1), p(6, 1)], period: 4, active: [2, 3], alert: 1, cover: true, until: "imitation", discretionEvidence: true },
      { label: "Feu croisé sur la rive", cells: [p(8, 1), p(9, 1)], period: 4, active: [0, 1], alert: 2, cover: true, until: "clairiere" },
    ],
    goals: [
      goal("radios-a", "Forêt marécageuse", p(2, 2), "Écouter la fréquence A", "La première fréquence est identifiée.", { mode: "em", legacyMode: "movement" }),
      goal("radios-b", "Second écho de la rive", p(5, 2), "Écouter la fréquence B", "Les deux groupes sont identifiés.", { mode: "em", legacyMode: "movement", crouched: true }),
      goal("imitation", "Camp A", p(6, 0), "Rejouer la voix enregistrée", "La patrouille armée a quitté le camp vers la clairière.", { contact: { name: "Patrouille armée du camp A", mark: "armed" }, choices: CONGO_VOICE_CHOICES, allowLegacyInteract: true, crouched: true }),
      goal("clairiere", "Cime de la clairière aux éléphants", p(8, 0), "Observer depuis les branches", "Les porteurs ont quitté la ligne de confrontation.", { contact: { name: "Porteurs de la clairière", mark: "civilian" }, mode: "movement", crouched: true }),
      goal("emplacement", "Poste avancé de Dray", p(10, 1), "Franchir la fenêtre de garde", "L’emplacement est contourné et la poursuite gagne le village.",
        { window: cycle("Attends la relève au poste.", 5, 1, 3) }),
      goal("pieges", "Entrée du village", p(11, 1), "Lire les pièges du village", "Le chemin de l’entrée est franchi.", { mode: "thermal" }),
      goal("duel", "Cour abandonnée", p(11, 2), "Répondre au défi de Dray", "Le duel est consigné.", {
        contact: { name: "Dray", mark: "principal" },
        window: cycle("Attends l’ouverture du duel.", 4, 0, 2),
        choices: [
          { id: "honore", label: "Terminer le duel et honorer Dray", report: "Dray est épargné après le duel. Les porteurs sont indemnes." },
          { id: "vaincu", label: "Vaincre Dray et relever ses plaques", report: "Dray est vaincu. Ses plaques sont consignées au rapport." },
        ],
      }),
    ],
  },
  {
    ...congo, id: "T-CT-07B", title: "Le léopard", prerequisite: "T-CT-07A",
    start: p(0, 0), exits: [p(0, 0), p(12, 0)],
    briefing: "Piste le félin la nuit et conclus la chasse à la lame dans les arbres.",
    hazards: [{ label: "Bond du léopard sur la branche", cells: [p(6, 0), p(8, 0), p(10, 0)], period: 4, active: [2], alert: 2, cover: true, until: "lame" }],
    goals: [
      goal("griffes", "Écorce griffée", p(3, 0), "Lire les griffures", "La griffe récente mène vers la branche haute.", { mode: "thermal" }),
      goal("bond", "Branche de l’affût", p(7, 0), "Observer la trajectoire du bond", "Le bond du félin est repéré.", { contact: { name: "Léopard du Congo", mark: "apex" }, mode: "movement", crouched: true }),
      goal("lame", "Dernière branche", p(10, 0), "Contrer le bond à la lame", "La chasse se termine en hauteur et sans tir.",
        { mode: "normal", window: cycle("Le félin reste hors d’atteinte.", 4, 0, 1) }),
    ],
  },
  {
    ...congo, id: "T-CT-07C", title: "La mine géante", era: "E3", prerequisite: "T-CT-07A",
    lanes: ["Passerelles de service", "Plateforme de la mine", "Tunnels de drainage"],
    briefing: "Entre dans l’exploitation, intercepte la transmission et atteins la tour de sécurité. Les robots restent en service.",
    alertLimit: 1,
    gates: [{ at: p(10, 0), after: "relais" }, { at: p(11, 0), after: "relais" }],
    hazards: [{ label: "Caméra de la mine en transmission", device: "Caméra de la mine", cells: [p(3, 1), p(7, 1), p(9, 0)], period: 4, active: [1, 2], alert: 1, cover: true, until: "relais", discretionEvidence: true }],
    goals: [
      goal("robots", "Passerelle d’entretien", p(3, 0), "Lire le cycle des machines", "La ronde des machines laisse une voie de service.", { mode: "movement" }),
      goal("relais", "Relais vidéo", p(7, 0), "Bloquer l’émission d’images", "Le relais ne transmet plus vers l’extérieur.", { mode: "thermal", crouched: true }),
      goal("tour", "Tour de contrôle", p(11, 0), "Conclure le duel du chef de sécurité", "La tour est neutralisée et aucune image n’a été envoyée.",
        { window: cycle("Le chef garde l’accès.", 5, 1, 4) }),
    ],
  },
  {
    ...borneo, id: "T-CT-08A", title: "Le dernier grand arbre",
    briefing: "Reste au-dessus du sol, détourne le chemin des abatteurs et rejoins Vos avant la chute du dernier arbre.",
    gates: [{ at: p(9, 1), after: "exploitation" }],
    hazards: [{ label: "Chute de tronc dans la canopée", cells: [p(4, 1), p(5, 1), p(6, 1)], period: 5, active: [2, 3], alert: 2, cover: true, until: "abattage" }],
    goals: [
      goal("arbres", "Couronne fendue", p(3, 0), "Relever la voie haute", "Les chutes ferment un passage et dégagent une passerelle de branches.", { mode: "movement" }),
      goal("exploitation", "Au-dessus de l’exploitation", p(6, 1), "Identifier les abatteurs armés", "Les machines et les porteurs sont distingués.", { contact: { name: "Abatteurs armés", mark: "armed" }, mode: "thermal", crouched: true }),
      goal("abattage", "Bifurcation du dernier géant", p(9, 0), "Interrompre la coupe", "L’abattage est interrompu. Le dernier arbre tient encore.",
        { beforeTurn: 37, window: cycle("La couronne bascule. Attends qu’elle revienne.", 5, 0, 1, 4) }),
      goal("harnais", "Branche de l’ascension", p(10, 0), "Repérer le harnais de Vos", "Vos a rejoint la couronne par sa corde.", { mode: "movement" }),
      goal("corde", "Sommet du dernier géant", p(11, 0), "Fermer la fuite de Vos", "Le duel se conclut dans le dernier arbre sauvé.",
        { mode: "normal", window: cycle("La corde de Vos reste hors de portée.", 4, 1, 2) }),
    ],
  },
  {
    ...borneo, id: "T-CT-08B", title: "La panthère nébuleuse", prerequisite: "T-CT-08A",
    briefing: "Suis la panthère d’arbre en arbre et anticipe son retour sur la couronne. L’ensemble de la chasse se joue en hauteur.",
    hazards: [{ label: "La panthère franchit cette couronne", cells: [p(7, 1), p(8, 1), p(10, 0)], period: 5, active: [2], alert: 2, cover: true, until: "croisement" }],
    goals: [
      goal("appui", "Fourche de l’arbre fendu", p(4, 1), "Lire les traces sur l'appui", "Les griffures mènent à la canopée suivante.", { mode: "thermal" }),
      goal("cadence", "Passerelle des lianes", p(7, 1), "Suivre ses sauts", "La cadence des sauts n’est plus masquée par les branches.", { mode: "movement", crouched: true }),
      goal("croisement", "Couronne de croisement", p(10, 0), "Intercepter la panthère en hauteur", "L’issue est consignée. Aucun passage au sol.",
        { mode: "normal", window: cycle("La panthère a quitté cette branche.", 5, 1, 3) }),
    ],
  },
  {
    ...borneo, id: "T-CT-08C", title: "Les plantations", era: "E3", prerequisite: "T-CT-08A",
    lanes: ["Couronnes isolées", "Rangs de plantation", "Fossés"],
    tiles: ["++#.##...+..+", "....+.......+", "##.+++..++..+"],
    start: p(0, 1), exits: [p(0, 1), p(12, 2)],
    briefing: "Le couvert a disparu. Reste sous le seuil d’alerte 3 pendant la traque de l’héritier de Vos.",
    alertLimit: 3,
    hazards: [{ label: "Le vigile scanne les rangs ouverts", cells: [p(3, 1), p(7, 1), p(10, 1)], period: 5, active: [1, 2, 3], alert: 1, cover: true, until: "surveillance", discretionEvidence: true }],
    goals: [
      goal("fosses", "Fossé de drainage", p(4, 2), "Suivre le passage couvert", "Les fossés relient les rangs hors du regard.", { mode: "movement", crouched: true }),
      goal("surveillance", "Relais de la plantation", p(8, 2), "Couper le relais de surveillance", "La surveillance des rangs est interrompue.", { mode: "thermal" }),
      goal("heritier", "Poste de l’héritier", p(11, 1), "Conclure le duel de succession", "Le débrief retient une alerte inférieure au seuil prévu.", { crouched: false }),
    ],
  },
  {
    ...guinee, id: "T-CT-09A", title: "Les mercenaires",
    briefing: "Lis les traces avant la pluie. Préserve les mineurs désarmés et poursuis Kessler à la lame dans la salle du treuil.",
    gates: [{ at: p(6, 2), after: "mineurs" }, { at: p(12, 2), after: "galeries" }],
    hazards: [
      { label: "Glissement sur la passerelle", cells: [p(6, 0), p(7, 0)], period: 5, active: [3, 4], alert: 2, until: "mineurs" },
      { label: "Éboulement de galerie", cells: [p(9, 2), p(10, 2), p(11, 2)], period: 5, active: [2, 3], alert: 2, cover: true, until: "galeries" },
    ],
    goals: [
      goal("pluie", "Empreintes sous la pluie", p(2, 0), "Lire les empreintes avant l’averse", "Le médaillon du passage est relevé avant l’effacement des traces.", { mode: "movement", beforeTurn: 7 }),
      goal("mineurs", "Balcon au-dessus du village", p(5, 1), "Laisser sortir les mineurs", "Les mineurs sont sortis de la zone de confrontation.", { crouched: true }),
      goal("treuil", "Treuil de la mine", p(8, 2), "Rejoindre Kessler au treuil", "Kessler a coupé la lumière et s’est replié vers la galerie basse.", { mode: "thermal" }),
      goal("lumieres", "Raccord d’obscurité", p(9, 1), "Lire la galerie sans rallumer", "La chaleur des passages continue de guider le chasseur.", { mode: "thermal" }),
      goal("galeries", "Paroi basse", p(11, 2), "Conclure le duel à la lame", "Kessler est vaincu au corps à corps et le repli des mineurs est confirmé.",
        { mode: "thermal", window: cycle("Les galeries tremblent encore.", 5, 0, 1, 4) }),
    ],
  },
  {
    ...guinee, id: "T-CT-09B", title: "La mine", prerequisite: "T-CT-09A",
    lanes: ["Conduits", "Galerie noire", "Salle basse"],
    briefing: "Piste les mercenaires dans la mine au thermique et laisse tous les éclairages éteints.",
    start: p(0, 1), exits: [p(0, 1), p(12, 2)],
    visorModes: ["normal", "thermal"],
    hazards: [{ label: "Les guetteurs traversent cette galerie", cells: [p(6, 1), p(8, 1), p(9, 2)], period: 4, active: [2, 3], alert: 1, cover: true, until: "veille" }],
    goals: [
      goal("suie", "Cheminée de ventilation", p(3, 0), "Suivre la chaleur du conduit", "La piste évite les interrupteurs des lampes.", { mode: "thermal" }),
      goal("veille", "Poste sombre", p(7, 1), "Isoler les silhouettes armées", "Les mercenaires ont quitté la galerie de retour.", { mode: "thermal", crouched: true }),
      goal("dernier", "Abri au fond de la mine", p(10, 2), "Conclure la chasse dans le noir", "Le rapport confirme qu’aucune lumière n’a été allumée.", { mode: "thermal" }),
    ],
  },
  {
    ...guinee, id: "T-CT-09C", title: "La base dans la mine", era: "E3", prerequisite: "T-CT-09A",
    lanes: ["Conduits", "Station d’écoute ARGOS", "Galerie technique"],
    start: p(0, 1), exits: [p(0, 1), p(12, 2)],
    briefing: "Contourne l’écoute ARGOS, récupère le feuillet du Dossier du Patient et ramène-le sans modifier le terminal.",
    gates: [{ at: p(8, 1), after: "ecoute" }, { at: p(9, 2), after: "deverrouillage" }],
    hazards: [{ label: "La station répercute un signal de présence", cells: [p(6, 1), p(7, 1), p(9, 1)], period: 5, active: [0, 1, 2], alert: 1, cover: true, until: "deverrouillage", discretionEvidence: true }],
    goals: [
      goal("ecoute", "Conduit d’écoute", p(3, 0), "Écouter la station ARGOS", "La relève libère un accès au terminal.", { mode: "movement", crouched: true }),
      goal("deverrouillage", "Vanne du conduit technique", p(7, 2), "Ouvrir le conduit de service", "Le terminal est accessible hors de la salle d’écoute.", { mode: "thermal" }),
      goal("patient", "Terminal du Dossier du Patient", p(10, 2), "Copier le feuillet du Patient", "Le feuillet ARGOS est conservé comme pièce du rapport.",
        { window: cycle("Attends le prochain silence de la station.", 5, 3, 4) }),
    ],
  },
  {
    ...kamtchatka, id: "T-CT-10A", title: "La rivière",
    briefing: "Rejoins le camp de Stavin en lisant les geysers. L’ours reste libre et la vapeur sert de couverture.",
    gates: [{ at: p(9, 2), after: "appat" }],
    hazards: [{ label: "Jet de vapeur sur la rive", cells: [p(6, 1), p(7, 1), p(8, 1)], period: 5, active: [1, 2], alert: 2 }],
    goals: [
      goal("poisson", "Premier coude de la rivière", p(2, 1), "Relever les restes de saumon", "Le chemin du camp se dessine au bord de la rivière.", { mode: "thermal" }),
      goal("camp", "Guet au-dessus du camp", p(5, 0), "Observer le guet des braconniers", "Stavin et son équipe se dirigent vers la vallée.", { mode: "movement", crouched: true }),
      goal("vapeur", "Basalte hors du jet", p(7, 2), "Franchir le champ après la poussée", "Le champ des geysers est franchi sans attirer de garde.",
        { window: cycle("La vapeur coupe encore le passage.", 5, 0, 3, 4) }),
      goal("appat", "Point d’appât dans la vallée", p(9, 0), "Laisser l’ours se retirer", "Le trajet de l’ours se sépare de celui de Stavin.", { mode: "movement" }),
      goal("stavin", "Fond de la vallée", p(11, 2), "Défier Stavin hors du geyser", "La confrontation se conclut hors des sources et à l’écart de l’ours.",
        { mode: "normal", window: cycle("Stavin garde encore sa distance.", 4, 1, 2) }),
    ],
  },
  {
    ...kamtchatka, id: "T-CT-10B", title: "Vieux-Cendre", prerequisite: "T-CT-10A",
    briefing: "Observe l’ours dominant de la rivière à partir des vires et conclus au bord des chutes à la lame.",
    hazards: [{ label: "Charge de Vieux-Cendre le long du torrent", cells: [p(7, 2), p(9, 2), p(10, 2)], period: 4, active: [1, 2], alert: 2, cover: true, until: "combat" }],
    goals: [
      goal("trace", "Vire au-dessus du torrent", p(4, 0), "Repérer la trace de Vieux-Cendre", "La trace remonte jusqu’aux chutes.", { mode: "thermal" }),
      goal("charge", "Rive de l’affût", p(7, 2), "Lire le passage de la charge", "Les bonds de l’ours laissent un intervalle sur le basalte.", { mode: "movement", crouched: true }),
      goal("combat", "Bord des chutes", p(10, 2), "Affronter Vieux-Cendre à la lame", "Le débrief confirme le duel à la lame.",
        { mode: "normal", window: cycle("L’ours charge. Attends l’ouverture.", 4, 0, 3) }),
    ],
  },
  {
    ...kamtchatka, id: "T-CT-10C", title: "La vallée nouvelle", era: "E4", prerequisite: "T-CT-10A",
    lanes: ["Coulée figée", "Ancien lit déplacé", "Fissures de basalte"],
    tiles: ["+++.###.+++++", "....+.#...+..", "##.++++.++..+"],
    briefing: "La coulée a changé le relief. Localise le passage de basalte avant la patrouille en combinaison thermique.",
    gates: [{ at: p(8, 1), after: "passage" }],
    hazards: [
      { label: "Souffle chaud dans la fissure", cells: [p(5, 2), p(6, 2), p(7, 2)], period: 5, active: [2, 3], alert: 2 },
      { label: "La patrouille thermique transmet un repère", cells: [p(9, 1), p(10, 1)], period: 4, active: [1, 2], alert: 1, cover: true, discretionEvidence: true },
    ],
    goals: [
      goal("cartographie", "Ancienne rive effondrée", p(4, 1), "Comparer le terrain à la carte", "L’ancienne rive ne rejoint plus la haute vallée.", { mode: "movement" }),
      goal("passage", "Fenêtre de basalte", p(7, 2), "Baliser le nouveau passage", "Le passage est repéré avant la patrouille.", { mode: "thermal", beforeTurn: 25, window: cycle("La fissure reste trop chaude.", 5, 0, 1, 4) }),
      goal("visiere", "Vire au-dessus des combinaisons", p(10, 0), "Observer la patrouille à distance", "Les combinaisons atteignent l’ancienne rive sans nouveau repère.", { crouched: true }),
    ],
  },
  {
    ...namib, id: "T-CT-11A", title: "Les diamants",
    briefing: "Le brouillard de l’aube couvre la dune. Poursuis Ferreira jusque dans les cales sans laisser de corps sur la plage.",
    gates: [{ at: p(10, 2), after: "cale" }, { at: p(11, 0), after: "cale" }],
    hazards: [{ label: "La cale se remplit sous la houle", cells: [p(7, 2), p(8, 2), p(9, 2)], period: 6, active: [3, 4, 5], alert: 2, until: "cale" }],
    goals: [
      goal("brouillard", "Dune sous le brouillard", p(2, 0), "Lire les traces de l’aube", "Les traces s’arrêtent sur la plage aux ossements.", { mode: "thermal" }),
      goal("camp", "Campement vu du haut", p(6, 0), "Identifier Ferreira vers l’épave", "La plage est franchie sans confrontation.", { mode: "movement", crouched: true }),
      goal("cale", "Vanne de la cale", p(8, 2), "Ouvrir le passage de cale", "Le niveau baisse et l’accès à la passerelle est dégagé.",
        { window: cycle("La mer ferme la vanne. Attends le reflux.", 6, 0, 1, 2) }),
      goal("passerelle", "Passerelle barricadée", p(11, 0), "Rejoindre Ferreira sur la passerelle", "Le duel se termine dans le cargo, hors de la plage.", { mode: "normal" }),
    ],
  },
  {
    ...namib, id: "T-CT-11B", title: "Le Solitaire des Dunes", prerequisite: "T-CT-11A",
    lanes: ["Crête des dunes", "Cuvettes", "Couloir nocturne"],
    briefing: "Attends le creux nocturne, suis le lion solitaire puis termine la chasse en mêlée.",
    hazards: [{ label: "Chaleur extrême de la dune exposée", cells: [p(3, 0), p(4, 0), p(7, 0)], period: 6, active: [2, 3, 4], alert: 2, cover: true }],
    goals: [
      goal("ombre", "Dune sous la nuit", p(3, 0), "Trouver le passage ombragé", "Le corridor nocturne ouvre la piste de la proie.", { mode: "thermal", window: cycle("Le sable étouffe encore le passage.", 6, 0, 4, 5) }),
      goal("pattes", "Cuvette d’affût", p(6, 2), "Pister les pas du Solitaire", "Le Solitaire traverse la cuvette vers son abri.", { mode: "movement", crouched: true }),
      goal("melee", "Abri du Solitaire", p(10, 2), "Affronter le Solitaire en mêlée", "Le duel nocturne se conclut en mêlée.",
        { mode: "normal", window: cycle("Le Solitaire n’est pas à portée.", 4, 1, 3) }),
    ],
  },
  {
    ...namib, id: "T-CT-11C", title: "Les épaves nouvelles", era: "E3", prerequisite: "T-CT-11A",
    lanes: ["Pont du cargo", "Plage et accès d’entretien", "Cales sans équipage"],
    briefing: "Le cargo automatisé n’a aucun équipage. Distingue les pillards de ses signaux de service et reviens par la plage.",
    hazards: [{ label: "Le cargo diffuse une image de maintenance", device: "Réseau de caméras du cargo", cells: [p(6, 1), p(8, 1), p(9, 0)], period: 5, active: [1, 2, 3], alert: 1, cover: true, until: "maintenance", discretionEvidence: true }],
    goals: [
      goal("coque", "Panneau de coque", p(5, 0), "Identifier l’origine automatique des signaux", "La télémétrie de coque est distinguée des pillards armés.", { mode: "movement" }),
      goal("maintenance", "Fosse de maintenance", p(7, 2), "Isoler les systèmes d’entretien", "Les caméras de maintenance cessent d’émettre.", { mode: "thermal", crouched: true }),
      goal("pilleurs", "Cale de levage", p(10, 2), "Conclure le face-à-face avec les pillards", "La cale est libérée et les journaux du cargo sont préservés.",
        { window: cycle("La grue automatique bloque la cale.", 5, 0, 3) }),
    ],
  },
  {
    ...tibesti, id: "T-CT-12A", title: "Le convoi",
    briefing: "Atteins la piste à temps. Reconnais les passagers, franchis les toits et réponds au duel proposé par Arkell.",
    gates: [{ at: p(9, 0), after: "tete" }],
    hazards: [
      { label: "Le convoi avance sur cette portion", cells: [p(6, 1), p(7, 1), p(9, 1)], period: 5, active: [2, 3], alert: 2, until: "tete" },
      { label: "Le toit vibre pendant le passage du ravin", cells: [p(8, 0), p(9, 0), p(10, 0)], period: 5, active: [1, 2], alert: 2, cover: true, until: "escorte" },
    ],
    goals: [
      goal("piste", "Point haut au bord de la piste", p(3, 0), "Préparer le repérage du convoi", "Le véhicule de tête est identifié avant l’arrivée du convoi.", { mode: "movement", beforeTurn: 12 }),
      goal("passagers", "Couverture du ravin", p(5, 2), "Distinguer les passagers de l’escorte", "Les passagers restent en dehors du trajet.", { mode: "thermal", crouched: true }),
      goal("tete", "Véhicule de tête", p(7, 0), "Arrêter le véhicule de tête", "Le convoi ralentit et un parcours s’ouvre sur les toits.",
        { window: cycle("Attends le passage de la tête du convoi.", 5, 0, 3) }),
      goal("escorte", "Toit du dernier véhicule armé", p(10, 0), "Rejoindre le dernier toit", "Le chasseur a franchi les toits et reconnu le véhicule d’Arkell.", { mode: "movement" }),
      goal("arkell", "Arène du ravin", p(11, 2), "Accepter le duel d’Arkell", "Le duel a lieu seul. Les passagers sont épargnés.",
        { mode: "normal", crouched: false, window: cycle("Attends que le duel se dégage.", 4, 0, 2) }),
    ],
  },
  {
    ...tibesti, id: "T-CT-12B", title: "La tempête", prerequisite: "T-CT-12A",
    briefing: "Traverse le sable lorsque la tempête couvre les mouvements. Joue le face-à-face au bivouac pendant la rafale.",
    hazards: [{ label: "La rafale balaie la piste ouverte", cells: [p(5, 1), p(6, 1), p(8, 1), p(9, 1)], period: 6, active: [2, 3, 4], alert: 2, cover: true, until: "veille" }],
    goals: [
      goal("sable", "Lisière du ravin", p(4, 2), "Lire les mouvements dans le sable", "La piste ouverte est séparée des replats protégés.", { mode: "movement", crouched: true }),
      goal("veille", "Rive sous le bivouac", p(7, 2), "Repérer la veille de l’escorte", "L’orientation du bivouac est connue malgré l’absence de visibilité.", { mode: "thermal" }),
      goal("bivouac", "Bivouac de l’escorte", p(10, 2), "Conclure pendant la rafale", "Le duel a eu lieu pendant le passage de la tempête.",
        { window: cycle("La rafale n’a pas encore rejoint le bivouac.", 6, 2, 3, 4) }),
    ],
  },
  {
    ...tibesti, id: "T-CT-12C", title: "Les camions sans chauffeur", era: "E3", prerequisite: "T-CT-12A",
    briefing: "Sépare les drones du convoi autonome et immobilise le chargement intact. Sa provenance doit revenir dans le rapport.",
    gates: [{ at: p(9, 1), after: "autonomie" }],
    hazards: [{ label: "Un drone transmet la position du chasseur", cells: [p(4, 1), p(5, 1), p(8, 1), p(9, 0)], period: 5, active: [0, 1, 2], alert: 1, cover: true, until: "drones", discretionEvidence: true }],
    goals: [
      goal("drones", "Lisière de la protection drone", p(5, 2), "Isoler la veille des drones", "Les drones ne signalent plus le véhicule à leur escorte.", { mode: "movement", crouched: true }),
      goal("autonomie", "Toit de la cabine autonome", p(8, 0), "Commander l’arrêt sécurisé", "La cabine confirme l’arrêt sans endommager sa cargaison.", { mode: "thermal", window: cycle("Attends le cycle d’entretien du véhicule.", 5, 1, 3) }),
      goal("chargement", "Porte cargo", p(11, 1), "Scanner la cargaison intacte", "Le marquage de cargaison est archivé avec sa provenance.", { mode: "thermal" }),
    ],
  },
];
