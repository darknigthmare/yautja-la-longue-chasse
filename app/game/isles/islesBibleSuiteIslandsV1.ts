/**
 * The Isles · Bible suite · playable missions of the remaining islands: Solana, Highland Isle, the five islets (Îlot du
 * Navigateur, Les Brisants, Rocher aux Mouettes, Les Cendres, Petite Ember) and Nihon, given by the named people of the
 * Bible (I-PNJ-07 Mokoena, I-PNJ-10 Barnes, I-PNJ-11 Petrov, I-PNJ-12 Haddad, I-PNJ-13 Old Tom, I-PNJ-14 Reyes,
 * I-PNJ-17 Sœur-de-Pierre). Sources: docs/campagne/ISLES_ARCHIPEL_ZONES_20261128.md (sections 10, 14, 18),
 * ISLES_HUMAINS_20261128.md (7.2, 7.5, 7.16, 7.17), ISLES_PRODUCTION_COMPLETE_20261121.md (section 6),
 * app/game/data/islesBibleWorldNihonV1.json (zones 15.x); user decisions of 13 December 2026, section G.
 *
 * Nihon opens last (after the siege of Ironhook and every other island), keeps its lair in the powder store of Kurojō,
 * carries a bounty (Le Passeur des Marées) and the legendary « Lune-Fendue », which appears only at night once the cordon
 * stage (NIH-02) is done.
 *
 * Human givers are never met face to face by the hunter: they are heard (police or garrison radio), read (notes, logbook)
 * or watched; only Sœur-de-Pierre speaks to the hunter at the altar. Children (lycéen, enfant) are never targets.
 *
 * Pure and deterministic; all values of play live in `ISLES_SUITE_ISLANDS_RULES_V1` and are passed in.
 */

/** How the hunter receives a mission. */
export type IslesSuiteGiverWayV1 = "radio" | "note" | "observation" | "autel";

/** A named giver of the Bible. */
export interface IslesSuiteGiverV1 { id: string; name: string; way: IslesSuiteGiverWayV1 }

/** One objective. Sequential kinds (reach, kill, hold, interact) are played in order; constraints (unseen, spare, noCivilHurt) hold for the whole mission. */
export interface IslesSuiteObjectiveV1 {
  id: string;
  kind: "reach" | "kill" | "hold" | "interact" | "unseen" | "spare" | "noCivilHurt";
  text: string;
  zone?: string; place?: string;
  /** kill: people types or species that count; armed only when `armedOnly`. */
  targets?: string[]; armedOnly?: boolean; count?: number;
  /** hold: seconds of G held. */
  seconds?: number;
  /** spare: types that must not be hurt. */
  spare?: string[];
  /** reach: only at night. */
  night?: boolean;
}

/** What a mission gives. Fields follow IslesBibleEffectsV1 and the reward decisions (section A). */
export interface IslesSuiteRewardV1 {
  honor: number; reputation?: number; components?: number; boneHide?: number;
  codex?: string; lair?: string; revealMap?: string; trial?: string; fragment?: number;
  trophy?: {kind: string; label: string; honor: number};
  flags?: string[];
}

/** A playable mission. */
export interface IslesSuiteMissionV1 {
  id: string; island: string; title: string; giver: IslesSuiteGiverV1;
  /** Main zone of the mission (islesArchipelagoV1.json or islesBibleWorldNihonV1.json). */
  zone: string;
  requires: {missions?: string[]; flags?: string[]; reputation?: number; night?: boolean};
  brief: string;
  objectives: IslesSuiteObjectiveV1[];
  /** Lines said at `start`, after an objective (`after:<objective id>`), on `done` or on `failed`. */
  lines: {speaker: string; on: string; text: string}[];
  reward: IslesSuiteRewardV1;
}

/** A legendary of the suite. */
export interface IslesSuiteLegendaryV1 {
  id: string; label: string; species: string; island: string; zone: string; place: string;
  nightOnly: boolean; afterMission: string; health: number; text: string;
  trophy: {kind: string; label: string; honor: number};
}

/** A bounty of the suite. */
export interface IslesSuiteBountyV1 { id: string; label: string; island: string; zone: string; place: string; type: string; nightOnly: boolean; afterMission: string; honor: number; text: string }

/** Everything this module reads. */
export interface IslesSuiteIslandsRulesV1 {
  /** Types never targetable, hurt or used as hosts, whatever happens. */
  neverTargets: string[];
  /** Islands in the order they open, Nihon last. */
  order: string[];
  nihon: {island: string; requiresFlags: string[]; requiresIslands: string[]; text: string};
  missions: IslesSuiteMissionV1[];
  legendaries: IslesSuiteLegendaryV1[];
  bounties: IslesSuiteBountyV1[];
  /**
   * The islets: mission key of the suite → archipelago island id (islesArchipelagoV1.json `islets`) and Bible zone id
   * (islesBibleWorldV1.json, role `islet`). Optional: rules without it compare ids as they are.
   */
  islets?: Readonly<Record<string, IslesSuiteIsletV1>>;
  /** Place ids of the suite written before the Bible places existed → the Bible place id. */
  placeAliases?: Readonly<Record<string, string>>;
}

