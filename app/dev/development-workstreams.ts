import type { DevRecentFilter } from "./recent-additions";
import { devSearchMatches } from "./search";

export const DEV_WORKSTREAM_REVIEW = {
  "date": "2026-12-11",
  "reviewedAt": "2026-12-11T04:44:56.000Z",
  "timeLabel": "5 h 44 (Paris)",
  "baseCommit": "47e43fe35612d761af98f25980b3b424db43290c",
  "catalogueCommit": "36f57f053426b37d22a29c24d566822d1e07a097"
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
    "summary": "Observer une transmission différée entre les membres équipés d’un même groupe, puis reprendre leur recherche depuis le point reçu.",
    "keywords": [
      "radio",
      "SYS17",
      "AUD-07",
      "Vey",
      "contact",
      "observation",
      "réception",
      "accusé",
      "voix",
      "reprise"
    ],
    "commit": "46db4615390d97f63d8e542d63cd950cbb0260ea",
    "status": "composed",
    "scope": "Ce premier raccord est présent dans le candidat consulté. Les paquets locaux conservent leur observation et sa date, puis leur réception et leur accusé distincts. La reprise utilise les deux décodeurs natifs. Les cinq points SYS17 ciblés restent partiels : un seul saut, 64 paquets par sortie, aucun réseau général ni clôture d’AUD-07."
  },
  {
    "id": "field-tool-service-v1",
    "title": "Forge · Service du Flaying Tool",
    "summary": "Le service V1 garde son dépôt, ses trois gestes et sa remise ; la suite V2 lie ces étapes au poste physique et reprend les anciennes commandes sur place.",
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
    "commit": "a48e3ad1453c6bbf4b63c7c9b65d82f09d2e692d",
    "status": "composed",
    "scope": "Ce lot est présent dans le candidat consulté. Le dépôt paie une fois deux matières, conserve trois gestes et attend la remise du même outil. Le vrai writer protège la commande, son propriétaire et les écritures rejouées. Les recettes, le renfort et ce service sont des règles originales du jeu ; AUD-08 reste ouvert. Le lien conserve le jalon V1. Le dossier de l’accès Forge décrit la suite V2 : Homeworld ou armurerie du vaisseau personnel acquis, commande liée au même poste et prise en charge explicite d’une ancienne commande sur place. Le vaisseau de clan reste indisponible. Les recettes sur composants et callbacks extraits ne constituent pas un GameClient monté ni une preuve universelle de lieu dans l’ancienne API pure."
  },
  {
    "id": "arsenal-reference-links-v264",
    "title": "Arsenal · Raccords exacts V264 et V265",
    "summary": "V264 et V265 gardent leurs références ; V266 propose le poignet droit Clan Leader, exclusif avec le gauche, avec un master entier en attente du décodage de ses sept pièces.",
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
    "commit": "81031fed1b67b2c51f25f69ed5bf0413f417c9ba",
    "status": "composed",
    "scope": "Les deux lots sont présents dans le candidat consulté. V264 conserve Anubis Eye of Ra et Ahab à trois lames ; V265 ajoute sept références sans dupliquer les précédentes. La PR #325 a été fusionnée dans la branche de continuation le 11 décembre 2026. Les modèles, masters et montages gardent leur édition et leur côté. Exalted reste ouvert faute de preuve d’une paire complète. Aucun PNG, déblocage ou statut artistique n’est promu ; les recettes isolées ne qualifient pas la campagne ni les occlusions avec l’armure. Le lien conserve le jalon V264/V265 et sa PR historique. Le dossier de l’accès Arsenal décrit V266 : même tentacule au poignet gauche ou droit, un seul côté à la fois, montage droit derrière le torse et master entier jusqu’au décodage des sept pièces. Les deux épaules restent sans adaptateur ; la persistance normalisée de la recette isolée ne qualifie pas le writer complet de GameClient.",
    "pullRequest": 325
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
    "title": "Biomask · Dégâts, réseau et campagne V3",
    "summary": "La V3 prolonge le cycle du masque par les impacts humains des Îles, sa présentation réseau et les retours des hôtes spécialisés.",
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
    "commit": "8a535b4829800832c3a04e0e927c7f541200b87d",
    "pullRequest": 319,
    "status": "open",
    "scope": "Le candidat consulté reprend la V2 au jalon 338ffbe9. Cette suite V3 reste dans la PR ouverte ; ses contacts, son réseau et ses retours spécialisés ne sont pas déclarés intégrés. L’atelier accessible plus haut utilise le compositeur déjà présent. La fidélité visuelle et sonore garde sa revue propre."
  },
  {
    "id": "biomask-bare-anatomy",
    "title": "Biomasks · Comparaison sans armure",
    "summary": "L’atelier anatomique isole les quinze pièces du corps et le masque, corrige la reprise des images et les limites des réglages de taille.",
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
    "status": "draft",
    "scope": "Le candidat consulté contient ce jalon ; la PR reste en brouillon et non fusionnée dans main. Jeune et Chasseuse réutilisent encore la tête Classique ; les équipements peints dans une pièce anatomique restent visibles. Les réglages et poses ne sont pas tous qualifiés."
  },
  {
    "id": "modular-v262",
    "title": "Personnage modulaire · Conduite et Canopy V262",
    "summary": "La continuation étend les poses de conduite, les appuis mobiles, les prises Canopy et les raccords de l’arsenal.",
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
      "conduite"
    ],
    "commit": "3b700d2ebb2b1d1cf28dcb46eb9766796a62e46a",
    "pullRequest": 318,
    "status": "draft",
    "scope": "Le candidat consulté reprend la V260 au jalon 16084af4. Les deux commits suivants restent sur cette branche en brouillon. Les appuis et les sources sont suivis par modèle ; ce suivi ne qualifie pas toutes les silhouettes ni toutes les combinaisons d’équipement et de pose."
  },
  {
    "id": "trophies-v282",
    "title": "Trophées · Anatomies et victoires V282",
    "summary": "Le chantier ajoute des profils anatomiques par type de proie et des poses de victoire qui peuvent être interrompues.",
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
    "commit": "f8e21b0206c604a9e4165e7f98dea7a1080e1186",
    "pullRequest": 317,
    "status": "draft",
    "scope": "Le candidat consulté contient ce jalon et ses corrections communes de prélèvement. La PR reste en brouillon et non fusionnée dans main. Les variantes d’anatomie et les sources de chaque proie restent à relire avant validation artistique."
  },
  {
    "id": "life-paths-v9",
    "title": "Parcours de vie · Recherche de Saal et succession V10",
    "summary": "La branche poursuit l’enquête, la mémoire et la succession par la recherche spatiale de Saal.",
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
    "commit": "c442d2d31b25d524d18fec97f795254a6fa7a916",
    "pullRequest": 315,
    "status": "draft",
    "scope": "Le candidat consulté reprend la V5 au jalon c44faab3. Cette suite V10 reste dans la PR en brouillon ; sa recherche spatiale, sa mémoire et sa succession ne sont pas déclarées intégrées. Les accès de campagne du catalogue gardent leurs conditions normales et les preuves de branche leur périmètre propre."
  },
  {
    "id": "phg-v284",
    "title": "Arsenal PHG · Voix et équipements actifs V284",
    "summary": "Les suites PHG prolongent les voix continues, les dispositifs physiques et les effets ou statuts d’équipement des Îles.",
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
      "Crossbolt"
    ],
    "commit": "e181d65f8fd5efa44cdf32b3717c72c3d12a31da",
    "pullRequest": 312,
    "status": "draft",
    "scope": "Le candidat consulté reprend la V281 au jalon e719cf69. Les quatre commits suivants restent dans la PR en brouillon. Les recettes locales, la qualification générale et la revue artistique gardent leur portée propre ; les essais PHG du catalogue ne sont pas présentés comme une intégration V284."
  },
  {
    "id": "reserve-continuation-v6",
    "title": "Réserve · Chasseur et faunes animées V6",
    "summary": "La suite raccorde le chasseur modulaire, améliore la lecture des captifs et ajoute les animations des faunes de la Réserve.",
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
      "modulaire"
    ],
    "commit": "9a01d9cb33b3cbcbe7a8344911737b1e43e4ed0a",
    "pullRequest": 314,
    "status": "open",
    "scope": "Le candidat consulté reprend la V5 au jalon 08ac600f. Les deux commits suivants restent dans cette PR ouverte. L’essai Réserve disponible plus haut utilise la composition consultée ; les nouveaux visuels V6 et leurs animations conservent leurs propres preuves."
  },
  {
    "id": "planetary-v1",
    "title": "Planètes · Orbites, régions et camps durables",
    "summary": "La branche développe les orbites persistantes, 120 régions et des camps durables pour les reconnaissances.",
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
    "commit": "70d8f6f58d964b885b858bd61bc6a830b9ae7904",
    "pullRequest": 322,
    "status": "draft",
    "scope": "Cette PR en brouillon part de main et n’appartient pas au candidat consulté. Ses régions, camps persistants et reconnaissances restent sur leur branche dédiée ; leurs fiches ne deviennent pas implicitement des campagnes complètes, des boutiques ou des intérieurs. Les preuves de branche ne qualifient pas le candidat consulté."
  },
  {
    "id": "fps-native-v1",
    "title": "Vues FPS · Mobile et poste d’affût",
    "summary": "La branche poursuit les vues FPS des chasses natives et des Îles avec le canon, l’acquisition réelle et l’arsenal natif.",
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
    "status": "draft",
    "scope": "Cette PR en brouillon part de main et n’appartient pas au candidat consulté. Ses vues et son acquisition restent sur cette branche ; leurs essais bornés ne prouvent ni une victoire complète ni une fidélité artistique 1:1. Les accès existants du catalogue conservent le code réellement composé."
  },
  {
    "id": "integration-resume",
    "title": "Intégration · Chasse, clinique et sauvegardes",
    "summary": "Le jalon H réunit les quatre premières continuations : audience ajournable, forge visible au foyer, références V263 et catalogue de développement.",
    "keywords": [
      "intégration",
      "fusion",
      "clinique",
      "prothèse",
      "sauvegarde",
      "rendu",
      "récupération",
      "qualification"
    ],
    "commit": "a7fc0084ca74bf8974ec9629da40019b8034bb28",
    "pullRequest": 321,
    "status": "composed",
    "scope": "Ce jalon est présent dans le candidat consulté. La PR #321 contient ces quatre lots et leur inventaire admis ; elle reste distincte de main au relevé. Les corrections et suites ajoutées au candidat consulté gardent des preuves identifiées par leur vraie source. Les autres suites de PR affichées ici ne sont pas déclarées intégrées."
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
    [item.id, item.title, item.summary, ...item.keywords, item.scope].join(" ")));
}
