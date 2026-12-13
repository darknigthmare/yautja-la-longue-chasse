/** Original career operations; maps, thresholds and institutions are authored
 * for this game, not claimed as a universal canon hierarchy. */
export const LIFE_PATH_IDS_V1 = ['bad-blood', 'exile', 'enforcer', 'mentor', 'adjutant', 'federation'] as const;
export type LifePathIdV1 = typeof LIFE_PATH_IDS_V1[number];
export interface LifePathDefinitionV1 {
  id: LifePathIdV1; label: string; summary: string; entry: readonly string[];
  rights: readonly string[]; costs: readonly string[]; advantages: readonly string[]; lore: string;
}
export const LIFE_PATHS_V1: readonly LifePathDefinitionV1[] = [
  { id: 'bad-blood', label: 'Bad Blood', summary: 'Rejeter le code peut aller jusqu’à traquer et tuer d’autres Yautja. Les actes commis, leur répétition et les contre-chasses déterminent cette vie renégate.',
    entry: ['Une agression délibérée contre un chasseur identifié peut engager cette rupture au cours d’une rencontre.', 'Ni la naissance, ni une prothèse réparatrice, ni un échec de chasse ne suffisent. Un duel reconnu, une défense légitime ou un mandat ne deviennent pas un meurtre par simple assimilation.'],
    rights: ['Chasses indépendantes et contrats du réseau renégat.', 'Les possessions et les titres historiques restent inscrits.'],
    advantages: ['Circuits récupérés après une extraction effective, utilisables pour brouiller une prochaine traque.', 'Renseignements sur les traqueurs et routes de fuite. La notoriété n’est pas de l’honneur.'],
    costs: ['Les agressions et meurtres provoquent une perte d’honneur, des preuves transmises et des mandats. La répétition accélère la pression des Enforcers.', 'Mandats Enforcer, mentorat officiel et fédération reconnus par le clan suspendus. Une fuite conserve les crimes déjà commis.'],
    lore: 'Predator: Bad Blood fournit un précédent de tueur traqué par un Enforcer. La prédation en série est une conduite possible ; elle ne décrit pas automatiquement chaque Bad Blood. Ces quatre victimes et procédures sont originales au jeu.' },
  { id: 'exile', label: 'Exilé', summary: 'Reconstruire sa place après une rupture volontaire ou un bannissement, sans présumer une culpabilité.',
    entry: ['Rupture assumée avec le clan ou sanction d’exil enregistrée.', 'Le motif et le clan qui l’a prononcée restent distincts de la réputation.'],
    rights: ['Survie, chasse et alliances indépendantes.', 'Préparer un dossier de retour ; la décision reste au clan.'],
    advantages: ['Halte autonome, piste de récupération et appui d’un témoin.', 'Conservation du parcours de chasse et des liens personnels consentis.'],
    costs: ['Encadrement officiel des jeunes et charges du clan suspendus.', 'Une mission de survie ne vaut pas amnistie automatique.'],
    lore: 'Dek, Exiled (PHG) et Scarface fournissent des précédents distincts ; les causes de leurs exils ne sont pas interchangeables.' },
  { id: 'enforcer', label: 'Enforcer', summary: 'Poursuivre une cible désignée, protéger les preuves et rendre compte de son mandat.',
    entry: ['Rang Adjutant reconnu, trois chasses accomplies et situation régulière.', 'Qualification de terrain puis mandat limité à une cible identifiée.'],
    rights: ['Mandats de traque du conseil et retour des preuves.', 'Fonction compatible avec le mentorat quand aucun élève n’est déjà engagé.'],
    advantages: ['Accès aux opérations du conseil après qualification.', 'Reconnaissance de service conservée dans la chronique.'],
    costs: ['Une accusation, une détention ou une sanction suspend les nouveaux ordres.', 'Un simple exilé ne devient jamais une cible légitime par son seul statut.'],
    lore: 'La fonction est attestée par Predator: Bad Blood / Enforcer ; examen et procédure de mandat sont des adaptations du clan jouable.' },
  { id: 'mentor', label: 'Mentor', summary: 'Choisir parmi vingt individus et adapter trois enseignements à leurs capacités, leur histoire et leur manière de réagir. Un accord personnel peut être actif à la fois.',
    entry: ['Rang Elder reconnu, droits d’encadrement et accord d’un apprenti disponible.', 'Pour les apprentis de camp, une nouvelle chasse du mentor prépare chaque enseignement. Pour les deux cadets de bord, leur propre formation et leur retour vivant restent nécessaires.'],
    rights: ['Transmettre une discipline et guider un retour.', 'Choisir parmi vingt personnes, suspendre ou reprendre leur accord sans effacer les enseignements acquis.'],
    advantages: ['Relation durable et autonomie progressive des élèves.', 'La transmission compte indépendamment des trophées personnels.'],
    costs: ['Échec ou abandon affecte la confiance ; aucun jeune n’est tué arbitrairement.', 'L’autonomie acquise ne remplace pas le rite Blooded du clan de l’élève.'],
    lore: 'Transmission inspirée des chasseurs instructeurs des œuvres ; cadets, exercices et progression sont originaux.' },
  { id: 'adjutant', label: 'Adjutant · guide de pack', summary: 'Exercer la nomination déjà obtenue en ramenant le groupe et en assurant la relève.',
    entry: ['Nomination Adjutant prononcée après le retour de ton premier pack.', 'Situation compatible avec l’encadrement officiel du clan.'],
    rights: ['Reconnaissance de terrain, rassemblement et extraction du pack.', 'Le rôle reste cumulable avec la chasse et le mentorat.'],
    advantages: ['Expérience de coordination conservée entre les sorties.', 'Déblocage successif des responsabilités de guide.'],
    costs: ['Le trophée n’excuse pas de laisser un élève derrière.', 'La nomination suit le retour des jeunes et la reconnaissance de l’instructeur.'],
    lore: 'Fonction inspirée des romans AvP ; rang et ordre des rites suivent la tradition originale déjà définie dans la bible du jeu.' },
  { id: 'federation', label: 'Chef de fédération', summary: 'Unir des clans qui conservent leurs chefs, après une campagne de guerre et des engagements réciproques.',
    entry: ['Clan Leader reconnu et campagne de conquête de Korthas terminée.', 'Accord de trois clans après trois opérations, puis ratification d’un nom.'],
    rights: ['Conduire la coalition reconnue par ses trois membres.', 'Défendre des corridors et arbitrer les droits de chasse du pacte.'],
    advantages: ['Mandat collectif et réseau d’alliés persistants.', 'Le commandement s’ajoute à la direction de son propre clan.'],
    costs: ['La conquête seule ne produit pas d’allégeance.', 'Abandons et défaites fragilisent la cohésion ; une rupture du code suspend le mandat.'],
    lore: 'Fédération, clans alliés et ratification constituent une institution originale du jeu, pas un rang universel attesté.' },
];
export interface LifeFieldPointV1 { x: number; y: number }
export interface LifePathMissionV1 {
  id: string; pathId: LifePathIdV1; title: string; brief: string;
  objectives: readonly (LifeFieldPointV1 & { id: string; label: string })[];
  walls: readonly LifeFieldPointV1[];
  hazards: readonly (LifeFieldPointV1 & { period: number; active: readonly number[] })[];
  start: LifeFieldPointV1; exit: LifeFieldPointV1; width: number; height: number;
  prerequisite: string | null; completionText: string;
  apprenticeId?: 'cadet-sable' | 'cadet-cendre'; trainingProofs?: number; ally?: string;
}
function mission(id: string, pathId: LifePathIdV1, title: string, brief: string,
  labels: readonly [string, string, string], completionText: string, prerequisite: string | null,
  layout: number, extra: Partial<Pick<LifePathMissionV1, 'apprenticeId' | 'trainingProofs' | 'ally'>> = {}): LifePathMissionV1 {
  const positions = [
    [{ x: 2, y: 3 }, { x: 4, y: 1 }, { x: 1, y: 0 }],
    [{ x: 1, y: 1 }, { x: 5, y: 0 }, { x: 4, y: 3 }],
    [{ x: 4, y: 3 }, { x: 5, y: 1 }, { x: 1, y: 0 }],
  ][layout % 3];
  return { id, pathId, title, brief, objectives: labels.map((label, index) => ({ id: 'objective-' + index, label, ...positions[index] })),
    width: 6, height: 4, start: { x: 0, y: 3 }, exit: { x: 0, y: 3 },
    walls: [{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }],
    hazards: [{ x: 3, y: 0, period: 3, active: [1] }, { x: 5, y: 2, period: 4, active: [0, 1] }],
    prerequisite, completionText, ...extra };
}
export const LIFE_PATH_MISSIONS_V1: readonly LifePathMissionV1[] = [
  mission('BB-01', 'bad-blood', 'Briser la ligne de traque', 'Les traqueurs ont retrouvé ton passage. Coupe leurs relais, puis regagne le point de retrait.',
    ['Lire la patrouille', 'Couper le relais de poursuite', 'Ouvrir la piste de fuite'], 'Une route de fuite est connue du réseau renégat ; le mandat demeure.', null, 0),
  mission('BB-02', 'bad-blood', 'Le prix du refuge', 'Un port clandestin accepte une négociation si tu ramènes son gardien isolé.',
    ['Repérer le gardien', 'Sécuriser le repli', 'Ramener le signal du gardien'], 'Une halte clandestine est reconnue. Elle ne fournit ni objet gratuit ni pardon.', 'BB-01', 1),
  mission('BB-03', 'bad-blood', 'Les chasseurs de chasseurs', 'Une bande rivale a placé des leurres. Identifie les traces avant de quitter son encerclement.',
    ['Distinguer le leurre', 'Neutraliser le signal adverse', 'Récupérer la route du réseau'], 'Ton réseau gagne une piste de contre-chasse ; ta notoriété n’est pas de l’honneur.', 'BB-02', 2),
  mission('EX-01', 'exile', 'Une halte sans clan', 'Trouve un abri et une route praticable sur une frontière hostile.',
    ['Vérifier l’eau', 'Ouvrir un abri', 'Baliser un retour sûr'], 'Une halte autonome est consignée pour ta vie d’exilé.', null, 1),
  mission('EX-02', 'exile', 'La technologie perdue', 'Récupère un relais compromis sans exposer la technologie du clan aux proies.',
    ['Repérer le relais', 'Isoler son émission', 'Récupérer son noyau'], 'Le relais récupéré constitue un service recevable, pas une amnistie.', 'EX-01', 2),
  mission('EX-03', 'exile', 'Un témoin du retour', 'Un chasseur indépendant peut attester ton action si tu le guides hors de la zone.',
    ['Rejoindre le témoin', 'Ouvrir son corridor', 'Confirmer son extraction'], 'Le témoignage rejoint ton dossier. Présente la demande au tribunal ; la décision appartient au clan.', 'EX-02', 0),
  mission('EN-01', 'enforcer', 'La trace et le mandat', 'Épreuve du conseil : retrouver le signal d’une cible désignée et distinguer un exilé témoin du suspect.',
    ['Consulter le mandat de la cible', 'Distinguer le témoin exilé', 'Sceller la trace authentifiée'], 'Qualification acquise : le conseil peut te confier ses deux mandats de terrain.', null, 2),
  mission('EN-02', 'enforcer', 'Le relais du Bad Blood', 'Le mandat vise le propriétaire identifié d’un relais volé. Ramène la preuve et sécurise le couloir.',
    ['Confirmer la biométrie autorisée', 'Couper le relais volé', 'Sceller le relevé pour le conseil'], 'Le mandat est rempli et le relevé est déposé ; aucun suspect anonyme n’a été condamné.', 'EN-01', 0),
  mission('EN-03', 'enforcer', 'Le dernier chasseur vivant', 'Le fugitif a abandonné un chasseur blessé. Maintiens le corridor jusqu’à son évacuation.',
    ['Localiser le survivant', 'Contenir la menace', 'Vérifier le dernier passage'], 'Le survivant est revenu et ton service Enforcer est consigné.', 'EN-02', 1),
  ...(['cadet-sable', 'cadet-cendre'] as const).flatMap((apprenticeId, index) => {
    const prefix = index === 0 ? 'MS' : 'MC', name = index === 0 ? 'Saar-Kesh' : 'Vrakh-Sen';
    return [
      mission(prefix + '-01', 'mentor', name + ' · Lire avant de poursuivre', 'Laisse l’élève relever la piste, indique le danger, puis accompagne son retour.',
        ['Laisser lire la piste', 'Faire reconnaître le danger', 'Faire préparer le retour'], name + ' apprend à relier la chasse au retour du groupe.', null, index, { apprenticeId, trainingProofs: 1 }),
      mission(prefix + '-02', 'mentor', name + ' · La proie et le partenaire', 'Un partenaire est isolé. L’élève doit préparer sa récupération avant la poursuite.',
        ['Faire localiser le partenaire', 'Faire ouvrir le couvert', 'Ramener les deux signaux'], name + ' sait tenir une responsabilité de groupe.', prefix + '-01', index + 1, { apprenticeId, trainingProofs: 2 }),
      mission(prefix + '-03', 'mentor', name + ' · Le retour autonome', 'L’élève conduit le relevé, choisit la route et ramène sa propre preuve devant toi.',
        ['Observer sa décision de piste', 'Le laisser sécuriser le passage', 'Recevoir sa preuve de retour'], name + ' est autonome dans cette discipline. Ses marques Blooded restent soumises à son propre rite.', prefix + '-02', index + 2, { apprenticeId, trainingProofs: 3 }),
    ];
  }),
  mission('AD-01', 'adjutant', 'Avant les premières lames', 'Prépare le terrain de la sortie sans faire les gestes de chasse à la place du jeune pack.',
    ['Vérifier le terrain', 'Marquer la limite de poursuite', 'Fixer le signal de rappel'], 'Le pack possède un périmètre et un signal de retour.', null, 0),
  mission('AD-02', 'adjutant', 'Le jeune isolé', 'Une rupture de visibilité coupe le groupe. Reprends le contact avant de ramener les élèves.',
    ['Relever le signal manquant', 'Regrouper sous couvert', 'Compter les jeunes au passage'], 'Tous les signaux du pack sont réunis ; l’expérience de guide progresse.', 'AD-01', 1),
  mission('AD-03', 'adjutant', 'Prendre la relève', 'Le chef instructeur est retenu en arrière. Assure la relève et vérifie le dernier passage.',
    ['Recevoir le relais du chef', 'Tenir le couloir de retour', 'Compter le dernier élève'], 'La relève de commandement du pack est consignée, sans conférer la direction du clan.', 'AD-02', 2),
  mission('FE-01', 'federation', 'Le corridor de Basalte', 'Après Korthas, prouve que le corridor conquis sert aussi les chasseurs du clan voisin.',
    ['Reconnaître la limite contestée', 'Rouvrir le corridor', 'Recevoir le serment des Scories'], 'La Garde des Scories adhère au pacte de défense.', null, 2, { ally: 'Garde des Scories' }),
  mission('FE-02', 'federation', 'Les balises de l’Orbite', 'Les Veilleurs demandent un passage sûr et le respect de leur propre chef.',
    ['Repérer les balises perdues', 'Sécuriser le convoi allié', 'Recevoir le serment des Veilleurs'], 'Les Veilleurs de l’Orbite adhèrent sans perdre leur autonomie.', 'FE-01', 0, { ally: 'Veilleurs de l’Orbite' }),
  mission('FE-03', 'federation', 'Trois clans, une chasse', 'Une menace ferme les droits de chasse des dunes. Conduis une défense et rapporte l’accord des chefs.',
    ['Confirmer les droits de chasse', 'Réunir la défense commune', 'Recevoir le troisième serment'], 'Les Lames des Dunes rejoignent le pacte. Les trois chefs peuvent ratifier la fédération.', 'FE-02', 1, { ally: 'Lames des Dunes' }),
];
export const lifePathMissionV1 = (id: unknown) => LIFE_PATH_MISSIONS_V1.find(mission => mission.id === id);
