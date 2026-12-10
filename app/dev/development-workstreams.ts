import type { DevRecentFilter } from "./recent-additions";
import { devSearchMatches } from "./search";

export const DEV_WORKSTREAM_REVIEW = {
  date: "2026-12-10",
  reviewedAt: "2026-12-10T13:21:07Z",
  timeLabel: "14 h 21 (Paris)",
  baseCommit: "47e43fe35612d761af98f25980b3b424db43290c",
} as const;

export interface DevDevelopmentWorkstream {
  id: string;
  title: string;
  summary: string;
  keywords: readonly string[];
  commit: string;
  pullRequest: number;
  status: "draft" | "open";
  scope: string;
}

/** Historical checkpoints on separate branches, not launchable destinations.
 * Reconcile this list when a reviewed checkpoint is integrated into main. */
export const DEV_DEVELOPMENT_WORKSTREAMS: readonly DevDevelopmentWorkstream[] = [
  {
    id: "biomask-lifecycle", title: "Biomask · Pose, retrait, chute et dégâts",
    summary: "La V2 prolonge la pose, le retrait et la récupération par la persistance des dommages, les services de réparation et le cycle de The Isles.",
    keywords: ["masque", "biomasque", "déconnexion", "air", "vision", "cassé", "animation", "atelier", "The Isles", "V2"],
    commit: "338ffbe9115c41ee667c5ebb62f08b7e0ca78757", pullRequest: 319, status: "open",
    scope: "L’atelier du cycle et sa continuité de campagne appartiennent encore à cette PR ouverte. Une coque récupérée conserve ses dommages ; la fidélité visuelle et sonore garde sa revue propre.",
  },
  {
    id: "biomask-bare-anatomy", title: "Biomasks · Comparaison sans armure",
    summary: "L’atelier anatomique isole les quinze pièces du corps et le masque, corrige la reprise des images et les limites des réglages de taille.",
    keywords: ["masque", "biomasque", "gabarit", "taille", "profondeur", "pivot", "anatomie", "sans armure", "Young", "Huntress"],
    commit: "9d8b524bc7e74682ea45710a1e81bbe2c05de7cd", pullRequest: 316, status: "draft",
    scope: "Cette version reste en brouillon. Jeune et Chasseuse réutilisent encore la tête Classique ; les équipements peints dans une pièce anatomique restent visibles. Les réglages et poses ne sont pas tous qualifiés.",
  },
  {
    id: "modular-v260", title: "Personnage modulaire · Conduite et Canopy V260",
    summary: "La continuation raccorde les prises de cinq véhicules, les quatre poses Canopy et les modèles d’arsenal retrouvés.",
    keywords: ["modulaire", "animation", "clipping", "armure", "équipement", "silhouette", "V258", "V259", "V260", "Canopy", "conduite"],
    commit: "16084af4470a79508b0f32b3acc2c19b28865965", pullRequest: 318, status: "draft",
    scope: "Le jalon V260 reste sur une branche dédiée. Les appuis et les sources sont suivis par modèle ; il ne qualifie pas toutes les silhouettes ni toutes les combinaisons d’équipement et de pose.",
  },
  {
    id: "trophies-v282", title: "Trophées · Anatomies et victoires V282",
    summary: "Le chantier ajoute des profils anatomiques par type de proie et des poses de victoire qui peuvent être interrompues.",
    keywords: ["gore", "anatomie", "squelette", "humain", "synthétique", "xénomorphe", "faune", "Yautja", "rugissement", "V282"],
    commit: "f8e21b0206c604a9e4165e7f98dea7a1080e1186", pullRequest: 317, status: "draft",
    scope: "Cette évolution complète les prélèvements présents dans la version de référence. Les variantes d’anatomie et les sources de chaque proie restent à relire avant validation artistique.",
  },
  {
    id: "life-paths-v5", title: "Parcours de vie · Enfance, rites et Enforcers V5",
    summary: "La suite des parcours apporte des routes d’enfance, des épreuves personnelles d’apprentis et des interceptions Enforcer.",
    keywords: ["enfance", "naissance", "mentor", "apprenti", "clan", "Bad Blood", "Enforcer", "rite", "V5"],
    commit: "c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2", pullRequest: 315, status: "draft",
    scope: "Ce jalon se consulte dans sa branche. Les accès de campagne du catalogue décrivent encore les parcours intégrés à la version de référence, avec leurs conditions normales.",
  },
  {
    id: "phg-v281", title: "Arsenal PHG · Voix et leurres V281",
    summary: "Les voix distantes suivent les parois de The Isles ; les événements acoustiques restent liés au dispositif physique et à sa pulsation.",
    keywords: ["PHG", "piège", "mimicry", "leurre", "projectile", "vocalisation", "The Isles", "audio", "V279", "V280", "V281", "capteur"],
    commit: "e719cf69027e59c325f28a698e73173767bb84b3", pullRequest: 312, status: "draft",
    scope: "La V281 est publiée dans la PR en brouillon. Les recettes locales et la qualification globale restent distinctes ; les essais PHG intégrés du catalogue ne sont pas présentés comme cette nouvelle version.",
  },
  {
    id: "reserve-continuation-v5", title: "Réserve · Captifs vivants et mobilité V5",
    summary: "La suite distingue les poses vivantes des morts, conserve l’identité de la capture et contrôle la compatibilité des mobilités avec les territoires.",
    keywords: ["réserve", "parachutes", "cinématique", "largage", "groupe", "caissons", "capture", "retour", "V4", "V5", "stase", "mobilité"],
    commit: "08ac600fe0c50058381ec134e019a19f912e2fc9", pullRequest: 314, status: "open",
    scope: "La PR est ouverte et sa fusion n’est pas acquise. L’essai Réserve disponible plus haut utilise la version intégrée ; les nouveaux visuels, protections de captures et limites de terrain V5 conservent leurs propres preuves.",
  },
  {
    id: "integration-resume", title: "Intégration · Chasse, clinique et sauvegardes",
    summary: "Un candidat réunit sept chantiers et les corrections du rendu clinique, des interactions de récupération et de la reprise des trophées.",
    keywords: ["intégration", "fusion", "clinique", "prothèse", "sauvegarde", "rendu", "récupération"],
    commit: "d361649b4344638cc45a139bffd2611458d63174", pullRequest: 321, status: "draft",
    scope: "Ce candidat reste en brouillon et son inventaire courant attend sa revue. Il rassemble des versions figées, sans reprendre toutes les continuations publiées ensuite. Les contrôles locaux gardent leur portée propre ; aucune fusion dans la version de jeu ni validation artistique n’est annoncée.",
  },

];

export function devWorkstreamUrl(item: DevDevelopmentWorkstream) {
  return `https://github.com/darknigthmare/yautja-la-longue-chasse/commit/${item.commit}`;
}

export function devWorkstreamPullRequestUrl(item: DevDevelopmentWorkstream) {
  return `https://github.com/darknigthmare/yautja-la-longue-chasse/pull/${item.pullRequest}`;
}

export function filterDevDevelopmentWorkstreams(query: string, access: DevRecentFilter = "all") {
  if (access !== "all" && access !== "development") return [];
  return DEV_DEVELOPMENT_WORKSTREAMS.filter(item => devSearchMatches(query,
    [item.id, item.title, item.summary, ...item.keywords, item.scope].join(" ")));
}
