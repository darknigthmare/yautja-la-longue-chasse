/**
 * Amengi native campaign V1: a small runtime catalogue and an owner-bound ledger.
 * Narrative source: docs/campagne/amengi/campaigns.json. This module imports no
 * SaveGame, grants no loot/honor, and never rewrites the present character.
 * The native adapter supplies physical rules; prose is not proof of completion.
 */
export type AmengiCampaignEraV1 = "present" | "ancestral";
export type AmengiCampaignMissionIdV1 = `AME-${"P" | "A"}-M${"01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10"}`;
export type AmengiCampaignArcIdV1 = "amengi_outcasts" | "amengi_alpha_memory";
export type AmengiCampaignOutcomeV1 = "success" | "failed" | "abandoned";
export type AmengiRuntimeObjectiveKindV1 = "scan" | "hunt" | "recover" | "survive" | "boss" | "extract";

export interface AmengiRuntimeObjectiveV1 {
  id: string;
  label: string;
  description: string;
  kind: AmengiRuntimeObjectiveKindV1;
  required: true;
  targetCount: 1;
  honorBonus: 0;
}

export interface AmengiCampaignMissionV1 {
  id: AmengiCampaignMissionIdV1;
  missionKey: AmengiCampaignMissionIdV1;
  arcId: AmengiCampaignArcIdV1;
  era: AmengiCampaignEraV1;
  order: number;
  title: string;
  location: string;
  story: string;
  briefing: string;
  prerequisiteMissionIds: readonly AmengiCampaignMissionIdV1[];
  rosterIds: readonly string[];
  hostMissionId: "desert-sandmaw";
  narrativeObjectives: readonly string[];
  runtimeObjectives: readonly AmengiRuntimeObjectiveV1[];
}

export const AMENGI_CAMPAIGN_RESTART_NOTICE_V1 =
  "La progression entre missions est sauvegardée. Une mission interrompue reprend au début du parcours, avec le même départ enregistré.";

export const AMENGI_CAMPAIGN_SCOPE_V1 = {
  format: "native-adaptation-v1",
  source: "docs/campagne/amengi/campaigns.json",
  rewards: "Progression des deux arcs uniquement ; aucune arme, monnaie, marque, compagnon ou possession du présent accordé par ce journal.",
  memory: "Reconstitution ancestrale isolée ; les réglages, possessions, compagnons et l’époque du présent restent conservés.",
  remaining: "La mise en scène complète de la bible, ses dialogues à choix, ses trajets en skiff, ses grandes foules et ses cinématiques restent des spécifications distinctes.",
} as const;

export const AMENGI_CAMPAIGN_ARCS_V1 = [
  { id: "amengi_outcasts", title: "Sous les idoles", era: "present", missionCount: 10,
    summary: "Les camps cachés du Littoral des Strates et la tentative d’un prétendant de rétablir son pouvoir." },
  { id: "amengi_alpha_memory", title: "La Première Chasse", era: "ancestral", missionCount: 10,
    summary: "Une mémoire du reliquaire suit Alpha et une coalition de captifs contre le pouvoir Amengi local." },
] as const;

