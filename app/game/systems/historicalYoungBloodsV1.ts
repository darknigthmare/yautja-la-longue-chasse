import { ADDITIONAL_HISTORICAL_HEROES_V20 } from './additionalCanonicalHeroesV20';
import type { HunterAppearance, Loadout, MissionId, SaveGame } from "../types";
import { appearanceForPreset, loadoutForPreset } from "../hunterLore";
import { rankIndexV166 } from "./honorProgressionV166";
import { galacticChronologyV1, HISTORICAL_FILM_FATES_V1 } from "./galacticChronologyV1";

/**
 * The five early-film personalities are alive before their own film events:
 * Jungle Hunter in 1987, City Hunter in 1997, and Scar/Celtic/Chopper at the
 * AVP 2004 rite. Historical guests are NOT
 * permanent player property. Recruitment does not change their film fate.
 */
export const HISTORICAL_YOUNG_BLOODS_V1 = [
  {
    "id": "pred2-city-pre1997",
    "name": "City Hunter · Avant 1997",
    "sourceCharacter": "City Hunter",
    "sourcePresetId": "city-hunter",
    "sourceRosterId": "Y-049",
    "sourceContinuity": "Predator 2 (1997)",
    "status": "historical-individual-living-before-event",
    "fateYear": 1997,
    "requiredRank": "blooded",
    "minimumHonor": 1300,
    "requiredMissionIds": [
      "jungle-vey",
      "swamp-hydra"
    ],
    "missionId": "volcano-bad-blood",
    "minimumScore": 79,
    "minimumScans": 3,
    "health": 137,
    "attack": {
      "damage": 15,
      "cooldown": 1.68
    },
    "discipline": "Traque urbaine, smart disc et camouflage",
    "priority": "temporal-contract-not-permanent",
    "recruitmentSteps": [
      {
        "id": "city-codex",
        "title": "La proie et l'interdit",
        "description": "Les relevés évoquent des proies civiles et une cible équipée.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "hunter-code",
            "label": "Identifier la menace réelle et épargner les non-combattants",
            "accepted": true,
            "response": "Il reconnaît la compétence du chasseur."
          },
          {
            "id": "slaughter",
            "label": "Faire de la ville un abattoir aveugle",
            "accepted": false,
            "response": "Il refuse un ordre sans distinction."
          }
        ]
      },
      {
        "id": "city-disc",
        "title": "La courbe du disque",
        "description": "Le disque intelligent a un chemin de retour que seul son porteur maîtrise.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "recall",
            "label": "Laisser son arme rejoindre sa propre main",
            "accepted": true,
            "response": "Le chasseur garde son arme et sa trajectoire."
          },
          {
            "id": "confiscate",
            "label": "Voler le disque pendant l'exercice",
            "accepted": false,
            "response": "Le contrat ne transfère pas ses armes."
          }
        ]
      },
      {
        "id": "city-depart",
        "title": "L'appel de la chasse urbaine",
        "description": "La mission de 1997 appartient à son clan.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "free",
            "label": "Accepter qu'il parte lorsque son clan l'appelle",
            "accepted": true,
            "response": "Il accepte le pacte temporaire de chasse."
          },
          {
            "id": "freeze",
            "label": "Modifier la chronologie du film par contrainte",
            "accepted": false,
            "response": "Il refuse d'effacer son futur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-jungle-pre1987",
    "name": "Jungle Hunter · Avant 1987",
    "sourceCharacter": "Jungle Hunter",
    "sourcePresetId": "jungle-hunter",
    "sourceRosterId": "Y-118",
    "sourceContinuity": "Predator (1987)",
    "status": "historical-individual-living-before-event",
    "fateYear": 1987,
    "requiredRank": "blooded",
    "minimumHonor": 1100,
    "requiredMissionIds": [
      "jungle-vey",
      "ruins-ancient-guardian"
    ],
    "missionId": "jungle-vey",
    "minimumScore": 77,
    "minimumScans": 3,
    "health": 130,
    "attack": {
      "damage": 14,
      "cooldown": 1.75
    },
    "discipline": "Traque invisible, biomask et précision en jungle",
    "priority": "temporal-contract-not-permanent",
    "recruitmentSteps": [
      {
        "id": "jungle-mask",
        "title": "Les yeux dans la canopée",
        "description": "Le chasseur ne tolère pas un bombardement aveugle du territoire de ses proies.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "survey",
            "label": "Scanner le territoire et identifier la proie",
            "accepted": true,
            "response": "Il consent à une reconnaissance avant la traque."
          },
          {
            "id": "collateral",
            "label": "Frapper sans distinguer les civils",
            "accepted": false,
            "response": "Il refuse une chasse sans code."
          }
        ]
      },
      {
        "id": "jungle-trial",
        "title": "La discipline de l'ombre",
        "description": "Un duel de simulation examine le contrôle du camouflage et des pièges.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "control",
            "label": "Préserver le repli et les alliés",
            "accepted": true,
            "response": "Le chasseur estime qu'une proie doit être affrontée loyalement."
          },
          {
            "id": "overheat",
            "label": "Brûler les équipements des partenaires",
            "accepted": false,
            "response": "La chasse s'arrête avant le carnage."
          }
        ]
      },
      {
        "id": "jungle-oath",
        "title": "La liberté du premier chasseur",
        "description": "Il sait que son clan lui confiera une mission mortelle.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "release",
            "label": "Accepter son départ pour la mission de 1987",
            "accepted": true,
            "response": "Un accord temporaire, sans possession ni changement du film."
          },
          {
            "id": "retcon",
            "label": "Le forcer à rester hors de son histoire",
            "accepted": false,
            "response": "Il refuse d'abandonner son propre rite."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-scar-pre2004",
    "name": "Scar · Avant Bouvetøya",
    "sourceCharacter": "scar",
    "sourcePresetId": "scar",
    "sourceRosterId": "Y-175",
    "sourceContinuity": "AVP 2004",
    "status": "historical-individual-living-before-event",
    "fateYear": 2004,
    "requiredRank": "blooded",
    "minimumHonor": 900,
    "requiredMissionIds": [
      "jungle-vey",
      "ruins-ancient-guardian"
    ],
    "missionId": "fungal-hivemind",
    "minimumScore": 73,
    "minimumScans": 3,
    "health": 108,
    "attack": {
      "damage": 11,
      "cooldown": 1.8
    },
    "discipline": "Protection d'alliés et apprentissage de la pyramide",
    "priority": "temporal-contract-not-permanent",
    "recruitmentSteps": [
      {
        "id": "archive",
        "title": "Le rite encore à venir",
        "description": "Le jeune Scar n'a pas encore reçu sa marque de sang.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "proof",
            "label": "Lire les preuves sans lui attribuer son futur trophée",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "spoiler",
            "label": "Prétendre connaître et changer sa mort future",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      },
      {
        "id": "duel",
        "title": "Le devoir d'un Young Blood",
        "description": "L'entraînement exige de couvrir son équipier.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "protect",
            "label": "Protéger la sortie du partenaire",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "abandon",
            "label": "Poursuivre une gloire solitaire",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un départ qui lui appartient",
        "description": "Scar doit rester libre de répondre à l'appel du rite.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "consent",
            "label": "Respecter son obligation future envers son clan",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "bind",
            "label": "Promettre de l'empêcher de partir coûte que coûte",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-celtic-pre2004",
    "name": "Celtic · Avant Bouvetøya",
    "sourceCharacter": "celtic",
    "sourcePresetId": "celtic",
    "sourceRosterId": "Y-044",
    "sourceContinuity": "AVP 2004",
    "status": "historical-individual-living-before-event",
    "fateYear": 2004,
    "requiredRank": "blooded",
    "minimumHonor": 1150,
    "requiredMissionIds": [
      "ruins-ancient-guardian",
      "volcano-bad-blood"
    ],
    "missionId": "swamp-hydra",
    "minimumScore": 77,
    "minimumScans": 3,
    "health": 135,
    "attack": {
      "damage": 13,
      "cooldown": 2.1
    },
    "discipline": "Filet et discipline avant le rite",
    "priority": "temporal-contract-not-permanent",
    "recruitmentSteps": [
      {
        "id": "archive",
        "title": "La règle du filet",
        "description": "Un filet n'est pas une victoire définitive.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "verify",
            "label": "Vérifier l'état et la sortie de la proie",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "arrogance",
            "label": "Déclarer toute proie immobile vaincue",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      },
      {
        "id": "duel",
        "title": "La retenue du colosse",
        "description": "Dans le cercle, une faille apparaît au contact.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "control",
            "label": "Tester les limites de son armure avant de frapper",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "rush",
            "label": "Charger pour impressionner le clan",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Les appels de la pyramide",
        "description": "Son départ rituel relève de son clan.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "allow",
            "label": "Laisser libre le chemin du rite futur",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "detain",
            "label": "Enfermer Celtic pour sauver son destin futur",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-chopper-pre2004",
    "name": "Chopper · Avant Bouvetøya",
    "sourceCharacter": "chopper",
    "sourcePresetId": "chopper",
    "sourceRosterId": "Y-045",
    "sourceContinuity": "AVP 2004",
    "status": "historical-individual-living-before-event",
    "fateYear": 2004,
    "requiredRank": "blooded",
    "minimumHonor": 900,
    "requiredMissionIds": [
      "jungle-vey",
      "fungal-hivemind"
    ],
    "missionId": "ruins-ancient-guardian",
    "minimumScore": 72,
    "minimumScans": 3,
    "health": 101,
    "attack": {
      "damage": 12,
      "cooldown": 1.63
    },
    "discipline": "Angles morts et vigilance de groupe",
    "priority": "temporal-contract-not-permanent",
    "recruitmentSteps": [
      {
        "id": "archive",
        "title": "Surveiller le flanc",
        "description": "Un vieil ordre avertit contre l'assaut solitaire.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "signal",
            "label": "Alerter la formation de toute approche",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "silent",
            "label": "Garder pour soi la trace d'un danger",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      },
      {
        "id": "duel",
        "title": "Les lames derrière le dos",
        "description": "La garde laisse un angle mort au combattant.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "back",
            "label": "Couvrir l'angle puis reculer ensemble",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "solo",
            "label": "Se lancer en avant sans signal",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      },
      {
        "id": "oath",
        "title": "L'appel des jeunes sangs",
        "description": "Chopper a le droit de rejoindre le rite historique.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Convenir d'une séparation honorable lors du départ",
            "accepted": true,
            "response": "Le chasseur reconnaît une règle loyale tout en conservant sa liberté de partir au rite."
          },
          {
            "id": "force",
            "label": "Le retenir par la force de son contrat",
            "accepted": false,
            "response": "Le jeune Yautja refuse de renier son clan pour un contrat de chasse."
          }
        ]
      }
    ]
  },
  ...ADDITIONAL_HISTORICAL_HEROES_V20,
] as const;
export type HistoricalYoungBloodIdV1=typeof HISTORICAL_YOUNG_BLOODS_V1[number]["id"];
export const historicalYoungBloodV1=(id:unknown)=>HISTORICAL_YOUNG_BLOODS_V1.find(entry=>entry.id===id);
export const isHistoricalYoungBloodV1=(id:unknown):id is HistoricalYoungBloodIdV1=>historicalYoungBloodV1(id)!==undefined;
export const HISTORICAL_YOUNG_BLOOD_DEPARTURES_V1 =
  HISTORICAL_FILM_FATES_V1.map(item=>({id:item.id,historical:item.sourceCharacter,
    successor:item.successorId,year:item.fateYear}));

/** No date from the operating system, PHG release or Warp archive can satisfy
 * this check. A completed real travel receipt must establish the main year.
 */
type HistoricalSaveV1=Pick<SaveGame,"createdAt"|"spaceRoutesV159"|"profile"|"justice"|"missionProgress"|"warpEpochsV165">;
export function historicalYoungBloodGateV1(save:HistoricalSaveV1,id:HistoricalYoungBloodIdV1):string|null {
 const person=historicalYoungBloodV1(id)!;
 const period=galacticChronologyV1(save);
 if(period.year===null)return "Accède réellement à l'espace pour établir l'époque des rencontres.";
 if(period.year>=person.fateYear)
   return person.name+" est parti pour "+person.sourceContinuity+" en "+person.fateYear+
     " ; son destin historique ne peut être changé, mais sa mémoire et son héritier original deviennent accessibles.";
 if(save.warpEpochsV165?.activeWarpTripId)return "Un voyage Warp engagé ne peut recruter un chasseur de la ligne principale.";
 const earned=save.profile.acquiredRankIdV166??save.profile.rankId;
 if(rankIndexV166(earned)<rankIndexV166(person.requiredRank))return "Rang Blooded reconnu requis pour cette alliance provisoire.";
 const alignment=("factionGate" in person)?person.factionGate:"honorable";
 if(alignment==="bad-blood") {
   if(save.justice.declaration!=="bad-blood")return "Ce clan de Super Predators ou cet antagoniste n'accorde une trêve alternative qu'à un Bad Blood reconnu.";
 } else if(alignment==="non-bad-blood") {
   if(save.justice.declaration==="bad-blood")return "Le Fugitive refuse une alliance avec un criminel Bad Blood ; accusation ou exil ne sont pas condamnation.";
 } else {
   if(!["recognized","conditional"].includes(save.justice.declaration))
     return "Le chasseur honorable exige un statut judiciaire reconnu. Exil et Bad Blood ne sont pas la même chose.";
 }
 if(alignment!=="bad-blood"&&save.profile.honor<person.minimumHonor)
   return "Honneur insuffisant : "+person.minimumHonor+" au minimum.";
 for(const missionId of person.requiredMissionIds)if(save.missionProgress[missionId as MissionId]?.status!=="completed")
   return "Chasse préalable requise : "+missionId;
 return null;
}

/** Reuse the film preset's EXISTING rig rather than pretending an authentic
 * bespoke modular sprite or Scar's later blood mark was generated. */
export function historicalYoungBloodAppearanceV1(id:HistoricalYoungBloodIdV1):HunterAppearance {
 const preset=historicalYoungBloodV1(id)!.sourcePresetId;
 return {...appearanceForPreset(preset),trophyAdornmentId:"none"};
}
export function historicalYoungBloodLoadoutV1(id:HistoricalYoungBloodIdV1):Loadout {
 return loadoutForPreset(historicalYoungBloodV1(id)!.sourcePresetId);
}