/** Where an islet of the suite lives in the world data. */
export interface IslesSuiteIsletV1 { island: string; zone: string }

const SDP: IslesSuiteGiverV1 = {id: "I-PNJ-17", name: "Sœur-de-Pierre", way: "autel"};
const BARNES: IslesSuiteGiverV1 = {id: "I-PNJ-10", name: "Commissaire Barnes", way: "radio"};
const REYES: IslesSuiteGiverV1 = {id: "I-PNJ-14", name: "Directrice Amalia Reyes", way: "radio"};
const PETROV: IslesSuiteGiverV1 = {id: "I-PNJ-11", name: "Major Iwan Petrov", way: "radio"};
const HADDAD: IslesSuiteGiverV1 = {id: "I-PNJ-12", name: "Dr Yusuf Haddad", way: "radio"};
const OLD_TOM: IslesSuiteGiverV1 = {id: "I-PNJ-13", name: "Old Tom", way: "note"};
const MOKOENA: IslesSuiteGiverV1 = {id: "I-PNJ-07", name: "Dre Naledi Mokoena", way: "note"};

/** The suite's content, written from the Bible. */
export const ISLES_SUITE_ISLANDS_RULES_V1: IslesSuiteIslandsRulesV1 = {
  neverTargets: ["lyceen", "enfant"],
  order: ["solana", "highland", "navigateur", "brisants", "mouettes", "cendres", "petite-ember", "nihon"],
  nihon: {island: "nihon", requiresFlags: ["siege-ironhook-done"], requiresIslands: ["solana", "highland", "navigateur", "brisants", "mouettes", "cendres", "petite-ember"],
    text: "Le ferry de Calder pour Nihon reprend la mer : la dernière île de l’archipel s’ouvre."},
  missions: [
    // ---------------- Solana ----------------
    {id: "SU-SOL-01", island: "solana", title: "Les pilleurs de la citerne", giver: MOKOENA, zone: "11.4", requires: {night: true},
      brief: "Dans les ruines antiques, des pilleurs armés descendent de nuit dans la citerne. La Dre Mokoena a laissé ses notes sur le chantier de fouille.",
      objectives: [
        {id: "notes", kind: "interact", zone: "11.4", count: 1, text: "Lire les notes de fouille sur la table de l’archéologue (G)."},
        {id: "pilleurs", kind: "kill", zone: "11.4", targets: ["pilleur", "contrebandier"], armedOnly: true, count: 3, text: "Prendre les 3 pilleurs armés dans le théâtre."},
        {id: "citerne", kind: "reach", zone: "11.4", place: "solana-citerne", text: "Descendre dans la citerne."},
        {id: "civils", kind: "noCivilHurt", text: "Aucun touriste ni archéologue blessé."}
      ],
      lines: [
        {speaker: "Notes de la Dre Mokoena", on: "start", text: "« Troisième nuit : la grille de la citerne a été sciée. Des lampes, des voix, des armes. Je ne reviendrai pas seule. »"},
        {speaker: "Notes de la Dre Mokoena", on: "after:notes", text: "« Sous le temple, une salle voûtée. Les gravures y ressemblent à celles de l’autel de Verdant. »"},
        {speaker: "Sœur-de-Pierre", on: "done", text: "Une pierre fraîche sous une pierre ancienne. Le repaire de Solana est à vous."}
      ],
      reward: {honor: 900, components: 2, lair: "solana-citerne", codex: "La citerne de Solana"}},
    {id: "SU-SOL-02", island: "solana", title: "La livraison des calanques", giver: BARNES, zone: "11.5", requires: {night: true, missions: ["SU-SOL-01"]},
      brief: "Sur la radio de police, Barnes demande à Solana de surveiller une livraison d’armes pour Calder. La famille de la villa la reçoit dans les calanques.",
      objectives: [
        {id: "falaise", kind: "reach", zone: "11.5", night: true, text: "Gagner les falaises au-dessus des calanques, de nuit."},
        {id: "contrebandiers", kind: "kill", zone: "11.5", targets: ["contrebandier"], armedOnly: true, count: 3, text: "Surprendre les 3 contrebandiers du canot."},
        {id: "caisses", kind: "hold", zone: "11.5", seconds: 4, text: "Couler les caisses d’armes (maintenir G)."},
        {id: "discret", kind: "unseen", text: "Ne pas être vu depuis le port."}
      ],
      lines: [
        {speaker: "Commissaire Barnes (radio)", on: "start", text: "Solana, ici Calder. Un canot sans feux doit toucher les calanques cette nuit. Je veux savoir qui le reçoit, pas une fusillade."},
        {speaker: "Commissaire Barnes (radio)", on: "after:contrebandiers", text: "Solana ? Vos hommes sont sur place ? … Personne n’a tiré de notre côté ?"},
        {speaker: "Commissaire Barnes (radio)", on: "done", text: "Les caisses sont au fond. Classez ça en accident de mer. Je ne veux pas en entendre parler."}
      ],
      reward: {honor: 1200, reputation: 1, components: 3, codex: "La famille de Solana"}},
    // ---------------- Highland Isle ----------------
    {id: "SU-HIG-01", island: "highland", title: "Les faux feux", giver: OLD_TOM, zone: "7.2", requires: {night: true},
      brief: "Dans le registre du phare, le gardien note des lanternes sur les falaises les nuits sans lune : des contrebandiers guident leurs bateaux à la place du phare.",
      objectives: [
        {id: "registre", kind: "interact", zone: "7.4", count: 1, text: "Lire le registre du gardien sans le réveiller (G)."},
        {id: "lanternes", kind: "hold", zone: "7.2", seconds: 3, text: "Éteindre les fausses lanternes de la falaise (maintenir G)."},
        {id: "contrebandiers", kind: "kill", zone: "7.2", targets: ["contrebandier"], armedOnly: true, count: 2, text: "Prendre les 2 contrebandiers au bord du vide."},
        {id: "gardien", kind: "spare", spare: ["pecheur", "gardien"], text: "Le gardien du phare n’est pas une proie."}
      ],
      lines: [
        {speaker: "Registre d’Old Tom", on: "start", text: "« Encore deux feux sur la falaise nord. Un bateau a failli prendre les rochers. Personne ne me croit au port. »"},
        {speaker: "Registre d’Old Tom", on: "after:registre", text: "« J’ai vu quelque chose bouger sur la corniche. Pas un homme. Je l’écris quand même. »"},
        {speaker: "Registre d’Old Tom", on: "done", text: "« Plus de faux feux cette nuit. Le phare est seul à briller, comme il se doit. »"}
      ],
      reward: {honor: 800, revealMap: "highland", codex: "Le phare de Highland"}},
    {id: "SU-HIG-02", island: "highland", title: "L’échange du cimetière", giver: SDP, zone: "7.3", requires: {night: true, missions: ["SU-HIG-01"]},
      brief: "Sous l’if du cimetière, les contrebandiers de la falaise échangent des caisses la nuit, au-dessus de la crypte où le clan veut son repaire.",
      objectives: [
        {id: "if", kind: "reach", zone: "7.3", night: true, text: "Gagner l’if du cimetière sans passer par la lande éclairée."},
        {id: "echange", kind: "kill", zone: "7.3", targets: ["contrebandier"], armedOnly: true, count: 3, text: "Prendre les 3 hommes de l’échange."},
        {id: "crypte", kind: "reach", zone: "7.3", place: "highland-crypte", text: "Entrer dans la crypte."},
        {id: "berger", kind: "spare", spare: ["berger"], text: "Le berger n’est une proie que s’il épaule."}
      ],
      lines: [
        {speaker: "Sœur-de-Pierre", on: "start", text: "Sous l’église des Oomans, une crypte sèche. Des voleurs piétinent au-dessus. Faites taire le cimetière."},
        {speaker: "Sœur-de-Pierre", on: "done", text: "La crypte est à vous. Les morts des Oomans y dorment ; ne les dérangez pas."}
      ],
      reward: {honor: 1000, components: 2, lair: "highland-crypte", fragment: 1, codex: "La crypte de Highland"}},
    {id: "SU-HIG-03", island: "highland", title: "Le grand cerf de la lande", giver: SDP, zone: "7.1", requires: {missions: ["SU-HIG-02"]},
      brief: "Le grand cerf de la lande ne se laisse approcher que dans les hautes herbes, contre le vent.",
      objectives: [
        {id: "cerf", kind: "kill", zone: "7.1", targets: ["cerf"], count: 1, text: "Abattre le grand cerf à la lame."},
        {id: "chien", kind: "unseen", text: "Ne pas alerter le chien de la bergerie."}
      ],
      lines: [
        {speaker: "Sœur-de-Pierre", on: "start", text: "Le cerf de la lande a vu passer des bergers toute sa vie. Il ne vous a jamais vu. Approchez contre le vent."},
        {speaker: "Sœur-de-Pierre", on: "done", text: "Une belle bête, prise de près. Rapportez les bois à l’autel."}
      ],
      reward: {honor: 700, boneHide: 3, trial: "highland-lande", codex: "Le grand cerf"}},
    // ---------------- Islets ----------------
    {id: "SU-NAV-01", island: "navigateur", title: "L’ombre sur la statue", giver: BARNES, zone: "navigateur", requires: {night: true},
      brief: "Barnes envoie une patrouille : des touristes ont vu « une silhouette » au sommet de la statue du Navigateur. C’est le meilleur point de vue sur la baie.",
      objectives: [
        {id: "statue", kind: "reach", zone: "navigateur", place: "NV.1-statue", night: true, text: "Monter au sommet de la statue, de nuit."},
        {id: "guet", kind: "hold", zone: "navigateur", seconds: 6, text: "Observer la baie de Calder (maintenir G)."},
        {id: "patrouille", kind: "unseen", text: "Ne pas être vu par la patrouille."},
        {id: "civils", kind: "noCivilHurt", text: "Aucun touriste blessé."}
      ],
      lines: [
        {speaker: "Commissaire Barnes (radio)", on: "start", text: "Une patrouille à l’îlot du Navigateur. Des touristes jurent avoir vu quelqu’un sur la tête de la statue. Vérifiez, et rentrez."},
        {speaker: "Commissaire Barnes (radio)", on: "done", text: "Rien sur la statue ? Bien. Notez « reflet de lune » et oubliez-le."}
      ],
      reward: {honor: 400, revealMap: "calder", codex: "La statue du Navigateur"}},
    {id: "SU-BRI-01", island: "brisants", title: "Les évadés de la balise", giver: REYES, zone: "brisants", requires: {},
      brief: "Deux détenus de Blackrock se cachent sur Les Brisants, sous la balise. La directrice Reyes ne parle que d’un armé ; l’autre ne l’est pas.",
      objectives: [
        {id: "nage", kind: "reach", zone: "brisants", text: "Rejoindre Les Brisants à la nage."},
        {id: "arme", kind: "kill", zone: "brisants", targets: ["mutin"], armedOnly: true, count: 1, text: "Prendre l’évadé armé."},
        {id: "desarme", kind: "spare", spare: ["detenu"], text: "L’évadé désarmé n’est pas une proie : le laisser aux gardiens."}
      ],
      lines: [
        {speaker: "Directrice Reyes (radio)", on: "start", text: "Deux évadés, cellule C-12. Lenk leur a donné un pistolet. Je les veux vivants : c’est une prison, pas un stand de tir."},
        {speaker: "Directrice Reyes (radio)", on: "after:arme", text: "Le second s’est rendu à la balise… Il parle d’une chose qu’il n’a pas vue. Ramenez-le."},
        {speaker: "Directrice Reyes (radio)", on: "done", text: "Un évadé mort, armé ; l’autre en cellule, sans une égratignure. Je ne sais pas qui a fait ça. Je ne veux pas le savoir."},
        {speaker: "Directrice Reyes (radio)", on: "failed", text: "Un prisonnier désarmé, tué. Je veux un rapport sur mon bureau à l’aube."}
      ],
      reward: {honor: 600, reputation: 1, components: 1, codex: "Les évadés de Blackrock"}},
    {id: "SU-MOU-01", island: "mouettes", title: "Le rendez-vous des Mouettes", giver: PETROV, zone: "mouettes", requires: {night: true},
      brief: "Sur la radio de la garnison, Petrov cherche un sergent qui vend des fusils aux contrebandiers à la cabane du Rocher aux Mouettes.",
      objectives: [
        {id: "canot", kind: "reach", zone: "mouettes", night: true, text: "Gagner le Rocher avant le canot."},
        {id: "vente", kind: "kill", zone: "mouettes", targets: ["contrebandier", "militaire"], armedOnly: true, count: 3, text: "Prendre le sergent et les 2 contrebandiers."},
        {id: "carnet", kind: "interact", zone: "mouettes", count: 1, text: "Prendre le carnet du sergent : la ronde de la digue d’Ironhook (G)."}
      ],
      lines: [
        {speaker: "Major Petrov (radio)", on: "start", text: "Sergent Malek, vous n’êtes pas à votre poste. Si vous êtes au Rocher, je le saurai avant l’aube."},
        {speaker: "Major Petrov (radio)", on: "done", text: "Le sergent ne répond plus. Changez la ronde de la digue… Non. Laissez. Personne n’entre à Ironhook."}
      ],
      reward: {honor: 700, components: 2, flags: ["intel-mouettes"], codex: "Le sergent du Rocher"}},
    {id: "SU-CEN-01", island: "cendres", title: "Les prélèvements des Cendres", giver: HADDAD, zone: "cendres", requires: {},
      brief: "Le Dr Haddad dirige par radio une équipe d’ARGOS qui prélève les scories des Cendres, là où un chasseur est tombé il y a longtemps.",
      objectives: [
        {id: "agents", kind: "kill", zone: "cendres", targets: ["argos"], armedOnly: true, count: 3, text: "Prendre les 3 agents d’ARGOS armés."},
        {id: "prelevements", kind: "hold", zone: "cendres", seconds: 4, text: "Détruire les prélèvements (maintenir G)."},
        {id: "chercheurs", kind: "spare", spare: ["chercheur", "scientifique"], text: "Les chercheurs ne sont pas armés."},
        {id: "code", kind: "interact", zone: "cendres", count: 1, text: "Prendre la tablette de l’équipe : le code de l’escalier du labo (G)."}
      ],
      lines: [
        {speaker: "Dr Haddad (radio)", on: "start", text: "Équipe Cendres, je veux les échantillons à la troisième fumerolle. C’est là que nous avons trouvé le masque, en 1997."},
        {speaker: "Dr Haddad (radio)", on: "after:agents", text: "Équipe Cendres ? … Laissez le matériel. Rentrez. Rentrez tout de suite."},
        {speaker: "Dr Haddad (radio)", on: "done", text: "Ils ont tout repris. Évidemment. C’était à eux."}
      ],
      reward: {honor: 900, components: 3, flags: ["intel-cendres"], codex: "Les Cendres"}},
    {id: "SU-PEM-01", island: "petite-ember", title: "Le cône éteint", giver: SDP, zone: "petite-ember", requires: {},
      brief: "Le cratère de Petite Ember est envahi de végétation. Sœur-de-Pierre y a chassé jeune ; elle veut qu’on y rouvre un repaire.",
      objectives: [
        {id: "cratere", kind: "reach", zone: "petite-ember", text: "Gagner le bord du cratère."},
        {id: "proies", kind: "kill", zone: "petite-ember", targets: ["sanglier", "loup", "chevre"], count: 2, text: "Prendre 2 bêtes du cratère à la lame."},
        {id: "repaire", kind: "hold", zone: "petite-ember", seconds: 5, text: "Dégager l’entrée du vieux repaire (maintenir G)."}
      ],
      lines: [
        {speaker: "Sœur-de-Pierre", on: "start", text: "J’ai dormi dans ce cratère quand l’archipel n’avait pas de nom pour moi. Rouvrez-le."},
        {speaker: "Sœur-de-Pierre", on: "done", text: "Le feu de la montagne est loin, mais la pierre est chaude. C’est un bon repaire."}
      ],
      reward: {honor: 600, boneHide: 2, lair: "petite-ember-cratere", revealMap: "ember", codex: "Petite Ember"}},
    // ---------------- Nihon ----------------
    {id: "SU-NIH-01", island: "nihon", title: "La traversée", giver: SDP, zone: "15.1", requires: {night: true},
      brief: "Le ferry de Calder touche Minato. Débarquer de nuit sans alerter le village de pêcheurs.",
      objectives: [
        {id: "quai", kind: "reach", zone: "15.1", place: "15.1-quai", night: true, text: "Débarquer au quai du ferry, de nuit."},
        {id: "donjon", kind: "reach", zone: "15.5", place: "15.5-donjon", text: "Monter au donjon de Kurojō pour voir l’île."},
        {id: "village", kind: "unseen", text: "Ne pas être vu à Minato."},
        {id: "civils", kind: "noCivilHurt", text: "Aucun pêcheur ni villageois blessé."}
      ],
      lines: [
        {speaker: "Sœur-de-Pierre", on: "start", text: "La dernière île. Les Oomans y gardent des sanctuaires ; on ne chasse pas sous leurs portiques."},
        {speaker: "Sœur-de-Pierre", on: "done", text: "Vous avez vu l’île. Maintenant, voyez ce qui la surveille."}
      ],
      reward: {honor: 500, revealMap: "nihon", codex: "Nihon"}},
    {id: "SU-NIH-02", island: "nihon", title: "Le dernier cordon", giver: HADDAD, zone: "15.7", requires: {missions: ["SU-NIH-01"]},
      brief: "Par la radio d’ARGOS, Haddad parle d’un dernier relais du cordon au phare du sud de Nihon. Tant qu’il émet, l’île est surveillée.",
      objectives: [
        {id: "gardes", kind: "kill", zone: "15.7", targets: ["argos", "militaire"], armedOnly: true, count: 2, text: "Prendre les 2 gardes du relais."},
        {id: "relais", kind: "hold", zone: "15.7", place: "15.7-phare", seconds: 6, text: "Couper le relais du cordon au pied du phare (maintenir G)."},
        {id: "gardien", kind: "spare", spare: ["gardien", "pecheur"], text: "Le gardien du phare n’est pas une proie."}
      ],
      lines: [
        {speaker: "Dr Haddad (radio)", on: "start", text: "Le relais de Nihon est le dernier. Après Ironhook, c’est tout ce qui reste du cordon. Ne le coupez pas… je veux dire : gardez-le."},
        {speaker: "Dr Haddad (radio)", on: "done", text: "Le relais de Nihon est muet. Le cordon n’existe plus. Je crois que je suis soulagé."},
        {speaker: "Sœur-de-Pierre", on: "done", text: "Plus d’yeux sur l’île. La nuit, quelque chose descend du Kasumi. Allez voir."}
      ],
      reward: {honor: 1200, components: 3, flags: ["nihon-cordon-down"], codex: "Le dernier cordon"}},
    {id: "SU-NIH-03", island: "nihon", title: "La marée de Kurojō", giver: SDP, zone: "15.5", requires: {night: true, missions: ["SU-NIH-02"]},
      brief: "La confrérie des Marées charge ses caisses à Minato et les cache à Kurojō avec les pilleurs de sanctuaires.",
      objectives: [
        {id: "caisses", kind: "reach", zone: "15.2", place: "15.2-greniers", night: true, text: "Remonter la piste des caisses par les rizières."},
        {id: "pilleurs", kind: "kill", zone: "15.5", targets: ["braconnier", "pilleur", "contrebandier"], armedOnly: true, count: 3, text: "Prendre les 3 pilleurs armés dans l’enceinte."},
        {id: "poudriere", kind: "reach", zone: "15.5", place: "15.5-poudriere", text: "Entrer dans la poudrière."},
        {id: "interdits", kind: "spare", spare: ["pretre", "archeologue"], text: "Les prêtres et l’archéologue sont interdits."}
      ],
      lines: [
        {speaker: "Sœur-de-Pierre", on: "start", text: "Ces pilleurs volent même aux sanctuaires de leurs morts. Prenez-les dans le château."},
        {speaker: "Sœur-de-Pierre", on: "done", text: "La poudrière de Kurojō est votre repaire. La dernière pierre de l’archipel."}
      ],
      reward: {honor: 1500, components: 3, lair: "nihon-poudriere", codex: "Kurojō"}}
  ],
  legendaries: [
    {id: "lune-fendue", label: "Lune-Fendue", species: "ours-a-collier", island: "nihon", zone: "15.4", place: "15.4-cedres",
      nightOnly: true, afterMission: "SU-NIH-02", health: 900,
      text: "Un ours à collier immense, le croissant blanc de son poitrail fendu par une vieille cicatrice. Il ne descend du Kasumi que la nuit.",
      trophy: {kind: "lune-fendue", label: "Le crâne de Lune-Fendue", honor: 3000}}
  ],
  bounties: [
    {id: "passeur-des-marees", label: "Le Passeur des Marées", island: "nihon", zone: "15.1", place: "15.1-entrepot", type: "contrebandier", nightOnly: true, afterMission: "SU-NIH-01", honor: 320,
      text: "Le chef de la confrérie des Marées ne quitte l’entrepôt que pour la marée de nuit, deux gardes à ses côtés."}
  ],
  islets: {
    navigateur: {island: "navigator", zone: "NV.1"},
    brisants: {island: "breakwater", zone: "BR.1"},
    mouettes: {island: "gull-rock", zone: "GR.1"},
    cendres: {island: "cinder-rocks", zone: "CE.1"},
    "petite-ember": {island: "little-ember", zone: "PE.1"},
  },
  placeAliases: {"navigateur-statue": "NV.1-statue"}
};

