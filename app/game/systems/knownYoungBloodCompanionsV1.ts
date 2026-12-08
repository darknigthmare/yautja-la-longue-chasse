import { ADDITIONAL_MEMORIAL_HEIRS_V20 } from './additionalCanonicalHeroesV20';
import type { HunterAppearance, Loadout, MissionId, RankId, SaveGame } from "../types";
import { rankIndexV166 } from "./honorProgressionV166";
import { galacticChronologyV1, historicalFilmFateForSourceV1, HISTORICAL_AVP_EVENT_YEAR_V1 } from './galacticChronologyV1';

/**
 * Known Young Blood figures & original memorial candidates.
 * Three AVP 2004 youths are DEAD and can never be instantiated as allies.
 * Their representatives are new, explicitly original NPCs with no asserted
 * kinship. Exalted and Dark are source characters invited only through a
 * hypothetical fan-game cross-continuity pact, NOT a canonical event.
 */

export const KNOWN_YOUNG_BLOOD_COMPANIONS_V1 = [
  {
    "id": "pred-jungle-memory",
    "name": "Vek'Thar · Héritier de la Piste Invisible",
    "sourceCharacter": "Jungle Hunter",
    "sourceRosterId": "Y-118",
    "sourcePresetId": "jungle-hunter",
    "sourceStatus": "original-memorial-not-historical-individual",
    "sourceContinuity": "Predator (1987)",
    "rarity": "rare",
    "targetLevel": 21,
    "requiredRank": "blooded",
    "minimumHonor": 1800,
    "requiredMissionIds": [
      "jungle-vey",
      "fungal-hivemind"
    ],
    "missionId": "jungle-vey",
    "minimumScore": 72,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 122,
    "attack": {
      "damage": 11,
      "cooldown": 1.65
    },
    "appearance": {
      "bodyMorphId": "classic",
      "skinId": "dark-mottle",
      "armorTintId": "bronze",
      "dreadStyleId": "ringed",
      "armorStyleId": "classic",
      "laserColorId": "amber"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "wristblades",
        "combistick"
      ],
      "gearIds": [
        "motion-sensor",
        "audio-decoy"
      ]
    },
    "reference": "https://www.20thcenturystudios.com/movies/predator",
    "discipline": "Camouflage de canopée et serment des disparus",
    "description": "Après le départ de Jungle Hunter vers 1987, un jeune Yautja ORIGINAL de sa tradition veut retrouver les traces de la chasse. Il n'est ni Jungle Hunter ni son fils canonique; sa quête reconnaît la mort sans ressusciter le chasseur.",
    "recruitmentSteps": [
      {
        "id": "veil-scan",
        "title": "Les dernières traces de canopée",
        "description": "Le relevé révèle une perte de contact, sans donner un récit complet.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "verify",
            "label": "Comparer les échos et consigner les doutes",
            "accepted": true,
            "response": "Vek'Thar conserve une chronologie honnête."
          },
          {
            "id": "retcon",
            "label": "Inscrire que Jungle Hunter est revenu",
            "accepted": false,
            "response": "Il refuse une fausse résurrection."
          }
        ]
      },
      {
        "id": "veil-training",
        "title": "L'art de l'approche",
        "description": "L'exercice reproduit la jungle sans l'assassinat de proies innocentes.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "discipline",
            "label": "Surveiller le repli et la dépense d'énergie",
            "accepted": true,
            "response": "Le jeune pisteur démontre sa patience."
          },
          {
            "id": "slaughter",
            "label": "Utiliser les civils comme cibles d'entraînement",
            "accepted": false,
            "response": "Il refuse l'épreuve."
          }
        ]
      },
      {
        "id": "veil-oath",
        "title": "Un masque qui n'est pas le sien",
        "description": "Vek'Thar veut mériter son propre biomask.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "new-mask",
            "label": "Reconnaître son identité autonome",
            "accepted": true,
            "response": "Il signe un pacte libre de chasse."
          },
          {
            "id": "theft",
            "label": "Lui remettre le masque du mort comme propriété du joueur",
            "accepted": false,
            "response": "Aucun vieux masque n'appartient au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred2-city-memory",
    "name": "Rha'Vek · Pisteur des Toits",
    "sourceCharacter": "City Hunter",
    "sourceRosterId": "Y-049",
    "sourcePresetId": "city-hunter",
    "sourceStatus": "original-memorial-not-historical-individual",
    "sourceContinuity": "Predator 2 (1997)",
    "rarity": "rare",
    "targetLevel": 21,
    "requiredRank": "blooded",
    "minimumHonor": 2300,
    "requiredMissionIds": [
      "swamp-hydra",
      "ruins-ancient-guardian"
    ],
    "missionId": "volcano-bad-blood",
    "minimumScore": 74,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 118,
    "attack": {
      "damage": 12,
      "cooldown": 1.7
    },
    "appearance": {
      "bodyMorphId": "classic",
      "skinId": "ochre-mottle",
      "armorTintId": "gunmetal",
      "dreadStyleId": "braided",
      "armorStyleId": "classic",
      "laserColorId": "cyan"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "combistick",
        "wristblades"
      ],
      "gearIds": [
        "motion-sensor",
        "snare"
      ]
    },
    "reference": "https://www.20thcenturystudios.com/movies/predator-2",
    "discipline": "Traque urbaine, observation des toits et serment",
    "description": "Après la mort historique de City Hunter en 1997, un chasseur ORIGINAL de sa tradition enquête sur la chasse urbaine. Il ne récupère ni son smart-disc unique ni le statut de son maître présumé : aucun lien familial canonique n'est affirmé.",
    "recruitmentSteps": [
      {
        "id": "roof-observation",
        "title": "Les ombres des immeubles",
        "description": "Les fragments d'une vieille poursuite ne suffisent pas à désigner un nouveau coupable.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "compare",
            "label": "Comparer l'angle de chaque masque et les témoignages",
            "accepted": true,
            "response": "Rha'Vek reconnaît une piste exploitable."
          },
          {
            "id": "random",
            "label": "Désigner n'importe quel humain comme cible",
            "accepted": false,
            "response": "Il refuse de transformer une vengeance en massacre."
          }
        ]
      },
      {
        "id": "disc-practice",
        "title": "Le retour du disque",
        "description": "Le chasseur doit apprendre la distance sans saisir l'arme d'un mort.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "safe",
            "label": "Apprendre la garde avec une arme propre",
            "accepted": true,
            "response": "Le jeune pisteur conserve sa dignité."
          },
          {
            "id": "steal",
            "label": "S'approprier le smart-disc historique",
            "accepted": false,
            "response": "Le contrat ne transfère aucun objet du film."
          }
        ]
      },
      {
        "id": "roof-pact",
        "title": "Un nouveau porteur",
        "description": "Il souhaite combattre sous son nom et non être le substitut du défunt.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "separate",
            "label": "Reconnaître sa liberté et son nouvel insigne",
            "accepted": true,
            "response": "Il accepte une alliance libre."
          },
          {
            "id": "rename",
            "label": "Le renommer City Hunter ressuscité",
            "accepted": false,
            "response": "Rha'Vek refuse de porter un nom volé."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-scar-memory",
    "name": "Kha'Rek · Veilleur de Scar",
    "role": "Acolyte original du rite de Bouvetøya",
    "sourceCharacter": "Scar",
    "sourceRosterId": "Y-175",
    "sourcePresetId": "scar",
    "sourceStatus": "original-memorial-not-historical-individual",
    "sourceContinuity": "AVP 2004",
    "rarity": "rare",
    "targetLevel": 21,
    "requiredRank": "blooded",
    "minimumHonor": 1750,
    "requiredMissionIds": [
      "ruins-ancient-guardian",
      "fungal-hivemind"
    ],
    "missionId": "ruins-ancient-guardian",
    "minimumScore": 72,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 111,
    "attack": {
      "damage": 9,
      "cooldown": 1.72
    },
    "appearance": {
      "bodyMorphId": "young",
      "skinId": "ochre-mottle",
      "armorTintId": "bronze",
      "dreadStyleId": "ringed",
      "armorStyleId": "avp",
      "laserColorId": "amber"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "combistick",
        "wristblades"
      ],
      "gearIds": [
        "motion-sensor",
        "snare"
      ]
    },
    "reference": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "discipline": "Entraide, preuve de sang et retrait de la pyramide",
    "description": "Un nouveau chasseur original de la tradition de Bouvetøya. Il n'est pas Scar ni un fils de Scar : il garde le récit de ses actes et souhaite laver l'échec du rite sans voler son masque.",
    "recruitmentSteps": [
      {
        "id": "scars-archive",
        "title": "Les dernières images",
        "description": "Les archives du rituel sont incomplètes; le témoin ne sait pas qui a quitté la pyramide.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "verify",
            "label": "Recouper deux relevés avant de désigner la proie",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "fabricate",
            "label": "Falsifier la mémoire pour s'approprier un trophée",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "scars-test",
        "title": "La protection du partenaire",
        "description": "Le duel d'entraînement place un compagnon blessé près du couloir.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "extract",
            "label": "Protéger puis évacuer le blessé",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "pursue",
            "label": "Abandonner la sortie pour gagner un duel",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "scars-oath",
        "title": "Le nom qu'on ne porte pas",
        "description": "Il veut honorer Scar sans se faire passer pour lui.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "own-name",
            "label": "Conserver son identité et mériter sa propre marque",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "revive",
            "label": "Se déclarer Scar revenu des morts",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-celtic-memory",
    "name": "Tor'Kaal · Gardien du Filet",
    "role": "Jeune gardien original de la mémoire de Celtic",
    "sourceCharacter": "Celtic",
    "sourceRosterId": "Y-044",
    "sourcePresetId": "celtic",
    "sourceStatus": "original-memorial-not-historical-individual",
    "sourceContinuity": "AVP 2004",
    "rarity": "rare",
    "targetLevel": 21,
    "requiredRank": "blooded",
    "minimumHonor": 2250,
    "requiredMissionIds": [
      "ruins-ancient-guardian",
      "volcano-bad-blood"
    ],
    "missionId": "swamp-hydra",
    "minimumScore": 75,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 130,
    "attack": {
      "damage": 11,
      "cooldown": 2.05
    },
    "appearance": {
      "bodyMorphId": "classic",
      "skinId": "ashen-mottle",
      "armorTintId": "gunmetal",
      "dreadStyleId": "braided",
      "armorStyleId": "avp",
      "laserColorId": "cyan"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "wristblades",
        "combistick"
      ],
      "gearIds": [
        "snare",
        "motion-sensor"
      ]
    },
    "reference": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "discipline": "Filet, duel loyal et contrôle de la fuite",
    "description": "Jeune Yautja original instruit par des récits de Celtic. Aucun lien biologique n'est établi. Il doit apprendre à ne pas confondre domination et victoire, ni se croire invulnérable dans la ruche.",
    "recruitmentSteps": [
      {
        "id": "celtic-evidence",
        "title": "Une prise sans preuve",
        "description": "Le vieux filet conserve une forme, pas le nom de la proie.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "scan",
            "label": "Vérifier la proie et la menace avant de serrer le filet",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "claim",
            "label": "Déclarer la proie soumise sans la suivre",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "celtic-duel",
        "title": "Le duel interrompu",
        "description": "Un adversaire libéré du filet ne doit pas être frappé lorsqu'il recule pour se défendre.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "parry",
            "label": "Écouter le signal et reprendre une garde loyale",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "finish",
            "label": "Traiter la mise à terre comme une exécution",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "celtic-oath",
        "title": "Défaire le piège",
        "description": "Le combattant reconnaît les limites du maître historique.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "patience",
            "label": "Jurer de reprendre chaque prise avec prudence",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "become-celtic",
            "label": "Usurper le masque et le nom de Celtic",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-chopper-memory",
    "name": "Cha'Ruun · Lame des Veilleurs",
    "role": "Jeune porteur original du souvenir de Chopper",
    "sourceCharacter": "Chopper",
    "sourceRosterId": "Y-045",
    "sourcePresetId": "chopper",
    "sourceStatus": "original-memorial-not-historical-individual",
    "sourceContinuity": "AVP 2004",
    "rarity": "rare",
    "targetLevel": 21,
    "requiredRank": "blooded",
    "minimumHonor": 1950,
    "requiredMissionIds": [
      "fungal-hivemind",
      "jungle-vey"
    ],
    "missionId": "fungal-hivemind",
    "minimumScore": 73,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 103,
    "attack": {
      "damage": 10,
      "cooldown": 1.78
    },
    "appearance": {
      "bodyMorphId": "young",
      "skinId": "dark-mottle",
      "armorTintId": "gunmetal",
      "dreadStyleId": "ringed",
      "armorStyleId": "avp",
      "laserColorId": "amber"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "wristblades",
        "combistick"
      ],
      "gearIds": [
        "motion-sensor",
        "audio-decoy"
      ]
    },
    "reference": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "discipline": "Lames courtes, angles morts et chasse avec couverture",
    "description": "Chasseur original qui appartient à une communauté commémorant les jeunes morts au rite. Il n'est ni Chopper ni son descendant attesté; sa loyauté se gagne en comprenant les angles morts d'une chasse.",
    "recruitmentSteps": [
      {
        "id": "chopper-trace",
        "title": "L'attaque invisible",
        "description": "Le rapport de Chopper montre une absence de surveillance.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "perimeter",
            "label": "Surveiller les flancs et partager les angles",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "charge",
            "label": "Rejouer la charge sans prévenir le partenaire",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "chopper-blades",
        "title": "Le poids des lames",
        "description": "Une simulation teste une attaque à plusieurs cibles.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "short-guard",
            "label": "Attendre la bonne portée et sécuriser le retrait",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "rash",
            "label": "Se jeter dans la ruche sans retrait",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "chopper-oath",
        "title": "Nommer le disparu",
        "description": "Le novice veut un nom qu'il a mérité.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "memory",
            "label": "Inscrire Chopper au mausolée et garder son propre nom",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "identity-theft",
            "label": "Enregistrer le nouveau venu sous l'identité du mort",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      }
    ]
  },
  {
    "id": "phg-exalted-guest",
    "name": "The Exalted One · Alliée de rite",
    "role": "Jeune chasseuse connue, alliance exceptionnelle de fan-game",
    "sourceCharacter": "Exalted Predator",
    "sourceRosterId": "Y-080",
    "sourcePresetId": null,
    "sourceStatus": "known-living-alternate-cross-continuity-guest",
    "sourceContinuity": "Predator: Hunting Grounds 2025",
    "minimumMainlineYear": 2025,
    "rarity": "élite",
    "targetLevel": 31,
    "requiredRank": "elite",
    "minimumHonor": 4500,
    "requiredMissionIds": [
      "jungle-vey",
      "ruins-ancient-guardian"
    ],
    "missionId": "ruins-ancient-guardian",
    "minimumScore": 86,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 142,
    "attack": {
      "damage": 14,
      "cooldown": 1.58
    },
    "appearance": {
      "bodyMorphId": "huntress",
      "skinId": "ochre-mottle",
      "armorTintId": "bronze",
      "dreadStyleId": "braided",
      "armorStyleId": "avp",
      "laserColorId": "amber"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "wristblades",
        "combistick"
      ],
      "gearIds": [
        "motion-sensor",
        "audio-decoy"
      ]
    },
    "reference": "https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265",
    "discipline": "Duelliste au rite de sang, lame double à intégrer dans l'arsenal",
    "description": "Le personnage PHG survit à son récit de DLC. Une rencontre de fan-game non canonique lui permet de pactiser à titre d'alliée, pas d'être vendue ou de perdre ses deux épées historiques. Les Dual Swords 1:1 restent à produire.",
    "recruitmentSteps": [
      {
        "id": "exalted-record",
        "title": "Temple de l'épreuve",
        "description": "La chasseuse compare les marques de guerriers de l'ancien temple.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "study",
            "label": "Respecter son épreuve et vérifier l'adversaire",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "forgery",
            "label": "S'approprier ses lames d'or",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "exalted-duel",
        "title": "Deux lames, une garde",
        "description": "Le duel de contrôle exige une feinte sans frapper un partenaire à terre.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "limit",
            "label": "Arrêter la frappe et protéger son compagnon",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "kill",
            "label": "Confondre entraînement et mise à mort",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "exalted-oath",
        "title": "L'alliée, pas l'objet",
        "description": "Elle demande son droit de refuser la prochaine chasse.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "consent",
            "label": "Accepter son autonomie et les droits du temple",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "ownership",
            "label": "Prétendre l'acheter comme une arme rare",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      }
    ]
  },
  {
    "id": "avp-dark-guest",
    "name": "Dark · Alliance de BG-386",
    "role": "Ancien Young Blood devenu Elite, invité d'une continuité de jeu",
    "sourceCharacter": "Dark",
    "sourceRosterId": "Y-063",
    "sourcePresetId": null,
    "sourceStatus": "known-living-alternate-cross-continuity-guest",
    "sourceContinuity": "Aliens vs. Predator (2010)",
    "minimumMainlineYear": 2010,
    "rarity": "légendaire",
    "targetLevel": 41,
    "requiredRank": "elite",
    "minimumHonor": 5700,
    "requiredMissionIds": [
      "ruins-ancient-guardian",
      "fungal-hivemind"
    ],
    "missionId": "ice-cryostalker",
    "minimumScore": 88,
    "minimumScans": 4,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 154,
    "attack": {
      "damage": 14,
      "cooldown": 1.42
    },
    "appearance": {
      "bodyMorphId": "classic",
      "skinId": "ashen-mottle",
      "armorTintId": "gunmetal",
      "dreadStyleId": "veteran",
      "armorStyleId": "avp",
      "laserColorId": "cyan"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "combistick",
        "wristblades"
      ],
      "gearIds": [
        "motion-sensor",
        "snare"
      ]
    },
    "reference": "https://en.wikipedia.org/wiki/Aliens_vs._Predator_(2010_video_game)",
    "discipline": "Survie de campagne, surveillance de ruche et tactique de triade",
    "description": "Dark est déjà Elite après son rite dans AVP 2010. Cette rencontre de fan-game non canonique se situe après sa campagne; le personnage ne redevient pas un novice et conserve son autonomie et ses équipements historiques.",
    "recruitmentSteps": [
      {
        "id": "dark-signal",
        "title": "La balise de BG-386",
        "description": "Le signal d'un groupe de Young Blood exige vérification.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "verify",
            "label": "Recouper la détresse avant de lancer la flotte",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "ignore",
            "label": "Ignorer les traces de chasseurs perdus",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "dark-extract",
        "title": "Le rite n'est pas une sentence",
        "description": "Un jeune blessé doit être retiré avant le retour vers la ruche.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "escort",
            "label": "Protéger les vivants et garder la piste",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "sacrifice",
            "label": "Sacrifier le novice pour un trophée supplémentaire",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      },
      {
        "id": "dark-agreement",
        "title": "D'Elite à allié",
        "description": "Dark ne reprend aucun grade inférieur et refuse une allégeance forcée.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "peer",
            "label": "Former un pacte d'égal à égal",
            "accepted": true,
            "response": "Le candidat reconnaît une action conforme à son code et conserve son autonomie."
          },
          {
            "id": "novice",
            "label": "Le faire redevenir Young Blood par contrat",
            "accepted": false,
            "response": "Le candidat refuse une décision contraire au code de chasse et à sa mémoire."
          }
        ]
      }
    ]
  },
  ...ADDITIONAL_MEMORIAL_HEIRS_V20,
] as const;
export type KnownYoungBloodIdV1 = typeof KNOWN_YOUNG_BLOOD_COMPANIONS_V1[number]["id"];
export const knownYoungBloodProfileV1 = (id:unknown) => KNOWN_YOUNG_BLOOD_COMPANIONS_V1.find(item=>item.id===id);
export const isKnownYoungBloodV1 = (id:unknown):id is KnownYoungBloodIdV1 => knownYoungBloodProfileV1(id)!==undefined;
export const KNOWN_YOUNG_BLOOD_DEFERRED_V1 = [
  { sourceId:"dek", status:"not-recruitable", reason:"Dek fonde son propre clan avec Thia et Bud ; alliance de clans et époque post-Badlands à développer, jamais apprenti subordonné." },
  { sourceId:"kwei", status:"deceased", reason:"Mort dans Badlands ; quête d'honneur possible, pas de double vivant." },
  { sourceId:"scar", status:"deceased", reason:"Young Blood décédé dans AVP 2004 ; seul un nouveau porteur de mémoire original peut rejoindre." },
  { sourceId:"celtic", status:"deceased", reason:"Young Blood décédé dans AVP 2004 ; mémoire uniquement." },
  { sourceId:"chopper", status:"deceased", reason:"Young Blood décédé dans AVP 2004 ; mémoire uniquement." },
  { sourceId:"temple-guard", status:"unit-designation", reason:"Temple Guard est un rôle, pas un héros personnel automatiquement recrutable." },
] as const;
type CandidateSaveV1=Pick<SaveGame,"createdAt"|"spaceRoutesV159"|"profile"|"justice"|"missionProgress"|"warpEpochsV165">;
export function knownYoungBloodGateV1(save:CandidateSaveV1,id:KnownYoungBloodIdV1):string|null {
  const profile=knownYoungBloodProfileV1(id)!;
  const year=galacticChronologyV1(save).year;
  // A licence release date is not automatically an in-universe event.
  // These are clearly authored cross-continuity fan-game thresholds:
  // AVP2010's Dark enters only after his game's campaign, PHG's Exalted
  // only once the modern-world PHG branch is proposed to be accessible.
  if(profile.sourceStatus.startsWith("known-living")){
    const minimum=("minimumMainlineYear" in profile) ? profile.minimumMainlineYear : 2025;
    if(year===null || year<minimum)
      return "Ce personnage connu appartient à une autre continuité : la fenêtre alternative du jeu s'ouvre à partir de "+minimum+" (repère proposé, pas année canonique de sa naissance).";
  }
  if(profile.sourceStatus.startsWith("original-memorial")){
    if(year===null) return "Aucune ligne galactique datée : le mémorial n'est pas disponible avant l'accès spatial.";
    const deathYear=historicalFilmFateForSourceV1(profile.sourceCharacter)?.fateYear ??
      HISTORICAL_AVP_EVENT_YEAR_V1;
    if(year<deathYear)
      return profile.sourceCharacter+" est encore vivant à cette époque. Son propre contrat existe jusqu'à son départ en "+deathYear+" ; le représentant mémoriel original apparaîtra ensuite.";
  }
  const earned=save.profile.acquiredRankIdV166??save.profile.rankId;
  if(rankIndexV166(earned)<rankIndexV166(profile.requiredRank as RankId))return "Rang "+profile.requiredRank+" reconnu requis pour la rencontre.";
  if(save.profile.honor<profile.minimumHonor)return "Honneur de chasse insuffisant (minimum "+profile.minimumHonor+").";
  if(!profile.allowedJustice.some(value=>value===save.justice.declaration))
    return profile.allowedJustice.some(status=>status==="bad-blood")
      ? "Cette mémoire est réservée à la voie Bad Blood, après des missions de clan renégat véritables."
      : "Ce chasseur refuse le statut judiciaire actuel : accusation, exil et Bad Blood sont des situations différentes.";
  if(save.warpEpochsV165?.activeWarpTripId)return "Termine et referme le voyage temporel avant de signer un accord hors de cette branche.";
  for(const missionId of profile.requiredMissionIds)if(save.missionProgress[missionId]?.status!=="completed")
    return "Chasse préalable non achevée : "+missionId+".";
  return null;
}
export function knownYoungBloodAppearanceV1(id:KnownYoungBloodIdV1):HunterAppearance {
 const r=knownYoungBloodProfileV1(id)!;
 return {presetId:"custom",bodyMorphId:r.appearance.bodyMorphId,headStyleId:"legacy-clan",
  skinId:r.appearance.skinId,biomaskId:"jungle",dreadStyleId:r.appearance.dreadStyleId,dreadTintId:"obsidian",
  armorStyleId:r.appearance.armorStyleId,armorTintId:r.appearance.armorTintId,
  trophyAdornmentId:"none",laserColorId:r.appearance.laserColorId};
}
export function knownYoungBloodLoadoutV1(id:KnownYoungBloodIdV1):Loadout {
 const r=knownYoungBloodProfileV1(id)!;
 return {armorId:r.loadout.armorId,weaponIds:[r.loadout.weaponIds[0],r.loadout.weaponIds[1]],
  gearIds:[r.loadout.gearIds[0],r.loadout.gearIds[1]]};
}
