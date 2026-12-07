import type { MissionId } from "../types";

/** V1: six real *campaign field encounters* per recruited original ally.
 * These are NOT six newly authored biome maps. The official loyalty quests
 * still need bespoke level design, dialogues, poses, scene assets and voice.
 * An accepted field run must include the actual ally in the triad.
 */
export const COMPANION_LOYALTY_CONTRACTS_V1 = [
  {
    "id": "cadet-sable",
    "title": "La Piste n'appartient à personne",
    "preface": "Saar-Kesh veut apprendre à interpréter une trace, pas à inventer une proie.",
    "chapters": [
      {
        "questId": "LOYPLAY-CADET-SABLE-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "La piste silencieuse",
        "requiredScore": 63,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître le terrain avant de tirer",
        "fieldChallenge": "Distinguer pistes anciennes et récentes, en duo.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Conserver le relevé et reconnaître les incertitudes",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Accuser le premier passant sans preuve",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-SABLE-2",
        "chapter": 2,
        "missionId": "desert-sandmaw",
        "title": "Le retour des faibles",
        "requiredScore": 65,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Ramener le partenaire avant le trophée",
        "fieldChallenge": "Protéger l'autre chasseur pendant la tempête.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préparer le repli et les réserves",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Abandonner la sortie arrière au profit de la prime",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-SABLE-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "La grotte sans repère",
        "requiredScore": 68,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Suivre la dernière preuve du biomask",
        "fieldChallenge": "Enregistrer les fragments de route après un combat.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Marquer la route sur le terrain",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer la preuve inutile et foncer",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-SABLE-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "Le rite contre la peur",
        "requiredScore": 70,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Tenir une piste dans la glace",
        "fieldChallenge": "Suivre une empreinte et gérer la peur du novice.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Rappeler, se couvrir et progresser ensemble",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Lancer un novice blessé sur le Cryostalker",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-SABLE-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "Une proie digne",
        "requiredScore": 72,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Respecter l'adversaire loyal",
        "fieldChallenge": "Survivre à une chasse complexe, vérifier le code.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître une victoire de la proie",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Exécuter des témoins non combattants",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-SABLE-6",
        "chapter": 6,
        "missionId": "fungal-hivemind",
        "title": "Le serment du pisteur",
        "requiredScore": 75,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Le dernier trajet de formation",
        "fieldChallenge": "Détruire la menace et extraire l'équipe avec preuves.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Reconnaître un compagnon libre et loyal",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Respecter son indépendance sans le forcer dans l'équipage",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "cadet-cendre",
    "title": "Tenir le Rempart",
    "preface": "Vrakh-Sen choisit le devoir de défense plutôt que le prestige d'une capture.",
    "chapters": [
      {
        "questId": "LOYPLAY-CADET-CENDRE-1",
        "chapter": 1,
        "missionId": "volcano-bad-blood",
        "title": "Le seuil contesté",
        "requiredScore": 65,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Identifier la menace réelle",
        "fieldChallenge": "Poursuivre les traces d'une embuscade sans accusations arbitraires.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Garder les traces intactes avant jugement",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Poursuivre un suspect sans source",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-CENDRE-2",
        "chapter": 2,
        "missionId": "ice-cryostalker",
        "title": "Le blessé sous la glace",
        "requiredScore": 68,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Couverture d'extraction",
        "fieldChallenge": "Encaisser le froid et tenir le passage.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Faire sortir le blessé sous protection",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Partir seul finir le trophée",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-CENDRE-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "La garde des ruines",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Défendre deux voies",
        "fieldChallenge": "Lire les passages et soutenir les autres chasseurs.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Répartir l'escouade selon le danger",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Verrouiller la porte sur les équipiers",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-CENDRE-4",
        "chapter": 4,
        "missionId": "desert-sandmaw",
        "title": "Une dette de cendre",
        "requiredScore": 72,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître une erreur",
        "fieldChallenge": "Traverser une chasse contre le temps et reconnaître une faute.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Rétablir la vérité devant le clan",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Accuser le jeune porteur",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-CENDRE-5",
        "chapter": 5,
        "missionId": "fungal-hivemind",
        "title": "L'ordre illégitime",
        "requiredScore": 74,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Refuser un ordre déshonorant",
        "fieldChallenge": "Traquer une proie dangereuse sans sacrifier les innocents.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préserver les preuves d'une rupture du code",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Exécuter sans jugement",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CADET-CENDRE-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le bouclier des vivants",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Dernier rite de garde",
        "fieldChallenge": "Survivre à un objectif majeur avec le cadet engagé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signifier un serment libre de protection",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Accepter une alliance honorable sans permanence",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "serpent-vanguard",
    "title": "Les Trois Lames du Serpent",
    "preface": "Sevrak doit rétablir sa propre réputation parmi ses chasseurs de ruche; Viper demeure un individu distinct.",
    "chapters": [
      {
        "questId": "LOYPLAY-SERPENT-VANGUARD-1",
        "chapter": 1,
        "missionId": "fungal-hivemind",
        "title": "La marque falsifiée",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Récupérer la piste de ruche",
        "fieldChallenge": "Rejouer une chasse lourde avec le champion réellement embarqué.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Comparer deux signatures de masque",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Prendre un trophée de Viper comme sien",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-SERPENT-VANGUARD-2",
        "chapter": 2,
        "missionId": "jungle-vey",
        "title": "Le territoire du clan",
        "requiredScore": 77,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer un escroc au clan",
        "fieldChallenge": "Reconnaître les marqueurs du Serpent et protéger un sentier.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Rendre la marque au poste légitime",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Capturer un novice comme appât",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-SERPENT-VANGUARD-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "Le masque du témoin",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Sauver la preuve",
        "fieldChallenge": "Affronter un gardien et préserver un relevé de mémoire.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Écouter le témoin et garder ses mots",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Effacer le souvenir pour aller vite",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-SERPENT-VANGUARD-4",
        "chapter": 4,
        "missionId": "volcano-bad-blood",
        "title": "Le duel et le refus",
        "requiredScore": 80,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Défier un rival, pas un innocent",
        "fieldChallenge": "Intercepter un réseau renégat dans un milieu hostile.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Refuser le duel illégal et proposer une capture",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Menacer les habitants non armés",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-SERPENT-VANGUARD-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "La meute ne se vend pas",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Protéger la liberté du champion",
        "fieldChallenge": "Chasse de groupe et choix d'un repli coûteux.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter la dette et le pacte",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Exiger la propriété du clan Serpent",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-SERPENT-VANGUARD-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le frère d'armes",
        "requiredScore": 85,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Dernière épreuve partagée",
        "fieldChallenge": "Combat final d'expédition avec deux chasseurs actifs.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Prononcer un serment de frère d'armes",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer en respectant le clan de Sevrak",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "cinder-warden",
    "title": "Les Cendres de Confinement",
    "preface": "Cendre-de-Fer honore un ancien rituel lié à Wolf, sans héritage biologique ou résurrection.",
    "chapters": [
      {
        "questId": "LOYPLAY-CINDER-WARDEN-1",
        "chapter": 1,
        "missionId": "volcano-bad-blood",
        "title": "Le signal corrompu",
        "requiredScore": 75,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître l'origine de l'alarme",
        "fieldChallenge": "Chasse sur Cinder-12 et trois relevés de signal.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préserver l'enregistrement original",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Effacer un morceau de preuve",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CINDER-WARDEN-2",
        "chapter": 2,
        "missionId": "fungal-hivemind",
        "title": "La barrière rompue",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Isoler une infestation",
        "fieldChallenge": "Contrôler la route d'extraction sous attaque.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Éloigner l'équipe de la contamination",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Accuser un innocent sous pression",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CINDER-WARDEN-3",
        "chapter": 3,
        "missionId": "ice-cryostalker",
        "title": "Ceux qui reviennent",
        "requiredScore": 80,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Rechercher un survivant",
        "fieldChallenge": "Récupération sous neige après un affrontement.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préparer les soins avant les trophées",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Abandonner le blessé dans la neige",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CINDER-WARDEN-4",
        "chapter": 4,
        "missionId": "ruins-ancient-guardian",
        "title": "Le masque du mort",
        "requiredScore": 81,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la mémoire",
        "fieldChallenge": "Décoder un fragment avant d'attaquer une nouvelle cible.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Accepter que le capteur n'ait pas tout vu",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Réécrire la mémoire de Wolf",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CINDER-WARDEN-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "Le choix du sas",
        "requiredScore": 83,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Sécuriser le repli",
        "fieldChallenge": "Traverser une zone toxique et tenir les issues.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Fermer le sas seulement après extraction",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Condamner un témoin sans jugement",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-CINDER-WARDEN-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Un autre nom dans le clan",
        "requiredScore": 86,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Le serment du vivant",
        "fieldChallenge": "Vaincre une menace sans invoquer le chasseur décédé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Jurer d'honorer les morts sans leur voler leur nom",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Partir avec les archives comme gardien libre",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
{
  "id": "lance-fendue",
  "title": "La Lance d'un Maître",
  "preface": "Lance-Fendue reprend contact avec un ancien disciple. Ni l'orgueil ni les duels n'autorisent à sacrifier un chasseur blessé.",
  "chapters": [
    {
      "questId": "LOYPLAY-LANCE-FENDUE-1",
      "chapter": 1,
      "missionId": "ruins-ancient-guardian",
      "title": "Le défi des ruines",
      "requiredScore": 63,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Relire un duel ancien",
      "fieldChallenge": "La présence du vétéran est obligatoire pour déchiffrer les marques.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Examiner les marques plutôt qu'accuser",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Détruire l'archive pour gagner du temps",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-LANCE-FENDUE-2",
      "chapter": 2,
      "missionId": "jungle-vey",
      "title": "L'apprenti perdu",
      "requiredScore": 66,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Rechercher un ancien élève",
      "fieldChallenge": "Sauver le novice sous attaque de chasseurs ennemis.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Préparer le repli du plus jeune",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Sacrifier l'apprenti au trophée",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-LANCE-FENDUE-3",
      "chapter": 3,
      "missionId": "desert-sandmaw",
      "title": "La bonne prise",
      "requiredScore": 69,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Corriger une technique de lance",
      "fieldChallenge": "Contrôler la distance et l'angle de frappe avec deux partenaires.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Reconnaître le mouvement dangereux",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Imposer une méthode fautive",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-LANCE-FENDUE-4",
      "chapter": 4,
      "missionId": "volcano-bad-blood",
      "title": "Un coup de trop",
      "requiredScore": 72,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Distinguer duel et vendetta",
      "fieldChallenge": "Affronter un chasseur renégat avec la garde du vétéran.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Refuser l'exécution sans preuve",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Poursuivre un suspect innocent",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-LANCE-FENDUE-5",
      "chapter": 5,
      "missionId": "ice-cryostalker",
      "title": "Le poids des anciens",
      "requiredScore": 75,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Évacuer malgré l'orgueil",
      "fieldChallenge": "Survivre à une tempête et préserver le dernier partenaire.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Accepter l'aide du plus jeune",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Abandonner la route d'extraction",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-LANCE-FENDUE-6",
      "chapter": 6,
      "missionId": "fungal-hivemind",
      "title": "La lance réparée",
      "requiredScore": 79,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Achever une dernière chasse à deux",
      "fieldChallenge": "Épreuve réelle de coopération contre la menace de ruche.",
      "choiceOptions": [
        {
          "id": "pledged",
          "label": "Se reconnaître comme frères d'armes",
          "ending": "pledged",
          "accepted": true
        },
        {
          "id": "independent",
          "label": "Devenir un mentor libre, sans affectation permanente",
          "ending": "independent",
          "accepted": true
        }
      ]
    }
  ]
},
{
  "id": "ash-scar",
  "title": "Ceux qui Reviennent",
  "preface": "Le vétéran Ash-Scar doit rendre compte d'un jeune qu'il a autrefois laissé en retrait lors d'un entraînement.",
  "chapters": [
    {
      "questId": "LOYPLAY-ASH-SCAR-1",
      "chapter": 1,
      "missionId": "desert-sandmaw",
      "title": "Le nom absent",
      "requiredScore": 62,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Retrouver les repères du novice",
      "fieldChallenge": "Localiser une piste trop vite déclarée perdue.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Réexaminer les signes à plusieurs",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Refuser l'extraction d'un apprenti",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-ASH-SCAR-2",
      "chapter": 2,
      "missionId": "jungle-vey",
      "title": "La sortie de la canopée",
      "requiredScore": 65,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Extraire une équipe sous couvert",
      "fieldChallenge": "Jouer le parcours avec deux combattants et une cible mobile.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Couvrir l'extraction des autres",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Monopoliser les trophées",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-ASH-SCAR-3",
      "chapter": 3,
      "missionId": "volcano-bad-blood",
      "title": "Le cercle de l'erreur",
      "requiredScore": 68,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Assumer un ordre ancien",
      "fieldChallenge": "Survivre aux pièges et documenter une mauvaise décision.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Reconnaître sa responsabilité",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Accuser sans preuve un jeune chasseur",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-ASH-SCAR-4",
      "chapter": 4,
      "missionId": "swamp-hydra",
      "title": "La voix dans les marais",
      "requiredScore": 72,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Réécouter un signal de secours",
      "fieldChallenge": "Protéger l'équipe pendant la traque de l'hydre.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Répondre au signal et organiser un repli",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Ignorer des cris de compagnons",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-ASH-SCAR-5",
      "chapter": 5,
      "missionId": "ruins-ancient-guardian",
      "title": "La leçon du gardien",
      "requiredScore": 76,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Maîtriser la garde",
      "fieldChallenge": "Affronter un gardien puissant et sortir le novice vivant.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Enseigner la parade et le retrait",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Exiger un duel à mort sans motif",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-ASH-SCAR-6",
      "chapter": 6,
      "missionId": "ocean-leviathan",
      "title": "Le droit de revenir",
      "requiredScore": 82,
      "requiredScans": 4,
      "requiredPresence": "selected-triad-member",
      "objective": "Épreuve du maître et de l'élève",
      "fieldChallenge": "Dernière chasse avec le vétéran présent et blessure possible.",
      "choiceOptions": [
        {
          "id": "pledged",
          "label": "Partager le serment de protection",
          "ending": "pledged",
          "accepted": true
        },
        {
          "id": "independent",
          "label": "Laisser le vétéran enseigner dans son clan",
          "ending": "independent",
          "accepted": true
        }
      ]
    }
  ]
},
{
  "id": "cold-trace",
  "title": "Un Masque, Deux Dernières Minutes",
  "preface": "Cold-Trace refuse de prononcer une condamnation avant d'avoir recoupé la mémoire incomplète d'un masque.",
  "chapters": [
    {
      "questId": "LOYPLAY-COLD-TRACE-1",
      "chapter": 1,
      "missionId": "jungle-vey",
      "title": "Le fragment muet",
      "requiredScore": 63,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Identifier la première piste",
      "fieldChallenge": "Comparer les balayages sans attribuer un meurtre à une silhouette.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Garder les traces incompatibles",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Écarter les données qui gênent",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-COLD-TRACE-2",
      "chapter": 2,
      "missionId": "ice-cryostalker",
      "title": "La trace sous glace",
      "requiredScore": 67,
      "requiredScans": 2,
      "requiredPresence": "selected-triad-member",
      "objective": "Retrouver un témoin dans les glaces",
      "fieldChallenge": "Affronter le Cryostalker avec la preuve à extraire.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Sauver le témoin et consigner son témoignage",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Déclarer la disparition sans chercher",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-COLD-TRACE-3",
      "chapter": 3,
      "missionId": "fungal-hivemind",
      "title": "Le relais de la ruche",
      "requiredScore": 70,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Lire les données corrompues",
      "fieldChallenge": "Obtenir un résultat de chasse et récupérer un deuxième enregistrement.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Comparer les minutes réelles",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Modifier le relevé pour la gloire",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-COLD-TRACE-4",
      "chapter": 4,
      "missionId": "volcano-bad-blood",
      "title": "La fausse accusation",
      "requiredScore": 74,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Traquer la source d'une erreur",
      "fieldChallenge": "Poursuivre une piste renégate avec deux sources contradictoires.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Distinguer accusé et Bad Blood condamné",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Condamner le premier masque repéré",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-COLD-TRACE-5",
      "chapter": 5,
      "missionId": "ruins-ancient-guardian",
      "title": "Le jugement des ruines",
      "requiredScore": 77,
      "requiredScans": 3,
      "requiredPresence": "selected-triad-member",
      "objective": "Présenter une preuve nouvelle",
      "fieldChallenge": "Échapper à l'arène et rapporter une archive intègre.",
      "choiceOptions": [
        {
          "id": "respect",
          "label": "Reconnaître ce que le masque ignore",
          "ending": null,
          "accepted": true
        },
        {
          "id": "rupture",
          "label": "Inventer des paroles du défunt",
          "ending": null,
          "accepted": false
        }
      ]
    },
    {
      "questId": "LOYPLAY-COLD-TRACE-6",
      "chapter": 6,
      "missionId": "ocean-leviathan",
      "title": "Le dernier témoin",
      "requiredScore": 82,
      "requiredScans": 4,
      "requiredPresence": "selected-triad-member",
      "objective": "Clore l'affaire par preuve",
      "fieldChallenge": "Grande chasse avec l'archiviste présent, puis retour à bord.",
      "choiceOptions": [
        {
          "id": "pledged",
          "label": "Partager l'archive pour protéger le clan",
          "ending": "pledged",
          "accepted": true
        },
        {
          "id": "independent",
          "label": "Retourner en veille indépendante avec les archives",
          "ending": "independent",
          "accepted": true
        }
      ]
    }
  ]
}
] as const;
export type LoyalPilotIdV1 = typeof COMPANION_LOYALTY_CONTRACTS_V1[number]["id"];
export const companionLoyaltyContractV1 = (id: unknown) =>
  COMPANION_LOYALTY_CONTRACTS_V1.find(contract=>contract.id===id);
export const isLoyalPilotV1 = (id: unknown): id is LoyalPilotIdV1 =>
  companionLoyaltyContractV1(id)!==undefined;
export const LOYALTY_CHAPTERS_COUNT_V1 = 6;
export const LOYALTY_MISSION_IDS_V1: readonly MissionId[] =
  [...new Set(COMPANION_LOYALTY_CONTRACTS_V1.flatMap(contract=>
    contract.chapters.map(chapter=>chapter.missionId)))];

export interface LoyaltyFieldReceiptV1 {
  questId: string; missionId: MissionId; encounterRun: number;
  score: number; scans: number; completedAt: string;
}
export interface LoyaltyArcV1 {
  id: LoyalPilotIdV1; chapterIndex: number;
  status: "active" | "awaiting-debrief" | "pledged" | "independent";
  receipts: LoyaltyFieldReceiptV1[];
  lastChoiceId: string | null;
}

export const loyaltyChapterForV1 = (entry: LoyaltyArcV1) =>
  companionLoyaltyContractV1(entry.id)?.chapters[entry.chapterIndex] ?? null;


/** A deliberately bounded earned-XP track *specific to field cooperation*,
 * not rank, rite, Elder status or an implicit damage modifier. Data comes
 * exclusively from one accepted immutable hunt receipt per story chapter.
 * This provides real persistent experience WITHOUT a second mutable XP
 * counter; repeated load or debrief can never mint additional points.
 */
export const LOYALTY_XP_CAP_V1 = 50;
export function loyaltyExperienceV1(entry: LoyaltyArcV1): number {
  return entry.receipts.reduce((total, receipt, index) => {
    const chapter = companionLoyaltyContractV1(entry.id)?.chapters[index];
    if (!chapter || chapter.questId !== receipt.questId ||
        chapter.missionId !== receipt.missionId ||
        receipt.score < chapter.requiredScore || receipt.scans < chapter.requiredScans) return total;
    // Game-design numbers (not canon): 80 base + direct hunt effort, capped
    // scans, and a modest escalation across the six unique chapters.
    const delta = 80 + Math.floor(receipt.score * 1.5) +
      Math.min(5, receipt.scans) * 12 + index * 30;
    return total + Math.max(0, delta);
  }, 0);
}
export function loyaltyXpForLevelV1(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > LOYALTY_XP_CAP_V1) return Number.POSITIVE_INFINITY;
  const n = level - 1;
  return Math.round(100 * n * n + 2.5 * n * n * n);
}
export function loyaltyCooperationLevelV1(entry: LoyaltyArcV1): number {
  const earned = loyaltyExperienceV1(entry);
  let level = 1;
  while (level < LOYALTY_XP_CAP_V1 && earned >= loyaltyXpForLevelV1(level + 1)) level++;
  return level;
}