export const AMENGI_CAMPAIGN_MISSIONS_V1: readonly AmengiCampaignMissionV1[] = [
  {
    "id": "AME-P-M01",
    "missionKey": "AME-P-M01",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 1,
    "title": "Des traces sous les géants",
    "location": "Rive des Idoles : route littorale, corniche et pied des statues",
    "story": "Une attaque sur une route ouvre une chasse contre des récupérateurs invisibles jusque-là.",
    "briefing": "Une attaque sur une route ouvre une chasse contre des récupérateurs invisibles jusque-là. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [],
    "rosterIds": [
      "AME-P01",
      "AME-P02"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Secourir la patrouille",
      "couper l’appareil qui attire la faune",
      "suivre une piste matérielle",
      "neutraliser le signal",
      "inspecter l’abri"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M01-step-01",
        "label": "Dégager la route de la patrouille",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M01-step-02",
        "label": "Couper le leurre de la borne",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M01-step-03",
        "label": "Observer les trois traces de récupération",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M01-step-04",
        "label": "Désactiver le signal de corniche",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M01-step-05",
        "label": "Inspecter les réparations de l’abri",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M01-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M02",
    "missionKey": "AME-P-M02",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 2,
    "title": "Les toits qui respirent",
    "location": "Cirque des abris bas et atelier de récupération",
    "story": "Le joueur découvre un camp de survie et le matériel qui nourrit le réseau armé.",
    "briefing": "Le joueur découvre un camp de survie et le matériel qui nourrit le réseau armé. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M01"
    ],
    "rosterIds": [
      "AME-P01",
      "AME-P03"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Repérer deux entrées",
      "atteindre l’atelier",
      "retirer le cœur de l’émetteur",
      "contenir la riposte",
      "trouver la route des citernes"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M02-step-01",
        "label": "Repérer les deux accès du cirque",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M02-step-02",
        "label": "Atteindre le poste de récupération",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M02-step-03",
        "label": "Retirer le cœur de commande",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M02-step-04",
        "label": "Contenir la riposte de l’atelier",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M02-step-05",
        "label": "Lire le jalon vers les citernes",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M02-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M03",
    "missionKey": "AME-P-M03",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 3,
    "title": "L'eau sous les cendres",
    "location": "Citernes salées, salle de pompe et passerelle",
    "story": "Une opération de sabotage menace l’eau des camps et ouvre un premier contact avec la Soigne-mue.",
    "briefing": "Une opération de sabotage menace l’eau des camps et ouvre un premier contact avec la Soigne-mue. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M02"
    ],
    "rosterIds": [
      "AME-P02",
      "AME-P04",
      "AME-P05",
      "AME-P06",
      "AME-P07"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Interrompre la pose de charge",
      "défendre les deux conduites",
      "neutraliser les sapeurs",
      "relancer la pompe",
      "rencontrer la Soigne-mue"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M03-step-01",
        "label": "Désarmer les charges accessibles",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M03-step-02",
        "label": "Tenir les deux conduites",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M03-step-03",
        "label": "Arrêter les trois sapeurs identifiés",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M03-step-04",
        "label": "Relancer la pompe de secours",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M03-step-05",
        "label": "Recevoir le repère de la Soigne-mue",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M03-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M04",
    "missionKey": "AME-P-M04",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 4,
    "title": "Le skiff volé",
    "location": "Atelier littoral, canyon salin et voie de halage",
    "story": "Les parias ont détourné un skiff Yautja pour transporter les pièces du prétendant.",
    "briefing": "Les parias ont détourné un skiff Yautja pour transporter les pièces du prétendant. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M03"
    ],
    "rosterIds": [
      "AME-P03",
      "AME-P06"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Reprendre le skiff",
      "couper le verrou",
      "choisir un réglage de mission",
      "poursuivre le transport",
      "stopper l’attelage",
      "sécuriser le débarquement"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M04-step-01",
        "label": "Inspecter le poste d’arrimage du skiff",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M04-step-02",
        "label": "Retirer le verrou ajouté",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M04-step-03",
        "label": "Sécuriser le chargement de mission",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M04-step-04",
        "label": "Accompagner le chargement par la voie de halage",
        "description": "Ouvre le trajet à pied, atteins les balises et protège l’intégrité du chargement.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M04-step-05",
        "label": "Désaccoupler l’attelage au débarquement",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M04-step-06",
        "label": "Dégager le débarquement",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M04-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M05",
    "missionKey": "AME-P-M05",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 5,
    "title": "Les trois profondeurs",
    "location": "Grottes d’ocre à trois étages",
    "story": "La chasse descend dans le réseau que le Maître des tunnels contrôle.",
    "briefing": "La chasse descend dans le réseau que le Maître des tunnels contrôle. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M04"
    ],
    "rosterIds": [
      "AME-P03",
      "AME-P05",
      "AME-P07",
      "AME-P08"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Entrer par la fissure ou voie basse",
      "réactiver deux plateformes",
      "franchir les étages",
      "vaincre ou neutraliser P08",
      "ouvrir le raccourci"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M05-step-01",
        "label": "Observer les accès superposés",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M05-step-02",
        "label": "Actionner les deux postes de treuil",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M05-step-03",
        "label": "Franchir la galerie basse du duel",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M05-step-04",
        "label": "Vaincre le Maître des tunnels",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "boss",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M05-step-05",
        "label": "Ouvrir la commande du raccourci",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M05-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M06",
    "missionKey": "AME-P-M06",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 6,
    "title": "Le convoi sans bannière",
    "location": "Plateau des ateliers et convoi des archives",
    "story": "Le prétendant attaque des porteurs Amengi pour confisquer leurs plaques de mémoire.",
    "briefing": "Le prétendant attaque des porteurs Amengi pour confisquer leurs plaques de mémoire. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M05"
    ],
    "rosterIds": [
      "AME-P04",
      "AME-P05",
      "AME-P09"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Suivre le convoyeur",
      "observer l’attaque",
      "neutraliser les assaillants",
      "sécuriser l’Archiviste ou son lecteur",
      "ouvrir le passage"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M06-step-01",
        "label": "Identifier les traces du convoyeur",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M06-step-02",
        "label": "Protéger l’approche du convoi",
        "description": "Ouvre le trajet à pied, atteins les balises et protège l’intégrité du chargement.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M06-step-03",
        "label": "Neutraliser les deux assaillants",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M06-step-04",
        "label": "Rencontrer l’Archiviste au lecteur",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M06-step-05",
        "label": "Ouvrir le passage des archives",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M06-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M07",
    "missionKey": "AME-P-M07",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 7,
    "title": "Le visage sous la pierre",
    "location": "Base creuse d’une statue et reliquaire du sanctuaire",
    "story": "Un objet attribué à Alpha révèle plusieurs générations de conservation et de réemploi.",
    "briefing": "Un objet attribué à Alpha révèle plusieurs générations de conservation et de réemploi. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M06"
    ],
    "rosterIds": [
      "AME-P01",
      "AME-P06",
      "AME-P09"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Atteindre la statue",
      "lire les transformations du lieu",
      "couper les capteurs",
      "ouvrir trois verrouillages",
      "récupérer le reliquaire",
      "restaurer un premier fragment"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M07-step-01",
        "label": "Observer la base de la statue",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M07-step-02",
        "label": "Lire trois transformations du lieu",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M07-step-03",
        "label": "Couper les capteurs de l’entrée",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M07-step-04",
        "label": "Ouvrir les trois verrouillages",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M07-step-05",
        "label": "Sécuriser le reliquaire fermé",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M07-step-06",
        "label": "Stabiliser la lecture du premier fragment",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M07-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M08",
    "missionKey": "AME-P-M08",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 8,
    "title": "Ce qui reste du trône",
    "location": "Forge ruinée et relais du prétendant",
    "story": "Le projet de domination du prétendant se dévoile dans une machine alimentée par les ressources des camps.",
    "briefing": "Le projet de domination du prétendant se dévoile dans une machine alimentée par les ressources des camps. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M07"
    ],
    "rosterIds": [
      "AME-P01",
      "AME-P06",
      "AME-P09",
      "AME-P10"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Reconnaître la forge",
      "couper ou détourner un relais",
      "arrêter la riposte",
      "récupérer l’analyse",
      "choisir deux aides pour l’assaut"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M08-step-01",
        "label": "Reconnaître l’alimentation de la forge",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M08-step-02",
        "label": "Isoler les deux relais de la forge",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M08-step-03",
        "label": "Arrêter la riposte du poste avancé",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M08-step-04",
        "label": "Recevoir l’analyse de l’Archiviste",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M08-step-05",
        "label": "Baliser les deux approches de l’assaut",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M08-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M09",
    "missionKey": "AME-P-M09",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 9,
    "title": "La nuit des abris",
    "location": "Trois accès vers la cour : citerne, galerie et piste de skiff",
    "story": "Les groupes locaux se coordonnent pour couper le moteur d’entraves et atteindre la cour.",
    "briefing": "Les groupes locaux se coordonnent pour couper le moteur d’entraves et atteindre la cour. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M08"
    ],
    "rosterIds": [
      "AME-P02",
      "AME-P04",
      "AME-P05",
      "AME-P08"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Choisir l’entrée",
      "neutraliser sa défense",
      "ouvrir une porte aux alliés",
      "couper le moteur",
      "tenir les commandes",
      "rejoindre la cour"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M09-step-01",
        "label": "Choisir une des trois approches",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M09-step-02",
        "label": "Neutraliser les gardes de jonction",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M09-step-03",
        "label": "Ouvrir la porte d’appui",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M09-step-04",
        "label": "Arrêter le moteur de verrouillage",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M09-step-05",
        "label": "Tenir les commandes de passage",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M09-step-06",
        "label": "Rejoindre le seuil de la cour",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M09-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-P-M10",
    "missionKey": "AME-P-M10",
    "arcId": "amengi_outcasts",
    "era": "present",
    "order": 10,
    "title": "Une couronne de sel",
    "location": "Cour régente ruinée ouverte sur la mer",
    "story": "La défaite du prétendant conclut le conflit local ; les survivants demandent une voie durable.",
    "briefing": "La défaite du prétendant conclut le conflit local ; les survivants demandent une voie durable. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M09"
    ],
    "rosterIds": [
      "AME-P07",
      "AME-P09",
      "AME-P10"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Couper deux machines",
      "rompre le module de commande fixé au couperet",
      "vaincre le prétendant",
      "établir la provenance du trophée",
      "proposer une conclusion au responsable local"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-P-M10-step-01",
        "label": "Couper les deux machines de cour",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M10-step-02",
        "label": "Déconnecter la commande externe du prétendant",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M10-step-03",
        "label": "Vaincre le Prétendant de cendre",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "boss",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M10-step-04",
        "label": "Relever la provenance des pièces de cour",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M10-step-05",
        "label": "Transmettre le constat aux témoins locaux",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-P-M10-extract",
        "label": "Rejoindre la sortie",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M01",
    "missionKey": "AME-A-M01",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 1,
    "title": "La cage sans ciel",
    "location": "Cages des combattants, couloir de service et fosse",
    "story": "Alpha observe les limites de ses gardiens et protège une première possibilité de révolte.",
    "briefing": "Alpha observe les limites de ses gardiens et protège une première possibilité de révolte. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-P-M07"
    ],
    "rosterIds": [
      "AME-I01",
      "AME-I02",
      "AME-I05"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Apprendre les gestes anciens",
      "observer le relais d’entrave",
      "interrompre son cycle",
      "aider la Brise-Entraves",
      "cacher un outil"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M01-step-01",
        "label": "Observer les marques d’entraînement ancien",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M01-step-02",
        "label": "Identifier le relais d’entrave",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M01-step-03",
        "label": "Interrompre le cycle du relais",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M01-step-04",
        "label": "Couvrir le point de sortie des cages",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M01-step-05",
        "label": "Dissimuler l’outil au repère de service",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M01-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M02",
    "missionKey": "AME-A-M02",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 2,
    "title": "Le prix de la force",
    "location": "Arène de combat imposé, loges et couloirs",
    "story": "Le spectacle des maîtres révèle un allié potentiel et le champion de cour.",
    "briefing": "Le spectacle des maîtres révèle un allié potentiel et le champion de cour. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M01"
    ],
    "rosterIds": [
      "AME-I04",
      "AME-I08",
      "AME-I09"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Terminer deux combats",
      "libérer ou couvrir un captif",
      "rompre le filet et désarmer le rabatteur",
      "observer le champion",
      "emporter un sceau de passage"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M02-step-01",
        "label": "Terminer les deux affrontements de fosse",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M02-step-02",
        "label": "Couvrir la sortie des combattants",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M02-step-03",
        "label": "Rompre la commande du filet",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M02-step-04",
        "label": "Observer la loge du champion",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M02-step-05",
        "label": "Récupérer le sceau de passage",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M02-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M03",
    "missionKey": "AME-A-M03",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 3,
    "title": "Les dents de la machine",
    "location": "Carrières et fondations des monuments",
    "story": "Les appareils d’extraction révèlent des fragilités exploitables et un matériau de protection.",
    "briefing": "Les appareils d’extraction révèlent des fragilités exploitables et un matériau de protection. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M02"
    ],
    "rosterIds": [
      "AME-I03",
      "AME-I07"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Franchir le chantier",
      "détourner un flux",
      "neutraliser le vigile",
      "faire heurter le lourd",
      "récupérer une plaque",
      "rejoindre le messager"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M03-step-01",
        "label": "Franchir le palier du chantier",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M03-step-02",
        "label": "Détourner le flux du chantier",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M03-step-03",
        "label": "Neutraliser les vigiles du passage",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M03-step-04",
        "label": "Arrêter le lourd à la sortie de carrière",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "boss",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M03-step-05",
        "label": "Récupérer la plaque de chantier",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M03-step-06",
        "label": "Rapporter la plaque au repère de la coalition",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M03-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M04",
    "missionKey": "AME-A-M04",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 4,
    "title": "Les mains de la forge",
    "location": "Forge impériale intacte et atelier de captifs",
    "story": "La révolte acquiert des outils et des armes pour plusieurs groupes.",
    "briefing": "La révolte acquiert des outils et des armes pour plusieurs groupes. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M03"
    ],
    "rosterIds": [
      "AME-I01",
      "AME-I06"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Entrer dans l’atelier",
      "neutraliser la tourelle",
      "couvrir trois préparations courtes",
      "charger le coffre",
      "ouvrir le passage de service"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M04-step-01",
        "label": "Inspecter l’établi de l’atelier",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M04-step-02",
        "label": "Neutraliser le poste de garde de la forge",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M04-step-03",
        "label": "Couvrir trois préparations de l’atelier",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M04-step-04",
        "label": "Sceller le coffre de pièces préparées",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M04-step-05",
        "label": "Ouvrir le passage de service",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M04-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M05",
    "missionKey": "AME-A-M05",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 5,
    "title": "Un même cri",
    "location": "Cages des carriers, enclos des combattants et poste de transport",
    "story": "Alpha rassemble des groupes capables de se soulever ensemble.",
    "briefing": "Alpha rassemble des groupes capables de se soulever ensemble. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M04"
    ],
    "rosterIds": [
      "AME-I02",
      "AME-I04",
      "AME-I05",
      "AME-I09"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Choisir l’ordre des trois sorties",
      "couper les relais de cages",
      "libérer les combattants",
      "arrêter le transfert",
      "réunir la coalition"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M05-step-01",
        "label": "Reconnaître les trois sorties de cages",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M05-step-02",
        "label": "Couper les trois relais de cages",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M05-step-03",
        "label": "Dégager le passage des combattants",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M05-step-04",
        "label": "Arrêter la commande de transfert",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M05-step-05",
        "label": "Tenir le lieu de rassemblement",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M05-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M06",
    "missionKey": "AME-A-M06",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 6,
    "title": "L'heure des entraves",
    "location": "Relais central et conduites d’entrave",
    "story": "Une dérivation ouvre une fenêtre coordonnée pour le soulèvement.",
    "briefing": "Une dérivation ouvre une fenêtre coordonnée pour le soulèvement. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M05"
    ],
    "rosterIds": [
      "AME-I03",
      "AME-I05",
      "AME-I06",
      "AME-I09"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Déployer les groupes",
      "ouvrir le relais",
      "couper les trois ancrages d’I05",
      "poser la dérivation",
      "protéger la commande",
      "interrompre le signal secondaire"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M06-step-01",
        "label": "Disposer les deux balises de coordination",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M06-step-02",
        "label": "Ouvrir la commande du relais",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M06-step-03",
        "label": "Couper les trois ancrages d’entrave",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M06-step-04",
        "label": "Poser la dérivation de commande",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M06-step-05",
        "label": "Protéger la commande isolée",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M06-step-06",
        "label": "Interrompre le signal secondaire",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M06-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M07",
    "missionKey": "AME-A-M07",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 7,
    "title": "Les portes ouvertes",
    "location": "Cages ouvertes, grand axe ancien et portes de cour",
    "story": "La coalition attaque plusieurs accès pendant que le joueur ouvre le chemin central.",
    "briefing": "La coalition attaque plusieurs accès pendant que le joueur ouvre le chemin central. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M06"
    ],
    "rosterIds": [
      "AME-I01",
      "AME-I02",
      "AME-I04",
      "AME-I07"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Ouvrir les premières cages",
      "aider une équipe",
      "traverser le grand axe",
      "briser la porte",
      "tenir le passage",
      "rejoindre la cour"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M07-step-01",
        "label": "Ouvrir les commandes des premières cages",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M07-step-02",
        "label": "Couvrir le premier passage de la coalition",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M07-step-03",
        "label": "Traverser les gardes du grand axe",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M07-step-04",
        "label": "Déverrouiller la porte fragilisée",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M07-step-05",
        "label": "Tenir trois postes du passage ouvert",
        "description": "Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.",
        "kind": "survive",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M07-step-06",
        "label": "Rejoindre les gradins de la cour",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M07-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M08",
    "missionKey": "AME-A-M08",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 8,
    "title": "La cour sans maîtres",
    "location": "Loges et arène de la cour",
    "story": "Le champion tente de rétablir sa domination par un duel public.",
    "briefing": "Le champion tente de rétablir sa domination par un duel public. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M07"
    ],
    "rosterIds": [
      "AME-I03",
      "AME-I07",
      "AME-I08",
      "AME-I09"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Couper les ordres d’I09",
      "traverser les gardes",
      "relever le défi",
      "briser la défense du champion",
      "récupérer la clef"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M08-step-01",
        "label": "Couper le relais d’ordres de la loge",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M08-step-02",
        "label": "Traverser les deux gardes de cour",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M08-step-03",
        "label": "Observer le cercle du duel",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M08-step-04",
        "label": "Vaincre le Champion de la cour",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "boss",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M08-step-05",
        "label": "Récupérer la clef du passage régent",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M08-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M09",
    "missionKey": "AME-A-M09",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 9,
    "title": "Le dernier régent",
    "location": "Cour monumentale intacte et machines sous le trône",
    "story": "Le centre de pouvoir local perd ses appareils et ses gardes avant le combat final.",
    "briefing": "Le centre de pouvoir local perd ses appareils et ses gardes avant le combat final. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M08"
    ],
    "rosterIds": [
      "AME-I03",
      "AME-I06",
      "AME-I10"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Sécuriser les accès avec les alliés",
      "neutraliser trois secteurs",
      "empêcher une réparation",
      "affronter le régent",
      "ouvrir les portes"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M09-step-01",
        "label": "Baliser les accès de la coalition",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M09-step-02",
        "label": "Neutraliser les trois secteurs mécaniques",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M09-step-03",
        "label": "Empêcher la reprise des machines",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M09-step-04",
        "label": "Renverser le régent local",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "boss",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M09-step-05",
        "label": "Ouvrir les portes à la coalition",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M09-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  },
  {
    "id": "AME-A-M10",
    "missionKey": "AME-A-M10",
    "arcId": "amengi_alpha_memory",
    "era": "ancestral",
    "order": 10,
    "title": "Le Premier Chasseur",
    "location": "Cour après bataille, atelier ouvert et route des fuyards armés",
    "story": "L’image d’Alpha se forme par l’armure de carapace, puis la mémoire revient à l’héritage difficile de la révolte.",
    "briefing": "L’image d’Alpha se forme par l’armure de carapace, puis la mémoire revient à l’héritage difficile de la révolte. Accomplis les objectifs du parcours puis rejoins la zone de sortie.",
    "prerequisiteMissionIds": [
      "AME-A-M09"
    ],
    "rosterIds": [
      "AME-I01",
      "AME-I02",
      "AME-I03"
    ],
    "hostMissionId": "desert-sandmaw",
    "narrativeObjectives": [
      "Constater les conséquences",
      "choisir une grande dépouille non identifiée de morphologie compatible avec les restes Alpha",
      "assembler l’armure et le masque",
      "traquer un détachement armé",
      "couper le rappel",
      "rejoindre la communauté",
      "quitter la mémoire"
    ],
    "runtimeObjectives": [
      {
        "id": "AME-A-M10-step-01",
        "label": "Constater les traces du combat collectif",
        "description": "Rejoins chaque repère puis utilise la commande Scanner / observer de près.",
        "kind": "scan",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-step-02",
        "label": "Examiner les fragments de carapace à l’atelier",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-step-03",
        "label": "Contrôler les trois attaches de l’assemblage",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-step-04",
        "label": "Arrêter le détachement encore armé",
        "description": "Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.",
        "kind": "hunt",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-step-05",
        "label": "Couper le dernier rappel",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-step-06",
        "label": "Rejoindre le repère de la communauté",
        "description": "Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-step-07",
        "label": "Sceller ce fragment et rejoindre la sortie mémoire",
        "description": "Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.",
        "kind": "recover",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      },
      {
        "id": "AME-A-M10-extract",
        "label": "Quitter la mémoire",
        "description": "Terminer tous les objectifs puis atteindre la sortie matérialisée du parcours.",
        "kind": "extract",
        "required": true,
        "targetCount": 1,
        "honorBonus": 0
      }
    ]
  }
];

export interface AmengiDepartureContextV1 {
  origin: "homeworld" | "armory" | "badlands-native" | "mausoleum";
  hubLocation: "homeworld" | "deck" | "clan-ship";
  coastReturn: "homeworld" | "armory";
  stationReturn: "ship" | "deck" | "briefing" | "homeworld" | "clan-ship";
}

export interface AmengiCampaignActiveRunV1 {
  runId: string;
  missionKey: AmengiCampaignMissionIdV1;
  sequence: number;
  startedAt: string;
  /** Actual entry/return screens, independent of the mission's narrative era. */
  departureContext: AmengiDepartureContextV1;
}

export interface AmengiCampaignMissionRecordV1 {
  /** Terminal attempts only. Starting or reopening a briefing is not an attempt. */
  attempts: number;
  completions: number;
  lastOutcome: AmengiCampaignOutcomeV1;
  lastPlayedAt: string;
  firstCompletedAt: string | null;
  lastCompletedAt: string | null;
}

/** Only observed fields relevant to this ledger. All loot/honor payloads are ignored. */
export interface AmengiMissionReportV1 {
  missionId: string;
  outcome: AmengiCampaignOutcomeV1;
  elapsedSeconds: number;
  completedObjectiveIds: string[];
  kills: number;
  scans: number;
  completedAt: string;
  /** Older receipts have no medical evidence and normalize to false. */
  secondWindUsed: boolean;
}

export interface AmengiCampaignReceiptV1 {
  runId: string;
  missionKey: AmengiCampaignMissionIdV1;
  sequence: number;
  startedAt: string;
  departureContext: AmengiDepartureContextV1;
  report: AmengiMissionReportV1;
}

export interface AmengiCampaignProgressV1 {
  version: 1;
  ownerCreatedAt: string;
  revision: number;
  /** Monotone departure sequence; a trimmed receipt can never be reused as a run. */
  runSequence: number;
  completedMissionIds: AmengiCampaignMissionIdV1[];
  records: Partial<Record<AmengiCampaignMissionIdV1, AmengiCampaignMissionRecordV1>>;
  activeRun: AmengiCampaignActiveRunV1 | null;
  /** Bounded retries of identical terminal reports. Older reports are rejected. */
  receipts: AmengiCampaignReceiptV1[];
}

export const AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1 = 64;
const MAX_COUNTER = 999_999;
const MAX_REPORT_SECONDS = 31_536_000;

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function timestamp(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64
    && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
}

function counter(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value)
    && value >= 0 && value <= MAX_COUNTER;
}

