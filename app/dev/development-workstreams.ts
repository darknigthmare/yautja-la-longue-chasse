import type { DevRecentFilter } from "./recent-additions";
import { devSearchMatches } from "./search";

export const DEV_WORKSTREAM_REVIEW = {
  "date": "2026-12-12",
  "reviewedAt": "2026-12-12T10:31:00Z",
  "timeLabel": "11 h 31 (Paris)",
  "baseCommit": "b897c8e2bb91bd59cf7956787c90b190a81ce984",
  "catalogueCommit": "b4d823e22afa80134b1e4e5758f94f4acac0135e"
} as const;

export interface DevDevelopmentWorkstream {
  id: string;
  title: string;
  summary: string;
  keywords: readonly string[];
  commit: string;
  pullRequest?: number;
  status: "draft" | "open" | "composed";
  scope: string;
}

/** Dated source checkpoints. A link never grants a playable destination or
 * asserts that the latest source is composed into the reviewed candidate. */
export const DEV_DEVELOPMENT_WORKSTREAMS: readonly DevDevelopmentWorkstream[] = [
  {
    "id": "contact-radio-v1",
    "title": "Chasse · Radio locale SYS17",
    "summary": "Observer comment les destinataires du même groupe se répartissent la recherche autour du dernier contact et signalent les zones vérifiées.",
    "keywords": [
      "radio",
      "SYS17",
      "relais",
      "acquittement",
      "AUD-07",
      "Vey",
      "contact",
      "observation",
      "réception",
      "accusé",
      "voix",
      "reprise",
      "secteurs",
      "fouille",
      "liaison",
      "compte rendu",
      "point connu",
      "répartition"
    ],
    "commit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "status": "composed",
    "scope": "Chaque envoi occupe 0,8 seconde de simulation. Une recherche locale peut circuler via quatre relais. L’arrivée et le retour de liaison distinguent un point attribué d’un secteur signalé. Les acquittements survivent à la pause, sans renforts ni mémoire entre visites."
  },
  {
    "id": "field-tool-service-v1",
    "title": "Forge · Dépôt et remise au même poste",
    "summary": "Retrouver la commande du Flaying Tool au marché, aux Forges ou sur le vaisseau personnel sélectionné.",
    "keywords": [
      "Flaying",
      "Tool",
      "outil",
      "service",
      "dépôt",
      "forge",
      "travail",
      "suspension",
      "reprise",
      "remise",
      "AUD-08",
      "V2",
      "poste",
      "physique",
      "Homeworld",
      "coque",
      "vaisseau personnel",
      "ancienne commande",
      "prise en charge"
    ],
    "commit": "8782a9898e3e9e8f8746c972a44dd0ea3d005c02",
    "status": "composed",
    "scope": "Les trois gestes et la remise exigent le poste du dépôt. Une ancienne commande sans poste peut y être reprise explicitement, sans payer une seconde fois. Le vaisseau de clan et les écrans distants restent exclus. AUD-08 reste ouvert.",
    "pullRequest": 326
  },
  {
    "id": "arsenal-reference-links-v264",
    "title": "Arsenal · Références V264 à V266",
    "summary": "Retrouver Anubis et Ahab, les sept raccords V265 et le choix du poignet pour le tentacule Clan Leader.",
    "keywords": [
      "V264",
      "Anubis",
      "Eye",
      "Ra",
      "Ahab",
      "gantelet",
      "trois",
      "lames",
      "PHG",
      "NECA",
      "référence",
      "catalogue",
      "V265",
      "Witch",
      "Lasershot",
      "Viper",
      "Kwei",
      "Cleopatra",
      "Clan Leader",
      "drone",
      "bouclier",
      "droit",
      "gauche",
      "disque",
      "Smart Disc",
      "tentacule",
      "V266",
      "poignet",
      "exclusif",
      "chargement",
      "chaîne",
      "complète",
      "sept",
      "occlusion"
    ],
    "commit": "67a26f2a5497ce3f5a810d02876358d5f003a810",
    "status": "composed",
    "scope": "Le montage droit passe derrière le torse et remplace le gauche. Pendant le chargement, l’image entière attend les sept pièces. La paire Exalted, les deux épaules et la revue artistique restent ouvertes. Les masters V265 de la PR #325 sont conservés.",
    "pullRequest": 327
  },
  {
    "id": "residence-forge-visible",
    "title": "Foyer · Appliques forgées visibles",
    "summary": "Les originaux forgés apparaissent à leur emplacement réel dans l’intérieur de la demeure.",
    "keywords": [
      "foyer",
      "demeure",
      "résidence",
      "applique",
      "forge",
      "original",
      "exposition",
      "déménagement"
    ],
    "commit": "a5f44068a4dae3b0b67fb1707c5a3c7238d07260",
    "status": "composed",
    "scope": "Ce lot est présent dans le candidat consulté. Il lit le registre V149 et retire le dessin du support lorsque l’objet est porté, décroché ou emballé. Le visuel original n’ajoute ni collision, ni interaction, ni lampe de simulation. Les actions et sauvegardes de la demeure gardent leurs conditions de campagne."
  },
  {
    "id": "tribunal-adjournment",
    "title": "Tribunal · Ajourner et reprendre l’audience",
    "summary": "Le dossier de justice conserve le même procès et sa même étape pendant un ajournement, puis permet de le reprendre.",
    "keywords": [
      "justice",
      "tribunal",
      "audience",
      "procès",
      "ajournement",
      "reprise",
      "témoin",
      "verdict",
      "SYS06"
    ],
    "commit": "d2aa181d942d9c59407919be922f9cf18cd42f96",
    "status": "composed",
    "scope": "Ce lot est présent dans le candidat consulté. Ajourner ou reprendre ne prononce aucun verdict et n’ajoute aucune sanction. Un refus d’écriture conserve l’état précédent. SYS06-R1-07 reste partiel : le lieu réel d’audience, le déplacement des témoins, l’escorte et les quatre parcours originaux restent à produire."
  },
  {
    "id": "arsenal-reference-links-v263",
    "title": "Arsenal · Références Feral et Dek V263",
    "summary": "Deux références retrouvent les apparences existantes de leur édition exacte : le gantelet Feral Camo Reveal et le fouet Dek Bone Bison.",
    "keywords": [
      "arsenal",
      "catalogue",
      "référence",
      "NECA",
      "Feral",
      "Camo",
      "Reveal",
      "Dek",
      "Bone",
      "Bison",
      "fouet",
      "gantelet",
      "V263"
    ],
    "commit": "77fa746374b3d3d5c439936b2ce450ea99e44974",
    "status": "composed",
    "scope": "Ce lot est présent dans le candidat consulté. Les deux liens utilisent des modèles, masters et montages déjà existants de la même édition. Choisir une apparence n’accorde aucune arme, statistique ou ressource. Aucun PNG ni statut artistique n’est ajouté ; le reste de l’arsenal garde son suivi propre."
  },
  {
    "id": "biomask-lifecycle",
    "title": "Biomask · Pose et contact au sol V4",
    "summary": "Retrait, coque déposée, impacts et reprise suivent la même pièce. Les gestes physiques sont audibles à distance dans les Îles.",
    "keywords": [
      "masque",
      "biomasque",
      "pose",
      "retrait",
      "déconnexion",
      "air",
      "vision",
      "cassé",
      "animation",
      "atelier",
      "The Isles",
      "V2",
      "V3"
    ],
    "commit": "37ffd25699eb3b4a29ef3971822e6f19f207a86b",
    "pullRequest": 319,
    "status": "composed",
    "scope": "Le masque au sol garde son identité et sa propre intégrité. La reprise des anciennes archives ambiguës demande une confirmation. Le laboratoire autonome reste distinct de la campagne et du réseau."
  },
  {
    "id": "biomask-bare-anatomy",
    "title": "Biomasks · Comparaison sans armure",
    "summary": "Comparer les quinze pièces du corps et le masque, les images rechargées et les limites de taille des ajustements.",
    "keywords": [
      "masque",
      "biomasque",
      "gabarit",
      "taille",
      "profondeur",
      "pivot",
      "anatomie",
      "sans armure",
      "Young",
      "Huntress"
    ],
    "commit": "9d8b524bc7e74682ea45710a1e81bbe2c05de7cd",
    "pullRequest": 316,
    "status": "composed",
    "scope": "Les pièces anatomiques peuvent conserver des protections peintes. Les réglages personnels restent propres à la tête, au masque et au gabarit. La revue de toutes les poses reste ouverte."
  },
  {
    "id": "modular-v262",
    "title": "Personnage modulaire · Conduite et Canopy V266",
    "summary": "Retrouver les poses de conduite, les appuis, le portage du harnais et le guidage tenant compte de son encombrement.",
    "keywords": [
      "modulaire",
      "animation",
      "clipping",
      "armure",
      "équipement",
      "silhouette",
      "V258",
      "V259",
      "V260",
      "V261",
      "V262",
      "Canopy",
      "conduite",
      "V266",
      "harnais"
    ],
    "commit": "f69c3aee22d9f8ff9bc044614dd1a27c61b278ff",
    "pullRequest": 318,
    "status": "composed",
    "scope": "Le tracé vérifie le passage du corps et du Canopy. Un refus ne supprime pas la destination. Le jeu ne choisit pas de détour automatique. Les autres poses conservent leurs vérifications propres."
  },
  {
    "id": "trophies-v282",
    "title": "Trophées · Anatomies V282 et conservation V288",
    "summary": "Suivre les pièces par donneur et retrouver les contacts de prélèvement, le contour des dents et leur conservation.",
    "keywords": [
      "gore",
      "anatomie",
      "squelette",
      "humain",
      "synthétique",
      "xénomorphe",
      "faune",
      "Yautja",
      "rugissement",
      "V282"
    ],
    "commit": "4c31caa92b05a2168562d6d2577de329d94585b1",
    "pullRequest": 317,
    "status": "composed",
    "scope": "La dent du Hell-Hound reprend les pixels de la mâchoire. Les vues brutes et préparées gardent une seule identité par prise. Les conditions de collecte et la revue artistique restent distinctes."
  },
  {
    "id": "life-paths-v9",
    "title": "Parcours de vie · Le signal de Saal V10",
    "summary": "Poursuivre la recherche du prototype OR-7 dans le système Oseris avec le même chasseur et le même navire.",
    "keywords": [
      "enfance",
      "naissance",
      "mentor",
      "apprenti",
      "clan",
      "Bad Blood",
      "Enforcer",
      "rite",
      "prototype",
      "enquête",
      "décès",
      "succession",
      "V5",
      "V9",
      "V10",
      "Saal",
      "spatial",
      "mémoire"
    ],
    "commit": "6ca7b965a291f98d40f6da19bf171826146d69cb",
    "pullRequest": 315,
    "status": "composed",
    "scope": "Le rapport, la position du navire et les relevés conditionnent cette étape. Les mesures d’un contact mobile sont à reprendre après retrait. Le rapport achevé ne verse pas de nouvelle récompense."
  },
  {
    "id": "phg-v284",
    "title": "Arsenal PHG · Voix et pigments V285",
    "summary": "Comparer les clics articulés, les effets de recul et les pigments des équipements.",
    "keywords": [
      "PHG",
      "piège",
      "mimicry",
      "leurre",
      "projectile",
      "vocalisation",
      "The Isles",
      "audio",
      "V279",
      "V280",
      "V281",
      "V282",
      "V283",
      "V284",
      "capteur",
      "Crossbolt",
      "V285",
      "clics"
    ],
    "commit": "d3555d1ccb81f62170ff89967845527291d1f248",
    "pullRequest": 312,
    "status": "composed",
    "scope": "Les accents synthétiques du clic suivent le visage. Les enregistrements sans repères de performance gardent une courbe générique. Les voix de contrats restent soumises à acquisition."
  },
  {
    "id": "reserve-continuation-v6",
    "title": "Réserve · Capture et faune native V9",
    "summary": "Suivre les captifs, les largages et les huit espèces issues des Isles dans une réserve de test.",
    "keywords": [
      "réserve",
      "parachutes",
      "cinématique",
      "largage",
      "groupe",
      "caissons",
      "capture",
      "retour",
      "V4",
      "V5",
      "V6",
      "stase",
      "mobilité",
      "faune",
      "modulaire",
      "V9"
    ],
    "commit": "3727c5731766a7e4d6f0da9663222e33427b782d",
    "pullRequest": 314,
    "status": "composed",
    "scope": "Les espèces des Isles ont des vues fixes, les cycles complets restent à produire. Le registre de test se réinitialise à chaque nouvel essai."
  },
  {
    "id": "planetary-v1",
    "title": "Planètes · Orbites, régions et réserve de Medicomp",
    "summary": "Explorer les orbites, les rencontres régionales et le dépôt médical de chaque camp établi.",
    "keywords": [
      "planète",
      "lune",
      "orbite",
      "jour",
      "nuit",
      "surface",
      "reconnaissance",
      "camp",
      "reprise",
      "92",
      "18 systèmes",
      "120",
      "régions",
      "camp durable"
    ],
    "commit": "996d823b2fe581a4d63eeafd552324fe46b87220",
    "pullRequest": 322,
    "status": "composed",
    "scope": "La reconnaissance garde le camp et ses six places communes de ravitaillement. Le dépôt de Medicomp est local à la région. La visite ne crée aucun crédit de soin à bord."
  },
  {
    "id": "fps-native-v1",
    "title": "Vues FPS · Mobile et poste d’affût",
    "summary": "Comparer les trois vues en pause dans une chasse compatible. Les Îles utilisent leur propre caméra.",
    "keywords": [
      "FPS",
      "première personne",
      "caméra",
      "mobile",
      "poste",
      "affût",
      "Cinder",
      "Amengi",
      "The Isles",
      "mains",
      "HUD"
    ],
    "commit": "304340431fb143bdad4a5c0a8c1d98c317162744",
    "pullRequest": 323,
    "status": "composed",
    "scope": "L’axe natif et la projection en perspective conservent la simulation. Les captures en première personne ne valident pas une campagne complète ni toute la gestuelle."
  },
  {
    "id": "integration-resume",
    "title": "Bible · Huit premières continuations",
    "summary": "Revoir l’audience, le foyer, les références V263 à V265, le catalogue, la radio et le service initial de l’outil.",
    "keywords": [
      "Bible",
      "continuation",
      "catalogue",
      "V263",
      "V264",
      "V265",
      "V1"
    ],
    "commit": "821a91f9801583955348a1dfeef1d238adf35dc6",
    "pullRequest": 321,
    "status": "composed",
    "scope": "Le jalon de la PR #321 contient huit lots. Les postes physiques et le poignet droit ont ensuite rejoint la composition commune par deux sources distinctes. Les résultats d’un jalon ne qualifient pas les changements ultérieurs."
  },
  {
    "id": "reserve-sectors",
    "title": "Réserve · Secteurs et établi",
    "summary": "Essayer les grands secteurs et le largage en 2D.",
    "keywords": [
      "secteur",
      "largage",
      "2D",
      "établi"
    ],
    "commit": "d514a787a59d9e2fe675c3c96bde33af6d29d9b2",
    "pullRequest": 324,
    "status": "composed",
    "scope": "Les corrections communes touchent aussi les anatomies et l’établi. Les essais de Réserve gardent leurs propres données temporaires."
  },
  {
    "id": "clinical-integration",
    "title": "Intégration · Clinique et sauvegardes",
    "summary": "Relire le dossier clinique et contrôler les bras et jambes dans les scènes natives.",
    "keywords": [
      "clinique",
      "soins",
      "reconstruction",
      "prothèse",
      "bras",
      "jambe"
    ],
    "commit": "b4d823e22afa80134b1e4e5758f94f4acac0135e",
    "pullRequest": 328,
    "status": "composed",
    "scope": "La reconstruction se déroule au poste de traitement du vaisseau ou au pavillon du clan. L’inspection et la traversée suivent le dossier enregistré. Le relevé n’atteste ni la fusion ni la validation artistique."
  },
  {
    "id": "skinner-earth",
    "title": "Skinner · Vues V3 et contrat terrestre",
    "summary": "Retrouver le couvre-bouche cousu, les configurations modulaires et le réseau électrique de New York.",
    "keywords": [
      "Skinner",
      "couvre-bouche",
      "coutures",
      "New York",
      "électricité",
      "Spider-Man"
    ],
    "commit": "c893a24a729e3b0fe0020b0af147af84bd232dea",
    "pullRequest": 329,
    "status": "composed",
    "scope": "Le passage manuel des portes et les circuits du quartier appartiennent au contrat. Les vues statiques supplémentaires restent des références."
  },
  {
    "id": "biomask-followup",
    "title": "Biomask · Suite physique V6",
    "summary": "Suivre la suite des contacts, de la récupération et des échanges réseau.",
    "keywords": [
      "V6",
      "coque",
      "réseau"
    ],
    "commit": "8614c588ea7833916acb2eb244baea0817f4e8e7",
    "pullRequest": 319,
    "status": "open",
    "scope": "Le jalon V4 a son propre accès dans le catalogue. Le lien ci-dessous suit une révision distincte de la branche."
  },
  {
    "id": "fps-followup",
    "title": "FPS · Mains Classic, AvP et Feral",
    "summary": "Classic, AvP et Feral ont chacune 24 poses. Le gantelet Jungle s’ouvre et le bouclier Feral se déplie à l’écran. Le grain du sol suit le déplacement et la hauteur du chasseur.",
    "keywords": [
      "Classic",
      "AvP",
      "Feral",
      "familles",
      "mains",
      "prises",
      "avant-bras",
      "ordinateur",
      "poignet",
      "Wristcomp",
      "Médicomp",
      "lames",
      "Broken Tusk",
      "charge",
      "portrait",
      "sol",
      "grain",
      "zoom",
      "perspective",
      "Burner",
      "Dachande",
      "Ahab",
      "Wolf",
      "Golden Angel",
      "Scarface",
      "disque",
      "combistick",
      "72 poses",
      "repos",
      "action",
      "gantelet Jungle",
      "bouclier",
      "City Hunter",
      "Assassin",
      "Alpha",
      "shuriken",
      "replié",
      "déployé"
    ],
    "commit": "f5e3425effbe0f694855f8eafced65f6c170a749",
    "pullRequest": 323,
    "status": "composed",
    "scope": "Le corps Feral prime sur l’armure. Les autres corps utilisent les mains AvP avec l’armure AvP et Classic ailleurs. La chasse et les Îles partagent 72 poses, dont 39 conservées et 33 nouvelles. Les 98 cellules de prise restent distinctes. En portrait, le rendu par couches prend le relais aux angles extrêmes si la pose ne tient plus dans le cadre. Les Îles gardent leur propre terrain en 3D."
  },
  {
    "id": "wolf-articulation",
    "title": "Atelier · Articulation Wolf V2",
    "summary": "Suivre la branche dédiée au double montage et aux articulations.",
    "keywords": [
      "Wolf",
      "plasmacaster",
      "double",
      "articulations"
    ],
    "commit": "6c5ff29b0ddbf84eef9c9a21b146aa768eaed58f",
    "pullRequest": 330,
    "status": "open",
    "scope": "Le jalon est consultable sur GitHub. Le catalogue ne propose pas de session propre à cette branche."
  },
  {
    "id": "shared-appearance",
    "title": "Jungle Hunter · Apparence partagée V6",
    "summary": "Consulter les finitions, les pigments et le suivi des raccords morphologiques.",
    "keywords": [
      "Jungle Hunter",
      "apparence",
      "skins",
      "V6",
      "morphologie"
    ],
    "commit": "3f132911b587346c148174a20d2a79a1cf47dc45",
    "pullRequest": 331,
    "status": "draft",
    "scope": "Le jalon garde ses preuves propres. L’atelier existant ne vaut pas vérification des dix-sept cadrages de cette révision."
  }
];

export function devWorkstreamUrl(item: DevDevelopmentWorkstream) {
  return `https://github.com/darknigthmare/yautja-la-longue-chasse/commit/${item.commit}`;
}

export function devWorkstreamPullRequestUrl(item: DevDevelopmentWorkstream) {
  return item.pullRequest ? `https://github.com/darknigthmare/yautja-la-longue-chasse/pull/${item.pullRequest}` : undefined;
}

export function filterDevDevelopmentWorkstreams(query: string, access: DevRecentFilter = "all") {
  if (access !== "all" && access !== "development") return [];
  return DEV_DEVELOPMENT_WORKSTREAMS.filter(item => devSearchMatches(query,
    [item.id, item.title, item.summary, ...item.keywords, item.scope, item.pullRequest ? `PR #${item.pullRequest}` : ""].join(" ")));
}
