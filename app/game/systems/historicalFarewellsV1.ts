import { ADDITIONAL_HERO_FAREWELLS_V20 } from './additionalCanonicalHeroesV20';
import type { SaveGame } from "../types";
import { GALACTIC_CHRONOLOGY_STAGES_V1, galacticChronologyV1 } from "./galacticChronologyV1";

/** V1: optional physical conversations before known film departures.
 * These are ORIGINAL fan-game conversations, not actual movie dialogue.
 * No mask, weapon, XP, recruit, time skip or film-altering reward is granted.
 */
export const HISTORICAL_FAREWELL_SCRIPTS_V1 = [
  {
    "id": "pred-jungle-pre1987",
    "name": "Jungle Hunter",
    "fateYear": 1987,
    "title": "La Dernière Marche dans l'Ombre",
    "steps": [
      {
        "id": "canopy",
        "title": "La forêt avant l'appel",
        "description": "Le chasseur examine une piste qui ne lui appartient pas encore.",
        "choices": [
          {
            "id": "respect",
            "label": "Conserver le relevé pour son clan",
            "accepted": true,
            "response": "Jungle Hunter reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Abandonner la trace pour contrôler la chasse du futur",
            "accepted": false,
            "response": "Jungle Hunter refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "mask",
        "title": "Les yeux derrière le biomask",
        "description": "Un novice demande pourquoi le biomask doit rester au propriétaire.",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître le masque et les armes comme siens",
            "accepted": true,
            "response": "Jungle Hunter reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Exiger le biomask pour l'inventaire personnel",
            "accepted": false,
            "response": "Jungle Hunter refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 1987",
        "description": "Le Jungle Hunter reçoit l'appel de son clan avant sa mission terrestre.",
        "choices": [
          {
            "id": "respect",
            "label": "Respecter son départ et lui souhaiter une chasse digne",
            "accepted": true,
            "response": "Jungle Hunter confirme son départ pour l'événement de 1987. Le joueur conserve ses mots et son honneur, pas son équipement."
          },
          {
            "id": "force",
            "label": "L'enfermer pour modifier la chronologie",
            "accepted": false,
            "response": "Jungle Hunter refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "Film continuity + original fan-game farewell script"
  },
  {
    "id": "pred2-city-pre1997",
    "name": "City Hunter",
    "fateYear": 1997,
    "title": "Les Dernières Lumières du Clan",
    "steps": [
      {
        "id": "disk",
        "title": "Le cercle du disque",
        "description": "Le disque intelligent retourne toujours à son porteur.",
        "choices": [
          {
            "id": "respect",
            "label": "Observer la technique sans voler l'arme",
            "accepted": true,
            "response": "City Hunter reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Confisquer le smart-disc pour empêcher son départ",
            "accepted": false,
            "response": "City Hunter refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "code",
        "title": "Les cibles de la ville",
        "description": "Le chasseur rappelle sa distinction entre proie armée et non-combattant.",
        "choices": [
          {
            "id": "respect",
            "label": "Garder les règles de chasse et protéger les innocents",
            "accepted": true,
            "response": "City Hunter reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Déclarer la ville entière comme trophée",
            "accepted": false,
            "response": "City Hunter refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "Le signal de Los Angeles",
        "description": "Le temps de la chasse urbaine est venu.",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser le City Hunter rejoindre son clan et sa mission",
            "accepted": true,
            "response": "City Hunter confirme son départ pour l'événement de 1997. Le joueur conserve ses mots et son honneur, pas son équipement."
          },
          {
            "id": "force",
            "label": "Lui ordonner d'abandonner les événements de 1997",
            "accepted": false,
            "response": "City Hunter refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "Film continuity + original fan-game farewell script"
  },
  {
    "id": "avp-scar-pre2004",
    "name": "Scar",
    "fateYear": 2004,
    "title": "Avant le Sang de la Pyramide",
    "steps": [
      {
        "id": "mask",
        "title": "Le masque sans marque",
        "description": "Le jeune Scar se prépare au rite sans encore porter la marque du sang.",
        "choices": [
          {
            "id": "respect",
            "label": "Respecter son état de Young Blood avant l'épreuve",
            "accepted": true,
            "response": "Scar reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Lui attribuer d'avance une marque qu'il ne possède pas",
            "accepted": false,
            "response": "Scar refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "loyalty",
        "title": "Le dernier allié",
        "description": "Le rite exige courage et solidarité sans prédire les morts.",
        "choices": [
          {
            "id": "respect",
            "label": "Préparer ensemble un repli qui n'abandonne personne",
            "accepted": true,
            "response": "Scar reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Sacrifier le prochain compagnon au prestige",
            "accepted": false,
            "response": "Scar refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "Bouvetøya",
        "description": "L'appel du rite pyramidal met fin au contrat provisoire.",
        "choices": [
          {
            "id": "respect",
            "label": "Honorer Scar avant son départ et conserver son identité",
            "accepted": true,
            "response": "Scar confirme son départ pour l'événement de 2004. Le joueur conserve ses mots et son honneur, pas son équipement."
          },
          {
            "id": "force",
            "label": "Effacer son futur ou le déclarer ressuscité",
            "accepted": false,
            "response": "Scar refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "Film continuity + original fan-game farewell script"
  },
  {
    "id": "avp-celtic-pre2004",
    "name": "Celtic",
    "fateYear": 2004,
    "title": "Le Filet et le Dernier Serment",
    "steps": [
      {
        "id": "net",
        "title": "La prise qui se défait",
        "description": "Celtic démontre qu'un filet ne garantit jamais la maîtrise d'une proie.",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître la sortie possible de l'adversaire",
            "accepted": true,
            "response": "Celtic reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Déclarer toute prise prisonnière comme déjà morte",
            "accepted": false,
            "response": "Celtic refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "duel",
        "title": "La retenue du géant",
        "description": "Le duel met à l'épreuve la force et l'orgueil du Young Blood.",
        "choices": [
          {
            "id": "respect",
            "label": "Écouter le signal de repli du partenaire",
            "accepted": true,
            "response": "Celtic reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Poursuivre un adversaire incapable de se défendre",
            "accepted": false,
            "response": "Celtic refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "Le seuil de la pyramide",
        "description": "Le clan appelle Celtic au rite de Bouvetøya.",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser Celtic rejoindre son destin et garder la mémoire",
            "accepted": true,
            "response": "Celtic confirme son départ pour l'événement de 2004. Le joueur conserve ses mots et son honneur, pas son équipement."
          },
          {
            "id": "force",
            "label": "Conserver son masque pour remplacer le chasseur historique",
            "accepted": false,
            "response": "Celtic refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "Film continuity + original fan-game farewell script"
  },
  {
    "id": "avp-chopper-pre2004",
    "name": "Chopper",
    "fateYear": 2004,
    "title": "Les Angles Morts du Rite",
    "steps": [
      {
        "id": "guard",
        "title": "Le flanc découvert",
        "description": "Chopper vérifie les angles que ses lames dorsales ne protègent pas.",
        "choices": [
          {
            "id": "respect",
            "label": "Partager les signaux de danger avec l'équipe",
            "accepted": true,
            "response": "Chopper reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Partir seul sans surveiller le flanc",
            "accepted": false,
            "response": "Chopper refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "blade",
        "title": "Les lames du jeune sang",
        "description": "L'entraînement insiste sur les prises de garde et les sorties sûres.",
        "choices": [
          {
            "id": "respect",
            "label": "Maintenir un passage de repli pour les trois chasseurs",
            "accepted": true,
            "response": "Chopper reconnaît la décision et poursuit la préparation de son rite librement."
          },
          {
            "id": "force",
            "label": "Fermer la dernière issue au profit d'un trophée",
            "accepted": false,
            "response": "Chopper refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel des Trois Ombres",
        "description": "Chopper rejoint Scar et Celtic pour le rite historique.",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter son départ sans s'approprier ses armes",
            "accepted": true,
            "response": "Chopper confirme son départ pour l'événement de 2004. Le joueur conserve ses mots et son honneur, pas son équipement."
          },
          {
            "id": "force",
            "label": "Falsifier les archives pour le conserver vivant",
            "accepted": false,
            "response": "Chopper refuse qu'un contrat viole le code de chasse ou réécrive sa continuité."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "Film continuity + original fan-game farewell script"
  },
  ...ADDITIONAL_HERO_FAREWELLS_V20,
] as const;
export type HistoricalFarewellIdV1 = typeof HISTORICAL_FAREWELL_SCRIPTS_V1[number]["id"];
export interface HistoricalFarewellRecordV1 {
  id:HistoricalFarewellIdV1;
  yearAtFirstChoice:number;
  choiceIds:string[];
}
export const isHistoricalFarewellIdV1 = (id:unknown):id is HistoricalFarewellIdV1 =>
  HISTORICAL_FAREWELL_SCRIPTS_V1.some(script=>script.id===id);
export const historicalFarewellScriptV1=(id:unknown)=>
  HISTORICAL_FAREWELL_SCRIPTS_V1.find(script=>script.id===id);

export function historicalFarewellInspectionV1(raw:unknown):raw is HistoricalFarewellRecordV1 {
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return false;
  const r=raw as Record<string,unknown>,script=historicalFarewellScriptV1(r.id);
  if(!script||Reflect.ownKeys(r).length!==3||
     !["id","yearAtFirstChoice","choiceIds"].every(k=>Object.hasOwn(r,k))||
     !Number.isSafeInteger(r.yearAtFirstChoice)||
     Number(r.yearAtFirstChoice)<1986 || Number(r.yearAtFirstChoice)>=script.fateYear ||
     !Array.isArray(r.choiceIds)||r.choiceIds.length<1||r.choiceIds.length>script.steps.length)
    return false;
  return r.choiceIds.every((choice,i)=>typeof choice==="string"&&
    script.steps[i].choices.some(option=>option.id===choice&&option.accepted));
}

/** Only an actual recruited, present historic actor can farewell. This is
 * a time-window assessment; residence/room/health checks happen in the
 * existing companionResidence reducer before a choice is committed. */
export function historicalFarewellWindowV1(save:Pick<SaveGame,
  "createdAt"|"spaceRoutesV159">,id:HistoricalFarewellIdV1):{
  available:boolean;remainingArrivals:number|null;reason:string
} {
  const script=historicalFarewellScriptV1(id)!;
  const clock=galacticChronologyV1(save);
  if(clock.status!=="mainline"||clock.year===null)return {
    available:false,remainingArrivals:null,reason:"Il faut une année galactique établie sur la ligne principale."};
  if(clock.year>=script.fateYear)return {
    available:false,remainingArrivals:0,reason:"Le chasseur est déjà parti pour sa mission historique."};
  const threshold=GALACTIC_CHRONOLOGY_STAGES_V1.find(x=>x.year>=script.fateYear);
  const remaining=Math.max(0,(threshold?.minArrivalSequence??clock.completedVoyageSequence)-
    clock.completedVoyageSequence);
  if(remaining>3)return {
    available:false,remainingArrivals:remaining,
    reason:"Le rite d'adieux sera proposé dans les trois derniers voyages précédant son départ."};
  return {available:true,remainingArrivals:remaining,
    reason:"Le chasseur peut accomplir un entretien aux archives avant son départ."};
}
export function historicalFarewellChoiceStageV1(raw:HistoricalFarewellRecordV1|undefined):number {
  return raw?.choiceIds.length??0;
}
