/**
 * V208 — chasses des fiches terrestres (TERRE_FICHES_MISSIONS_20261122.md) raccordées au registre.
 * Chaque chasse reprend la carte déjà jouable de la reconnaissance (couloirs, couverts, dangers),
 * puis ajoute la reprise de la trace, l'engagement et le combat lu par postures (EarthFieldHunt).
 * Les cibles, phases de boss, objectifs et récompenses viennent de la fiche ; aucune autre règle n'est créée.
 * La reddition de Carver (T-CT-04A) est obligatoire. Celle-des-Racines (T-CT-02C) a ses propres issues.
 */
import type { EarthFieldContract } from "./earthFieldContracts";
import type { EarthCueSprite, EarthFieldHunt } from "./earthFieldHunts";
import { BLOODED_FIELD_CONTRACTS } from "./earthFieldBlooded.ts";
import { ADJUTANT_FIELD_CONTRACTS } from "./earthFieldAdjutant.ts";
import { ELITE_FIELD_CONTRACTS } from "./earthFieldElite.ts";

type K = "charge" | "guard" | "danger" | "escape";
type CueSpec = [K, string, EarthCueSprite?];
const c = ([kind, line, sprite]: CueSpec) => sprite ? { kind, line, sprite } : { kind, line };
interface Spec { readonly title: string; readonly hunt: Omit<EarthFieldHunt, "sourceId"> }
const human = (name: string, rule: string, cues: CueSpec[], vitality = 3, trophy?: string, duel?: EarthFieldHunt["duel"]): Spec["hunt"] =>
  ({ target: name, trophy: trophy ?? "Crâne de " + name, rule, vitality, cues: cues.map(c), ...(duel ? { duel } : {}) });
const beast = (name: string, rule: string, cues: CueSpec[], vitality = 4): Spec["hunt"] =>
  ({ target: name, trophy: "Trophée signature · " + name, rule, vitality, cues: cues.map(c) });