function outcome(value: unknown): value is AmengiCampaignOutcomeV1 {
  return value === "success" || value === "failed" || value === "abandoned";
}

export function amengiCampaignMissionV1(id: unknown): AmengiCampaignMissionV1 | undefined {
  return typeof id === "string" ? AMENGI_CAMPAIGN_MISSIONS_V1.find(mission => mission.id === id) : undefined;
}

function runIdFor(missionKey: AmengiCampaignMissionIdV1, sequence: number): string {
  return `amengi:${missionKey}:${sequence}`;
}

function normalizedDepartureContext(value: unknown): AmengiDepartureContextV1 | undefined {
  // Early V1 records did not carry this context. Returning to the saved natal
  // position is safer than inventing a Mausoleum arrival from a memory's era.
  if (value === undefined) return {
    origin: "homeworld", hubLocation: "homeworld", coastReturn: "homeworld", stationReturn: "homeworld",
  };
  if (!object(value)
    || typeof value.origin !== "string" || typeof value.hubLocation !== "string"
    || typeof value.coastReturn !== "string" || typeof value.stationReturn !== "string"
    || !["homeworld", "armory", "badlands-native", "mausoleum"].includes(value.origin)
    || !["homeworld", "deck", "clan-ship"].includes(value.hubLocation)
    || !["homeworld", "armory"].includes(value.coastReturn)
    || !["ship", "deck", "briefing", "homeworld", "clan-ship"].includes(value.stationReturn)
    || (value.origin !== "mausoleum" && value.hubLocation !== "homeworld")) return undefined;
  return {
    origin: value.origin as AmengiDepartureContextV1["origin"],
    hubLocation: value.hubLocation as AmengiDepartureContextV1["hubLocation"],
    coastReturn: value.coastReturn as AmengiDepartureContextV1["coastReturn"],
    stationReturn: value.stationReturn as AmengiDepartureContextV1["stationReturn"],
  };
}