/** Whether a person may be targeted at all: children never; the rest is decided by the world's own rules. */
export function islesSuiteTargetableV1(rules: IslesSuiteIslandsRulesV1, personType: string): boolean {
  return !rules.neverTargets.includes(personType);
}

/** The archipelago island id of an island of the suite (an islet key gives its islesArchipelagoV1 id; others are unchanged). */
export function islesSuiteIslandIdV1(rules: IslesSuiteIslandsRulesV1, island: string): string {
  return rules.islets?.[island]?.island ?? island;
}

/** The suite key of an archipelago island id (`navigator` → `navigateur`); other ids are unchanged. */
export function islesSuiteIslandKeyV1(rules: IslesSuiteIslandsRulesV1, island: string): string {
  for (const [key, islet] of Object.entries(rules.islets ?? {})) if (islet.island === island) return key;
  return island;
}

/**
 * The zone id the world knows for a zone of the suite: an islet key gives its Bible zone (`navigateur` → `NV.1`), so that
 * `zoneAt` can resolve it; any other zone is unchanged.
 */
export function islesSuiteZoneIdV1(rules: IslesSuiteIslandsRulesV1, zone: string): string {
  return rules.islets?.[zone]?.zone ?? zone;
}

/** Every id that names the same islet as `id` (suite key, archipelago island, Bible zone), or just `id`. */
function aliasesOf(rules: IslesSuiteIslandsRulesV1, id: string): string[] {
  for (const [key, islet] of Object.entries(rules.islets ?? {})) if (key === id || islet.island === id || islet.zone === id) return [key, islet.island, islet.zone];
  return [id];
}
const sameZone = (rules: IslesSuiteIslandsRulesV1, a: string, b: string) => a === b || aliasesOf(rules, a).includes(b);
const samePlace = (rules: IslesSuiteIslandsRulesV1, a: string, b: string | undefined) =>
  b !== undefined && (a === b || (rules.placeAliases?.[a] ?? a) === (rules.placeAliases?.[b] ?? b));