export const EARTH_FICHE_HUNTS_V208: Readonly<Record<string, Spec>> = {
  "T-CT-01A": { title: "Lisle sous le baobab", hunt: human("Lisle", "Lisle à la lame. Aucun éléphant ne doit tomber pendant la chasse.", [["danger", "Abrité derrière ses sacs de défenses, Lisle épaule son fusil.", "garde"], ["charge", "Il lâche ses deux chiens et tire une fusée éclairante.", "danger"], ["escape", "Lisle court vers son bateau sur le chenal."]]) },
  "T-CT-01C": { title: "L’héritier au poste climatisé", hunt: human("L’héritier de Lisle", "Passe sous les drones et atteins le poste du baobab sans être filmé.", [["danger", "Un drone pivote vers le poste et balaie la piste."], ["guard", "L’héritier se retranche derrière la porte blindée du poste."], ["escape", "Il appelle l’hélicoptère et file vers le toit."]], 3, "Trophée signature · héritier de Lisle") },
  "T-CT-02B": { title: "Le dernier pilote", hunt: human("Le dernier pilote", "À marée haute seulement. Le pilote armé fuit vers la mer.", [["danger", "Le pilote tire depuis le bateau qui gîte."], ["escape", "Le moteur rugit : il file vers l’embouchure."], ["guard", "Il se plaque derrière la cabine."]], 3, "Moteur du dernier bateau") },
  "T-CT-02C": { title: "Celle-des-Racines", hunt: { ...beast("Celle-des-Racines", "Si elle ne charge pas, la laisser vivre. Combat légitime seulement.", [["guard", "La tigresse s’arrête à la lisière de son territoire et gronde."], ["charge", "Elle bondit hors des racines."], ["escape", "Elle disparaît entre les palétuviers."]], 3), duel: { spareLabel: "Laisser la tigresse regagner les racines", yield: "La tigresse recule, blessée, sans quitter tes yeux. Tu peux la laisser vivre ou conclure.", spare: "Elle regagne les racines. Le masque garde la gravure « la Marée ».", defeat: "Elle te renverse dans la vase. Repli sans prise." } } },
  "T-CT-03C": { title: "Sur les cendres", hunt: human("L’héritier de Rourke", "Aucun nouveau feu. La chasse se fait sur les cendres, sans couvert.", [["danger", "Un drone thermique balaie la plaine brûlée."], ["charge", "Les gardes de l’héritier ouvrent le feu et avancent."], ["guard", "L’héritier se protège derrière son pick-up."]], 3, "Trophée signature · héritier de Rourke") },
  "T-CT-04A": { title: "Carver sous l’orage", hunt: human("Carver", "Aucun tir pendant l’orage. Un pilote désarmé ne se tue pas.", [["danger", "Carver fait tourner l’hélice comme une arme."], ["guard", "Il se cale contre le fuselage, arme levée."], ["charge", "Il fonce à travers la pluie, crosse en avant."]], 3, "Caisses d’armes de Carver", { surrenderRequired: true, spareLabel: "Épargner Carver et emporter les caisses", yield: "L’arme de Carver tombe sur le flotteur. Il lève les mains et s’écarte des caisses.", spare: "Carver repart vivant et désarmé. Tu emportes ses caisses d’armes.", defeat: "Carver te bloque contre l’appareil. Repli sans prise." }) },
  "T-CT-04C": { title: "Le port sans images", hunt: human("Le chef de la sécurité", "Aucune image ne doit rester : les serveurs tombent avant le chef.", [["danger", "Une caméra pivote sur le quai automatisé."], ["guard", "Le chef se retranche derrière les conteneurs."], ["escape", "Il court vers la salle des serveurs."]], 3, "Composants du port") },
  "T-CT-05A": { title: "Tolliver et l’hydroglisseur", hunt: human("Wade Tolliver", "Aucun témoin ; la panthère n’est pas touchée.", [["danger", "Tolliver tire depuis le motel en ruine."], ["escape", "Il saute dans l’hydroglisseur : vise l’hélice."], ["charge", "Dans l’eau, il se jette sur toi couteau à la main."]], 4, "Crâne de Tolliver") },
  "T-CT-05B": { title: "La Reine du Canal", hunt: beast("La Reine du Canal", "Corps à corps, sans arme à distance, dans le motel inondé.", [["guard", "Le python s’enroule autour d’un pilier noyé."], ["charge", "La tête jaillit de l’eau trouble."], ["danger", "Ses anneaux se resserrent : sors de sa prise."]]) },
  "T-CT-05C": { title: "Les toits noyés", hunt: human("Le chef du gang des marais", "Bordure urbaine sans témoin. Chasse sur les toits.", [["danger", "Un guetteur tire depuis un toit voisin."], ["charge", "Le chef saute de toit en toit vers toi."], ["escape", "Il se laisse glisser vers une barque."]], 3, "Trophée du chef de gang") },
  "T-CT-06A": { title: "Grell à la scierie", hunt: human("Anton Grell", "Les loups libérés ; combat entre les lames de la scie.", [["charge", "Grell lâche ses chiens dans la scierie."], ["danger", "Il coupe le courant et chasse à la lampe."], ["charge", "La tronçonneuse hurle : il charge.", "charge-tronconneuse"]], 4, "Crâne de Grell") },
  "T-CT-06B": { title: "Brise-Hêtre", hunt: beast("Brise-Hêtre", "Dans la grotte noire, seul le thermique voit. Mise à mort en mêlée.", [["charge", "L’ours se dresse et frappe de la patte."], ["guard", "Il se recroqueville contre la paroi étroite."], ["danger", "La voûte s’effrite sous ses coups."]], 5) },
  "T-CT-06C": { title: "La réserve", hunt: human("Le chef braconnier", "Ilie Popa est épargné ou honoré.", [["danger", "Un drone des gardes survole la clairière."], ["guard", "Le chef se poste à l’affût de l’ours."], ["escape", "Le groupe fortuné recule vers les 4×4."]], 3, "Trophée du chef braconnier") },
  "T-CT-07A": { title: "Le couteau de Dray", hunt: human("Ossian Dray", "Aucun groupe vaincu n’est frappé ; les porteurs sont épargnés.", [["danger", "La mitrailleuse fixe balaie la clairière."], ["guard", "Dray a piégé le village : il attend derrière les pièges."], ["charge", "Il a compris ce qu’il chasse et te défie au couteau."]], 4, "Crâne de Dray") },
  "T-CT-07B": { title: "Le léopard", hunt: beast("Le léopard", "Traque sans tir, combat dans les arbres.", [["charge", "Le léopard tombe d’une branche."], ["escape", "Il remonte dans la canopée."], ["guard", "Il se plaque sur une fourche, prêt à frapper."]]) },
  "T-CT-07C": { title: "La tour de contrôle", hunt: human("Le chef de la sécurité de la mine", "Aucune image envoyée. Les robots de chantier ne sont pas des proies.", [["danger", "Une caméra de la tour se tourne vers la rampe."], ["guard", "Le chef se barricade en haut de la tour."], ["escape", "Il tente d’envoyer l’alerte par radio."]], 3, "Trophée signature · chef de la sécurité") },
  "T-CT-08A": { title: "Vos dans le dernier géant", hunt: human("Harlan Vos", "Ne jamais toucher le sol ; l’arbre est sauvé.", [["danger", "Vos tire au fusil à pompe depuis son harnais."], ["guard", "Il se colle au tronc, hors de portée."], ["escape", "Il coupe sa propre corde pour fuir."]], 4, "Crâne de Vos") },
  "T-CT-08B": { title: "La panthère nébuleuse", hunt: beast("La panthère nébuleuse", "Combat entièrement en hauteur.", [["charge", "Elle bondit de branche en branche vers toi."], ["escape", "Elle saute vers un autre arbre."], ["guard", "Elle s’aplatit sur une branche haute."]]) },
  "T-CT-08C": { title: "Les plantations", hunt: human("L’héritier de Vos", "Peu de couvert : l’alerte ne dépasse pas 2.", [["danger", "Un garde balaie les rangées de palmiers."], ["guard", "L’héritier reste derrière sa sécurité."], ["escape", "Il fuit vers la piste d’atterrissage."]], 3, "Trophée signature · héritier de Vos") },
  "T-CT-09A": { title: "Kessler dans la mine", hunt: human("Bram Kessler", "Aucun mineur désarmé n’est blessé ; Kessler sans arme à distance.", [["danger", "Kessler coupe la lumière de la mine."], ["charge", "Il fonce dans la galerie, machette au poing."], ["danger", "Il allume la dynamite dans les galeries."]], 4, "Crâne de Kessler") },
  "T-CT-09B": { title: "Les mercenaires retranchés", hunt: human("Le chef des mercenaires", "Aucune lumière allumée : chasse au thermique.", [["guard", "Le chef tient l’entrée de la galerie."], ["danger", "Une rafale aveugle remplit la galerie."], ["escape", "Il recule vers un puits d’aération."]], 3, "Trophée signature · chef des mercenaires") },
  "T-CT-10A": { title: "Stavin et l’appât", hunt: human("Yuri Stavin", "Les geysers ne servent jamais contre un humain.", [["danger", "Stavin tire depuis la vallée de Vieux-Cendre."], ["charge", "Il lance un appât : l’ours charge sur toi."], ["escape", "Il traverse le champ de geysers."]], 4, "Crâne de Stavin") },
  "T-CT-10B": { title: "Vieux-Cendre", hunt: beast("Vieux-Cendre", "Lame seulement, au bord des chutes.", [["charge", "L’ours dominant se rue depuis la rivière."], ["danger", "La berge glissante cède vers les chutes."], ["guard", "Il se dresse, dos aux chutes."]], 5) },
  "T-CT-10C": { title: "La vallée nouvelle", hunt: human("Le chef des braconniers", "Trouver le nouveau passage avant eux ; leurs combinaisons trompent le thermique.", [["guard", "Le chef se fond dans la chaleur des fumerolles."], ["danger", "Un tir part de la crête de lave."], ["escape", "Il file vers le passage nouveau."]], 3, "Trophée signature · chef des braconniers") },
  "T-CT-11A": { title: "Ferreira dans l’épave", hunt: human("Lucas Ferreira", "Chasse à l’aube dans le brouillard ; aucun corps sur la plage.", [["danger", "Ferreira inonde une cale de l’épave."], ["guard", "Il se barricade sur la passerelle."], ["charge", "Il charge depuis la passerelle, arme au poing."]], 4, "Crâne de Ferreira") },
  "T-CT-11B": { title: "Le Solitaire des Dunes", hunt: beast("Le Solitaire des Dunes", "Chasse de nuit ; mise à mort en mêlée.", [["charge", "Le lion du désert dévale la dune."], ["guard", "Il attend, couché dans le creux du vent."], ["escape", "Il s’éloigne vers la plage aux ossements."]]) },
  "T-CT-11C": { title: "Le cargo sans équipage", hunt: human("Le chef des pilleurs", "Combat dans un navire sans équipage.", [["danger", "Une grue automatique balance sa charge."], ["guard", "Le chef se retranche dans un conteneur."], ["escape", "Il court vers le canot de sauvetage."]], 3, "Trophée signature · chef des pilleurs") },
  "T-CT-12A": { title: "Arkell sur le convoi", hunt: human("Simon Arkell", "Passagers désarmés épargnés ; duel du chef.", [["danger", "Arkell tire depuis le camion de tête."], ["guard", "Au sol, il s’abrite derrière les camions."], ["charge", "Il propose le duel et s’avance."]], 4, "Crâne d’Arkell") },
  "T-CT-12B": { title: "La tempête", hunt: human("Le chef de l’escorte", "Combat pendant la tempête : visibilité nulle pour tous.", [["guard", "Le chef garde le bivouac, dos au vent."], ["danger", "Une rafale de sable fouette la piste."], ["charge", "Il surgit de la tempête."]], 3, "Trophée signature · chef de l’escorte") },
  "T-CT-12C": { title: "Les camions sans chauffeur", hunt: human("Le chef d’escorte des drones", "Arrêter le convoi sans détruire la cargaison qui prouve le trafic.", [["danger", "Un drone d’escorte plonge sur le convoi."], ["guard", "Le chef se poste sur le camion de tête."], ["escape", "Le convoi accélère vers la frontière."]], 3, "Trophée signature · chef d’escorte") },
  "T-CT-13A": { title: "Le capitaine Ilić", hunt: human("Teodor Ilić", "À découvert de jour ; l’ours du Gobi est évité.", [["danger", "Ilić scrute avec ses jumelles thermiques."], ["escape", "Il appelle l’hélicoptère."], ["charge", "Il charge à cheval."]], 4, "Crâne d’Ilić") },
  "T-CT-13B": { title: "Les loups", hunt: beast("Le chef de meute", "La meute encercle ; sans camouflage.", [["charge", "Deux loups attaquent par les flancs."], ["guard", "Le chef de meute tourne hors d’atteinte."], ["escape", "La meute se disperse puis se reforme."]]) },
  "T-CT-13C": { title: "Les fermes solaires", hunt: human("Le chef de la sécurité de la centrale", "Nouveaux couverts, nouvelles caméras.", [["danger", "Une caméra balaie les panneaux."], ["guard", "Le chef reste au poste de contrôle."], ["escape", "Il file vers son véhicule."]], 3, "Trophée signature · chef de la sécurité") },
  "T-CT-14A": { title: "Volkan dans la cale", hunt: human("Dmitri Volkan", "Aucun ouvrier blessé ; tuer Volkan sans blesser l’otage.", [["danger", "Les étincelles des ateliers révèlent ton camouflage."], ["guard", "Volkan prend un ouvrier en otage."], ["charge", "Il lâche l’otage et charge dans la cale."]], 4, "Crâne de Volkan") },
  "T-CT-14B": { title: "La marée des coques", hunt: human("Le chef des gardes", "Pas un pas sur la plage : trop d’ouvriers.", [["guard", "Le chef tient la passerelle d’une coque."], ["danger", "Un garde tire depuis une coque voisine."], ["escape", "Il descend vers la plage pleine d’ouvriers."]], 3, "Trophée signature · chef des gardes") },
  "T-CT-14C": { title: "Les vaisseaux démontés", hunt: human("Le synthétique de W-Y", "Récupérer un composant avant W-Y.", [["guard", "Le synthétique protège le composant."], ["charge", "Il frappe sans douleur ni peur."], ["escape", "Il emporte le composant vers la navette."]], 3, "Composant de vaisseau") },
  "T-CT-15A": { title: "Weller dans les grottes", hunt: human("Jonas Weller", "Objets rendus intacts ; aucun tir dans les grottes peintes.", [["danger", "Weller a posé des explosifs dans les grottes."], ["guard", "Il menace de détruire une fresque."], ["charge", "Il charge dans la grotte haute."]], 4, "Crâne de Weller") },
  "T-CT-15C": { title: "Les grottes noyées", hunt: human("Le chef des plongeurs pilleurs", "Combat sous l’eau.", [["guard", "Le plongeur se cache derrière une concrétion."], ["danger", "Son harpon file dans l’eau froide."], ["escape", "Il remonte vers la sortie noyée."]], 3, "Trophée signature · chef des plongeurs") },
  "T-CT-16A": { title: "Valcárcel dans la galerie", hunt: human("Inés Valcárcel", "Traverser le salar sans être vu.", [["danger", "Ses pièges électroniques s’activent."], ["danger", "Elle fait exploser une galerie."], ["charge", "Elle sort de la galerie, arme au poing."]], 4, "Crâne de Valcárcel") },
  "T-CT-16B": { title: "Ombre-du-Salar", hunt: beast("Ombre-du-Salar", "Le puma chasse à l’aube sur le salar ; combistick.", [["charge", "Le puma jaillit du reflet du salar."], ["escape", "Il file vers les roches."], ["guard", "Il se tapit dans une crevasse de sel."]]) },
  "T-CT-16C": { title: "Le lithium", hunt: human("Le synthétique de sécurité W-Y", "Aucun synthétique n’envoie d’image : détruire la tête.", [["danger", "Ses yeux enregistrent : coupe la transmission."], ["guard", "Il protège l’antenne du site."], ["charge", "Il frappe sans relâche."]], 3, "Tête du synthétique") },
  "T-CT-17A": { title: "Strand", hunt: human("Abel Strand", "Vaincre Strand sans camouflage.", [["danger", "Strand a posé des pièges sur tes traces."], ["guard", "Il lit tes traces et t’attend au lodge."], ["charge", "Il propose le duel et lève son fusil."]], 4, "Crâne de Strand", { defenselessAtDecision: true, spareLabel: "Épargner Strand et lui offrir le gage", yield: "Strand pose son fusil et s’en écarte, les mains ouvertes. Tu peux lui laisser le gage ; le frapper maintenant serait tuer un adversaire sans défense.", spare: "Tu retires ta lame et poses le gage. Strand le prend sans reprendre son fusil. Il repart vivant ; tu ne sais pas encore qui apprendra ce retour.", defeat: "Strand te met en joue au bord de la vallée. Repli sans prise." }) },
  "T-CT-17B": { title: "Grand-Dos", hunt: beast("Grand-Dos", "Grizzly dans la rivière ; lame seulement.", [["charge", "Grand-Dos remonte le courant vers toi."], ["guard", "Il se dresse dans l’eau vive."], ["danger", "Le courant t’emporte vers les rochers."]], 5) },
  "T-CT-17C": { title: "L’élève de Strand", hunt: human("L’élève de Strand", "Duel accepté.", [["danger", "L’élève tire du fusil de son maître."], ["guard", "Il s’abrite derrière une souche."], ["charge", "Il s’avance pour le duel."]], 3, "Trophée signature · élève de Strand", { spareLabel: "Épargner l’élève et lui offrir le gage", yield: "L’élève recule contre la souche, son fusil encore en garde. Tu peux rompre le contact et lui laisser le gage, ou soutenir la dernière passe.", spare: "Tu recules et poses le gage. L’élève abaisse alors son fusil, te laisse te retirer et reprend le gage de son maître.", defeat: "L’élève te repousse. Repli sans prise." }) },
  "T-CT-18A": { title: "Orlov et le dégel", hunt: human("Pavel Orlov", "Chasse d’hiver complète : surveille ta chaleur.", [["guard", "Orlov se protège dans sa combinaison chauffée."], ["danger", "Son lance-flammes de dégel balaie la mine."], ["charge", "Il charge dans la neige."]], 4, "Crâne d’Orlov") },
  "T-CT-18B": { title: "Dent-de-Fer", hunt: beast("Dent-de-Fer", "Glouton petit, rapide et féroce ; sans arme à distance.", [["charge", "Le glouton se jette sur ta jambe."], ["escape", "Il emporte un piège et file."], ["guard", "Il se terre sous une souche."]], 3) },
  "T-CT-18C": { title: "Les cratères", hunt: human("Le chef des orpailleurs", "Permafrost fondu : attention aux pièges.", [["danger", "Un piège des orpailleurs claque dans la boue."], ["guard", "Le chef se retranche au bord d’un cratère."], ["escape", "Il s’enfuit à travers les boues."]], 3, "Trophée signature · chef des orpailleurs") },
};