function prerequisitesMet(
  mission: AmengiCampaignMissionV1,
  completed: ReadonlySet<AmengiCampaignMissionIdV1>,
): boolean {
  return mission.prerequisiteMissionIds.every(id => completed.has(id));
}

function normalizedReport(
  missionKey: AmengiCampaignMissionIdV1,
  value: unknown,
): AmengiMissionReportV1 | undefined {
  const mission = amengiCampaignMissionV1(missionKey);
  if (!mission || !object(value) || value.missionId !== mission.hostMissionId
    || !outcome(value.outcome) || !timestamp(value.completedAt)
    || typeof value.elapsedSeconds !== "number" || !Number.isFinite(value.elapsedSeconds)
    || value.elapsedSeconds < 0 || value.elapsedSeconds > MAX_REPORT_SECONDS
    || value.secondWindUsed !== undefined && typeof value.secondWindUsed !== "boolean"
    || !counter(value.kills) || !counter(value.scans)
    || !Array.isArray(value.completedObjectiveIds)
    || value.completedObjectiveIds.length > mission.runtimeObjectives.length) return undefined;
  const ids = value.completedObjectiveIds;
  const allowed = new Set(mission.runtimeObjectives.map(objective => objective.id));
  if (ids.some(id => typeof id !== "string" || !allowed.has(id))
    || new Set(ids).size !== ids.length) return undefined;
  const completed = new Set(ids as string[]);
  const extracted = completed.has(`${mission.id}-extract`);
  if (value.outcome === "success") {
    if (!extracted || mission.runtimeObjectives.some(objective => objective.required && !completed.has(objective.id))) {
      return undefined;
    }
  } else if (extracted) {
    // The native adapter completes extraction only after every required action.
    // Death/quick abandon cannot claim that success boundary.
    return undefined;
  }
  return {
    missionId: mission.hostMissionId,
    outcome: value.outcome,
    elapsedSeconds: value.elapsedSeconds,
    completedObjectiveIds: mission.runtimeObjectives.filter(objective => completed.has(objective.id)).map(objective => objective.id),
    kills: value.kills,
    scans: value.scans,
    completedAt: value.completedAt,
    secondWindUsed: value.secondWindUsed === true,
  };
}

