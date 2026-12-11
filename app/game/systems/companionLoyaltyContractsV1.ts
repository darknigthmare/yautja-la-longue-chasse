import { ADDITIONAL_HERO_LOYALTY_CONTRACTS_V20 } from './additionalCanonicalHeroesV20';
import { APPRENTICE_LOYALTY_CONTRACTS_V4 } from './apprenticeFieldLoyaltyV4';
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
  },
  {
    "id": "avp-scar-memory",
    "title": "Les Cendres du Sang",
    "preface": "Une mémoire de Scar (AVP 2004), transmise par un Yautja original : il respecte la mort historique et refuse de porter son nom.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-SCAR-MEMORY-1",
        "chapter": 1,
        "missionId": "ruins-ancient-guardian",
        "title": "La première marque",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Relire le rite sans inventer de survivants",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Archiver les marques avec prudence",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer Scar vivant sans preuve",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-MEMORY-2",
        "chapter": 2,
        "missionId": "fungal-hivemind",
        "title": "Le temple sans retour",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Protéger un camarade dans la ruche",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Couvrir l'extraction et conserver les preuves",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le compagnon au trophée",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-MEMORY-3",
        "chapter": 3,
        "missionId": "ice-cryostalker",
        "title": "Le sang du témoin",
        "requiredScore": 73,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Rapporter des traces du retour",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Confier la mémoire au mausolée",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Détruire les preuves du rite",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-MEMORY-4",
        "chapter": 4,
        "missionId": "jungle-vey",
        "title": "Un allié digne",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître le mérite d'une proie alliée",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître l'alliance sans trophée usurpé",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Capturer un allié comme bien vendu",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-MEMORY-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "Le corps du chasseur",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Empêcher une profanation de tombe",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préserver les dépouilles des jeunes morts",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Prendre le masque historique pour soi",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-MEMORY-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le nom des vivants",
        "requiredScore": 82,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure un serment original sans emprunter un nom",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Garder son propre nom dans une fraternité libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Choisir un chemin indépendant dans le respect du pacte",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avp-celtic-memory",
    "title": "Le Filet et l'Honneur",
    "preface": "La mémoire de Celtic encourage un jeune gardien original à ne pas confondre piège et victoire.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-CELTIC-MEMORY-1",
        "chapter": 1,
        "missionId": "swamp-hydra",
        "title": "Le filet rompu",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Suivre une proie capturée sans la considérer vaincue",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Prévoir la sortie du filet brisé",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Serrer le filet sur un innocent",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-MEMORY-2",
        "chapter": 2,
        "missionId": "ruins-ancient-guardian",
        "title": "Les crocs de Grid",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Comprendre la faille du duel ancien",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Recouper les blessures et les marques",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier la mort de Celtic",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-MEMORY-3",
        "chapter": 3,
        "missionId": "fungal-hivemind",
        "title": "La retenue de l'honneur",
        "requiredScore": 73,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Rester en vie lors d'une seconde chasse de ruche",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Couper la chasse au signal de repli",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer la proie morte trop tôt",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-MEMORY-4",
        "chapter": 4,
        "missionId": "desert-sandmaw",
        "title": "Une proie à protéger",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Ramener une équipe blessée",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Protéger le camarade au retour",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Laisser un blessé derrière",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-MEMORY-5",
        "chapter": 5,
        "missionId": "volcano-bad-blood",
        "title": "Un duel en plein feu",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Refuser une attaque de vengeance aveugle",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Attendre un combat loyal et documenté",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Frapper un suspect non reconnu",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-MEMORY-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Garder un autre nom",
        "requiredScore": 82,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure un pacte digne de la mémoire",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Honorer Celtic sans l'incarner",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Choisir un chemin indépendant dans le respect du pacte",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avp-chopper-memory",
    "title": "L'Ombre avant la Lame",
    "preface": "Un nouveau jeune Yautja de la communauté commémorant Chopper apprend les risques des angles morts.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-CHOPPER-MEMORY-1",
        "chapter": 1,
        "missionId": "fungal-hivemind",
        "title": "Le flanc découvert",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Observer les approches d'un Xénomorphe",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Garder la formation et les capteurs actifs",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Ignorer la présence des proies cachées",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-MEMORY-2",
        "chapter": 2,
        "missionId": "jungle-vey",
        "title": "Le signal des alliés",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer sans perdre le partenaire de vue",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Partager les angles de vision avec le duo",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Se séparer sans signal",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-MEMORY-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "Le piège de l'orgueil",
        "requiredScore": 73,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Garder les deux côtés du passage",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Se retirer plutôt que perdre un jeune",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Charger pour impressionner le clan",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-MEMORY-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "La lame et la glace",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Tenir le repli dans la neige",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Réparer le harnais et secourir les autres",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier un partenaire pour un trophée",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-MEMORY-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "Les deux issues",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Sécuriser les voies avant d'attaquer",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Conserver une voie de sortie",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Bloquer le passage pour un gain facile",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-MEMORY-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "La veillée de Chopper",
        "requiredScore": 82,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Inscrire sa propre épreuve",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Honorer le défunt sans emprunter sa vie",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Choisir un chemin indépendant dans le respect du pacte",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "phg-exalted-guest",
    "title": "Les Deux Lames de l'Exaltée",
    "preface": "Rencontre alternative de fan-game avec la jeune chasseuse PHG ; elle conserve son identité et la propriété de ses armes.",
    "chapters": [
      {
        "questId": "LOYPLAY-PHG-EXALTED-GUEST-1",
        "chapter": 1,
        "missionId": "ruins-ancient-guardian",
        "title": "Le crash du rite",
        "requiredScore": 73,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Survivre sans son équipement d'origine",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Identifier le bon chemin et secourir la chasseuse",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Récupérer ses armes comme butin",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PHG-EXALTED-GUEST-2",
        "chapter": 2,
        "missionId": "jungle-vey",
        "title": "Le temple des guerriers",
        "requiredScore": 76,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître la compétence du gardien",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Accepter un duel interrompable",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Forcer un combat à mort pour de l'or",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PHG-EXALTED-GUEST-3",
        "chapter": 3,
        "missionId": "desert-sandmaw",
        "title": "L'or n'est pas une marque",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Distinguer une épée gagnée d'une épée volée",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître le droit de l'Exaltée à ses deux épées",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer les épées propriété du joueur",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PHG-EXALTED-GUEST-4",
        "chapter": 4,
        "missionId": "volcano-bad-blood",
        "title": "La parade croisée",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Jouer le duel sous une règle commune",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Garder son partenaire hors de portée des lames",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Frapper un partenaire tombé",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PHG-EXALTED-GUEST-5",
        "chapter": 5,
        "missionId": "ice-cryostalker",
        "title": "Le repos des lames",
        "requiredScore": 85,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Protéger les camarades pendant l'épuisement",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Organiser le retour au lieu de voler du métal",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Rejeter tout retrait",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PHG-EXALTED-GUEST-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "L'alliance exaltée",
        "requiredScore": 88,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Choisir une alliance libre et non un enrôlement forcé",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un pacte d'égaux hors continuité officielle",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Choisir un chemin indépendant dans le respect du pacte",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avp-dark-guest",
    "title": "Les Signaux de BG-386",
    "preface": "Dark a déjà obtenu Elite dans le jeu AVP 2010 ; ce pacte de fan-game ne le rétrograde jamais en Young Blood.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-DARK-GUEST-1",
        "chapter": 1,
        "missionId": "ice-cryostalker",
        "title": "Le premier message",
        "requiredScore": 73,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Recouper le signal d'un groupe perdu",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Suivre le signal et garder une route de retour",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Ignorer un appel de détresse",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-DARK-GUEST-2",
        "chapter": 2,
        "missionId": "ruins-ancient-guardian",
        "title": "L'épreuve dépassée",
        "requiredScore": 76,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître un rang déjà gagné",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter le grade Elite historique",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Rétrograder Dark pour le vendre",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-DARK-GUEST-3",
        "chapter": 3,
        "missionId": "fungal-hivemind",
        "title": "Les tombes de la ruche",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Secourir les survivants sans faux trophée",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préparer l'extraction avant le combat",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Profaner les morts de la ruche",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-DARK-GUEST-4",
        "chapter": 4,
        "missionId": "volcano-bad-blood",
        "title": "Les survivants d'un secours",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Garder la formation sous une attaque grave",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Partager les scans avec l'escouade",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Abandonner les alliés à l'ennemi",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-DARK-GUEST-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "Les dangers d'une alerte",
        "requiredScore": 85,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Lier les preuves avant de punir un renégat",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Distinguer les véritables Bad Blood d'un suspect",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer tous les exilés Bad Blood",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-DARK-GUEST-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le choix d'Elite",
        "requiredScore": 88,
        "requiredScans": 4,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure une alliance d'égal à égal",
        "fieldChallenge": "Nouvelle sortie sur la carte de campagne existante. La personne doit réellement être présente et extraite vivante, puis débriefée aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Garder les grades et les droits distincts",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Choisir un chemin indépendant dans le respect du pacte",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avp-scar-pre2004",
    "title": "Avant la Marque de Sang",
    "preface": "Scar est encore vivant. Les objectifs de cette trame sont des histoires alternatives AVANT 2004, sans révélation magique du futur et sans possibilité de modifier son destin.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-SCAR-PRE2004-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "Le masque sans marque",
        "requiredScore": 64,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Apprendre à voir sans trophée volé",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-PRE2004-2",
        "chapter": 2,
        "missionId": "ruins-ancient-guardian",
        "title": "La première épreuve",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Observer avant de frapper",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-PRE2004-3",
        "chapter": 3,
        "missionId": "desert-sandmaw",
        "title": "La force du retrait",
        "requiredScore": 70,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Secourir une escouade sous la tempête",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-PRE2004-4",
        "chapter": 4,
        "missionId": "fungal-hivemind",
        "title": "La ruche prudente",
        "requiredScore": 73,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Protéger un partenaire pendant une chasse de ruche",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-PRE2004-5",
        "chapter": 5,
        "missionId": "ice-cryostalker",
        "title": "L'honneur du jeune sang",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Documenter un danger non connu",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-SCAR-PRE2004-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le départ libre",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Convenir du respect mutuel avant l'appel du rite",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer une alliance temporaire libre jusqu'au départ du rite",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Le laisser poursuivre son clan sans prolonger l'alliance",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avp-celtic-pre2004",
    "title": "Le Filet avant Bouvetøya",
    "preface": "Celtic est un Young Blood vivant. Son séjour d'alliance est temporaire, et le joueur n'obtient aucun droit sur son masque ou son destin.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-CELTIC-PRE2004-1",
        "chapter": 1,
        "missionId": "ruins-ancient-guardian",
        "title": "Le filet des anciens",
        "requiredScore": 64,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Observer une proie sans la déclarer soumise",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-PRE2004-2",
        "chapter": 2,
        "missionId": "swamp-hydra",
        "title": "La prise rompue",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Éviter de perdre la trace d'un adversaire libre",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-PRE2004-3",
        "chapter": 3,
        "missionId": "jungle-vey",
        "title": "La garde du géant",
        "requiredScore": 70,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître un angle faible dans la mêlée",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-PRE2004-4",
        "chapter": 4,
        "missionId": "desert-sandmaw",
        "title": "La marche du clan",
        "requiredScore": 73,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Ramener les jeunes chasseurs au vaisseau",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-PRE2004-5",
        "chapter": 5,
        "missionId": "volcano-bad-blood",
        "title": "L'accusation fautive",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Ne pas poursuivre un accusé sans jugement",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CELTIC-PRE2004-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le rite qui attend",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Accepter un départ rituel que le clan décide",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer une alliance temporaire libre jusqu'au départ du rite",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Le laisser poursuivre son clan sans prolonger l'alliance",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avp-chopper-pre2004",
    "title": "Les Lames avant le Silence",
    "preface": "Chopper est vivant avant l'événement du film. Ses missions invitent à améliorer l'esprit d'équipe sans lui donner les connaissances du futur.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVP-CHOPPER-PRE2004-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "Le poste de flanc",
        "requiredScore": 64,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Surveiller le côté laissé aux partenaires",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-PRE2004-2",
        "chapter": 2,
        "missionId": "fungal-hivemind",
        "title": "La marque de la ruche",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître la vraie source d'une menace",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-PRE2004-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "Deux ombres",
        "requiredScore": 70,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Séparer une distraction d'une attaque",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-PRE2004-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "La piste du froid",
        "requiredScore": 73,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Préparer le retour de chasse",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-PRE2004-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "Le passage étroit",
        "requiredScore": 76,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Secourir un allié bloqué dans un couloir",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Respecter sa décision et rapporter la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier le code du clan pour forcer le résultat",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVP-CHOPPER-PRE2004-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Une chasse à soi",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Respecter le futur départ des trois Young Blood",
        "fieldChallenge": "Chasse physique de campagne avec le Young Blood réellement embarqué et extrait vivant, puis débrief aux archives. Le voyage final de 2004 interrompt cet arc s'il n'est pas terminé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer une alliance temporaire libre jusqu'au départ du rite",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Le laisser poursuivre son clan sans prolonger l'alliance",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-jungle-pre1987",
    "title": "Le Fantôme avant la Jungle",
    "preface": "Alliance brève avec le Jungle Hunter encore vivant avant 1987. Aucune connaissance de sa fin n'est accordée au personnage, et sa chasse historique reste inévitable.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-JUNGLE-PRE1987-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "La forêt sans prise",
        "requiredScore": 62,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Surveiller une proie digne et ne pas tuer les innocents",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Analyser la cible avant la frappe",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Prétendre détenir la proie pour toujours",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-PRE1987-2",
        "chapter": 2,
        "missionId": "ruins-ancient-guardian",
        "title": "Voir sans paraître",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Utiliser les capteurs sans transformer une archive en proie",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Accepter un témoin qui n'est pas une cible",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Capturer un allié comme trophée",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-PRE1987-3",
        "chapter": 3,
        "missionId": "desert-sandmaw",
        "title": "La distance loyale",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Préparer une extraction de groupe",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préserver la voie de retour",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Abandonner la route de secours",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-PRE1987-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "Les traces dans le gel",
        "requiredScore": 74,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Préserver une piste dans la neige",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Abriter le partenaire plutôt que poursuivre",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Sacrifier un novice",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-PRE1987-5",
        "chapter": 5,
        "missionId": "fungal-hivemind",
        "title": "Garder la ruche à distance",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer sans sacrifier un autre chasseur",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Retourner au vaisseau avec les preuves",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Brûler le camp en guise de trophée",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-PRE1987-6",
        "chapter": 6,
        "missionId": "swamp-hydra",
        "title": "Le dernier repli avant 1987",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Respecter le départ du porteur historique",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un pacte temporaire, sans tenter de modifier 1987",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Conserver son chemin hors de l'escouade",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred2-city-pre1997",
    "title": "Avant le Sang des Rues",
    "preface": "City Hunter chasse encore avant 1997 ; ses visites dans l'escouade ne peuvent donner ses armes au joueur ou empêcher son départ.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED2-CITY-PRE1997-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "Le futur de la traque",
        "requiredScore": 62,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Distinguer la proie armée d'un innocent",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Couvrir les civils hors du terrain de chasse",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Traquer des civils désarmés",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-PRE1997-2",
        "chapter": 2,
        "missionId": "swamp-hydra",
        "title": "Le disque sans maître",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Récupérer un relevé sans saisir son smart disc",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Laisser son arme au porteur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Voler son arme unique",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-PRE1997-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "Un civisme de chasseur",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Appliquer le code Yautja à une cible inconnue",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Vérifier la menace réelle",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Accuser sans preuve",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-PRE1997-4",
        "chapter": 4,
        "missionId": "volcano-bad-blood",
        "title": "L'accusation urbaine",
        "requiredScore": 74,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer un criminel sans condamner un exilé",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Confirmer la culpabilité par des preuves",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Exécuter un témoin innocent",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-PRE1997-5",
        "chapter": 5,
        "missionId": "ice-cryostalker",
        "title": "Les toits gelés",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conserver la route du retour",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Préparer le trajet en équipe",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Ignorer le repli de l'équipe",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-PRE1997-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le dernier signal avant 1997",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Honorer son droit de rejoindre Los Angeles",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Accepter sa mission de 1997",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Conserver son chemin hors de l'escouade",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-jungle-memory",
    "title": "La Marque du Fantôme",
    "preface": "Vek'Thar enquête sur la disparition historique de Jungle Hunter, sans être ce personnage ni son fils canonique.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-JUNGLE-MEMORY-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "Le masque au mausolée",
        "requiredScore": 62,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Respecter le sceau mémoriel",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Conserver les archives sans attribuer de victoire fictive",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Cloner Jungle Hunter pour l'escouade",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-MEMORY-2",
        "chapter": 2,
        "missionId": "fungal-hivemind",
        "title": "La piste non comprise",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Lire le récit d'une ruche sans inventer des morts",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Corriger une erreur de la piste",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Voler un trophée du mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-MEMORY-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "Le témoin de la jungle",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Identifier un signal au lieu d'imposer une histoire",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Écouter le récit sans réécrire les faits",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Modifier le passé au menu du jeu",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-MEMORY-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "Les souvenirs des anciens",
        "requiredScore": 74,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Reconnaître la perte d'un ancien chasseur",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Rendre le masque au mausolée",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Vendre son masque comme marchandise",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-MEMORY-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "La vengeance mesurée",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Défendre son clan sans massacrer des innocents",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Protéger les vivants au lieu d'accuser des innocents",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer toutes les proies meurtrières",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-JUNGLE-MEMORY-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Le vrai nom du veilleur",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Choisir son propre nom et son serment",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Garder sa personnalité autonome dans l'alliance",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Conserver son chemin hors de l'escouade",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred2-city-memory",
    "title": "Les Toits de la Mémoire",
    "preface": "Rha'Vek conserve un récit distinct de City Hunter mort en 1997 et refuse d'usurper son disque ou son nom.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED2-CITY-MEMORY-1",
        "chapter": 1,
        "missionId": "volcano-bad-blood",
        "title": "Le vieux disque",
        "requiredScore": 62,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Protéger l'identité d'un équipement unique",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Étudier le mouvement sans garder le disque historique",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Voler le smart disc de City Hunter",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-MEMORY-2",
        "chapter": 2,
        "missionId": "jungle-vey",
        "title": "Les traces de Los Angeles",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Comparer une ancienne chasse sans inventer de témoins",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Consigner les marques véritables",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Inventer une mission canonique de vengeance",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-MEMORY-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "Cinq voies de repli",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Conserver plusieurs passages libres",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Partager les routes avec les autres chasseurs",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Fermer tous les passages sur un blessé",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-MEMORY-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "Un suspect et une cible",
        "requiredScore": 74,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Refuser d'exécuter un suspect sans preuve",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Vérifier le code judiciaire",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Déclarer un exilé Bad Blood sans source",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-MEMORY-5",
        "chapter": 5,
        "missionId": "fungal-hivemind",
        "title": "Le miroir de l'honneur",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Choisir une traque digne d'un nouveau clan",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Secourir la meute et ses victimes",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Capturer des alliés comme trophées",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED2-CITY-MEMORY-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Une nouvelle lame",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Obtenir son propre rite sans effacer 1997",
        "fieldChallenge": "Nouvelle chasse de campagne avec le vrai compagnon à bord, extraction vivante, compte rendu dans les archives et choix distincts. Aucun nouveau décor ni clip 1:1 n'est implicitement créé.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Garder son nom Rha'Vek et mériter son propre masque",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Conserver son chemin hors de l'escouade",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  ...ADDITIONAL_HERO_LOYALTY_CONTRACTS_V20,
  ...APPRENTICE_LOYALTY_CONTRACTS_V4,
] as const;
/** Count the authored identities; extending the roster must not invalidate an
 * otherwise valid owner or require a second loyalty register. */
export const COMPANION_LOYALTY_CAPACITY_V1 = COMPANION_LOYALTY_CONTRACTS_V1.length;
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