const islandOpen = (rules: IslesSuiteIslandsRulesV1, open: readonly string[], island: string) => aliasesOf(rules, island).some(id => open.includes(id));

/** Whether Nihon is open: the siege won and every other island of the suite opened (suite keys or archipelago ids). */
export function islesSuiteNihonOpenV1(rules: IslesSuiteIslandsRulesV1, ctx: {flags: readonly string[]; openIslands: readonly string[]}): boolean {
  return rules.nihon.requiresFlags.every(f => ctx.flags.includes(f)) && rules.nihon.requiresIslands.every(i => islandOpen(rules, ctx.openIslands, i));
}

/** The missions of one island, in the order they are written (the suite key or the archipelago id of an islet). */
export function islesSuiteMissionsForIslandV1(rules: IslesSuiteIslandsRulesV1, island: string): IslesSuiteMissionV1[] {
  return rules.missions.filter(m => sameZone(rules, m.island, island));
}

/** Whether a mission may start now. */
export function islesSuiteMissionAvailableV1(rules: IslesSuiteIslandsRulesV1, mission: IslesSuiteMissionV1, ctx: {done: Readonly<Record<string, unknown>>;
  flags: readonly string[]; night: boolean; reputation: number; openIslands: readonly string[]}): boolean {
  if (ctx.done[mission.id]) return false;
  if (mission.island === rules.nihon.island && !islesSuiteNihonOpenV1(rules, ctx)) return false;
  if (mission.island !== rules.nihon.island && !islandOpen(rules, ctx.openIslands, mission.island)) return false;
  const r = mission.requires;
  if (r.night && !ctx.night) return false;
  if ((r.reputation ?? 0) > ctx.reputation) return false;
  if (r.missions?.some(id => !ctx.done[id])) return false;
  if (r.flags?.some(f => !ctx.flags.includes(f))) return false;
  return true;
}

