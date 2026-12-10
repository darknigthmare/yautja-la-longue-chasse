import type { DevRecentFilter } from "./recent-additions";
import { devSearchMatches } from "./search";

export const DEV_WORKSTREAM_REVIEW = {
  date: "2026-12-10",
  baseCommit: "47e43fe35612d761af98f25980b3b424db43290c",
} as const;

export interface DevDevelopmentWorkstream {
  id: string;
  title: string;
  summary: string;
  keywords: readonly string[];
  commit: string;
  scope: string;
}

/** Historical checkpoints on separate branches, not launchable destinations.
 * Reconcile this list when a reviewed checkpoint is integrated into main. */
export const DEV_DEVELOPMENT_WORKSTREAMS: readonly DevDevelopmentWorkstream[] = [
  {
    id: "biomask-lifecycle", title: "Biomask · Pose, retrait, chute et dégâts",
    summary: "Un chantier dédié raccorde les gestes du masque, sa récupération au sol et les impacts à la tête.",
    keywords: ["masque", "biomasque", "déconnexion", "air", "vision", "cassé", "animation"],
    commit: "7871035149e067f958bbaf3872e222ba8e450644",
    scope: "L’atelier du cycle du biomask appartient à cette branche. Son lien de jeu sera ajouté après l’intégration ; la fidélité visuelle et sonore garde sa revue propre.",
  },
  {
    id: "biomask-bare-anatomy", title: "Biomasks · Comparaison sans armure",
    summary: "L’atelier anatomique isole les têtes et leurs ajustements, avec des têtes Young et Huntress distinctes.",
    keywords: ["masque", "biomasque", "gabarit", "taille", "profondeur", "pivot", "anatomie", "sans armure", "Young", "Huntress"],
    commit: "9d8b524bc7e74682ea45710a1e81bbe2c05de7cd",
    scope: "Cette version du comparateur reste sur une branche dédiée. Les réglages doivent être relus sur la tête nue, puis dans les poses et avec l’équipement du personnage.",
  },
  {
    id: "modular-v259", title: "Personnage modulaire · Genoux et mains V259",
    summary: "Les corrections récentes portent sur les genoux, la récupération des sources d’équipement et les mains masquées par les pièces portées.",
    keywords: ["modulaire", "animation", "clipping", "armure", "équipement", "silhouette", "V258", "V259"],
    commit: "76ded985b29cce942602337da14e3d2c520f4672",
    scope: "Le commit est un jalon de la continuation modulaire. Il ne qualifie pas tous les gabarits, toutes les pièces ni toutes les combinaisons de poses.",
  },
  {
    id: "trophies-v282", title: "Trophées · Anatomies et victoires V282",
    summary: "Le chantier ajoute des profils anatomiques par type de proie et des poses de victoire qui peuvent être interrompues.",
    keywords: ["gore", "anatomie", "squelette", "humain", "synthétique", "xénomorphe", "faune", "Yautja", "rugissement", "V282"],
    commit: "f8e21b0206c604a9e4165e7f98dea7a1080e1186",
    scope: "Cette évolution complète les prélèvements présents dans la version de référence. Les variantes d’anatomie et les sources de chaque proie restent à relire avant validation artistique.",
  },
  {
    id: "life-paths-v5", title: "Parcours de vie · Enfance, rites et Enforcers V5",
    summary: "La suite des parcours apporte des routes d’enfance, des épreuves personnelles d’apprentis et des interceptions Enforcer.",
    keywords: ["enfance", "naissance", "mentor", "apprenti", "clan", "Bad Blood", "Enforcer", "rite", "V5"],
    commit: "c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2",
    scope: "Ce jalon se consulte dans sa branche. Les accès de campagne du catalogue décrivent encore les parcours intégrés à la version de référence, avec leurs conditions normales.",
  },
  {
    id: "phg-v280", title: "Arsenal PHG · Récupération et audio V280",
    summary: "La continuation traite la récupération physique des dispositifs, les visuels des armes natives et la continuité audio de The Isles.",
    keywords: ["PHG", "piège", "mimicry", "leurre", "projectile", "vocalisation", "The Isles", "audio", "V279", "V280"],
    commit: "1b909364ba462a39eeb57b0a055b7cfd1f632f11",
    scope: "Les modifications V280 sont suivies séparément des essais PHG déjà disponibles. Les travaux encore non commités et la suite V281 ne sont pas déclarés livrés par cette fiche.",
  },
  {
    id: "reserve-continuation-v4", title: "Réserve · Largage en groupe et retours V4",
    summary: "La suite améliore la lecture du largage collectif et les conséquences individuelles du retour de chasse.",
    keywords: ["réserve", "parachutes", "cinématique", "largage", "groupe", "caissons", "capture", "retour", "V4"],
    commit: "c1895947d6bd14afdb6126fe999bf6544f574d1d",
    scope: "L’essai Réserve disponible plus haut utilise la version intégrée. Ce jalon de branche conserve ses propres mesures et vérifications ; il ne remplace pas leur qualification en situation.",
  },
];

export function devWorkstreamUrl(item: DevDevelopmentWorkstream) {
  return `https://github.com/darknigthmare/yautja-la-longue-chasse/commit/${item.commit}`;
}

export function filterDevDevelopmentWorkstreams(query: string, access: DevRecentFilter = "all") {
  if (access !== "all" && access !== "development") return [];
  return DEV_DEVELOPMENT_WORKSTREAMS.filter(item => devSearchMatches(query,
    [item.id, item.title, item.summary, ...item.keywords, item.scope].join(" ")));
}