export function createAmengiCampaignProgressV1(ownerCreatedAt: unknown): AmengiCampaignProgressV1 | undefined {
  if (!timestamp(ownerCreatedAt)) return undefined;
  return {
    version: 1, ownerCreatedAt, revision: 0, runSequence: 0,
    completedMissionIds: [], records: {}, activeRun: null, receipts: [],
  };
}

/**
 * Rejects foreign/future/corrupt state instead of manufacturing earned flags.
 * Callers distinguish absent optional data from a present invalid field when
 * importing a save. The result is a detached, whitelisted JSON value.
 */
export function normalizeAmengiCampaignProgressV1(
  value: unknown,
  ownerCreatedAt: unknown,
): AmengiCampaignProgressV1 | undefined {
  if (!timestamp(ownerCreatedAt) || !object(value) || value.version !== 1
    || value.ownerCreatedAt !== ownerCreatedAt
    || !counter(value.runSequence) || !Number.isSafeInteger(value.revision)
    || !object(value.records) || !Array.isArray(value.completedMissionIds)
    || value.completedMissionIds.length > AMENGI_CAMPAIGN_MISSIONS_V1.length
    || !Array.isArray(value.receipts) || value.receipts.length > AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1) return undefined;

  const completedMissionIds: AmengiCampaignMissionIdV1[] = [];
  for (const id of value.completedMissionIds) {
    const mission = amengiCampaignMissionV1(id);
    if (!mission || completedMissionIds.includes(mission.id)) return undefined;
    completedMissionIds.push(mission.id);
  }
  const completed = new Set(completedMissionIds);
  if (AMENGI_CAMPAIGN_MISSIONS_V1.some(mission => completed.has(mission.id) && !prerequisitesMet(mission, completed))) {
    return undefined;
  }

  const records: AmengiCampaignProgressV1["records"] = {};
  let attempts = 0;
  for (const [id, raw] of Object.entries(value.records)) {
    const mission = amengiCampaignMissionV1(id);
    if (!mission || !object(raw) || !counter(raw.attempts) || raw.attempts < 1
      || !counter(raw.completions) || raw.completions > raw.attempts
      || !outcome(raw.lastOutcome) || !timestamp(raw.lastPlayedAt)
      || Date.parse(raw.lastPlayedAt) < Date.parse(ownerCreatedAt)
      || !prerequisitesMet(mission, completed)) return undefined;
    if (raw.completions === 0) {
      if (completed.has(mission.id) || raw.firstCompletedAt !== null || raw.lastCompletedAt !== null || raw.lastOutcome === "success") {
        return undefined;
      }
    } else if (!completed.has(mission.id) || !timestamp(raw.firstCompletedAt) || !timestamp(raw.lastCompletedAt)
      || Date.parse(raw.firstCompletedAt) < Date.parse(ownerCreatedAt)
      || Date.parse(raw.lastCompletedAt) < Date.parse(raw.firstCompletedAt)
      || Date.parse(raw.lastPlayedAt) < Date.parse(raw.lastCompletedAt)
      || (raw.lastOutcome === "success" && raw.lastPlayedAt !== raw.lastCompletedAt)) return undefined;
    records[mission.id] = {
      attempts: raw.attempts, completions: raw.completions,
      lastOutcome: raw.lastOutcome, lastPlayedAt: raw.lastPlayedAt,
      firstCompletedAt: raw.firstCompletedAt as string | null,
      lastCompletedAt: raw.lastCompletedAt as string | null,
    };
    attempts += raw.attempts;
  }
  if (!counter(attempts) || completedMissionIds.some(id => !records[id]?.completions)) return undefined;

  let activeRun: AmengiCampaignActiveRunV1 | null = null;
  if (value.activeRun !== null) {
    const raw = value.activeRun;
    if (!object(raw)) return undefined;
    const mission = amengiCampaignMissionV1(raw.missionKey);
    if (!mission || !counter(raw.sequence) || raw.sequence !== attempts + 1
      || raw.runId !== runIdFor(mission.id, raw.sequence)
      || !timestamp(raw.startedAt) || Date.parse(raw.startedAt) < Date.parse(ownerCreatedAt)
      || !prerequisitesMet(mission, completed)) return undefined;
    const departureContext = normalizedDepartureContext(raw.departureContext);
    if (!departureContext || (departureContext.origin === "mausoleum" && mission.era !== "ancestral")) return undefined;
    activeRun = { runId: raw.runId, missionKey: mission.id, sequence: raw.sequence, startedAt: raw.startedAt, departureContext };
  }
  if (value.runSequence !== attempts + (activeRun ? 1 : 0)
    || value.revision !== value.runSequence + attempts
    || value.receipts.length !== Math.min(attempts, AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1)) return undefined;

  const receipts: AmengiCampaignReceiptV1[] = [];
  const receiptCounts: Partial<Record<AmengiCampaignMissionIdV1, { attempts: number; completions: number }>> = {};
  for (const [index, raw] of value.receipts.entries()) {
    if (!object(raw)) return undefined;
    const mission = amengiCampaignMissionV1(raw.missionKey);
    const expectedSequence = attempts - value.receipts.length + index + 1;
    if (!mission || raw.sequence !== expectedSequence
      || raw.runId !== runIdFor(mission.id, expectedSequence)
      || !timestamp(raw.startedAt) || Date.parse(raw.startedAt) < Date.parse(ownerCreatedAt)) return undefined;
    const report = normalizedReport(mission.id, raw.report);
    if (!report || Date.parse(report.completedAt) < Date.parse(raw.startedAt)) return undefined;
    const departureContext = normalizedDepartureContext(raw.departureContext);
    if (!departureContext || (departureContext.origin === "mausoleum" && mission.era !== "ancestral")) return undefined;
    const preceding = receipts[receipts.length - 1];
    if (preceding && Date.parse(raw.startedAt) < Date.parse(preceding.report.completedAt)) return undefined;
    const startedAt = raw.startedAt;
    if (mission.prerequisiteMissionIds.some(id => !records[id]?.firstCompletedAt
      || Date.parse(records[id]!.firstCompletedAt!) > Date.parse(startedAt))) return undefined;
    const record = records[mission.id];
    if (!record || Date.parse(report.completedAt) > Date.parse(record.lastPlayedAt)) return undefined;
    if (report.outcome === "success" && (!record.firstCompletedAt || !record.lastCompletedAt
      || Date.parse(report.completedAt) < Date.parse(record.firstCompletedAt)
      || Date.parse(report.completedAt) > Date.parse(record.lastCompletedAt))) return undefined;
    const count = receiptCounts[mission.id] ?? { attempts: 0, completions: 0 };
    count.attempts += 1;
    if (report.outcome === "success") count.completions += 1;
    if (count.attempts > record.attempts || count.completions > record.completions) return undefined;
    receiptCounts[mission.id] = count;
    receipts.push({ runId: raw.runId, missionKey: mission.id, sequence: expectedSequence, startedAt: raw.startedAt, departureContext, report });
  }
  const latestByMission = new Map<AmengiCampaignMissionIdV1, AmengiCampaignReceiptV1>();
  for (const receipt of receipts) latestByMission.set(receipt.missionKey, receipt);
  for (const [id, receipt] of latestByMission) {
    const record = records[id];
    if (!record || record.lastOutcome !== receipt.report.outcome || record.lastPlayedAt !== receipt.report.completedAt) return undefined;
    const known = receiptCounts[id]!;
    const olderAttempts = record.attempts - known.attempts;
    // A failed receipt cannot be turned into an earned completion by altering
    // only the aggregate. Forgotten attempts bound the possible older wins.
    if (record.completions > known.completions + olderAttempts) return undefined;
    const knownSuccesses = receipts.filter(item => item.missionKey === id && item.report.outcome === "success");
    if (knownSuccesses.length > 0) {
      if (record.lastCompletedAt !== knownSuccesses[knownSuccesses.length - 1].report.completedAt) return undefined;
      if (record.completions === known.completions && record.firstCompletedAt !== knownSuccesses[0].report.completedAt) return undefined;
    }
  }
  if (activeRun && receipts.length > 0 && Date.parse(activeRun.startedAt) < Date.parse(receipts[receipts.length - 1].report.completedAt)) {
    return undefined;
  }
  return {
    version: 1, ownerCreatedAt, revision: value.revision as number, runSequence: value.runSequence,
    completedMissionIds: AMENGI_CAMPAIGN_MISSIONS_V1.filter(mission => completed.has(mission.id)).map(mission => mission.id),
    records, activeRun, receipts,
  };
}