/** Progress of a mission under way. */
export interface IslesSuiteMissionProgressV1 {
  id: string; status: "active" | "done" | "failed";
  /** Index of the current sequential objective. */
  step: number;
  /** Count (kills, interactions) or seconds (hold) on the current objective. */
  value: number;
  failedBy: string | null;
  said: string[];
}

/** What the world tells a mission. */
export type IslesSuiteMissionEventV1 =
  | {type: "reach"; zone: string; place?: string; night: boolean}
  | {type: "kill"; personType: string; armed: boolean; zone: string}
  | {type: "hold"; seconds: number; zone: string}
  | {type: "interact"; zone: string}
  | {type: "spotted"}
  | {type: "hurt"; personType: string}
  | {type: "civilHurt"};

const sequential = (o: IslesSuiteObjectiveV1) => o.kind === "reach" || o.kind === "kill" || o.kind === "hold" || o.kind === "interact";

/** The sequential objectives of a mission, in order. */
export function islesSuiteMissionStepsV1(mission: IslesSuiteMissionV1): IslesSuiteObjectiveV1[] {
  return mission.objectives.filter(sequential);
}

/** Starts a mission; returns the progress and the start lines. */
export function islesSuiteMissionStartV1(mission: IslesSuiteMissionV1): {progress: IslesSuiteMissionProgressV1; lines: {speaker: string; text: string}[]} {
  const lines = mission.lines.filter(l => l.on === "start").map(l => ({speaker: l.speaker, text: l.text}));
  return {progress: {id: mission.id, status: "active", step: 0, value: 0, failedBy: null, said: ["start"]}, lines};
}

