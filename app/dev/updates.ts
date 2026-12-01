import type { DevDestination } from "./destinations";
import { horizonSiteO6 } from "../game/systems/originHorizonsO6";

const terrace = horizonSiteO6("saar");

export type DevExercise = "mobility" | "warp" | "recognition" | "forge" | "rites" | "coop" | "temple" | "appearance" | "queen-descent" | "earth-field";

export const DEV_EXERCISES: readonly DevDestination[] = [
  {
    id: "dev-isles-world", category: "exercises", kind: "isles",
    label: "The Isles · Carte, transports et trophées",
    description: "Lance l’archipel ou Verdant dans une session temporaire. La graine de départ reste la même à chaque reprise de cet essai.",
    walkthrough: ["Explore l’archipel et ouvre sa carte avec M. Rejoins un arrêt, observe un véhicule et utilise G depuis son point d’accès.", "Compare le toit d’un bus et le pont d’un ferry. Observe les réactions du conducteur, puis rapporte une prise au repaire. Recommencer redonne un profil des Îles vierge dans l’essai."],
  },
  {
    id: "dev-vehicles", category: "exercises", kind: "exercise", exercise: "mobility",
    label: "Véhicules · apprentissage et échange",
    description: "Le vrai hangar des convois. Une réserve de 500 marques et une marque de pilote de test permettent de recevoir l’engin d’apprentissage ou d’obtenir le glisseur du clan.",
    walkthrough: ["Essaie l’engin d’apprentissage confié par le clan et rends-le au sas.", "Obtiens le glisseur du clan, prends une sortie et vérifie le compteur de distance ainsi que l’état au retour."],
  },
  {
    id: "dev-mounts", category: "exercises", kind: "exercise", exercise: "mobility",
    label: "Montures · épreuves et sortie",
    description: "La même écurie avec 500 marques, aucune monture et un rang Blooded de test.",
    walkthrough: ["Choisis Kha’Rha ou une autre monture accessible dans le registre et termine ses étapes de recrutement.", "Prépare la monture, puis chevauche jusqu’au sas et vérifie le lien et la fatigue. Le sauvetage de Stoneback se joue avec un profil Elite en campagne."],
  },
  {
    id: "dev-mounts-expeditions", category: "exercises", kind: "exercise", exercise: "mobility",
    label: "Montures · dix expéditions de terrain",
    description: "Un registre vide, un rang Elder, 40 000 d’honneur de campagne et 2 000 marques permettent d’essayer chaque parcours.",
    walkthrough: ["Filtre les montures et ouvre une fiche de Swamp Strider à Storm Runner. Avance jusqu’aux postes et confirme le recrutement une fois les épreuves terminées.", "Atteins BOND 50, monte et vérifie que l’essai reprend à la bonne position après une pause. Le Blood Beast roule hors de la cité et la Grande Bête exige trois sceaux."],
  },
  {
    id: "dev-mount-terrain", category: "exercises", kind: "exercise", exercise: "mobility",
    label: "Montures · Vol, galeries et escorte",
    description: "Le Razorwing et le Burrow Wyrm sont recrutés à BOND 50 dans cette partie de test. Leurs sorties restent à jouer.",
    walkthrough: ["Filtre les montures et choisis le Razorwing. Décolle vers le courant, franchis l’éperon en altitude et pose-toi sur le perchoir. Reviens à la corniche.",
      "Choisis le Burrow Wyrm. Fouis dans le sol meuble avec Interagir, suis la veine jusqu’à la cavité et émerge dans la poche d’argile. Reviens à l’arrêt en surface au refuge.",
      "Choisis Passage du guide sur la fiche du Burrow Wyrm. Immobilise la monture près du guide, fouis jusqu’à la sortie, émerge et donne le signal pendant que le tunnel est ouvert."],
  },
  {
    id: "dev-mount-tournament", category: "exercises", kind: "exercise", exercise: "mobility",
    label: "Montures · Tournoi des Bêtes",
    description: "La carrière de test commence au rang Elite avec un Kha’Rha qui a atteint BOND 80. Le titre et sa récompense restent à gagner.",
    walkthrough: ["Filtre les montures et ouvre le Kha’Rha de guerre. Lance le tournoi et charge à la deuxième balise.", "Reviens à l’arrêt au sas en moins de 50 secondes de chevauchée avec au plus un choc. Ouvre ensuite la fiche de la monture gagnée."],
  },
  {
    id: "dev-trophy-hall", category: "exercises", kind: "ship",
    label: "Porteur personnel · Salle des trophées",
    description: "Un trophée préparé est exposé à bord et la marque de pilote des Forges est disponible pour tester l’agrandissement.",
    walkthrough: ["Ouvre le plan du vaisseau, suis la galerie des trophées et utilise l’ascenseur. Approche le poste et confirme l’agrandissement.", "Vérifie les six places en quittant le panneau, puis ouvre le hangar de l’essai et pilote le porteur personnel avec son coffre de 75 kg."],
  },
  {
    id: "dev-warp", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · Fjord, forteresse et guet W‑01",
    description: "Le module est préparé dans l’essai. La première reconnaissance et le second voyage utilisent les conditions et les commandes natives.",
    walkthrough: ["Engage W‑01, relève le fjord, puis utilise le retour réservé.", "Repars pour la forteresse des marées, puis engage le troisième voyage. Choisis l’abri, lis les signaux du champion et regagne l’ancre avec l’agrafe."],
  },
  {
    id: "dev-warp-w02", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · Japon W‑02",
    description: "Le module est préparé. La visite et les choix du Japon de 1629 restent à jouer.",
    walkthrough: ["Engage W‑02, franchis les seuils et essaie la cloche ou le détour.", "Compare la chasse après alerte et la visite discrète dans deux essais."],
  },
  {
    id: "dev-warp-w03", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · Le port de 1715",
    description: "Reconnaissance du port, duel du quai et archivage de la plaque de la chaloupe.",
    walkthrough: ["Engage W‑03. Approche de la lanterne, observe le quai et rejoins le repère suivant.",
      "Copie le relevé avant de retourner à l’ancre.",
      "Engage un second voyage. Lis les attaques du champion, riposte dans sa voie ouverte et ramène le trophée à l’ancre."],
  },
  {
    id: "dev-warp-w04", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · Grandes Plaines 1719",
    description: "Lecture du vent, pistage à couvert et duel de la lisière.",
    walkthrough: ["Engage W‑04 et rejoins l’éperon pour lire le vent.", "Approche la coulée, accroupis-toi pour relever les empreintes et retourne à l’ancre.",
      "Engage un second voyage. Lis les attaques du champion, riposte dans sa voie ouverte et ramène le trophée à l’ancre."],
  },
  {
    id: "dev-warp-w05", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · Le carnet des trois feux, 1942",
    description: "Repérage du hangar et vol de reconnaissance, puis duel aérien dans la trouée.",
    walkthrough: ["Lis les signaux, alimente la table et règle le carnet.", "Traverse la piste à couvert pendant un battement sombre, relève les trois couloirs en vol et rapporte le carnet à l’ancre.",
      "Engage un second voyage, pilote le module entre les trois altitudes et rapporte l’insigne après le duel."],
  },
  {
    id: "dev-warp-wgb", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · La crique de Greyback",
    description: "Signal de deux lanternes, sortie d’Inés et duel au ponton de la crique.",
    walkthrough: ["Observe la crique. Reste à couvert et reproduis les deux éclats.", "Ouvre l’issue d’Inés, relève le signe et rends le rapport à l’ancre.",
      "Engage un second voyage. Lis les attaques du champion, riposte dans sa voie ouverte et ramène le trophée à l’ancre."],
  },
  {
    id: "dev-warp-tantalus", category: "exercises", kind: "exercise", exercise: "warp",
    label: "Warp · Tantalus 2204",
    description: "Le module est préparé pour éprouver le dossier Echo‑8 depuis l’interface réelle du Warp.",
    walkthrough: ["Sélectionne Tantalus, ouvre le dossier et prends une décision sur Echo‑8.", "Recommence pour comparer l’autre décision."],
  },
  {
    id: "dev-earth-field", category: "exercises", kind: "exercise", exercise: "earth-field",
    label: "Terre · Contrats tactiques",
    description: "Ouvre les terrains de la Terre dans une session temporaire et éprouve leurs commandes.",
    walkthrough: ["Choisis un contrat et rejoins son premier repère au clavier ou avec les boutons de déplacement.",
      "Observe les fenêtres et les dangers, effectue les gestes demandés puis retourne à un dépôt pour lire le débrief."],
  },
  {
    id: "dev-queen-descent", category: "exercises", kind: "exercise", exercise: "queen-descent",
    label: "Queen Hunt · Descente",
    description: "Teste la Descente, une ruche par paliers qui garde les prises remontées dans son registre.",
    walkthrough: ["Observe les passages menacés et la fenêtre de frappe, puis gagne le palier suivant. Une reine garde le cinquième.",
      "Remonte pour archiver les prises. Recommence l’essai pour repartir avec un registre vierge."],
  },
  {
    id: "dev-m015", category: "exercises", kind: "exercise", exercise: "recognition",
    label: "M015 · Reconnaissance Young Blood",
    description: "Le rapport commence devant le mentor avec les étapes antérieures préparées pour cet essai. La reconnaissance et MUS‑06 restent à jouer.",
    walkthrough: ["Active le son et fais ton rapport au mentor.", "Mets la reconnaissance en pause, reprends-la et termine le rite."],
  },
  {
    id: "dev-l06", category: "exercises", kind: "exercise", exercise: "rites",
    label: "L‑06 · Arène du vétéran et du chef",
    description: "Un historique de chasse préparé ouvre l’arène. Les trois épreuves et le mandat du Berceau sont à obtenir.",
    walkthrough: ["Rejoins chaque poste et valide ses signaux d’entraînement.", "Va voir le chef après les trois épreuves et ouvre le dossier du Berceau."],
  },
  {
    id: "dev-o6-terrace", category: "exercises", kind: "homeworld",
    label: "O6‑M28 · Terrasse et préparatifs",
    description: "Le profil O6 de test commence près de Saar avec les reçus précédents préparés. Aucun projet n’a été choisi.",
    levelId: terrace.levelId, point: terrace.point,
    walkthrough: ["Écoute Saar, parcours les trois postes et effectue leurs préparatifs.", "Compare les projets et confirme un choix. Recommence pour essayer un autre projet."],
  },
  {
    id: "dev-hunter-appearance", category: "exercises", kind: "exercise", exercise: "appearance",
    label: "Personnalisation · Peau, dreads, biomasque et armure",
    description: "L’atelier natif réunit les silhouettes, les pigments, les décalques et les matières PHG disponibles.",
    walkthrough: ["Choisis la peau, les dreads, le biomasque et l’armure. Compare les teintes et les matières dans l’aperçu. Dans Lumières, règle le laser puis active la visée.",
      "Essaie les zones du masque et de l’armure, puis applique la parure. Lance une chasse avec la tenue confirmée."],
  },
  {
    id: "dev-forge", category: "exercises", kind: "exercise", exercise: "forge",
    label: "Forge · Plasmacaster et Smart Disc",
    description: "Les deux armes sont équipées au niveau de départ. Des lots de matériaux issus du catalogue d’anatomie sont préparés pour les deux paliers.",
    walkthrough: ["Ouvre Réparations, choisis les lots d’os et de tissu pour une arme et confirme le palier.", "Vérifie le stock, répète au deuxième palier et essaye la seconde arme. Essaie les armes améliorées en chasse. Dans Pièces, sélectionne le brassard et compare les couleurs dans l’aperçu ouvert avant d’appliquer."],
  },
  {
    id: "dev-forge-lots", category: "exercises", kind: "exercise", exercise: "forge",
    label: "Forge · Répartition des matériaux",
    description: "Une réserve temporaire de cinq unités d’os et cinq tissus est répartie entre quatre espèces.",
    walkthrough: ["Dans Réparations, garde le Plasmacaster sélectionné et choisis Répartition automatique pour les deux matières.", "Forge les deux paliers. Lis les lots et unités débités, puis recommence l’essai pour retrouver le stock de départ."],
  },
  {
    id: "dev-weapon-range", category: "exercises", kind: "mission", missionId: "jungle-vey",
    label: "Armes · Plasmacaster et Smart Disc",
    description: "Chasse native d’Oseris-IV avec les deux armes à distance équipées pour essayer la visée et les tirs.",
    walkthrough: ["Sélectionne l’emplacement 1 pour équiper le Plasmacaster, puis approche une cible visible. Essaie une charge et déplace-toi derrière un couvert.", "Sélectionne l’emplacement 2 pour équiper le Smart Disc. Lance-le, maintiens la visée pour incurver sa trajectoire et presse de nouveau l’action Arme pour le rappeler."],
  },
  {
    id: "dev-field-support", category: "exercises", kind: "mission", missionId: "jungle-vey",
    label: "Terrain · Lames, Wristcomp et Medicomp",
    description: "Chasse native d’Oseris-IV avec les lames équipées et le matériel personnel disponible.",
    walkthrough: ["Équipe les lames avec l’emplacement 1. Maintiens la visée et utilise Mêlée pendant l’attaque annoncée. Lorsque Riposte prête s’affiche, relâche la visée et utilise à nouveau Mêlée.", "Ouvre le Wristcomp pour lire les signatures, faire un relevé et poser un repère. Après avoir perdu de la vie, engage le Medicomp. Essaie l’interruption puis la reprise."],
  },
  {
    id: "dev-coop-relief", category: "exercises", kind: "exercise", exercise: "coop",
    label: "Relève de balise · Trio",
    description: "Les trois postes, les neuf gestes et les refus passent par le panneau et le registre natifs, avec trois identités temporaires dans cet onglet.",
    walkthrough: ["Démarre comme hôte, puis change de poste à chaque signal.", "Essaie une voie erronée et une prise instable avant de franchir les trois passages. Pour les invitations entre onglets, utilise le salon Coopération du menu principal."],
  },
  {
    id: "dev-temple-triad", category: "exercises", kind: "exercise", exercise: "temple",
    label: "M017 · Temple des Trois Ombres",
    description: "La scène complète du Temple et sa triade, avec les commandes et les quinze salles de départ de cette version.",
    walkthrough: ["Rassemble la triade, lis les relais et teste les signaux, la Vanne et le porteur.", "Poursuis vers la Galerie, la Matriarche et le retour. Le bilan reste dans cet essai."],
  },
  {
    id: "dev-acheron-field", category: "exercises", kind: "mission", missionId: "ruins-ancient-guardian",
    label: "Achéron · Champ et effacement du Gardien",
    description: "Chasse native avec Plasmacaster et Smart Disc. Atteins le Gardien pour éprouver le rendu du champ et le son.",
    walkthrough: ["Repère la réfraction, le bleu du champ et les alertes de la combinaison.", "À 25 % de vie du Gardien, observe l’avertissement et quitte les deux appuis hauts avant leur effacement. Vérifie que le socle bas et la sortie restent accessibles."],
  },
  {
    id: "dev-mycora-canopy", category: "exercises", kind: "mission", missionId: "fungal-hivemind",
    label: "Mycora · Canopée chargée",
    description: "La chasse native et ses appuis de mycélium, avec l’outil de dépeçage disponible.",
    walkthrough: ["Prélève une partie après une vraie rencontre et relève le poids emporté.", "Grimpe sur le premier arbre, traverse l’appui de liane et redescends avec la charge. Suspends et reprends l’essai pour relire l’état."],
  },
  {
    id: "dev-kennel", category: "exercises", kind: "homeworld", levelId: "0", point: { x: 7440, y: 5500 },
    label: "Chenil · Adoption, soins et ordres",
    description: "Essai près des responsables du chenil avec des marques et un chien blessé pour tester les soins. L’essai peut se prolonger en chasse avec le compagnon choisi.",
    walkthrough: ["Parle au personnel du chenil. Adopte un pisteur ou soigne le chien blessé, puis choisis ton compagnon.", "Ouvre Chasser avec ce compagnon et teste les ordres, leurs refus et les commandes de terrain."],
  },
];