/** Optional old saves may start a fresh ledger; present malformed data may not. */
function previousProgress(value: unknown, ownerCreatedAt: unknown): AmengiCampaignProgressV1 | undefined {
  return value === undefined
    ? createAmengiCampaignProgressV1(ownerCreatedAt)
    : normalizeAmengiCampaignProgressV1(value, ownerCreatedAt);
}

/** Unlocked by completed prerequisites. A different active run still blocks departure. */
export function amengiMissionAvailableV1(previous: unknown, ownerCreatedAt: unknown, missionKey: unknown): boolean {
  const progress = previousProgress(previous, ownerCreatedAt);
  const mission = amengiCampaignMissionV1(missionKey);
  return Boolean(progress && mission && prerequisitesMet(mission, new Set(progress.completedMissionIds)));
}

export function amengiMemoryUnlockedV1(previous: unknown, ownerCreatedAt: unknown): boolean {
  return previousProgress(previous, ownerCreatedAt)?.completedMissionIds.includes("AME-P-M07") ?? false;
}

/** Stable id before persistence; callers use this value rather than a reused UUID. */
export function amengiNextRunIdV1(previous: unknown, ownerCreatedAt: unknown, missionKey: unknown): string | null {
  const progress = previousProgress(previous, ownerCreatedAt);
  const mission = amengiCampaignMissionV1(missionKey);
  if (!progress || !mission || !prerequisitesMet(mission, new Set(progress.completedMissionIds))) return null;
  if (progress.activeRun) return progress.activeRun.missionKey === mission.id ? progress.activeRun.runId : null;
  if (progress.runSequence >= MAX_COUNTER) return null;
  return runIdFor(mission.id, progress.runSequence + 1);
}