/**
 * Applies events to a mission. Returns the new progress, the lines to show and, on the frame it ends well, the reward.
 * A spared type hurt, a civilian hurt (`noCivilHurt`) or being spotted (`unseen`) fails it; a child hurt always fails it.
 */
export function islesSuiteMissionEventV1(rules: IslesSuiteIslandsRulesV1, mission: IslesSuiteMissionV1, progress0: IslesSuiteMissionProgressV1,
  events: readonly IslesSuiteMissionEventV1[]): {progress: IslesSuiteMissionProgressV1; lines: {speaker: string; text: string}[]; reward: IslesSuiteRewardV1 | null} {
  const p: IslesSuiteMissionProgressV1 = {...progress0, said: [...progress0.said]};
  const lines: {speaker: string; text: string}[] = [];
  const say = (on: string) => { if (p.said.includes(on)) return; p.said.push(on); for (const l of mission.lines) if (l.on === on) lines.push({speaker: l.speaker, text: l.text}); };
  if (p.status !== "active") return {progress: p, lines, reward: null};
  const steps = islesSuiteMissionStepsV1(mission), constraints = mission.objectives.filter(o => !sequential(o));
  const fail = (by: string) => { p.status = "failed"; p.failedBy = by; say("failed"); };
  for (const e of events) {
    if (p.status !== "active") break;
    if (e.type === "hurt" && !islesSuiteTargetableV1(rules, e.personType)) { fail("child"); break; }
    if (e.type === "hurt") { const c = constraints.find(o => o.kind === "spare" && o.spare?.includes(e.personType)); if (c) fail(c.id); continue; }
    if (e.type === "civilHurt") { const c = constraints.find(o => o.kind === "noCivilHurt"); if (c) fail(c.id); continue; }
    if (e.type === "spotted") { const c = constraints.find(o => o.kind === "unseen"); if (c) fail(c.id); continue; }
    const o = steps[p.step];
    if (!o) break;
    let advance = false;
    // Zones of islets match by any of their names (suite key, archipelago island, Bible zone).
    if (o.kind === "reach" && e.type === "reach") advance = (!o.zone || sameZone(rules, o.zone, e.zone)) && (!o.place || samePlace(rules, o.place, e.place)) && (!o.night || e.night);
    else if (o.kind === "kill" && e.type === "kill") {
      if (islesSuiteTargetableV1(rules, e.personType) && (!o.zone || sameZone(rules, o.zone, e.zone)) && (o.targets ?? []).includes(e.personType) && (!o.armedOnly || e.armed)) { p.value++; advance = p.value >= (o.count ?? 1); }
    } else if (o.kind === "hold" && e.type === "hold") { if (!o.zone || sameZone(rules, o.zone, e.zone)) { p.value += Math.max(0, e.seconds); advance = p.value >= (o.seconds ?? 0); } }
    else if (o.kind === "interact" && e.type === "interact") { if (!o.zone || sameZone(rules, o.zone, e.zone)) { p.value++; advance = p.value >= (o.count ?? 1); } }
    if (advance) { say("after:" + o.id); p.step++; p.value = 0; if (p.step >= steps.length) { p.status = "done"; say("done"); } }
  }
  return {progress: p, lines, reward: p.status === "done" && progress0.status === "active" ? mission.reward : null};
}

