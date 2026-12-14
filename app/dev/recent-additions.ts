import { devSearchMatches } from "./search";

export type DevRecentAccess = "session" | "lab" | "campaign" | "reference";
export type DevRecentFilter = DevRecentAccess | "development" | "all";
export interface DevRecentFilters { query: string; access: DevRecentFilter }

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
  sourceCommit?: string;
  alternateSession?: { destinationId: string; label: string };
  trial?: {
    destinationId: string;
    label: string;
    summary: string;
    steps: readonly string[];
    scope: string;
  };
  action: { destinationId: string; label: string } | { href: string; label: string };
}

/** The common source pin lives in DEV_WORKSTREAM_REVIEW. Keep a separate sourceCommit
 * for branch-specific guides and the subsequent continuation.
 * Presence here describes an entry point, never a new production qualification. */
export const DEV_RECENT_ADDITIONS: readonly DevRecentAddition[] = [
  {
    "id": "fps-native",
    "title": "Vey · FPS mobile et poste d’affût",
    "access": "session",
    "summary": "Compare le sol et les mains au repos, en action et lors d’un soin. Pour changer de famille de mains, commence par la personnalisation.",
    "keywords": [
      "FPS",
      "première personne",
      "pause",
      "caméra",
      "affût",
      "visée",
      "mobile",
      "2,5D",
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
      "déployé",
      "relief",
      "roche",
      "passages",
      "masque",
      "lisibilité",
      "face",
      "trois-quarts",
      "dos",
      "9 sprites",
      "81 cases"
    ],
    "steps": [
      "Sur Vey, ouvre la pause et passe en FPS mobile. Repère un motif du sol, avance, reviens au même endroit et compare le motif. Observe les proportions du décor au zoom.",
      "Face à un passage rocheux, tourne lentement le regard. Compare le relief du sol et le contour du masque. Lorsqu’un personnage couvert par les nouvelles vues se tourne, observe le passage de face à trois-quarts puis de dos.",
      "Choisis le poste d’affût au sol. Vérifie que le sol reste stable et que la marche est bloquée, puis reviens au mode mobile et à la vue initiale.",
      "Pour comparer les mains, ouvre la personnalisation. Essaie un corps classique sans armure AvP, puis avec la famille d’armure AvP, et enfin le corps Feral. Feral reste prioritaire sur l’armure.",
      "Pour chaque parure confirmée, choisis « Chasser avec la parure confirmée » et passe en vue FPS. Compare les avant-bras à équipement identique, au repos puis en mouvement.",
      "Si le gantelet Jungle est équipé, observe le volet qui découvre le clavier pendant un relevé. Un soin accepté affiche le Médicomp. À la fin du soin, vérifie que la pose correspond à l’équipement actuel.",
      "En portrait, tourne lentement le regard de gauche à droite. Observe les doigts et les bords de l’écran au passage d’un coin à l’autre."
    ],
    "scope": "Le chapitre 23 recense 72 poses, soit 24 par famille (39 conservées et 33 nouvelles au total). Ces essais sur Vey ne débloquent rien en campagne et ne donnent pas accès à tous les modèles. Le rendu par couches reste possible pour les variantes sans illustration complète ou aux angles extrêmes en portrait. La revue artistique reste ouverte. Le chapitre 24 présente les neuf sprites directionnels et leurs 81 cases. Les éclairages du ciel et des surfaces des Îles se vérifient dans les Îles.",
    "source": "docs/MODE_FPS_YAUTJA.md",
    "action": {
      "destinationId": "mission-jungle-vey",
      "label": "Comparer les vues sur Vey"
    },
    "sourceCommit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "alternateSession": {
      "destinationId": "dev-hunter-appearance",
      "label": "Choisir la parure avant la chasse"
    }
  },
  {
    "id": "wristcomp-sector-survey",
    "title": "Vey · Carte et relevés du Wristcomp",
    "access": "session",
    "summary": "Épingle une trace ou un contact près d’une frontière. Sur la carte de chasse, distingue le dernier relevé d’un secteur réellement visité.",
    "keywords": [
      "Wristcomp",
      "Vey",
      "carte de chasse",
      "frontière",
      "épingle",
      "indice",
      "secteur",
      "relevés",
      "fraîcheur",
      "PNJ",
      "exploration",
      "journal",
      "trace",
      "contact"
    ],
    "steps": [
      "Dans la jungle de Vey, cherche une trace ou un contact près de la limite d’un secteur encore inexploré. Lis le relevé dans le Wristcomp.",
      "Épingle le relevé et ouvre la carte de chasse. Avant de franchir la frontière, vérifie que l’indice ne révèle aucun nom de lieu inconnu et ne valide aucune visite.",
      "Éloigne-toi puis reviens au journal. Compare la fraîcheur de l’information. L’épingle reste au point relevé, même si le contact se déplace."
    ],
    "scope": "L’essai dépend des indices rencontrés pendant la sortie. L’épingle concerne le journal courant. La carte ne permet aucun transfert entre secteurs et cet essai n’ouvre aucun lieu dans ta campagne.",
    "source": "docs/campagne/RELEVES_DE_SECTEUR_20261212.md",
    "sourceCommit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "action": {
      "destinationId": "mission-jungle-vey",
      "label": "Suivre un relevé sur Vey"
    }
  },
  {
    "id": "biomask-ground",
    "title": "Biomask · Contact au sol",
    "access": "session",
    "summary": "Suivre un masque déposé, son état et sa récupération en chasse.",
    "keywords": [
      "coque",
      "biomask",
      "dépôt",
      "sol",
      "V4",
      "impact",
      "Vey"
    ],
    "steps": [
      "Dans la chasse de Vey, retire puis dépose le masque. Éloigne-toi et observe la position de la coque.",
      "En cas d’impact sur la coque, compare son intégrité à celle du porteur. Reviens au point de dépôt, reprends la pièce et vérifie que le sol est dégagé."
    ],
    "scope": "L’essai ne provoque aucun impact. Les sons à distance des Îles et la reprise d’une archive réelle demandent des contextes séparés.",
    "source": "docs/gameplay/biomask-lifecycle-v4.md",
    "action": {
      "destinationId": "mission-jungle-vey",
      "label": "Observer le masque sur Vey"
    }
  },
  {
    "id": "life-saal",
    "title": "Parcours de vie · Le signal de Saal",
    "access": "campaign",
    "summary": "Recouper la signature du prototype OR-7 dans la ceinture de Saal, autour d’Oseris.",
    "keywords": [
      "Saal",
      "Oseris",
      "OR-7",
      "relevé",
      "prototype",
      "Warp",
      "V10"
    ],
    "steps": [
      "Dans Chronique de campagne, ouvre Warp · expéditions temporelles. Termine Le relevé du prototype avec ce chasseur et cette coque.",
      "Rejoins Oseris, hors trajet et hors amarrage. Lance la recherche dans Saal et relève les émissions du contact mobile depuis plusieurs points.",
      "Reviens consulter le rapport. Après un retrait, compare les observations fixes conservées et les mesures mobiles à reprendre."
    ],
    "scope": "Le registre de navigation et le rapport OR-7 déterminent l’accès. Ouvrir la carte ne suffit pas pour arriver. Le contact ne révèle pas son pilote.",
    "source": "docs/gameplay/life-paths-v10-20261210.md",
    "action": {
      "href": "/",
      "label": "Rejoindre la chronique en campagne"
    }
  },
  {
    "id": "canopy-guidance",
    "title": "Monde natal · Guidage avec le Canopy",
    "access": "campaign",
    "summary": "Comparer le tracé à pied et avec le harnais porté dans les passages étroits.",
    "keywords": [
      "harnais",
      "Canopy",
      "guidage",
      "portage",
      "sentier",
      "V266"
    ],
    "steps": [
      "Après acquisition du Canopy, pose-le à l’arrêt. À pied, rejoins le repère Portage, oriente-toi comme indiqué et choisis « Porter le Canopy au dos ».",
      "Demande un guidage vers un seuil. Compare la ligne et la flèche avec puis sans le harnais, après l’avoir posé dans un espace libre."
    ],
    "scope": "Le contrôle peut refuser un tracé ou le signaler non vérifié. Il conserve la destination sans choisir automatiquement un détour ni poser le harnais.",
    "source": "docs/canopy-navigation-v266.md",
    "action": {
      "href": "/",
      "label": "Reprendre le portage en campagne"
    }
  },
  {
    "id": "trophy-conservation",
    "title": "Trophées · Conservation des dents",
    "access": "campaign",
    "summary": "Retrouver la même pièce de la récolte au dépôt, puis dans les archives.",
    "keywords": [
      "V288",
      "dent",
      "Hell-Hound",
      "Bad Blood",
      "conservation",
      "atelier",
      "couronne",
      "mâchoire"
    ],
    "steps": [
      "Avec une prise admissible, compare les pièces proposées pour un Hell-Hound ou un Bad Blood. Observe le contact à la bouche lors de la récolte.",
      "À l’atelier, suis la même dent pendant la préparation et le montage. Rouvre la réserve après sauvegarde pour vérifier sa conservation."
    ],
    "scope": "La présence d’une pièce dépend du donneur et des conditions de la chasse. Les contours utilisent les sources du jeu et restent soumis à la revue artistique.",
    "source": "docs/CHANTIER_GORE_V288.md",
    "sourceCommit": "4c31caa92b05a2168562d6d2577de329d94585b1",
    "action": {
      "href": "/",
      "label": "Reprendre la campagne"
    }
  },
  {
    "id": "pit-career",
    "title": "The Pit · Inscription et premier titre",
    "access": "campaign",
    "summary": "Vérifier la disponibilité des participants et des arènes avant le Duel, puis suivre les étapes du Relais jusqu’au Champion.",
    "keywords": [
      "The Pit",
      "arène",
      "SYS14",
      "carrière",
      "relais",
      "Gardien du seuil",
      "champion",
      "inscription",
      "disponibilité",
      "participants",
      "réservation",
      "sortie volontaire",
      "abandon"
    ],
    "steps": [
      "Depuis le vaisseau ou la cité, ouvre The Pit puis Carrière d’arène. Consulte les participants et leurs arènes. Choisis « Inscrire les participants » puis « Entrer dans l’arène ».",
      "Si la sauvegarde a changé ou reste inaccessible, si une sortie est en cours, si une blessure reste à stabiliser ou si J1 a déjà une place, lis le refus. Réessaie après résolution. Le jeu vérifie ces conditions à chaque duel.",
      "Après le Duel, enchaîne les trois adversaires du Relais avec « Affronter le suivant ». Les points de vie restants sont reportés. Entre les duels, appuie sur Échap puis choisis « Garder les places » pour continuer.",
      "Pour tester la sortie volontaire, vérifie la demande de confirmation et choisis « Confirmer le retrait ». Retrouve les épreuves déjà gagnées. Après une victoire contre le Champion, vérifie le titre Gardien du seuil et les dix points d’honneur accordés une seule fois."
    ],
    "scope": "La carrière suit ta partie. Les réservations durent le temps de la séance. Les concurrents du cercle incarnent les combattants du catalogue. L’inscription ne déplace aucun PNJ et ne déclenche ni paiement, ni dépôt, ni soin de campagne. L’atelier d’animation reste séparé.",
    "source": "docs/pit/carriere-premier-titre-20261212.md",
    "sourceCommit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "action": {
      "href": "/",
      "label": "Ouvrir la campagne pour entrer dans la fosse"
    }
  },
  {
    "id": "regional-watch",
    "title": "Villages · Relève au poste ouest",
    "access": "campaign",
    "summary": "Observer le guetteur du clan après confirmation du rapport régional.",
    "keywords": [
      "guetteur",
      "poste ouest",
      "pisteur",
      "village",
      "veille",
      "sentinelle"
    ],
    "steps": [
      "Rejoins un village du monde natal et repère la sentinelle à l’ouest. Effectue les relevés régionaux.",
      "Remets ton rapport au pisteur et attends sa confirmation. Reviens au poste ouest pour comparer la garde avec celle du premier passage."
    ],
    "scope": "La garde visible dépend du clan et de la remise du rapport. Un simple passage dans le village ne valide pas les relevés.",
    "trial": {
      "destinationId": "dev-regional-watch",
      "label": "Comparer les dix clans en essai",
      "summary": "Compare les deux tenues de chaque veilleuse et suis ta progression dans les dix clans, à la souris ou au clavier.",
      "steps": [
        "Choisis un clan par son nom ou par son numéro. Sur la rangée des postes, les flèches changent de clan. Début et Fin rejoignent le premier et le dernier.",
        "Choisis « Revoir l’attente », puis « Confirmer le rapport ». Compare la tenue de gauche et celle de droite ainsi que les deux repères de semelle.",
        "Quand les deux dessins sont visibles, choisis « Marquer comme comparé ». Utilise les coches pour retrouver les postes à examiner. F8 revient aux lieux."
      ],
      "scope": "Les relevés sont préparés en mémoire. Les coches expriment ton propre constat. Quitter ou recommencer les efface, sans modifier la campagne ni les rapports de tes villages."
    },
    "source": "docs/campagne/VEILLE_REGIONALE_20261212.md",
    "sourceCommit": "639efbb9c38437f2fcedf45879dbd5f39a8c9b42",
    "action": {
      "href": "/",
      "label": "Reprendre la visite du village"
    }
  },
  {
    "id": "village-duties-v87",
    "title": "Villages · Quatre ateliers par clan",
    "access": "campaign",
    "summary": "Retrouve les fonctions de l’escorte, des deux gardes et du patrouilleur aux quatre ateliers de chacun des dix villages.",
    "keywords": [
      "Homeworld",
      "V87",
      "V4",
      "postes villageois",
      "40 portraits",
      "Chemins du village",
      "atelier",
      "escorte",
      "tri",
      "réglage",
      "patrouilleur",
      "observation",
      "réserve",
      "préparation",
      "PNJ"
    ],
    "steps": [
      "Dans un village, ouvre « Chemins du village ». Choisis un atelier, rejoins le repère au sol et sélectionne « Participer ». Lis la fonction locale et la consigne avant chaque geste.",
      "Chez les Maisons des Braises, essaie « Tri des charges cendrées » avec l’Escorte des Porte-Cendres. Suis les trois consignes pour la charge fragile, la charge intacte et le coffret scellé, puis choisis « Voir le chemin » vers la maison commune.",
      "Compare les trois autres postes du village. Le garde des ateliers suit le réglage, le patrouilleur l’observation et le garde des réserves la préparation."
    ],
    "scope": "Les 40 portraits illustrent les fonctions locales dans le panneau d’activité. Ils ne remplacent ni les spécialistes, ni les résidents mobiles, ni la veilleuse du poste ouest. L’avancement des trois gestes vaut pour la visite en cours.",
    "source": "docs/campagne/POSTES_VILLAGEOIS_20261212.md",
    "sourceCommit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "action": {
      "href": "/",
      "label": "Rejoindre un atelier en campagne"
    }
  },
  {
    "id": "pack-justice",
    "title": "Tribunal · Responsabilité et accusés de réception",
    "access": "campaign",
    "summary": "Au Pantanal, compare la conduite du jeune et l’ordre reçu. Au tribunal, vérifie qui conserve une pièce après la perte du relais local.",
    "keywords": [
      "T-CT-P3",
      "rappel",
      "Unblooded",
      "Adjutant",
      "pack",
      "responsabilité",
      "tribunal",
      "preuves",
      "SYS06",
      "SYS06-R1-03",
      "pièce locale",
      "accusé",
      "Elder",
      "Adjudicator",
      "transmission",
      "relais",
      "provenance",
      "juge compétent"
    ],
    "steps": [
      "Sur Terre, choisis la sortie de pack T-CT-P3 au Pantanal. Avance deux fois puis attends la rupture de discipline.",
      "Au premier tour, choisis « Rappeler Unblooded » pour remettre le jeune à couvert. Dégage ensuite le passage.",
      "Dans une autre sortie d’essai, porte le biomasque et laisse passer deux tours sans intervenir. Ouvre Justice puis Tribunal. Compare le geste du jeune et l’ordre donné. La déposition sur place reste possible sans masque.",
      "Avant de comparaître, ouvre « Relais du dossier ». Choisis le relevé de l’acte, puis « Un Elder du clan » et « Transmettre ». Lis l’accusé de réception. La seconde pièce documente la contrainte.",
      "Sur cette partie d’essai, choisis « Détruire le relais » et « Confirmer la destruction », puis recharge. Compare l’Elder et l’Adjudicator. Vérifie la provenance et la portée de l’accusé puis utilise « Comparaître sur accusé » auprès du juge compétent."
    ],
    "scope": "Ces actions ont de vraies conséquences en campagne. Le relais appartient au dossier. L’autre destinataire ne reçoit aucune copie. Les archives sans source ne permettent aucun transfert. Le dossier distingue les responsabilités et ne condamne pas automatiquement l’Adjutant.",
    "source": "docs/campagne/approfondissement-systemique-20261207/SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md",
    "sourceCommit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "action": {
      "href": "/",
      "label": "Ouvrir la campagne terrestre"
    }
  },
  {
    "id": "ocular-relay",
    "title": "Clinique · Relais oculaire",
    "access": "campaign",
    "summary": "Vérifier le côté et l’état de l’œil sur le schéma de l’atelier de reconstruction.",
    "keywords": [
      "relais",
      "oculaire",
      "œil",
      "oeil",
      "soins",
      "clinique",
      "réparation"
    ],
    "steps": [
      "Rejoins l’infirmerie de ton vaisseau personnel ou le soigneur du pavillon de clan. Ouvre l’atelier de reconstruction.",
      "Compare les indications gauche et droite du dossier. Si une réparation du relais est proposée, vérifie la mise à jour du schéma après les soins."
    ],
    "scope": "Ce dessin d’atelier suit le dossier clinique de la campagne. Il ne pose aucun calque sur le visage en chasse ni à l’atelier d’apparence.",
    "source": "docs/campagne/RELAIS_OCULAIRE_20261212.md",
    "sourceCommit": "639efbb9c38437f2fcedf45879dbd5f39a8c9b42",
    "action": {
      "href": "/",
      "label": "Rejoindre l’atelier de reconstruction"
    }
  },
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
    sourceCommit: "996d823b2fe581a4d63eeafd552324fe46b87220",
    action: { href: '/', label: 'Reprendre la carte en campagne' },
  },
  {
    id: "spiderman-skinner-sprites", title: "Predator vs Spider-Man · Chasseurs et Skinner", access: "session",
    summary: "Skinner dispose d’un couvre-bouche en peaux de rats cousues, distinct de sa coiffe et de son mantelet. La tenue de rats laisse voir le filet et les sangles du torse.",
    keywords: ["Skinner", "Bad Blood", "Spider-Man", "rats", "cape", "tresse", "marque", "biomask", "peaux", "lame courbe", "couvre-bouche", "coutures"],
    steps: ["Dans la personnalisation, choisis Chasseur 01, 02, 03 ou Skinner. Compare les pièces puis la tenue de rats.",
      "Active ou retire séparément le couvre-bouche, la coiffe et le biomask. Le vêtement de visages reste un choix facultatif. Essaie ensuite l’une des six armes du lot dans l’arsenal.",
      "Compare les gestes et le réglage Gore réduit. La sélection des pièces reste enregistrée lorsque ce réglage les masque."],
    scope: "Quatre identités, cinq configurations et 170 entrées modulaires. Le couvre-bouche suit la tête et conserve son identifiant ; les anciennes sélections restent enregistrées. Les coutures cachées et la fidélité artistique restent à qualifier.",
    source: "docs/campagne/SPIDERMAN_SKINNER_FIDELITE_V3.md",
    sourceCommit: "c893a24a729e3b0fe0020b0af147af84bd232dea",
    action: { destinationId: "dev-hunter-appearance", label: "Ouvrir les personnages modulaires" },
  },
  {
    id: "skinner-new-york", title: "New York · Tanière et coupures de courant", access: "campaign",
    summary: "Un contrat terrestre mène à la tanière de Skinner. Les commandes du quartier agissent sur les lampes, la surveillance et les portes reliées.",
    keywords: ["New York", "Terre", "Skinner", "générateur", "électricité", "trône", "vaisseau", "camouflage"],
    steps: ["Dans le journal terrestre de ta campagne, choisis T-NY-SKINNER · Tanière de Skinner. Le contrat demande le rang Blooded.",
      "Approche une commande électrique et utilise la touche d’interaction affichée pour couper puis rétablir les appareils reliés.",
      "Essaie le passage manuel d’une porte hors tension. La reprise conserve les circuits coupés et les portes ouvertes manuellement."],
    scope: "La reprise garde les circuits du quartier dans le point de sauvegarde terrestre. Les vues de référence du mantelet et des silhouettes ne sont pas des personnages jouables.",
    source: "docs/campagne/SPIDERMAN_SKINNER_TERRE_V1.md",
    sourceCommit: "112bc979b3a87de5b7ec384e0e5aa41f9b524c8a",
    action: { href: "/", label: "Ouvrir la campagne" },
  },
  {
    "id": "planetary-encounters-v4",
    "title": "Planètes · Rencontres régionales",
    "access": "campaign",
    "summary": "Retrouve les patrouilles, synthétiques, drones errants et rivaux Bad Blood de huit sites, avec leurs blessures et observations persistantes.",
    "keywords": [
      "planète",
      "rencontres",
      "patrouille",
      "synthétique",
      "xénomorphe",
      "Bad Blood",
      "Ferrum",
      "Nivalis",
      "Acheron",
      "observation",
      "reprise"
    ],
    "steps": [
      "Reprends une campagne, rejoins Ferrum-6, Nivalis-C, Acheron-Tau ou Acheron-Êta et choisis une région ouverte.",
      "Après la halte ou le passage du seuil, observe les contacts à portée et en vue, puis poursuis ta reconnaissance ou affronte les adversaires présents.",
      "Suspends ta sortie ou rentre, puis reviens par l’autre voie : chaque contact retrouve ses blessures et son observation enregistrées."
    ],
    "scope": "Quatre profils communs existants apportent dix acteurs à huit sites hostiles de quatre mondes. Avec les animaux historiques, 130 individus conservent leur identité ; une scène réunit au plus trois contacts. Les planches existantes sont réutilisées. Les habitants neutres et le système Vardos restent hors de ces incursions.",
    "source": "docs/campagne/planetes-vivantes-20261210/RENCONTRES_REGIONALES_V4.md",
    "action": {
      "href": "/",
      "label": "Reprendre les reconnaissances en campagne"
    },
    "sourceCommit": "d0029e98450a982659b99e319528736cbfd984e3"
  },
  {
    "id": "planetary-reconnaissance",
    "title": "Planètes · Orbites et reconnaissances",
    "access": "campaign",
    "summary": "92 astres dans 18 systèmes : orbites lentes, 40 mondes de reconnaissance, recharges Wolf au camp et faune dont les blessures persistent.",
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
      "grotte",
      "cache",
      "région",
      "faune",
      "observation",
      "blessures",
      "dépôt",
      "cargo",
      "Wolf",
      "recharge",
      "entretien"
    ],
    "steps": [
      "Reprends une campagne disposant d’un vaisseau acquis au chantier. Rejoins réellement le système par une route.",
      "Approche une planète, effectue son balayage, puis choisis une région ouverte et sa voie basse ou haute. Chaque retour réussi ouvre la région suivante.",
      "Rapporte une cache à la navette, réserve son kit lors d’un prochain départ et installe-le dans l’abri. Un camp établi devient un autre point d’arrivée.",
      "Charge des doses possédées de traçage ou de dissolvant au départ. Rejoins l’abri, puis ouvre son dépôt depuis la pause. Les deux voies partagent six places ; la navette ramène les doses encore portées à bord.",
      "Au camp, une dose déposée peut rendre une charge à l’outil Wolf équipé. Le panneau affiche ses réserves et la raison d’un refus ; la chasse reste en pause jusqu’à la confirmation.",
      "Observe un animal vivant avec le scan à portée et en vue. Tu peux poursuivre le relevé sans le tuer ; les blessures et observations restent dans le carnet lors des revisites."
    ],
    "scope": "120 régions paramétrées dans 12 familles de terrain, dont 40 intérieurs avec seuil de retour, et 240 voies. Deux espèces voyageuses, un individu persistant par région partagé entre ses deux voies. Trois caches au maximum par monde ; huit chasses historiques conservées. Les nouveaux relais orbitaux restent sans intérieur ajouté.",
    "source": "docs/campagne/planetes-vivantes-20261210/README.md",
    "sourceCommit": "2678629878aa8983c9c9f3e447a47a278a08c7bf",
    "action": {
      "href": "/",
      "label": "Reprendre la carte en campagne"
    }
  },
  {
    "id": "contact-radio-v1",
    "title": "Vey · Radio locale et secteurs fouillés",
    "access": "campaign",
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
    "steps": [
      "Depuis ta campagne, entre dans une chasse de Vey et approche un groupe humain équipé. Laisse un garde constater ta présence puis sors de sa vue.",
      "Si les relais sont à portée, observe les destinataires rejoindre des points distincts autour du dernier contact. Attends leur arrivée puis le retour de liaison avant de considérer une zone comme signalée.",
      "Suspends puis reprends la même sortie. Vérifie que le groupe tient compte des zones déjà signalées sans reprendre leur fouille depuis le début."
    ],
    "scope": "Chaque envoi demande 0,8 seconde de simulation, avec quatre retransmissions au maximum. La fouille concerne les secteurs praticables du même niveau et les rapports de la chasse en cours. Aucun renfort ni mémoire entre visites. Le guide utilise des gardes placés pour reproduire le scénario.",
    "source": "docs/hunt-contact-radio-sys17-v1-20261210.md",
    "sourceCommit": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "action": {
      "href": "/",
      "label": "Observer les contacts radio en campagne"
    }
  },
  {
    "id": "field-tool-service-v1",
    "title": "Forge · Dépôt du Flaying Tool au poste physique",
    "access": "campaign",
    "summary": "Déposer le même outil à un poste réel, reprendre la commande au même poste et recevoir le renfort après les trois gestes confirmés.",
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
    "steps": [
      "Acquiers le Flaying Tool et conserve deux os secondaires, ou deux matériaux obtenus auprès d’un clan admis.",
      "Rejoins physiquement l’Échoppe d’équipement du marché, l’Atelier des parures aux Forges du Homeworld ou l’armurerie murale du vaisseau personnel possédé et sélectionné, puis dépose l’outil au poste avec les deux matières affichées.",
      "Effectue les trois gestes, suspends puis reprends et récupère le même outil à ce poste. Pour une commande ancienne sans poste, choisis « Reprendre cette commande ici » au lieu réel sans repayer les matières."
    ],
    "scope": "Ce parcours utilise la campagne, son poste réel et ses matières. L’outil déposé reste possédé mais indisponible au prélèvement ; le travail et la remise refusent un autre poste ou un écran distant. Une chasse engagée ou suspendue bloque le service et le travail ne progresse pas en ton absence. Le vaisseau de clan ne propose pas ce poste. AUD-08 reste ouvert : ce raccord ne crée pas de transport universel des armes ou des matières.",
    "source": "docs/gameplay/field-tool-post-v2.md",
    "action": {
      "href": "/",
      "label": "Rejoindre le poste de forge en campagne"
    }
  },
  {
    "id": "arsenal-reference-links-v264",
    "title": "Arsenal · Anubis, Ahab et Clan Leader droit",
    "access": "session",
    "summary": "Retrouver Anubis, Ahab et les sept références V265, puis choisir le poignet gauche ou droit du même tentacule Clan Leader.",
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
    "steps": [
      "Dans la personnalisation, ouvre Forge puis Catalogue des pièces ; Anubis Eye of Ra, Ahab à trois lames et les sept références V265 restent disponibles.",
      "Recherche Witch, Lasershot, Viper, Kwei, Cleopatra ou Clan Leader. Pour le tentacule Clan Leader, applique le poignet droit ou gauche et confirme l’apparence : choisir un côté retire seulement l’autre montage de ce même objet.",
      "Compare le côté et le passage derrière le torse pour le droit. Pendant le chargement, le tentacule entier reste affiché jusqu’au décodage des sept pièces ; les deux fixations d’épaule restent sans adaptateur."
    ],
    "scope": "Cet essai conserve ses changements en mémoire et n’accorde aucune arme ni statistique. Les raccords V264 à V266 réutilisent les masters existants ; Clan Leader garde le poignet gauche par défaut et un seul montage de poignet à la fois. Exalted reste une référence seule dans ce raccord V264 : le master disponible ne prouve pas sa paire complète. Les contrôles de Forge et de poses préparées ne valent ni parcours complet de campagne ni validation artistique humaine 1:1.",
    "source": "docs/clan-leader-right-wrist-v266.md",
    "action": {
      "destinationId": "dev-hunter-appearance",
      "label": "Comparer V264, V265 et le poignet droit V266"
    }
  },
  {
    "id": "residence-forge-visible",
    "title": "Foyer · Appliques forgées visibles",
    "access": "campaign",
    "summary": "Retrouver l’original forgé à son emplacement dans la demeure et vérifier son retrait pendant les déplacements.",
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
    "steps": [
      "Rejoins une demeure admissible dans ta campagne, puis fabrique une applique avec les matériaux et conditions affichés dans son panneau.",
      "Place l’original via les emplacements du coffre ou de l’établi, entre dans la demeure et compare son support de mémoire ou d’exposition.",
      "Décroche, emballe ou déplace l’original, puis reviens vérifier son emplacement après reprise."
    ],
    "scope": "Cet accès utilise ta campagne et son registre V149. Le dessin distingue les supports, l’établi et les coffrets fermés ; il n’ajoute aucune collision ni lampe de simulation. La forme de l’applique est une création originale du jeu.",
    "source": "docs/gameplay/RESIDENCE_FORGE_VISIBLE_V1_2026-12-10.md",
    "action": {
      "href": "/",
      "label": "Rejoindre la demeure en campagne"
    }
  },
  {
    "id": "tribunal-adjournment",
    "title": "Tribunal · Ajourner et reprendre l’audience",
    "access": "campaign",
    "summary": "Suspendre une audience ouverte sans verdict, puis retrouver ses pièces, témoins et étape dans le dossier de justice.",
    "keywords": [
      "justice",
      "tribunal",
      "audience",
      "procès",
      "ajournement",
      "reprise",
      "témoin",
      "verdict"
    ],
    "steps": [
      "Ouvre le dossier de justice de ta campagne et choisis une audience disponible avec ses conditions normales.",
      "Avant le verdict, utilise Ajourner l’audience ; ferme puis rouvre le dossier et vérifie que le même procès attend sa reprise.",
      "Reprends l’audience, compare l’étape, les pièces et les témoins conservés, puis poursuis selon les règles du tribunal."
    ],
    "scope": "L’ajournement et la reprise attendent une écriture confirmée et ne prononcent aucune sanction. La campagne et son procès sont réels ; le déplacement physique des témoins, l’escorte et les quatre parcours originaux restent hors de ce lot.",
    "source": "docs/tribunal-ajournement-sys06-20261210.md",
    "action": {
      "href": "/",
      "label": "Ouvrir le dossier de justice en campagne"
    }
  },
  {
    "id": "arsenal-reference-links-v263",
    "title": "Arsenal · Références Feral et Dek",
    "access": "session",
    "summary": "Comparer deux raccords exacts à des apparences existantes dans le vrai catalogue des pièces.",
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
    "steps": [
      "Dans la personnalisation, ouvre Forge puis Catalogue des pièces et recherche Feral Camo Reveal ou Dek Bone Bison.",
      "Ouvre la référence du gantelet Feral ou du fouet Dek et compare son modèle existant avec sa source de la même édition.",
      "Essaie le choix d’apparence dans l’aperçu ; le corps et l’emport restent ceux du profil de cet essai."
    ],
    "scope": "Cet essai de personnalisation garde ses changements en mémoire. Les deux raccords ne donnent aucune arme ni statistique et ne créent aucun PNG. La revue artistique et les autres références de l’arsenal restent distinctes.",
    "source": "docs/official-arsenal-reference-links-v263.md",
    "action": {
      "destinationId": "dev-hunter-appearance",
      "label": "Ouvrir le catalogue des pièces"
    }
  },
  {
    "id": "biomask-cycle-lab",
    "title": "Biomask · Gestes, impacts et reprise",
    "access": "lab",
    "summary": "Comparer le retrait, la pose, le dépôt et la récupération du même masque dans le compositeur natif.",
    "keywords": [
      "masque",
      "biomasque",
      "cycle",
      "pose",
      "retrait",
      "chute",
      "cassé",
      "vision",
      "sons",
      "anatomie"
    ],
    "steps": [
      "Choisis un gabarit et un masque, puis avance les gestes pas à pas ou lance leur animation. Compare les deux orientations.",
      "Dépose et récupère la pièce, applique un impact ou une panne, puis compare les capteurs, la vision et les sons.",
      "Archiver l’essai et Reprendre l’essai permettent de relire ce seul masque ; Nouvel essai rétablit son état initial."
    ],
    "scope": "L’atelier conserve son état en mémoire. L’archivage volontaire utilise une clé locale propre à cet atelier, sans modifier la campagne. Les échantillons de matières ne sont pas une chasse complète ; les six gabarits et les sons gardent leur revue artistique.",
    "source": "docs/gameplay/biomask-lifecycle-v1.md",
    "action": {
      "href": "/dev/biomask-lifecycle",
      "label": "Ouvrir l’atelier du cycle"
    }
  },
  {
    "id": "reserve",
    "title": "Réserve · Préparer, larguer, chasser",
    "access": "session",
    "summary": "Prépare une chasse, transporte tes prises vivantes et retrouve huit espèces des Isles avec leurs proportions et leurs vues de profil ou de trois-quarts.",
    "keywords": [
      "parachutes",
      "cinématique",
      "caissons",
      "capture",
      "canopée",
      "habitat",
      "28 secteurs",
      "Isles",
      "jaguar",
      "faune native"
    ],
    "steps": [
      "Choisis un monde, puis une capture de faune locale ou un caisson au marché. Le registre démarre vide.",
      "Règle les armes, l’avance des proies et l’insertion. Lis le manifeste avant de confirmer.",
      "Joue le largage, traverse les secteurs, capture ou chasse, puis reviens au point d’extraction. Recommencer remet le registre à zéro."
    ],
    "scope": "Rang Élite, coque et 3 000 marques sont préparés pour l’essai. Les compagnons restent soumis à leur recrutement ; aucun captif ni retour n’est prérempli. Les huit animaux des Isles disposent de vues fixes ; leurs cycles d’animation restent à compléter.",
    "source": "docs/gameplay/RESERVE_CONTINUATION_V9_2026-12-11.md",
    "sourceCommit": "3727c5731766a7e4d6f0da9663222e33427b782d",
    "action": {
      "destinationId": "dev-reserve-hunt",
      "label": "Ouvrir la Réserve de test"
    }
  },
  {
    "id": "trophies",
    "title": "Trophées · Rapide, soigné et préparation",
    "access": "session",
    "summary": "Comparer les durées, les prises disponibles, le portage et les gestes de prélèvement après une vraie rencontre.",
    "keywords": [
      "gore",
      "dépeçage",
      "colonne",
      "tête",
      "membre",
      "victoire",
      "rugissement",
      "anatomie",
      "V281"
    ],
    "steps": [
      "Pars sur Oseris-IV avec l’outil de dépeçage. Remporte une rencontre avant d’approcher la dépouille.",
      "Compare Rapide et Soigné, les durées, la qualité annoncée et les refus propres à la partie choisie.",
      "Observe la levée, le rangement et le portage. La préparation différée des prises se poursuit en campagne."
    ],
    "scope": "La gestuelle et les pièces présentes sont testables ; la revue artistique des variations d’anatomie reste distincte de cet essai.",
    "source": "docs/hunt-feedback-v281.md",
    "action": {
      "destinationId": "mission-jungle-vey",
      "label": "Essayer les prélèvements"
    }
  },
  {
    "id": "phg-mimicry",
    "title": "Arsenal PHG · Pièges et mimicry",
    "access": "session",
    "summary": "Retrouver les équipements, leur choix de voix et les commandes de chasse dans l’armurerie de l’essai.",
    "keywords": [
      "leurre",
      "piège sonore",
      "audio decoy",
      "bear trap",
      "net gun",
      "Oni",
      "Trident",
      "V275",
      "V285",
      "clics",
      "vocalisations"
    ],
    "steps": [
      "Ouvre l’armurerie de l’essai et choisis le piège ou le leurre dans les équipements disponibles.",
      "En chasse, ouvre le Wristcomp, choisis une voix disponible et règle son mode avant le déploiement.",
      "Observe la chute et l’émission depuis le dispositif. Pour la voix du chasseur, compare les accents du clic et le mouvement des mandibules avant et après une pause."
    ],
    "scope": "Les captures vocales de contrats restent verrouillées tant qu’elles ne sont pas acquises. La sélection des modèles conserve ses conditions normales.",
    "source": "docs/gameplay/reprise-vocalisations-phg-v285-20261211.md",
    "action": {
      "destinationId": "dev-field-support",
      "label": "Ouvrir l’essai d’équipement"
    }
  },
  {
    "id": "face-fx",
    "title": "Visage · Mandibules, lentilles et voix",
    "access": "lab",
    "summary": "Comparer les intentions du visage, les vocalisations, les optiques du masque et les camouflages.",
    "keywords": [
      "yeux",
      "clignement",
      "growl",
      "rugissement",
      "VFX",
      "SFX",
      "stealth"
    ],
    "steps": [
      "Active le son, déclenche une vocalisation et superpose regard, clignement et effort.",
      "Compare les optiques et les transitions de camouflage avec les réglages de l’atelier."
    ],
    "scope": "L’atelier montre les mécanismes visuels et sonores ; une comparaison ici ne certifie pas toutes les scènes ou variantes du jeu.",
    "source": "docs/BILAN_VISAGES_VOIX_VISIONS_V272_20261208.md",
    "action": {
      "href": "/dev/face-fx",
      "label": "Ouvrir Visage / VFX / SFX"
    }
  },
  {
    "id": "visions",
    "title": "Visions · Sprites et signatures",
    "access": "lab",
    "summary": "Comparer les filtres par matériau, les corps chauds, la boue et le refroidissement après la mort.",
    "keywords": [
      "thermique",
      "chaleur",
      "arbres",
      "spectres",
      "vision",
      "boue"
    ],
    "steps": [
      "Change de vision et compare les matériaux et silhouettes.",
      "Fais varier la boue, puis l’état vital et le temps de refroidissement ; vérifie les différences de signature."
    ],
    "scope": "Cet atelier compare des cas contrôlés. Les scènes complètes et le transport multijoueur de The Isles ont leurs propres vérifications.",
    "source": "docs/VISION_PAINT_V271_20261208.md",
    "action": {
      "href": "/dev/vision",
      "label": "Ouvrir l’atelier des visions"
    }
  },
  {
    "id": "biomasks",
    "title": "Biomasks · Gabarits et réglages",
    "access": "session",
    "summary": "Retrouver la personnalisation, les ajustements par tête et masque, les assemblages et leur état de production.",
    "keywords": [
      "masque",
      "pivot",
      "taille",
      "profondeur",
      "corps",
      "Feral",
      "Super",
      "modulaire"
    ],
    "steps": [
      "Choisis un gabarit et un masque dans la personnalisation, puis ouvre Ajustement du biomask.",
      "Compare les valeurs et change de paire tête/masque pour vérifier l’indépendance des réglages.",
      "Compare le raccord Jungle puis City avec et sans armure. Vérifie le pivot et la profondeur sur les gabarits Jeune et Chasseuse."
    ],
    "scope": "Les clés de réglage restent distinctes, même lorsque la tête est partagée. Les protections peintes dans les pièces anatomiques restent visibles. Cet essai ne valide pas les proportions.",
    "source": "docs/biomask-calibration-20261210.md",
    "action": {
      "destinationId": "dev-hunter-appearance",
      "label": "Ouvrir la personnalisation"
    }
  },
  {
    "id": "badlands",
    "title": "Badlands · Littoral, faune et skiff",
    "access": "campaign",
    "summary": "Le Littoral des Strates, les équipements de l’âge lointain et la patrouille du skiff ont leur accès dans le jeu de base.",
    "keywords": [
      "Dek",
      "Kwei",
      "Genna",
      "désert",
      "côte",
      "serpent",
      "NECA",
      "DLC"
    ],
    "steps": [
      "Dans le Monde natal, rejoins le seuil du Désert de Verre et choisis Prendre la piste du littoral.",
      "Pour le skiff, passe par les Forges, le Comptoir des convois et le registre de mobilité.",
      "Le DLC filmique se lance séparément au Mausolée, par le masque de Dek / Badlands."
    ],
    "scope": "Ces accès utilisent ta campagne et ses conditions d’époque, de rang et d’équipement. La côte native ne propose pas encore de reprise au milieu du parcours.",
    "source": "docs/BADLANDS_BASE_INTEGRATION_20261209.md",
    "action": {
      "href": "/",
      "label": "Ouvrir le menu de campagne"
    }
  },
  {
    "id": "amengi",
    "title": "Amengi · Vingt dossiers de personnages",
    "access": "reference",
    "summary": "Consulter les personnages, les références de silhouette et les deux campagnes du dossier de production.",
    "keywords": [
      "Alpha",
      "statues",
      "parias",
      "ancestral",
      "flash-back",
      "ennemis"
    ],
    "steps": [
      "Compare les silhouettes des survivants et de l’époque ancestrale avec leurs références.",
      "Relis les campagnes et les statuts des visuels ; le dossier n’attribue aucune rencontre jouée."
    ],
    "scope": "Ce lien ouvre la présentation Amengi. La présence d’une fiche ou d’une image ne signifie pas que toutes ses animations sont terminées.",
    "source": "docs/campagne/culture-yautja/ALPHA_ET_AMENGI.md",
    "action": {
      "href": "/game/amengi-v1/index.html",
      "label": "Ouvrir le dossier Amengi"
    }
  },
  {
    "id": "amengi-campaigns",
    "title": "Amengi · Camps et mémoire ancestrale",
    "access": "campaign",
    "summary": "Retrouver les deux arcs natifs : dix parcours Sous les idoles et dix souvenirs de La Première Chasse.",
    "keywords": [
      "Alpha",
      "parias",
      "camps",
      "Rive des Idoles",
      "désert",
      "flash-back",
      "P01",
      "A01"
    ],
    "steps": [
      "Sur le Monde natal, rejoins le seuil du Désert de Verre et choisis Rejoindre la Rive des Idoles. Le départ du littoral propose aussi Suivre la piste des Amengi.",
      "Accomplis les objectifs de terrain, rejoins la sortie et confirme le rapport pour ouvrir la suite.",
      "Après la réussite enregistrée de P-M07, rejoins le Mausolée et choisis Revivre La Première Chasse pour ouvrir l’arc ancestral."
    ],
    "scope": "La reprise relance le départ engagé à son insertion. P01 et A01 ont une recette de parcours complet ; les dix-huit autres parcours, les cinématiques et les animations individuelles gardent leurs propres travaux de qualification.",
    "source": "docs/campagne/amengi/INTEGRATION_NATIVE_V2.md",
    "action": {
      "href": "/",
      "label": "Reprendre les arcs Amengi"
    }
  },
  {
    "id": "arsenal-articulated",
    "title": "Arsenal · Pièces et coups articulés",
    "access": "campaign",
    "summary": "Examiner les kits d’armes modulaires et les phases de frappe du fouet Wolf et du tentacule Clan Leader.",
    "keywords": [
      "arme",
      "63 kits",
      "62 modèles",
      "Wolf",
      "Clan Leader",
      "fouet",
      "tentacule",
      "mêlée",
      "pivot"
    ],
    "steps": [
      "Dans l’armurerie de campagne, ouvre la galerie des armes produites et l’inspecteur du modèle choisi.",
      "Sur le fouet Wolf ou le tentacule Clan Leader, ouvre Aperçu du coup et compare Coup simple et Coup lourd.",
      "Mets la lecture en pause ou déplace le curseur pour examiner Préparation, Frappe, Retour et Repos."
    ],
    "scope": "L’aperçu ne dépense aucune ressource. Les 63 kits documentés ne désignent pas tout le catalogue ; les pièces fixes d’Assassin et Warrior et la Capture Jaw conservent leurs limites de raccordement.",
    "source": "production/modular-weapons-20261207/continuation-20261208c.md",
    "action": {
      "href": "/",
      "label": "Rejoindre l’arsenal en campagne"
    }
  },
  {
    "id": "hunt-support-facilities",
    "title": "Soutiens · Volière, drones et mallette Wolf",
    "access": "campaign",
    "summary": "Préparer les éclaireurs aux postes du Clan Ship, choisir leurs zones de reconnaissance et suivre les preuves de terrain avec le molosse.",
    "keywords": [
      "Falconer",
      "Witch",
      "drone",
      "volière",
      "reconnaissance",
      "Wolf",
      "mallette",
      "pistage",
      "chaîne"
    ],
    "steps": [
      "À bord du Clan Ship, rejoins la volière pour l’animal ailé ou la baie de reconnaissance pour les machines et la mallette Wolf.",
      "Au poste, relis les réserves, les soins ou recharges et l’affectation avant la sortie. Une opération commencée se reprend au même service.",
      "En chasse, choisis puis confirme un point pour l’éclaireur. Pour le chien, compare Pister sur une preuve observée et les limites imposées par les obstacles ou la laisse."
    ],
    "scope": "Machines, animal et doses Wolf gardent leurs registres distincts. L’éclaireur Witch reste consommable ; une sélection de point seule n’envoie pas d’ordre. Ces services ne sont pas préremplis par l’essai d’équipement.",
    "trial": {
      "destinationId": "clan-voliere",
      "label": "Essayer la volière du clan",
      "summary": "Accueille un éclaireur ailé ou prépare un drone et remplis la mallette Wolf. Les deux salles partagent les marques de cet essai.",
      "steps": [
        "Ouvre le registre de la volière puis, si nécessaire, choisis « Rejoindre le poste à pied ». Accueille l’éclaireur et sélectionne « Préparer et équiper ».",
        "Pour conserver tes achats, rejoins la baie de reconnaissance à pied dans le vaisseau. Dans son atelier, obtiens un drone Witch et complète sa réserve en restant au poste.",
        "Ajoute une dose de dissolvant dans la mallette Wolf, puis compare le stock et les marques disponibles."
      ],
      "scope": "Tu commences avec 1 000 marques, des postes vides et aucun départ en chasse. Réinitialiser, quitter ou choisir une autre destination dans /dev efface les préparatifs."
    },
    "alternateSession": {
      "destinationId": "clan-reconnaissance",
      "label": "Essayer les drones et la mallette Wolf"
    },
    "source": "docs/gameplay/hunt-support-continuation-v4.md",
    "action": {
      "href": "/",
      "label": "Préparer les soutiens au clan"
    }
  },
  {
    "id": "companion-departure",
    "title": "Compagnons · Des soins à l’embarquement",
    "access": "campaign",
    "summary": "Retrouver le guidage du briefing vers les soins, les quartiers et le véritable quai de départ des partenaires.",
    "keywords": [
      "triade",
      "compagnon",
      "soins",
      "réserve",
      "quartier",
      "alcôve",
      "amarrage",
      "embarquement",
      "V29"
    ],
    "steps": [
      "Dans le briefing d’une chasse compatible, examine la disponibilité des partenaires et le motif d’un refus de départ.",
      "Si un résident soigné est sans affectation, utilise Préparer son quartier de départ, puis les commandes réelles d’approche et d’amarrage du Clan Ship.",
      "Au registre du sas, planifie, finance et confirme l’installation requise. Reviens au briefing après les manœuvres de départ et relis la disponibilité."
    ],
    "scope": "Les soins ne donnent pas automatiquement une place de terrain. Une alcôve déjà équipée suit son inscription existante ; les anciennes triades conservent leurs droits. Le parcours utilise les ressources et sauvegardes de la campagne.",
    "source": "docs/gameplay/preparation-depart-compagnons-v29.md",
    "action": {
      "href": "/",
      "label": "Préparer la triade en campagne"
    }
  },
  {
    "id": "predator-1987",
    "title": "Predator 1987 · Bivouac, filet et feuillage",
    "access": "campaign",
    "summary": "Retrouver les raccords du briefing, du Médicomp et du camp, la veille de Mac et les effets de sortie du filet dans les deux parcours du film.",
    "keywords": [
      "Dutch",
      "Jungle Hunter",
      "Mac",
      "Hawkins",
      "vautours",
      "hélicoptère",
      "DLC",
      "candidate.11"
    ],
    "steps": [
      "Depuis ta campagne, ouvre le Mausolée des Grandes Chasses, puis la première galerie et le masque de Jungle Hunter / Predator.",
      "Lance la chronique disponible et choisis son parcours humain ou Yautja. Compare les scènes du bivouac, le piège et la réaction du feuillage.",
      "Utilise pause et reprise pour observer les poses de veille, les oiseaux et les effets synchronisés avec la scène."
    ],
    "scope": "Le lecteur candidate.11 est déclaré dans le catalogue DLC ; son installation et les conditions du Mausolée restent nécessaires. Les 198 images indexées ne constituent ni 198 animations ni une validation artistique intégrale du film.",
    "source": "dlc/predator-1987/v0.4.0/docs/DELIVERY_FILM_CONTINUATION_20261207E.md",
    "action": {
      "href": "/",
      "label": "Rejoindre la chronique Predator"
    }
  },
  {
    "id": "childhood",
    "title": "Parcours de vie · Enfance et Bad Blood",
    "access": "campaign",
    "summary": "Reprendre les départs par morphotype et origine, les scènes d’enfance et les conséquences de la prédation hors du Code.",
    "keywords": [
      "naissance",
      "race",
      "clan",
      "mentor",
      "alignement",
      "justice",
      "V3"
    ],
    "steps": [
      "Crée un emplacement de campagne et compare le départ d’un autre morphotype et d’une autre origine.",
      "Joue ses gestes et ses étapes, puis vérifie la reprise depuis son propre jalon.",
      "Les rencontres Bad Blood et leurs conséquences se vérifient dans une vie adulte disposant des conditions requises."
    ],
    "scope": "Les anciens parcours conservent leur progression. Les douze scènes d’enfance n’ont pas toutes une qualification navigateur complète.",
    "source": "docs/gameplay/life-paths-v3-20261209.md",
    "action": {
      "href": "/",
      "label": "Ouvrir les campagnes"
    }
  },
  {
    "id": "apprentices",
    "title": "Mentorat · Vingt apprentis",
    "access": "campaign",
    "summary": "Les identités, méthodes d’enseignement, exercices et accords de terrain des apprentis sont réunis dans leur dossier natif.",
    "keywords": [
      "apprenti",
      "sexe",
      "origine",
      "personnalité",
      "triade",
      "alcôve",
      "compagnon"
    ],
    "steps": [
      "Depuis une campagne adulte admissible, ouvre Les voix du cercle et compare les vingt dossiers.",
      "Choisis une méthode, puis joue la chasse du mentor qui fournit une nouvelle preuve avant l’exercice commun.",
      "Après les enseignements, vérifie l’accord, le quartier et la disponibilité avant de préparer une sortie en triade."
    ],
    "scope": "Un accord personnel à la fois. Une fiche ne donne ni victoire de chasse, ni rite Blooded, ni compagnon automatiquement disponible.",
    "source": "docs/gameplay/apprentice-native-v3-20261209.md",
    "action": {
      "href": "/",
      "label": "Reprendre le mentorat en campagne"
    }
  },
  {
    "id": "prosthetics",
    "title": "Reconstruction · Blessures et prothèses",
    "access": "campaign",
    "summary": "Retrouver les soins, les interventions et le suivi des séquelles au vrai poste de traitement.",
    "keywords": [
      "prothèse",
      "membre",
      "blessure",
      "Bionic",
      "jambe",
      "bras",
      "clinique",
      "réparation",
      "mécanique",
      "médecine",
      "réputation"
    ],
    "steps": [
      "Rejoins le poste de soins de la maison de clan ou la station de traitement de l’infirmerie de ton vaisseau.",
      "Compare les modes de blessures et le devis : reconstruction médicale ou augmentation volontaire.",
      "Relis le reçu et l’état du membre. Sur un dossier de jambe déjà traitée, compare les segments mécaniques en inspection puis en traversée. Vérifie la réparation gratuite en cas de détérioration."
    ],
    "scope": "Cet accès ne provoque aucune blessure. Les soins essentiels sont gratuits. La réaction à l’augmentation volontaire est une coutume locale du jeu. Les pièces réemployées restent en attente de revue artistique.",
    "source": "docs/campagne/atelier-reconstruction-jambes-v1-20261211.md",
    "action": {
      "href": "/",
      "label": "Rejoindre les soins en campagne"
    }
  },
  {
    "id": "chronology",
    "title": "Chronologie · Départs et héritiers",
    "access": "campaign",
    "summary": "Examiner les disponibilités des compagnons et l’avertissement avant une mission de rang qui change d’époque.",
    "keywords": [
      "époque",
      "saut temporel",
      "héros",
      "héritier",
      "loyauté",
      "adieux",
      "Dek"
    ],
    "steps": [
      "Consulte la chronologie et les dossiers des contacts connus dans ta campagne.",
      "Avant une mission de rang concernée, lis la période visée, les départs annoncés et les obligations encore ouvertes.",
      "Reviens aux préparatifs si un arc ou un adieu doit encore être joué."
    ],
    "scope": "Le catalogue /dev n’avance pas le temps de ta partie. Ces conséquences se vérifient sur une progression de campagne admissible.",
    "source": "docs/campagne/approfondissement-systemique-20261207/SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md",
    "action": {
      "href": "/",
      "label": "Ouvrir la chronologie en campagne"
    }
  },
  {
    "id": "boarding",
    "title": "Abordage · Attaque et défense en temps réel",
    "access": "session",
    "summary": "Joue la chasse 2D dans la Barge écorcheuse ou repousse les équipes du Rôdeur Épine à bord du vaisseau de clan.",
    "keywords": [
      "V17",
      "sas",
      "oxygène",
      "dépressurisation",
      "explosion",
      "escorte",
      "sabotage",
      "captif",
      "coursive",
      "infiltration"
    ],
    "steps": [
      "En attaque, choisis ton approche au briefing. Trouve le captif dans la soute. Après la victoire, décide du sort de la barge et rejoins ton sas.",
      "Pour essayer le repli dès la première coursive, ouvre la pause et choisis de décrocher. Évacue le captif ou confirme son abandon avant de fermer le sas et de quitter l’amarrage.",
      "En défense, pars des quartiers du clan, repousse les intrus et scelle la brèche."
    ],
    "scope": "Deux rencontres préparées en solo. Les commandes, le déplacement et le bilan sont ceux du jeu. Aucun point de reprise, butin ou droit de prise n’est ajouté à ta campagne.",
    "source": "docs/ship-boarding-realtime-20261213.md",
    "sourceCommit": "0677f4fbee78cedd80f65bf18990e7b287f817d8",
    "action": {
      "destinationId": "dev-space-boarding",
      "label": "Choisir un abordage"
    }
  },
  {
    "id": "homeworld",
    "title": "Monde natal · Routes, grottes et chasses",
    "access": "session",
    "summary": "Retrouver la traversée libre et les scénarios régionaux avec leurs conditions de passage et de retour.",
    "keywords": [
      "V245",
      "200",
      "quêtes",
      "élites",
      "souterrains",
      "montures",
      "véhicules",
      "régions"
    ],
    "steps": [
      "Choisis Parcours libre ou une approche de grotte, puis utilise les commandes et la carte natives.",
      "Compare le même trajet à pied, en monture et en véhicule ; descends pour emprunter un sentier piéton.",
      "Joue les rencontres et rapporte les preuves par un retour physique au clan."
    ],
    "scope": "Les scènes isolées précisent leurs prérequis préparés. Leurs récompenses restent dans cet essai temporaire.",
    "source": "docs/campagne/quetes-regionales-v245/forbidden-reserve.md",
    "action": {
      "destinationId": "dev-homeworld-open",
      "label": "Ouvrir la traversée libre"
    }
  },
  {
    "id": "isles",
    "title": "The Isles · Archipel, Verdant et transports",
    "access": "session",
    "summary": "Retrouver l’archipel, la chasse libre, la chasse inversée et les transports dans leur session temporaire.",
    "keywords": [
      "îles",
      "carte",
      "bus",
      "ferry",
      "repaire",
      "trophées",
      "V277"
    ],
    "steps": [
      "Choisis l’archipel ou Verdant, explore la carte avec M et rejoins un arrêt de transport.",
      "Approche le point d’accès d’un véhicule, utilise G, puis compare le toit du bus et le pont du ferry.",
      "Rapporte une prise au repaire. Recommencer restaure le départ de l’essai et sa graine."
    ],
    "scope": "Le profil des Îles reste temporaire. Cet accès permet les essais locaux ; une session réseau et la continuité audio ont leurs vérifications distinctes.",
    "source": "docs/gameplay/isles-v277-20261209.md",
    "action": {
      "destinationId": "dev-isles-world",
      "label": "Ouvrir The Isles"
    }
  },
  {
    "id": "clan-war",
    "title": "Guerre des clans · Quatre modes",
    "access": "session",
    "summary": "Accéder aux modes assaut, RTS, Outer Ops et raid classique avec leurs préparatifs et services.",
    "keywords": [
      "stratégie",
      "déploiement",
      "recrutement",
      "soins",
      "archives",
      "doctrine",
      "radio"
    ],
    "steps": [
      "Choisis un mode, un théâtre et tes détachements depuis le poste de commandement.",
      "Compare les doctrines et rassemblements en RTS, les contacts de l’assaut et le dossier radio Outer Ops.",
      "Ouvre les services de recrutement, de soins et d’archives, puis reviens au terrain."
    ],
    "scope": "Cet exercice garde ses opérations en mémoire. Les archives et conséquences d’une véritable guerre de clan se poursuivent en campagne.",
    "source": "docs/clan-war-four-modes-v147.md",
    "action": {
      "destinationId": "dev-war-operations",
      "label": "Ouvrir le poste de guerre"
    }
  },
  {
    "id": "orbital-signals",
    "title": "Carte stellaire · Douze systèmes",
    "access": "session",
    "summary": "Piloter entre les signaux orbitaux, accomplir leurs gestes à portée et retrouver le carnet de vol.",
    "keywords": [
      "espace",
      "vaisseau",
      "orbital",
      "balises",
      "navigation",
      "galaxie",
      "journal"
    ],
    "steps": [
      "Choisis un système, repère un signal et rejoins sa première balise en pilotant.",
      "Effectue les trois gestes à portée, change de système puis reviens relire le rapport.",
      "Ouvre un service pour suspendre le vol ; recommencer crée un carnet vierge."
    ],
    "scope": "La coque et le départ sont préparés pour l’essai. Les rapports restent dans cette session et n’accordent pas de progression à une campagne.",
    "source": "docs/qa/orbital-signals-all-systems-20261203.md",
    "action": {
      "destinationId": "dev-orbital-signals",
      "label": "Ouvrir la carte de vol"
    }
  },
  {
    "id": "mount-terrain",
    "title": "Montures · Vol, fouissage et escorte",
    "access": "session",
    "summary": "Comparer les parcours du Razorwing et du Burrow Wyrm, puis accompagner le guide dans une galerie ouverte.",
    "keywords": [
      "monture",
      "cavalier",
      "Razorwing",
      "Burrow",
      "galeries",
      "atterrissage",
      "tunnel",
      "BOND"
    ],
    "steps": [
      "Choisis le Razorwing, décolle vers le courant, franchis l’éperon et pose-toi sur le perchoir.",
      "Avec le Burrow Wyrm, fouis dans le sol meuble, suis la veine et émerge dans la poche d’argile.",
      "Essaie Passage du guide : immobilise la monture près de lui, ouvre le tunnel et donne le signal depuis la sortie."
    ],
    "scope": "Ces deux montures sont recrutées à BOND 50 dans l’essai. Leurs sorties et l’escorte restent à accomplir ; aucun recrutement n’est ajouté à la campagne.",
    "source": "docs/campagne/mobilite/MONTURES_TERRAINS_XVIII.md",
    "action": {
      "destinationId": "dev-mount-terrain",
      "label": "Essayer les terrains des montures"
    }
  },
  {
    "id": "vehicles",
    "title": "Véhicules · Apprentissage et échange",
    "access": "session",
    "summary": "Retrouver le hangar des convois, l’engin d’apprentissage et le glisseur du clan avec leur retour au sas.",
    "keywords": [
      "véhicule",
      "garage",
      "glisseur",
      "pilotage",
      "marques",
      "distance",
      "mobilité"
    ],
    "steps": [
      "Au hangar, reçois l’engin d’apprentissage confié par le clan et prends une sortie.",
      "Reviens au sas, rends-le, puis examine l’échange permettant d’obtenir le glisseur du clan.",
      "Après la conduite, relis le compteur de distance et l’état de l’engin au retour."
    ],
    "scope": "L’essai prépare 500 marques et une marque de pilote. Les dépenses et acquisitions de ce registre temporaire ne modifient pas les véhicules de campagne.",
    "source": "docs/campagne/mobilite/LIVRAISON_DES_FORGES.md",
    "action": {
      "destinationId": "dev-vehicles",
      "label": "Ouvrir le hangar des convois"
    }
  },
  {
    "id": "reference-parts",
    "title": "Ahab · Références et pièces séparées",
    "access": "session",
    "summary": "Retrouver les cinq études de pièces Ahab et leurs photographies dans l’atelier de comparaison.",
    "keywords": [
      "arme",
      "équipement",
      "canon",
      "armure",
      "fixations",
      "assemblage",
      "fidélité"
    ],
    "steps": [
      "Choisis une étude et agrandis-la pour comparer silhouette, formes et matières à la photographie de référence.",
      "Relis les notes sur les fixations masquées, puis ferme l’agrandissement avec Échap ou le bouton."
    ],
    "scope": "Les études visuelles et les pièces équipables conservent leurs états de production propres. La comparaison ne vaut pas validation artistique 1:1.",
    "source": "docs/dev-travel.md",
    "action": {
      "destinationId": "dev-reference-parts",
      "label": "Comparer les pièces Ahab"
    }
  },
  {
    "id": "kennel",
    "title": "Chenil · Adoption, soins et ordres",
    "access": "session",
    "summary": "Rencontrer les responsables du chenil, soigner le chien blessé et essayer les ordres d’un compagnon en chasse.",
    "keywords": [
      "chien",
      "compagnon",
      "pisteur",
      "adopter",
      "blessure",
      "commandes",
      "soin"
    ],
    "steps": [
      "Parle au personnel du chenil et compare les choix d’adoption et de soins du chien blessé préparé pour l’essai.",
      "Choisis le compagnon, ouvre Chasser avec ce compagnon et vérifie les ordres, leurs refus et les commandes de terrain."
    ],
    "scope": "L’essai prépare des marques et un chien blessé. Ce compagnon et ses soins appartiennent à la session temporaire ; le chenil de campagne reste indépendant.",
    "source": "docs/campagne/CHENIL_SPECIALITES_V147.md",
    "action": {
      "destinationId": "dev-kennel",
      "label": "Ouvrir le chenil de test"
    }
  },
  {
    "id": "pit-lab",
    "title": "The Pit · Atelier d’animation",
    "access": "lab",
    "summary": "Rejoindre l’atelier existant pour examiner les poses et les animations des Masques brisés.",
    "keywords": [
      "combat",
      "arène",
      "Masques brisés",
      "poses",
      "sprites",
      "animation"
    ],
    "steps": [
      "Ouvre l’atelier et compare les poses et les animations proposées.",
      "Pour suivre le scénario jouable, reprends son accès dans le menu du jeu selon ta progression."
    ],
    "scope": "Ce lien ouvre l’atelier de présentation. Il ne valide pas à lui seul tous les combattants, leurs effets, leurs sons ou les scènes de la campagne.",
    "source": "docs/the-pit/LES_MASQUES_BRISES_V1.md",
    "action": {
      "href": "/pit-lab",
      "label": "Ouvrir l’atelier The Pit"
    }
  }
];

export function filterDevRecentAdditions(query: string, access: DevRecentFilter = "all") {
  return DEV_RECENT_ADDITIONS.flatMap((item): DevRecentAddition[] => {
    const trial = item.trial;
    if (access === "session" && trial) {
      const { destinationId, label, summary, steps, scope } = trial;
      item = { ...item, access: "session", action: { destinationId, label }, summary, steps, scope };
    }
    if (access !== "all" && item.access !== access) return [];
    const extra = access === "all" && trial ? [trial.label, trial.summary, ...trial.steps, trial.scope] : [];
    return devSearchMatches(query, [item.id, item.title, item.summary, ...item.keywords, ...item.steps, item.scope, ...extra].join(" "))
      ? [item] : [];
  });
}
