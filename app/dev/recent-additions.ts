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
  action: { destinationId: string; label: string } | { href: string; label: string };
}

/** All source documents use the distinct common document commit 36f57f053426b37d22a29c24d566822d1e07a097.
 * Historical milestones keep their source links and the reviewed main reference.
 * Presence here describes an entry point, never a new production qualification. */
export const DEV_RECENT_ADDITIONS: readonly DevRecentAddition[] = [
  {
    "id": "contact-radio-v1",
    "title": "Chasse · Radio locale et mémoire du contact",
    "access": "campaign",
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
    "steps": [
      "Depuis ta campagne, entre dans une chasse de Vey et approche un groupe humain réellement équipé.",
      "Provoque une observation, romps le contact et observe la recherche vers la dernière information reçue ; un cri local indique son locuteur.",
      "Suspends puis reprends cette même sortie pour vérifier qu’une réception déjà appliquée ne recommence pas la recherche."
    ],
    "scope": "Ce premier raccord utilise la chasse native et son checkpoint. La radio exige un contact actuel, le même groupe et une liaison disponible ; elle ne relaie pas une mémoire radio. Le plafond de 64 paquets reste une limite du lot. Les deux postes d’AUD-07, les relais et les réserves de renforts restent ouverts.",
    "source": "docs/hunt-contact-radio-sys17-v1-20261210.md",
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
    "summary": "Les six étapes de préparation, le marché de stase, la capture de faune et les terrains hybrides réunis dans un nouvel essai.",
    "keywords": [
      "parachutes",
      "cinématique",
      "caissons",
      "capture",
      "canopée",
      "habitat",
      "28 secteurs"
    ],
    "steps": [
      "Choisis un monde, puis une capture de faune locale ou un caisson au marché. Le registre démarre vide.",
      "Règle les armes, l’avance des proies et l’insertion. Lis le manifeste avant de confirmer.",
      "Joue le largage, traverse les secteurs, capture ou chasse, puis reviens au point d’extraction. Recommencer remet le registre à zéro."
    ],
    "scope": "Rang Élite, coque et 3 000 marques sont préparés pour l’essai. Les compagnons restent soumis à leur recrutement ; aucun captif ni retour n’est prérempli.",
    "source": "docs/gameplay/reserve-hunt-habitat-v4.md",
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
      "V275"
    ],
    "steps": [
      "Ouvre l’armurerie de l’essai et choisis le piège ou le leurre dans les équipements disponibles.",
      "En chasse, ouvre le Wristcomp, choisis une voix disponible et règle son mode avant le déploiement.",
      "Observe la chute, l’armement et l’émission depuis le dispositif ; compare une pause et une reprise."
    ],
    "scope": "Les captures vocales de contrats restent verrouillées tant qu’elles ne sont pas acquises. La sélection des modèles conserve ses conditions normales.",
    "source": "docs/gameplay/reprise-vocalisations-phg-v275-20261209.md",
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
      "Relis les états des pièces dans l’inventaire de production avant de conclure à leur fidélité."
    ],
    "scope": "Le chantier de comparaison sans armure garde sa vérification dédiée. Cette fiche n’ajoute aucune validation de proportions ou de fidélité 1:1.",
    "source": "docs/gameplay/reconciliation-biomasks-asset-audit-v24.md",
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
      "mécanique",
      "médecine",
      "réputation"
    ],
    "steps": [
      "Rejoins le poste de soins de la maison de clan ou la station de traitement de l’infirmerie de ton vaisseau.",
      "Compare les modes de blessures et le devis : reconstruction médicale ou augmentation volontaire.",
      "Relis le reçu, le solde et l’état du membre après retour à la partie."
    ],
    "scope": "Les interventions utilisent la campagne. La défiance envers l’augmentation volontaire est une coutume locale du jeu ; les visuels de prothèses gardent leur statut de référence.",
    "source": "docs/campagne/atelier-reconstruction-retour-v1-20261209.md",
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
    "title": "Abordage · Retour, atmosphère et captif",
    "access": "session",
    "summary": "Retrouver le parcours de coursive existant et le suivi des ajouts de sabotage, d’atmosphère et d’escorte.",
    "keywords": [
      "V17",
      "sas",
      "oxygène",
      "dépressurisation",
      "explosion",
      "escorte",
      "sabotage"
    ],
    "steps": [
      "Dans l’essai, choisis un objectif, franchis les coursives et rejoins le sas pour jouer le retour.",
      "Pour le sabotage chronométré, les fuites et la protection du captif V17, reprends une interception compatible en campagne."
    ],
    "scope": "Cet accès conserve le scénario de coursive déjà préparé. Il ne prétend pas précharger tous les cas de sabotage et d’escorte V17.",
    "source": "docs/ship-boarding-v17-validation-20261209.md",
    "action": {
      "destinationId": "dev-space-boarding",
      "label": "Ouvrir la coursive de test"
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
  return DEV_RECENT_ADDITIONS.filter(item => {
    if (access !== "all" && item.access !== access) return false;
    return devSearchMatches(query, [item.id, item.title, item.summary, ...item.keywords, ...item.steps, item.scope].join(" "));
  });
}
