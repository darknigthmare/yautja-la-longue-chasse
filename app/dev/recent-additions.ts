export type DevRecentAccess = "session" | "lab" | "campaign" | "reference";

export const DEV_RECENT_ACCESS_LABELS: Record<DevRecentAccess, string> = {
  session: "Essai temporaire",
  lab: "Atelier autonome",
  campaign: "Parcours de campagne",
  reference: "Dossier de production",
};

export interface DevRecentAddition {
  id: string;
  title: string;
  summary: string;
  access: DevRecentAccess;
  keywords: readonly string[];
  steps: readonly string[];
  scope: string;
  source: string;
  action: { destinationId: string; label: string } | { href: string; label: string };
}

/** Navigation reviewed against main c8345f74 on 10 December 2026.
 * Presence here describes an entry point, never a new production qualification. */
export const DEV_RECENT_ADDITIONS: readonly DevRecentAddition[] = [
  {
    id: 'planetary-medicomp', title: 'Planètes · Réserve de Medicomp', access: 'campaign',
    summary: 'Laisse une charge de ton équipement dans un camp établi, puis retrouve-la lors d’une autre visite pour alimenter ton Medicomp.',
    keywords: ['planète', 'camp', 'Medicomp', 'soin', 'réserve médicale', 'dépôt', 'reprise'],
    steps: ['Rejoins un camp établi dans une région de reconnaissance, vérifie l’abri puis ouvre le dépôt depuis la pause.',
      'Dépose une charge de ton Medicomp porté. Le camp partage ses six places avec les doses de traçage et de dissolvant de Wolf.',
      'Reprends une charge lorsque ton équipement a de la place, puis ferme le dépôt et utilise la commande Medicomp pour te soigner.',
      'Lors d’un retour par l’autre voie, le dossier et le dépôt retrouvent la réserve de cette région.'],
    scope: 'Réserve initialement vide, transferts d’une charge et soin existant avec préparation, application et interruption. La dotation habituelle de chaque nouvelle sortie reste attribuée selon l’armure et la difficulté ; aucun stock médical fini à bord n’est ajouté.',
    source: 'docs/campagne/planetes-vivantes-20261210/RESERVE_MEDICALE_V1.md',
    action: { href: '/', label: 'Reprendre la carte en campagne' },
  },
  {
    id: 'planetary-encounters-v4', title: 'Planètes · Rencontres régionales', access: 'campaign',
    summary: 'Retrouve les patrouilles, synthétiques, drones errants et rivaux Bad Blood de huit sites, avec leurs blessures et observations persistantes.',
    keywords: ['planète', 'rencontres', 'patrouille', 'synthétique', 'xénomorphe', 'Bad Blood', 'Ferrum', 'Nivalis', 'Acheron', 'observation', 'reprise'],
    steps: ['Reprends une campagne, rejoins Ferrum-6, Nivalis-C, Acheron-Tau ou Acheron-Êta et choisis une région ouverte.',
      'Après la halte ou le passage du seuil, observe les contacts à portée et en vue, puis poursuis ta reconnaissance ou affronte les adversaires présents.',
      'Suspends ta sortie ou rentre, puis reviens par l’autre voie : chaque contact retrouve ses blessures et son observation enregistrées.'],
    scope: 'Quatre profils communs existants apportent dix acteurs à huit sites hostiles de quatre mondes. Avec les animaux historiques, 130 individus conservent leur identité ; une scène réunit au plus trois contacts. Les planches existantes sont réutilisées. Les habitants neutres et le système Vardos restent hors de ces incursions.',
    source: 'docs/campagne/planetes-vivantes-20261210/RENCONTRES_REGIONALES_V4.md',
    action: { href: '/', label: 'Reprendre les reconnaissances en campagne' },
  },
  {
    id: 'planetary-reconnaissance', title: 'Planètes · Orbites et reconnaissances', access: 'campaign',
    summary: '92 astres dans 18 systèmes : orbites lentes, 40 mondes de reconnaissance, recharges Wolf au camp et faune dont les blessures persistent.',
    keywords: ['planète', 'lune', 'orbite', 'jour', 'nuit', 'surface', 'reconnaissance', 'camp', 'reprise', 'grotte', 'cache', 'région', 'faune', 'observation', 'blessures', 'dépôt', 'cargo', 'Wolf', 'recharge', 'entretien'],
    steps: ['Reprends une campagne disposant d’un vaisseau acquis au chantier. Rejoins réellement le système par une route.',
      'Approche une planète, effectue son balayage, puis choisis une région ouverte et sa voie basse ou haute. Chaque retour réussi ouvre la région suivante.',
      'Rapporte une cache à la navette, réserve son kit lors d’un prochain départ et installe-le dans l’abri. Un camp établi devient un autre point d’arrivée.',
      'Charge des doses possédées de traçage ou de dissolvant au départ. Rejoins l’abri, puis ouvre son dépôt depuis la pause. Les deux voies partagent six places ; la navette ramène les doses encore portées à bord.',
      'Au camp, une dose déposée peut rendre une charge à l’outil Wolf équipé. Le panneau affiche ses réserves et la raison d’un refus ; la chasse reste en pause jusqu’à la confirmation.',
      'Observe un animal vivant avec le scan à portée et en vue. Tu peux poursuivre le relevé sans le tuer ; les blessures et observations restent dans le carnet lors des revisites.'],
    scope: '120 régions paramétrées dans 12 familles de terrain, dont 40 intérieurs avec seuil de retour, et 240 voies. Deux espèces voyageuses, un individu persistant par région partagé entre ses deux voies. Trois caches au maximum par monde ; huit chasses historiques conservées. Les nouveaux relais orbitaux restent sans intérieur ajouté.',
    source: 'docs/campagne/planetes-vivantes-20261210/README.md',
    action: { href: '/', label: 'Reprendre la carte en campagne' },
  },
  {
    id: "reserve", title: "Réserve · Préparer, larguer, chasser", access: "session",
    summary: "Les six étapes de préparation, le marché de stase, la capture de faune et les terrains hybrides réunis dans un nouvel essai.",
    keywords: ["parachutes", "cinématique", "caissons", "capture", "canopée", "habitat", "28 secteurs"],
    steps: ["Choisis un monde, puis une capture de faune locale ou un caisson au marché. Le registre démarre vide.", "Règle les armes, l’avance des proies et l’insertion. Lis le manifeste avant de confirmer.", "Joue le largage, traverse les secteurs, capture ou chasse, puis reviens au point d’extraction. Recommencer remet le registre à zéro."],
    scope: "Rang Élite, coque et 3 000 marques sont préparés pour l’essai. Les compagnons restent soumis à leur recrutement ; aucun captif ni retour n’est prérempli.",
    source: "docs/gameplay/reserve-hunt-habitat-v4.md",
    action: { destinationId: "dev-reserve-hunt", label: "Ouvrir la Réserve de test" },
  },
  {
    id: "trophies", title: "Trophées · Rapide, soigné et préparation", access: "session",
    summary: "Comparer les durées, les prises disponibles, le portage et les gestes de prélèvement après une vraie rencontre.",
    keywords: ["gore", "dépeçage", "colonne", "tête", "membre", "victoire", "rugissement", "anatomie", "V281"],
    steps: ["Pars sur Oseris-IV avec l’outil de dépeçage. Remporte une rencontre avant d’approcher la dépouille.", "Compare Rapide et Soigné, les durées, la qualité annoncée et les refus propres à la partie choisie.", "Observe la levée, le rangement et le portage. La préparation différée des prises se poursuit en campagne."],
    scope: "La gestuelle et les pièces présentes sont testables ; la revue artistique des variations d’anatomie reste distincte de cet essai.",
    source: "docs/hunt-feedback-v281.md",
    action: { destinationId: "mission-jungle-vey", label: "Essayer les prélèvements" },
  },
  {
    id: "phg-mimicry", title: "Arsenal PHG · Pièges et mimicry", access: "session",
    summary: "Retrouver les équipements, leur choix de voix et les commandes de chasse dans l’armurerie de l’essai.",
    keywords: ["leurre", "piège sonore", "audio decoy", "bear trap", "net gun", "Oni", "Trident", "V275"],
    steps: ["Ouvre l’armurerie de l’essai et choisis le piège ou le leurre dans les équipements disponibles.", "En chasse, ouvre le Wristcomp, choisis une voix disponible et règle son mode avant le déploiement.", "Observe la chute, l’armement et l’émission depuis le dispositif ; compare une pause et une reprise."],
    scope: "Les captures vocales de contrats restent verrouillées tant qu’elles ne sont pas acquises. La sélection des modèles conserve ses conditions normales.",
    source: "docs/gameplay/reprise-vocalisations-phg-v275-20261209.md",
    action: { destinationId: "dev-field-support", label: "Ouvrir l’essai d’équipement" },
  },
  {
    id: "face-fx", title: "Visage · Mandibules, lentilles et voix", access: "lab",
    summary: "Comparer les intentions du visage, les vocalisations, les optiques du masque et les camouflages.",
    keywords: ["yeux", "clignement", "growl", "rugissement", "VFX", "SFX", "stealth"],
    steps: ["Active le son, déclenche une vocalisation et superpose regard, clignement et effort.", "Compare les optiques et les transitions de camouflage avec les réglages de l’atelier."],
    scope: "L’atelier montre les mécanismes visuels et sonores ; une comparaison ici ne certifie pas toutes les scènes ou variantes du jeu.",
    source: "docs/BILAN_VISAGES_VOIX_VISIONS_V272_20261208.md",
    action: { href: "/dev/face-fx", label: "Ouvrir Visage / VFX / SFX" },
  },
  {
    id: "visions", title: "Visions · Sprites et signatures", access: "lab",
    summary: "Comparer les filtres par matériau, les corps chauds, la boue et le refroidissement après la mort.",
    keywords: ["thermique", "chaleur", "arbres", "spectres", "vision", "boue"],
    steps: ["Change de vision et compare les matériaux et silhouettes.", "Fais varier la boue, puis l’état vital et le temps de refroidissement ; vérifie les différences de signature."],
    scope: "Cet atelier compare des cas contrôlés. Les scènes complètes et le transport multijoueur de The Isles ont leurs propres vérifications.",
    source: "docs/VISION_PAINT_V271_20261208.md",
    action: { href: "/dev/vision", label: "Ouvrir l’atelier des visions" },
  },
  {
    id: "biomasks", title: "Biomasks · Gabarits et réglages", access: "session",
    summary: "Retrouver la personnalisation, les ajustements par tête et masque, les assemblages et leur état de production.",
    keywords: ["masque", "pivot", "taille", "profondeur", "corps", "Feral", "Super", "modulaire"],
    steps: ["Choisis un gabarit et un masque dans la personnalisation, puis ouvre Ajustement du biomask.", "Compare les valeurs et change de paire tête/masque pour vérifier l’indépendance des réglages.", "Relis les états des pièces dans l’inventaire de production avant de conclure à leur fidélité."],
    scope: "Le chantier de comparaison sans armure garde sa vérification dédiée. Cette fiche n’ajoute aucune validation de proportions ou de fidélité 1:1.",
    source: "docs/gameplay/reconciliation-biomasks-asset-audit-v24.md",
    action: { destinationId: "dev-hunter-appearance", label: "Ouvrir la personnalisation" },
  },
  {
    id: "badlands", title: "Badlands · Littoral, faune et skiff", access: "campaign",
    summary: "Le Littoral des Strates, les équipements de l’âge lointain et la patrouille du skiff ont leur accès dans le jeu de base.",
    keywords: ["Dek", "Kwei", "Genna", "désert", "côte", "serpent", "NECA", "DLC"],
    steps: ["Dans le Monde natal, rejoins le seuil du Désert de Verre et choisis Prendre la piste du littoral.", "Pour le skiff, passe par les Forges, le Comptoir des convois et le registre de mobilité.", "Le DLC filmique se lance séparément au Mausolée, par le masque de Dek / Badlands."],
    scope: "Ces accès utilisent ta campagne et ses conditions d’époque, de rang et d’équipement. La côte native ne propose pas encore de reprise au milieu du parcours.",
    source: "docs/BADLANDS_BASE_INTEGRATION_20261209.md",
    action: { href: "/", label: "Ouvrir le menu de campagne" },
  },
  {
    id: "amengi", title: "Amengi · Vingt dossiers de personnages", access: "reference",
    summary: "Consulter les personnages, les références de silhouette et les deux campagnes du dossier de production.",
    keywords: ["Alpha", "statues", "parias", "ancestral", "flash-back", "ennemis"],
    steps: ["Compare les silhouettes des survivants et de l’époque ancestrale avec leurs références.", "Relis les campagnes et les statuts des visuels ; le dossier n’attribue aucune rencontre jouée."],
    scope: "Ce lien ouvre la présentation Amengi. La présence d’une fiche ou d’une image ne signifie pas que toutes ses animations sont terminées.",
    source: "docs/campagne/culture-yautja/ALPHA_ET_AMENGI.md",
    action: { href: "/game/amengi-v1/index.html", label: "Ouvrir le dossier Amengi" },
  },
  {
    id: "childhood", title: "Parcours de vie · Enfance et Bad Blood", access: "campaign",
    summary: "Reprendre les départs par morphotype et origine, les scènes d’enfance et les conséquences de la prédation hors du Code.",
    keywords: ["naissance", "race", "clan", "mentor", "alignement", "justice", "V3"],
    steps: ["Crée un emplacement de campagne et compare le départ d’un autre morphotype et d’une autre origine.", "Joue ses gestes et ses étapes, puis vérifie la reprise depuis son propre jalon.", "Les rencontres Bad Blood et leurs conséquences se vérifient dans une vie adulte disposant des conditions requises."],
    scope: "Les anciens parcours conservent leur progression. Les douze scènes d’enfance n’ont pas toutes une qualification navigateur complète.",
    source: "docs/gameplay/life-paths-v3-20261209.md",
    action: { href: "/", label: "Ouvrir les campagnes" },
  },
  {
    id: "apprentices", title: "Mentorat · Vingt apprentis", access: "campaign",
    summary: "Les identités, méthodes d’enseignement, exercices et accords de terrain des apprentis sont réunis dans leur dossier natif.",
    keywords: ["apprenti", "sexe", "origine", "personnalité", "triade", "alcôve", "compagnon"],
    steps: ["Depuis une campagne adulte admissible, ouvre Les voix du cercle et compare les vingt dossiers.", "Choisis une méthode, puis joue la chasse du mentor qui fournit une nouvelle preuve avant l’exercice commun.", "Après les enseignements, vérifie l’accord, le quartier et la disponibilité avant de préparer une sortie en triade."],
    scope: "Un accord personnel à la fois. Une fiche ne donne ni victoire de chasse, ni rite Blooded, ni compagnon automatiquement disponible.",
    source: "docs/gameplay/apprentice-native-v3-20261209.md",
    action: { href: "/", label: "Reprendre le mentorat en campagne" },
  },
  {
    id: "prosthetics", title: "Reconstruction · Blessures et prothèses", access: "campaign",
    summary: "Retrouver les soins, les interventions et le suivi des séquelles au vrai poste de traitement.",
    keywords: ["prothèse", "membre", "blessure", "Bionic", "mécanique", "médecine", "réputation"],
    steps: ["Rejoins le poste de soins de la maison de clan ou la station de traitement de l’infirmerie de ton vaisseau.", "Compare les modes de blessures et le devis : reconstruction médicale ou augmentation volontaire.", "Relis le reçu, le solde et l’état du membre après retour à la partie."],
    scope: "Les interventions utilisent la campagne. La défiance envers l’augmentation volontaire est une coutume locale du jeu ; les visuels de prothèses gardent leur statut de référence.",
    source: "docs/campagne/atelier-reconstruction-retour-v1-20261209.md",
    action: { href: "/", label: "Rejoindre les soins en campagne" },
  },
  {
    id: "chronology", title: "Chronologie · Départs et héritiers", access: "campaign",
    summary: "Examiner les disponibilités des compagnons et l’avertissement avant une mission de rang qui change d’époque.",
    keywords: ["époque", "saut temporel", "héros", "héritier", "loyauté", "adieux", "Dek"],
    steps: ["Consulte la chronologie et les dossiers des contacts connus dans ta campagne.", "Avant une mission de rang concernée, lis la période visée, les départs annoncés et les obligations encore ouvertes.", "Reviens aux préparatifs si un arc ou un adieu doit encore être joué."],
    scope: "Le catalogue /dev n’avance pas le temps de ta partie. Ces conséquences se vérifient sur une progression de campagne admissible.",
    source: "docs/campagne/approfondissement-systemique-20261207/SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md",
    action: { href: "/", label: "Ouvrir la chronologie en campagne" },
  },
  {
    id: "boarding", title: "Abordage · Retour, atmosphère et captif", access: "session",
    summary: "Retrouver le parcours de coursive existant et le suivi des ajouts de sabotage, d’atmosphère et d’escorte.",
    keywords: ["V17", "sas", "oxygène", "dépressurisation", "explosion", "escorte", "sabotage"],
    steps: ["Dans l’essai, choisis un objectif, franchis les coursives et rejoins le sas pour jouer le retour.", "Pour le sabotage chronométré, les fuites et la protection du captif V17, reprends une interception compatible en campagne."],
    scope: "Cet accès conserve le scénario de coursive déjà préparé. Il ne prétend pas précharger tous les cas de sabotage et d’escorte V17.",
    source: "docs/ship-boarding-v17-validation-20261209.md",
    action: { destinationId: "dev-space-boarding", label: "Ouvrir la coursive de test" },
  },
  {
    id: "homeworld", title: "Monde natal · Routes, grottes et chasses", access: "session",
    summary: "Retrouver la traversée libre et les scénarios régionaux avec leurs conditions de passage et de retour.",
    keywords: ["V245", "200", "quêtes", "élites", "souterrains", "montures", "véhicules", "régions"],
    steps: ["Choisis Parcours libre ou une approche de grotte, puis utilise les commandes et la carte natives.", "Compare le même trajet à pied, en monture et en véhicule ; descends pour emprunter un sentier piéton.", "Joue les rencontres et rapporte les preuves par un retour physique au clan."],
    scope: "Les scènes isolées précisent leurs prérequis préparés. Leurs récompenses restent dans cet essai temporaire.",
    source: "docs/campagne/quetes-regionales-v245/forbidden-reserve.md",
    action: { destinationId: "dev-homeworld-open", label: "Ouvrir la traversée libre" },
  },
];

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");

export function filterDevRecentAdditions(query: string, access: DevRecentAccess | "all" = "all") {
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  return DEV_RECENT_ADDITIONS.filter(item => {
    if (access !== "all" && item.access !== access) return false;
    const text = fold([item.title, item.summary, ...item.keywords, ...item.steps, item.scope].join(" "));
    return terms.every(term => text.includes(term));
  });
}