/** Text of the current objective (UI), or null when the mission is over. */
export function islesSuiteMissionObjectiveTextV1(mission: IslesSuiteMissionV1, progress: IslesSuiteMissionProgressV1): string | null {
  if (progress.status !== "active") return null;
  const o = islesSuiteMissionStepsV1(mission)[progress.step];
  if (!o) return null;
  const n = o.kind === "kill" || o.kind === "interact" ? ` (${progress.value}/${o.count ?? 1})` : "";
  return o.text + n;
}

/** Deterministic offset in metres (±r) for a seed and an id. */
function jitter(seed: number, id: string, r: number): [number, number] {
  let h = (seed >>> 0) ^ 0x2545f491;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  const a = (h & 0xffff) / 0xffff, b = (h >>> 16) / 0xffff;
  return [(a * 2 - 1) * r, (b * 2 - 1) * r];
}

/**
 * Legendaries of the suite that should stand in the world now (Lune-Fendue: Nihon, night only, after the cordon stage).
 * `placeAt` resolves a place id of islesBibleWorldNihonV1.json; `zoneAt` is used when it returns null.
 */
export function islesSuiteLegendarySpawnsV1(rules: IslesSuiteIslandsRulesV1, ctx: {island: string | null; night: boolean; done: Readonly<Record<string, unknown>>;
  taken: readonly string[]; seed: number; zoneAt: (zone: string) => {x: number; z: number} | null; placeAt?: (place: string) => {x: number; z: number} | null}):
  {id: string; species: string; label: string; legendary: string; health: number; x: number; z: number; text: string}[] {
  const out: {id: string; species: string; label: string; legendary: string; health: number; x: number; z: number; text: string}[] = [];
  for (const l of rules.legendaries) {
    if (ctx.island !== l.island || ctx.taken.includes(l.id) || (l.nightOnly && !ctx.night) || !ctx.done[l.afterMission]) continue;
    const at = ctx.placeAt?.(l.place) ?? ctx.zoneAt(l.zone);
    if (!at) continue;
    const [dx, dz] = jitter(ctx.seed, l.id, 30);
    out.push({id: l.id, species: l.species, label: l.label, legendary: l.id, health: l.health, x: at.x + dx, z: at.z + dz, text: l.text});
  }
  return out;
}

/** Bounties of the suite open now (Nihon: Le Passeur des Marées, at night, after the crossing). */
export function islesSuiteBountiesOpenV1(rules: IslesSuiteIslandsRulesV1, ctx: {island: string | null; night: boolean; done: Readonly<Record<string, unknown>>; taken: readonly string[]}): IslesSuiteBountyV1[] {
  return rules.bounties.filter(b => ctx.island === b.island && !ctx.taken.includes(b.id) && (!b.nightOnly || ctx.night) && Boolean(ctx.done[b.afterMission]));
}

/** The trophy of a legendary taken (null when the id is not a suite legendary). */
export function islesSuiteLegendaryTrophyV1(rules: IslesSuiteIslandsRulesV1, id: string): {kind: string; label: string; honor: number} | null {
  return rules.legendaries.find(l => l.id === id)?.trophy ?? null;
}
