import type { DevRecentFilter } from "./recent-additions";
import { devSearchMatches } from "./search";

export const DEV_WORKSTREAM_REVIEW = {
  "date": "2026-12-10",
  "reviewedAt": "2026-12-10T19:16:03Z",
  "timeLabel": "20 h 16 (Paris)",
  "baseCommit": "47e43fe35612d761af98f25980b3b424db43290c",
  "catalogueCommit": "5fe6d69a41bb23c28dec86ac16438a0f2cd3d913"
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
    "commit": "55624dd60c71291a89f80096990ffd2ea1c6f431",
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
    "commit": "92ee21fcdf6af15d8064e710792ae0c07cb88cc5",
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
    "commit": "1fa8bc573c9738284691310dd01f8f67d7d1c3e0",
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
    "title": "Parcours de vie · Enquête et succession V9",
    "summary": "La suite des parcours apporte l’enquête du prototype, les décès historiques et la succession, après les routes d’enfance et les interceptions Enforcer.",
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
      "V9"
    ],
    "commit": "768d181085e2994785bda3c1940d8f994da8e996",
    "pullRequest": 315,
    "status": "draft",
    "scope": "Le candidat consulté reprend la V5 au jalon c44faab3. Les quatre commits suivants et leur parcours V9 restent dans cette PR en brouillon. Les accès de campagne du catalogue gardent leurs conditions normales ; la présence de ce lien ne donne aucune progression ni qualification à ces suites."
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
    "title": "Planètes · Orbites et reconnaissances",
    "summary": "La branche propose 92 astres dans 18 systèmes, une horloge persistante et 40 reconnaissances natives à deux voies.",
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
      "18 systèmes"
    ],
    "commit": "b07e94055244da175d0cc0c535fdc4709c3bdb55",
    "pullRequest": 322,
    "status": "draft",
    "scope": "Cette PR en brouillon part de main et n’appartient pas au candidat consulté. Ses 40 reconnaissances ne sont pas quarante campagnes complètes ; ses stations cartographiées n’obtiennent pas implicitement de boutique ou d’intérieur. Le typage global et le build de production restent à qualifier."
  },
  {
    "id": "fps-native-v1",
    "title": "Vues FPS · Mobile et poste d’affût",
    "summary": "La branche ajoute des vues FPS en pause aux chasses natives compatibles et aux Îles, avec la même simulation et les mêmes checkpoints.",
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
    "commit": "f92ec49e46e37426de50c5a5904c5fb6d568fc7e",
    "pullRequest": 323,
    "status": "draft",
    "scope": "Cette PR en brouillon part de main et n’appartient pas au candidat consulté. Les contrôles de ses trois hôtes ne couvrent pas GameClient entier ni une victoire complète. Son build de source omet le prébuild DLC/audio/biomes ; les projections et atlas ne valent pas certification artistique 1:1."
  },
  {
    "id": "integration-resume",
    "title": "Intégration · Chasse, clinique et sauvegardes",
    "summary": "Le candidat composé réunit la qualification d9338db8, le catalogue, les appliques du foyer, les deux références V263 et l’ajournement du tribunal.",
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
    "commit": "5fe6d69a41bb23c28dec86ac16438a0f2cd3d913",
    "pullRequest": 321,
    "status": "draft",
    "scope": "Le candidat consulté ajoute ces trois lots à la branche de qualification de #321. La PR #321 reste au jalon aaee37bd ; elle ne contient pas encore ces ajouts. Le run de génération d9338db8 précède cette composition : son succès ne qualifie ni ce nouveau code ni son prochain inventaire. Les suites ouvertes des PR parallèles affichées ici restent hors de cette composition."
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