/** T-CT-01A : la reconnaissance V171 de l'Okavango a sa propre scène ; la chasse de Lisle reçoit sa carte. */
const p = (x: number, lane: 0 | 1 | 2) => ({ x, lane });
const LISLE_RECON: EarthFieldContract = {
  id: "T-CT-01A", title: "L’ivoire rouge", region: "Okavango", rank: "blooded", briefing: "",
  lanes: ["Baobabs", "Chenaux aux hippopotames", "Piste des 4×4"], tiles: ["++..+..+.++", ".+.+..++..+", "#..+.+..+.."],
  start: p(0, 0), exits: [p(0, 0)],
  goals: [
    { id: "tracks", label: "Douilles et traces de 4×4", at: p(3, 1), action: "", report: "" },
    { id: "depot", label: "Abri de sacs de défenses", at: p(8, 2), action: "", report: "" },
  ],
  hazards: [{ label: "Un hippopotame remonte le chenal", cells: [p(5, 1), p(6, 1)], period: 5, active: [0, 1], alert: 1, cover: true }],
};

/** Chasses générées depuis la carte de la reconnaissance de chaque fiche. */
export const EARTH_FICHE_HUNT_CONTRACTS_V208: readonly EarthFieldContract[] = [LISLE_RECON, ...BLOODED_FIELD_CONTRACTS, ...ADJUTANT_FIELD_CONTRACTS, ...ELITE_FIELD_CONTRACTS]
  .filter(recon => EARTH_FICHE_HUNTS_V208[recon.id] && recon.goals.length > 0)
  .map(recon => {
    const spec = EARTH_FICHE_HUNTS_V208[recon.id];
    const first = recon.goals[0], last = recon.goals[recon.goals.length - 1];
    return {
      id: recon.id + "-chasse", title: spec.title, region: recon.region, rank: recon.rank, prerequisite: recon.id,
      ...(recon.era ? { era: recon.era } : {}),
      briefing: "Reprends la trace relevée lors de la reconnaissance, puis engage " + spec.hunt.target + ". " + spec.hunt.rule,
      lanes: recon.lanes, tiles: recon.tiles, start: recon.start, exits: recon.exits,
      goals: [
        { id: "trail", label: first.label, at: first.at, mode: "movement" as const, action: "Reprendre la trace relevée", report: "La trace est fraîche : " + spec.hunt.target + " n’est pas loin." },
        { id: "engage", label: last.label, at: last.at, mode: "normal" as const, action: "Engager " + spec.hunt.target, report: spec.hunt.target + " fait face au chasseur." },
      ],
      hazards: recon.hazards?.map(hazard => ({ ...hazard, until: undefined })),
      hunt: { sourceId: recon.id, ...spec.hunt },
    } satisfies EarthFieldContract;
  });