/** Persist this result successfully before mounting HuntCanvas. */
export function beginAmengiMissionV1(
  previous: unknown,
  ownerCreatedAt: unknown,
  missionKey: unknown,
  runId: unknown,
  startedAt: unknown,
  departureContext?: unknown,
): AmengiCampaignProgressV1 | null {
  const progress = previousProgress(previous, ownerCreatedAt);
  const mission = amengiCampaignMissionV1(missionKey);
  if (!progress || !mission || !timestamp(startedAt) || Date.parse(startedAt) < Date.parse(progress.ownerCreatedAt)
    || !prerequisitesMet(mission, new Set(progress.completedMissionIds))) return null;
  const context = normalizedDepartureContext(departureContext === undefined && progress.activeRun
    ? progress.activeRun.departureContext : departureContext);
  if (!context || (context.origin === "mausoleum" && mission.era !== "ancestral")) return null;
  if (progress.activeRun) {
    // Reload/retry means this same departure, not a second attempt or a fake checkpoint.
    return progress.activeRun.missionKey === mission.id && progress.activeRun.runId === runId
      && progress.activeRun.startedAt === startedAt
      && JSON.stringify(progress.activeRun.departureContext) === JSON.stringify(context) ? progress : null;
  }
  if (progress.runSequence >= MAX_COUNTER || runId !== runIdFor(mission.id, progress.runSequence + 1)) return null;
  const latest = progress.receipts[progress.receipts.length - 1];
  if (latest && Date.parse(startedAt) < Date.parse(latest.report.completedAt)) return null;
  return {
    ...progress,
    revision: progress.revision + 1,
    runSequence: progress.runSequence + 1,
    activeRun: { runId, missionKey: mission.id, sequence: progress.runSequence + 1, startedAt, departureContext: context },
  };
}

/**
 * Accepts only a report bound to a persisted departure. Objective IDs belong to
 * that exact authored mission; successful extraction is the final required ID.
 * This validates local data consistency, not a cryptographic anti-cheat claim.
 * Save failure is retryable: the same accepted report returns the same state.
 */
export function recordAmengiMissionReportV1(
  previous: unknown,
  ownerCreatedAt: unknown,
  runId: unknown,
  result: unknown,
): AmengiCampaignProgressV1 | null {
  const progress = normalizeAmengiCampaignProgressV1(previous, ownerCreatedAt);
  if (!progress || typeof runId !== "string") return null;
  const recorded = progress.receipts.find(receipt => receipt.runId === runId);
  if (recorded) {
    const report = normalizedReport(recorded.missionKey, result);
    return report && JSON.stringify(recorded.report) === JSON.stringify(report) ? progress : null;
  }
  const active = progress.activeRun;
  if (!active || active.runId !== runId) return null;
  const report = normalizedReport(active.missionKey, result);
  if (!report || Date.parse(report.completedAt) < Date.parse(active.startedAt)) return null;
  const prior = progress.records[active.missionKey];
  const successful = report.outcome === "success";
  const record: AmengiCampaignMissionRecordV1 = {
    attempts: (prior?.attempts ?? 0) + 1,
    completions: (prior?.completions ?? 0) + (successful ? 1 : 0),
    lastOutcome: report.outcome,
    lastPlayedAt: report.completedAt,
    firstCompletedAt: prior?.firstCompletedAt ?? (successful ? report.completedAt : null),
    lastCompletedAt: successful ? report.completedAt : prior?.lastCompletedAt ?? null,
  };
  if (!counter(record.attempts) || !counter(record.completions)) return null;
  const completed = new Set(progress.completedMissionIds);
  if (successful) completed.add(active.missionKey);
  return {
    ...progress,
    revision: progress.revision + 1,
    completedMissionIds: AMENGI_CAMPAIGN_MISSIONS_V1.filter(mission => completed.has(mission.id)).map(mission => mission.id),
    records: { ...progress.records, [active.missionKey]: record },
    activeRun: null,
    receipts: [...progress.receipts, { ...active, report }].slice(-AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1),
  };
}
