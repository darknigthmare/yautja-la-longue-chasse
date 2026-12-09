/**
 * V20 explicit, SOURCE-MATCHED coverage additions. No source body or unique
 * weapon sprite has been generated here. Film villains require their
 * alternative Bad Blood pact; future/old world heroes remain source-only
 * until their actual era has a playable campaign branch.
 *
 * Story year != film/game release year: AVPR Wolf is in 2004, Feral in
 * 1719, Killer of Killers segments in 841/1609/1942, Badlands undated.
 *
 * Seven previously missing screen hunters + seven NEW unrelated original
 * memorial candidates, alongside a curated register of source heroes.
 */
export const ADDITIONAL_HISTORICAL_HEROES_V20 = [
  {
    "id": "avpr-wolf-pre2004",
    "name": "Wolf · avant l'appel de Gunnison",
    "sourceCharacter": "Wolf",
    "sourcePresetId": "wolf",
    "sourceRosterId": "Y-250",
    "sourceContinuity": "AVPR (film sorti en 2007, histoire en 2004)",
    "status": "historical-cleaner-pre-mission",
    "fateYear": 2004,
    "requiredRank": "elite",
    "minimumHonor": 4500,
    "requiredMissionIds": [
      "fungal-hivemind",
      "ice-cryostalker"
    ],
    "missionId": "volcano-bad-blood",
    "minimumScore": 84,
    "minimumScans": 4,
    "health": 156,
    "attack": {
      "damage": 15,
      "cooldown": 1.55
    },
    "discipline": "Confinement de ruche, nettoyeur d'Elite, autonomie",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "honorable",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "Le nettoyeur vétéran n'a pas encore reçu son signal de détresse.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Confinement de ruche, nettoyeur d'Elite, autonomie",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour Gunnison et le Predalien sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-crucified-pre2010",
    "name": "Classic / Crucified · avant la capture",
    "sourceCharacter": "Crucified Predator",
    "sourcePresetId": "classic-captive",
    "sourceRosterId": "Y-058",
    "sourceContinuity": "Predators (2010)",
    "status": "historical-traditional-pre-capture",
    "fateYear": 2010,
    "requiredRank": "blooded",
    "minimumHonor": 2800,
    "requiredMissionIds": [
      "jungle-vey",
      "ruins-ancient-guardian"
    ],
    "missionId": "ice-cryostalker",
    "minimumScore": 77,
    "minimumScans": 3,
    "health": 146,
    "attack": {
      "damage": 13,
      "cooldown": 1.67
    },
    "discipline": "Solidarité des chasseurs traditionnels et vigilance contre les Super Predators",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "honorable",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "Le Yautja traditionnel est libre avant de finir capturé sur la réserve.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Solidarité des chasseurs traditionnels et vigilance contre les Super Predators",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour La réserve de chasse 2010 sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-berserker-pre2010",
    "name": "Berserker / Mr. Black · pacte renégat",
    "sourceCharacter": "Berserker",
    "sourcePresetId": "berserker",
    "sourceRosterId": "Y-024",
    "sourceContinuity": "Predators (2010)",
    "status": "historical-antagonist-branch-only",
    "fateYear": 2010,
    "requiredRank": "elite",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "desert-sandmaw"
    ],
    "missionId": "jungle-vey",
    "minimumScore": 87,
    "minimumScans": 4,
    "health": 193,
    "attack": {
      "damage": 19,
      "cooldown": 1.91
    },
    "discipline": "Violence de clan Super Predator, coopération hostile et strictement non canonique",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "bad-blood",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "Un chef de traque brutal négocie une trêve exceptionnelle avec un autre Bad Blood.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Violence de clan Super Predator, coopération hostile et strictement non canonique",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour Réserve de chasse 2010 sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-falconer-pre2010",
    "name": "Falconer · pacte renégat",
    "sourceCharacter": "Falconer",
    "sourcePresetId": "falconer",
    "sourceRosterId": "Y-083",
    "sourceContinuity": "Predators (2010)",
    "status": "historical-antagonist-branch-only",
    "fateYear": 2010,
    "requiredRank": "blooded",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "ruins-ancient-guardian"
    ],
    "missionId": "jungle-vey",
    "minimumScore": 79,
    "minimumScans": 3,
    "health": 142,
    "attack": {
      "damage": 14,
      "cooldown": 1.47
    },
    "discipline": "Drone faucon, reconnaissance et embuscades du clan hostile",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "bad-blood",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "Le pilote du drone organomécanique accepte une trêve de chasse risquée.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Drone faucon, reconnaissance et embuscades du clan hostile",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour Traque de Hanzo sur la réserve 2010 sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-tracker-pre2010",
    "name": "Tracker · pacte renégat",
    "sourceCharacter": "Tracker",
    "sourcePresetId": "tracker",
    "sourceRosterId": "Y-222",
    "sourceContinuity": "Predators (2010)",
    "status": "historical-antagonist-branch-only",
    "fateYear": 2010,
    "requiredRank": "blooded",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "swamp-hydra"
    ],
    "missionId": "desert-sandmaw",
    "minimumScore": 80,
    "minimumScans": 3,
    "health": 156,
    "attack": {
      "damage": 15,
      "cooldown": 1.83
    },
    "discipline": "Maître de meute, Hell-Hounds et capture",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "bad-blood",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "Le maître de meute exige une chasse commune en territoire hostile.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Maître de meute, Hell-Hounds et capture",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour La réserve et les Hell-Hounds en 2010 sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-fugitive-pre2018",
    "name": "Fugitive · avant le signal 2018",
    "sourceCharacter": "Fugitive Predator",
    "sourcePresetId": "fugitive",
    "sourceRosterId": "Y-092",
    "sourceContinuity": "The Predator (2018)",
    "status": "historical-fugitive-pre-mission",
    "fateYear": 2018,
    "requiredRank": "elite",
    "minimumHonor": 3600,
    "requiredMissionIds": [
      "jungle-vey",
      "ice-cryostalker"
    ],
    "missionId": "ruins-ancient-guardian",
    "minimumScore": 84,
    "minimumScans": 4,
    "health": 154,
    "attack": {
      "damage": 16,
      "cooldown": 1.53
    },
    "discipline": "Fuite contrôlée, mission secrète et droits d'asile",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "non-bad-blood",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "Le Fugitive conserve une mission et une cargaison secrètes, sans être reconnu Bad Blood sur son seul nom.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Fuite contrôlée, mission secrète et droits d'asile",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour La fuite et l'Upgrade 2018 sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-upgrade-pre2018",
    "name": "Upgrade / Assassin · trêve renégate",
    "sourceCharacter": "Upgrade Predator",
    "sourcePresetId": "assassin",
    "sourceRosterId": "Y-237",
    "sourceContinuity": "The Predator (2018)",
    "status": "historical-antagonist-branch-only",
    "fateYear": 2018,
    "requiredRank": "elite",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "fungal-hivemind"
    ],
    "missionId": "desert-sandmaw",
    "minimumScore": 89,
    "minimumScans": 4,
    "health": 208,
    "attack": {
      "damage": 21,
      "cooldown": 1.96
    },
    "discipline": "Mutation hostile : antagoniste autorisé exclusivement en récit Bad Blood alternatif",
    "priority": "temporal-contract-not-permanent",
    "factionGate": "bad-blood",
    "recruitmentSteps": [
      {
        "id": "proof",
        "title": "La première preuve de chasse",
        "description": "L'Upgrade n'est pas un compagnon honorable : trêve fictionnelle réservée à la voie renégate.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son droit à la chasse et ses obligations",
            "accepted": true,
            "response": "Ce pacte est temporaire et n'est pas un achat."
          },
          {
            "id": "rupture",
            "label": "Confisquer son rang ou ses trophées",
            "accepted": false,
            "response": "Le chasseur refuse un contrat d'esclavage."
          }
        ]
      },
      {
        "id": "challenge",
        "title": "Épreuve de compétence et de faction",
        "description": "Mutation hostile : antagoniste autorisé exclusivement en récit Bad Blood alternatif",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Éprouver les techniques sans confisquer l'équipement",
            "accepted": true,
            "response": "Le chasseur reconnaît l'effort du partenaire."
          },
          {
            "id": "rupture",
            "label": "Saisir l'armure et imposer sa soumission",
            "accepted": false,
            "response": "Le pacte n'autorise aucun vol de pièces."
          }
        ]
      },
      {
        "id": "departure",
        "title": "Prévenir le prochain appel historique",
        "description": "Le personnage quittera l'équipe pour Chasse de l'Upgrade 2018 sans que le film soit réécrit.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Accepter la fin du contrat et garder les preuves",
            "accepted": true,
            "response": "Le pacte se termine à l'époque fixée."
          },
          {
            "id": "rupture",
            "label": "Modifier son futur au mépris de sa continuité",
            "accepted": false,
            "response": "Son destin n'appartient pas au joueur."
          }
        ]
      }
    ]
  }
] as const;
export const ADDITIONAL_MEMORIAL_HEIRS_V20 = [
  {
    "id": "avpr-wolf-memory",
    "name": "Vor'Kel · Gardien des Dernières Braises",
    "sourceCharacter": "Wolf",
    "sourcePresetId": "wolf",
    "sourceRosterId": "Y-250",
    "sourceContinuity": "AVPR (2004 story)",
    "rarity": "élite",
    "targetLevel": 31,
    "requiredRank": "elite",
    "minimumHonor": 4600,
    "requiredMissionIds": [
      "fungal-hivemind",
      "volcano-bad-blood"
    ],
    "missionId": "ice-cryostalker",
    "minimumScore": 84,
    "minimumScans": 4,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 143,
    "attack": {
      "damage": 15,
      "cooldown": 1.63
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
        "wristblades",
        "plasma-caster"
      ],
      "gearIds": [
        "motion-sensor",
        "snare"
      ]
    },
    "discipline": "Le devoir de confinement de la ruche",
    "description": "Un original du cercle des nettoyeurs recherche les traces de Wolf et veut empêcher un nouveau désastre de ruche. Aucun lien familial canonique ni masque historique offert.",
    "heirMotive": "Reconstituer l'échec du confinement en conservant la preuve et l'honneur.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Reconstituer l'échec du confinement en conservant la preuve et l'honneur.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-crucified-memory",
    "name": "Rha'Kel · Gardien du Prisonnier",
    "sourceCharacter": "Crucified Predator",
    "sourcePresetId": "classic-captive",
    "sourceRosterId": "Y-058",
    "sourceContinuity": "Predators (2010)",
    "rarity": "rare",
    "targetLevel": 22,
    "requiredRank": "blooded",
    "minimumHonor": 2500,
    "requiredMissionIds": [
      "jungle-vey",
      "ice-cryostalker"
    ],
    "missionId": "ruins-ancient-guardian",
    "minimumScore": 77,
    "minimumScans": 3,
    "allowedJustice": [
      "recognized",
      "conditional"
    ],
    "health": 138,
    "attack": {
      "damage": 13,
      "cooldown": 1.75
    },
    "appearance": {
      "bodyMorphId": "classic",
      "skinId": "ochre-mottle",
      "armorTintId": "bronze",
      "dreadStyleId": "classic",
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
        "snare"
      ]
    },
    "discipline": "Sauvetage, honneur traditionnel et haine des cages",
    "description": "Un chasseur original d'une tradition affrontant les réserves de proies. Il commémore le prisonnier de 2010 et ne prétend pas être le Classic ressuscité.",
    "heirMotive": "Libérer les captifs et reconnaître les trahisons de la réserve.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/predators",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Libérer les captifs et reconnaître les trahisons de la réserve.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-berserker-memory",
    "name": "Draz'Kor · Voix du Crâne Rouge",
    "sourceCharacter": "Berserker",
    "sourcePresetId": "berserker",
    "sourceRosterId": "Y-024",
    "sourceContinuity": "Predators (2010)",
    "rarity": "élite",
    "targetLevel": 34,
    "requiredRank": "elite",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "desert-sandmaw"
    ],
    "missionId": "swamp-hydra",
    "minimumScore": 87,
    "minimumScans": 4,
    "allowedJustice": [
      "bad-blood"
    ],
    "health": 182,
    "attack": {
      "damage": 17,
      "cooldown": 1.92
    },
    "appearance": {
      "bodyMorphId": "super",
      "skinId": "dark-mottle",
      "armorTintId": "obsidian",
      "dreadStyleId": "feral",
      "armorStyleId": "super",
      "laserColorId": "amber"
    },
    "loadout": {
      "armorId": "berserker",
      "weaponIds": [
        "wristblades",
        "plasma-caster"
      ],
      "gearIds": [
        "snare",
        "motion-sensor"
      ]
    },
    "discipline": "Clans rivaux, intimidation et vengeance Bad Blood",
    "description": "Un Yautja original du groupe des chasseurs rouges, ni fils prouvé ni copie génétique de Mr. Black. Alliance réservée à la voie renégate.",
    "heirMotive": "Reprendre la rivalité de la réserve en prouvant sa propre force de clan.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/predators",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Reprendre la rivalité de la réserve en prouvant sa propre force de clan.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-falconer-memory",
    "name": "Tael'Vesh · Veilleur des Ailes",
    "sourceCharacter": "Falconer",
    "sourcePresetId": "falconer",
    "sourceRosterId": "Y-083",
    "sourceContinuity": "Predators (2010)",
    "rarity": "rare",
    "targetLevel": 25,
    "requiredRank": "blooded",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "ruins-ancient-guardian"
    ],
    "missionId": "jungle-vey",
    "minimumScore": 79,
    "minimumScans": 3,
    "allowedJustice": [
      "bad-blood"
    ],
    "health": 140,
    "attack": {
      "damage": 14,
      "cooldown": 1.41
    },
    "appearance": {
      "bodyMorphId": "super",
      "skinId": "dark-mottle",
      "armorTintId": "gunmetal",
      "dreadStyleId": "feral",
      "armorStyleId": "super",
      "laserColorId": "cyan"
    },
    "loadout": {
      "armorId": "scout",
      "weaponIds": [
        "wristblades",
        "smart-disc"
      ],
      "gearIds": [
        "motion-sensor",
        "audio-decoy"
      ]
    },
    "discipline": "Guetteur des drones et du terrain",
    "description": "Chasseur original des traditions techniques de Falconer. Un nouveau drone doit être fabriqué et enregistré séparément, sans duplicata automatique.",
    "heirMotive": "Réparer un appareil perdu et reconstruire une véritable chasse de reconnaissance.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/predators",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Réparer un appareil perdu et reconstruire une véritable chasse de reconnaissance.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-tracker-memory",
    "name": "Ghor'Nath · Maître des Pistes",
    "sourceCharacter": "Tracker",
    "sourcePresetId": "tracker",
    "sourceRosterId": "Y-222",
    "sourceContinuity": "Predators (2010)",
    "rarity": "rare",
    "targetLevel": 27,
    "requiredRank": "blooded",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "swamp-hydra"
    ],
    "missionId": "desert-sandmaw",
    "minimumScore": 82,
    "minimumScans": 3,
    "allowedJustice": [
      "bad-blood"
    ],
    "health": 152,
    "attack": {
      "damage": 15,
      "cooldown": 1.81
    },
    "appearance": {
      "bodyMorphId": "super",
      "skinId": "dark-mottle",
      "armorTintId": "bronze",
      "dreadStyleId": "feral",
      "armorStyleId": "super",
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
        "snare"
      ]
    },
    "discipline": "Pistage de meute et contrôle de chasse",
    "description": "Maître de chiens original associé aux techniques du Tracker. Les hounds sont des êtres individuels qui nécessitent dressage, soin et place dans l'équipe.",
    "heirMotive": "Retrouver les animaux perdus de la réserve et décider de leur sort.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/predators",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Retrouver les animaux perdus de la réserve et décider de leur sort.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-fugitive-memory",
    "name": "Sei'Ran · L'Émissaire Fugitif",
    "sourceCharacter": "Fugitive Predator",
    "sourcePresetId": "fugitive",
    "sourceRosterId": "Y-092",
    "sourceContinuity": "The Predator (2018)",
    "rarity": "élite",
    "targetLevel": 32,
    "requiredRank": "elite",
    "minimumHonor": 3300,
    "requiredMissionIds": [
      "jungle-vey",
      "ice-cryostalker"
    ],
    "missionId": "ruins-ancient-guardian",
    "minimumScore": 85,
    "minimumScans": 4,
    "allowedJustice": [
      "recognized",
      "conditional",
      "accused",
      "exiled"
    ],
    "health": 146,
    "attack": {
      "damage": 15,
      "cooldown": 1.48
    },
    "appearance": {
      "bodyMorphId": "classic",
      "skinId": "ashen-mottle",
      "armorTintId": "gunmetal",
      "dreadStyleId": "veteran",
      "armorStyleId": "classic",
      "laserColorId": "cyan"
    },
    "loadout": {
      "armorId": "hunter",
      "weaponIds": [
        "wristblades",
        "plasma-caster"
      ],
      "gearIds": [
        "motion-sensor",
        "audio-decoy"
      ]
    },
    "discipline": "Mission de secours, exil sans condamnation",
    "description": "Un éclaireur original défend les archives du Fugitive. Exil et accusation restent différents d'une condamnation Bad Blood ; aucun équipement Predator Killer ne revient au joueur.",
    "heirMotive": "Clarifier l'ordre de mission et protéger un allié accusé à tort.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/the-predator",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Clarifier l'ordre de mission et protéger un allié accusé à tort.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  },
  {
    "id": "pred-upgrade-memory",
    "name": "Brax'Kar · Veilleur de l'Augmentation",
    "sourceCharacter": "Upgrade Predator",
    "sourcePresetId": "assassin",
    "sourceRosterId": "Y-237",
    "sourceContinuity": "The Predator (2018)",
    "rarity": "élite",
    "targetLevel": 37,
    "requiredRank": "elite",
    "minimumHonor": 0,
    "requiredMissionIds": [
      "volcano-bad-blood",
      "fungal-hivemind"
    ],
    "missionId": "desert-sandmaw",
    "minimumScore": 88,
    "minimumScans": 4,
    "allowedJustice": [
      "bad-blood"
    ],
    "health": 178,
    "attack": {
      "damage": 17,
      "cooldown": 1.85
    },
    "appearance": {
      "bodyMorphId": "super",
      "skinId": "ochre-mottle",
      "armorTintId": "obsidian",
      "dreadStyleId": "feral",
      "armorStyleId": "super",
      "laserColorId": "amber"
    },
    "loadout": {
      "armorId": "berserker",
      "weaponIds": [
        "wristblades",
        "plasma-caster"
      ],
      "gearIds": [
        "motion-sensor",
        "snare"
      ]
    },
    "discipline": "Technologie génétique redoutée et rivalité renégate",
    "description": "Gardien original d'un dossier d'augmentation Yautja, sans parenté garantie, sans mutation génétique gratuite et sans retour du Predator assassin.",
    "heirMotive": "Empêcher qu'une expérience de génétique devienne une arme de clan incontrôlée.",
    "sourceStatus": "original-memorial-not-historical-individual",
    "reference": "https://www.20thcenturystudios.com/movies/the-predator",
    "recruitmentSteps": [
      {
        "id": "trace",
        "title": "La mémoire du chasseur disparu",
        "description": "Empêcher qu'une expérience de génétique devienne une arme de clan incontrôlée.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Recouper les preuves sans inventer de survivant",
            "accepted": true,
            "response": "L'allié conserve son identité."
          },
          {
            "id": "rupture",
            "label": "Déclarer le défunt ressuscité et usurper son nom",
            "accepted": false,
            "response": "La filiation officielle n'est pas établie."
          }
        ]
      },
      {
        "id": "trial",
        "title": "L'épreuve personnelle",
        "description": "Une chasse de formation doit montrer sa maîtrise, pas copier les armes du défunt.",
        "personalRoom": "training-arena",
        "clanRoom": "entrainement",
        "choices": [
          {
            "id": "respect",
            "label": "Maîtriser son propre kit et préparer le repli",
            "accepted": true,
            "response": "Le chasseur reconnaît une préparation valide."
          },
          {
            "id": "rupture",
            "label": "S'approprier le biomask et le trophée du mort",
            "accepted": false,
            "response": "Il refuse le vol d'un héritage."
          }
        ]
      },
      {
        "id": "oath",
        "title": "Un serment original",
        "description": "Le nouveau Yautja doit consentir et conserver ses propres décisions.",
        "personalRoom": "clan-archives",
        "clanRoom": "archives",
        "choices": [
          {
            "id": "respect",
            "label": "Confirmer une alliance autonome après l'épreuve",
            "accepted": true,
            "response": "Le personnage original accepte son propre contrat."
          },
          {
            "id": "rupture",
            "label": "Imposer l'obéissance ou la copie de son prédécesseur",
            "accepted": false,
            "response": "Personne n'est recruté comme objet."
          }
        ]
      }
    ]
  }
] as const;
export const ADDITIONAL_HISTORICAL_FILM_FATES_V20 = [
  {
    "id": "avpr-wolf-pre2004",
    "sourceCharacter": "Wolf",
    "fateYear": 2004,
    "successorId": "avpr-wolf-memory",
    "film": "AVPR (film sorti en 2007, histoire en 2004)",
    "event": "Gunnison et le Predalien"
  },
  {
    "id": "pred-crucified-pre2010",
    "sourceCharacter": "Crucified Predator",
    "fateYear": 2010,
    "successorId": "pred-crucified-memory",
    "film": "Predators (2010)",
    "event": "La réserve de chasse 2010"
  },
  {
    "id": "pred-berserker-pre2010",
    "sourceCharacter": "Berserker",
    "fateYear": 2010,
    "successorId": "pred-berserker-memory",
    "film": "Predators (2010)",
    "event": "Réserve de chasse 2010"
  },
  {
    "id": "pred-falconer-pre2010",
    "sourceCharacter": "Falconer",
    "fateYear": 2010,
    "successorId": "pred-falconer-memory",
    "film": "Predators (2010)",
    "event": "Traque de Hanzo sur la réserve 2010"
  },
  {
    "id": "pred-tracker-pre2010",
    "sourceCharacter": "Tracker",
    "fateYear": 2010,
    "successorId": "pred-tracker-memory",
    "film": "Predators (2010)",
    "event": "La réserve et les Hell-Hounds en 2010"
  },
  {
    "id": "pred-fugitive-pre2018",
    "sourceCharacter": "Fugitive Predator",
    "fateYear": 2018,
    "successorId": "pred-fugitive-memory",
    "film": "The Predator (2018)",
    "event": "La fuite et l'Upgrade 2018"
  },
  {
    "id": "pred-upgrade-pre2018",
    "sourceCharacter": "Upgrade Predator",
    "fateYear": 2018,
    "successorId": "pred-upgrade-memory",
    "film": "The Predator (2018)",
    "event": "Chasse de l'Upgrade 2018"
  }
] as const;
export const ADDITIONAL_HERO_FAREWELLS_V20 = [
  {
    "id": "avpr-wolf-pre2004",
    "name": "Wolf",
    "fateYear": 2004,
    "title": "La Dernière Chasse de Wolf",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "Le nettoyeur vétéran n'a pas encore reçu son signal de détresse.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "double plasmacaster, fouet et liquide dissolvant encore à produire",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2004",
        "description": "Le rendez-vous historique approche : Gunnison et le Predalien",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  },
  {
    "id": "pred-crucified-pre2010",
    "name": "Crucified Predator",
    "fateYear": 2010,
    "title": "La Dernière Chasse de Crucified Predator",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "Le Yautja traditionnel est libre avant de finir capturé sur la réserve.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "masque classique et armure de prisonnier postérieurs à l'enlèvement",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2010",
        "description": "Le rendez-vous historique approche : La réserve de chasse 2010",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  },
  {
    "id": "pred-berserker-pre2010",
    "name": "Berserker",
    "fateYear": 2010,
    "title": "La Dernière Chasse de Berserker",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "Un chef de traque brutal négocie une trêve exceptionnelle avec un autre Bad Blood.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "canon et biomask de Berserker, sans copie automatique",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2010",
        "description": "Le rendez-vous historique approche : Réserve de chasse 2010",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  },
  {
    "id": "pred-falconer-pre2010",
    "name": "Falconer",
    "fateYear": 2010,
    "title": "La Dernière Chasse de Falconer",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "Le pilote du drone organomécanique accepte une trêve de chasse risquée.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "drone-fa(l)con à piloter séparément et non donné gratuitement",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2010",
        "description": "Le rendez-vous historique approche : Traque de Hanzo sur la réserve 2010",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  },
  {
    "id": "pred-tracker-pre2010",
    "name": "Tracker",
    "fateYear": 2010,
    "title": "La Dernière Chasse de Tracker",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "Le maître de meute exige une chasse commune en territoire hostile.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "Hell-Hounds ne sont pas des bonus de recrutement",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2010",
        "description": "Le rendez-vous historique approche : La réserve et les Hell-Hounds en 2010",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  },
  {
    "id": "pred-fugitive-pre2018",
    "name": "Fugitive Predator",
    "fateYear": 2018,
    "title": "La Dernière Chasse de Fugitive Predator",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "Le Fugitive conserve une mission et une cargaison secrètes, sans être reconnu Bad Blood sur son seul nom.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "cargaison et technologie Predator Killer non transférables",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2018",
        "description": "Le rendez-vous historique approche : La fuite et l'Upgrade 2018",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  },
  {
    "id": "pred-upgrade-pre2018",
    "name": "Upgrade Predator",
    "fateYear": 2018,
    "title": "La Dernière Chasse de Upgrade Predator",
    "steps": [
      {
        "id": "trace",
        "title": "Les traces du clan",
        "description": "L'Upgrade n'est pas un compagnon honorable : trêve fictionnelle réservée à la voie renégate.",
        "choices": [
          {
            "id": "respect",
            "label": "Consigner la preuve avant le départ",
            "accepted": true,
            "response": "Les archives gardent les paroles du chasseur."
          },
          {
            "id": "force",
            "label": "Inventer un dernier combat pour obtenir ses trophées",
            "accepted": false,
            "response": "L'histoire ne peut être modifiée par cette promesse."
          }
        ]
      },
      {
        "id": "gear",
        "title": "Les armes du dernier rite",
        "description": "peau/armure hybride non répliquée ni héréditaire",
        "choices": [
          {
            "id": "respect",
            "label": "Laisser à cet individu ses armes et ses droits",
            "accepted": true,
            "response": "L'équipement reste associé au propriétaire historique."
          },
          {
            "id": "force",
            "label": "Saisir son matériel de film en récompense",
            "accepted": false,
            "response": "Le pacte ne transfère aucun masque ni arme."
          }
        ]
      },
      {
        "id": "farewell",
        "title": "L'appel de 2018",
        "description": "Le rendez-vous historique approche : Chasse de l'Upgrade 2018",
        "choices": [
          {
            "id": "respect",
            "label": "Reconnaître son départ et clore l'archive",
            "accepted": true,
            "response": "Le chasseur rejoint sa propre continuité. Les adieux sont enregistrés."
          },
          {
            "id": "force",
            "label": "Le retenir contre son clan et changer le film",
            "accepted": false,
            "response": "Son départ reste obligatoire."
          }
        ]
      }
    ],
    "noPhysicalReward": true,
    "status": "dialogue-in-existing-archives-not-new-cinematic",
    "source": "film continuity and original fan-game dialogue"
  }
] as const;
export const ADDITIONAL_HERO_LEGACY_DIALOGUES_V20 = [
  {
    "id": "avpr-wolf-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Wolf éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Wolf ; les récits de clan doivent être vérifiés.",
    "motive": "Reconstituer l'échec du confinement en conservant la preuve et l'honneur.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  },
  {
    "id": "pred-crucified-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Crucified Predator éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Crucified Predator ; les récits de clan doivent être vérifiés.",
    "motive": "Libérer les captifs et reconnaître les trahisons de la réserve.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  },
  {
    "id": "pred-berserker-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Berserker éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Berserker ; les récits de clan doivent être vérifiés.",
    "motive": "Reprendre la rivalité de la réserve en prouvant sa propre force de clan.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  },
  {
    "id": "pred-falconer-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Falconer éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Falconer ; les récits de clan doivent être vérifiés.",
    "motive": "Réparer un appareil perdu et reconstruire une véritable chasse de reconnaissance.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  },
  {
    "id": "pred-tracker-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Tracker éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Tracker ; les récits de clan doivent être vérifiés.",
    "motive": "Retrouver les animaux perdus de la réserve et décider de leur sort.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  },
  {
    "id": "pred-fugitive-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Fugitive Predator éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Fugitive Predator ; les récits de clan doivent être vérifiés.",
    "motive": "Clarifier l'ordre de mission et protéger un allié accusé à tort.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  },
  {
    "id": "pred-upgrade-memory",
    "introWitness": "Les trois adieux enregistrés avant la mission de Upgrade Predator éclairent la mémoire de son clan sans réécrire sa destinée.",
    "introNoWitness": "Le joueur n'a pas recueilli les derniers mots de Upgrade Predator ; les récits de clan doivent être vérifiés.",
    "motive": "Empêcher qu'une expérience de génétique devienne une arme de clan incontrôlée.",
    "dialogue": "Je n'ai pas reçu ses armes ni son nom. Ma chasse sera la mienne."
  }
] as const;
export const ADDITIONAL_HERO_LOYALTY_CONTRACTS_V20 = [
  {
    "id": "avpr-wolf-pre2004",
    "title": "Dernières chasses de Wolf",
    "preface": "Le nettoyeur vétéran n'a pas encore reçu son signal de détresse. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVPR-WOLF-PRE2004-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "La trace originale",
        "requiredScore": 65,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-PRE2004-2",
        "chapter": 2,
        "missionId": "desert-sandmaw",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 69,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-PRE2004-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "La menace qui revient",
        "requiredScore": 73,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-PRE2004-4",
        "chapter": 4,
        "missionId": "swamp-hydra",
        "title": "La chasse et le clan",
        "requiredScore": 77,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-PRE2004-5",
        "chapter": 5,
        "missionId": "volcano-bad-blood",
        "title": "La preuve sans masque",
        "requiredScore": 81,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-PRE2004-6",
        "chapter": 6,
        "missionId": "ice-cryostalker",
        "title": "Choix du dernier serment",
        "requiredScore": 85,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-crucified-pre2010",
    "title": "Dernières chasses de Crucified Predator",
    "preface": "Le Yautja traditionnel est libre avant de finir capturé sur la réserve. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-PRE2010-1",
        "chapter": 1,
        "missionId": "desert-sandmaw",
        "title": "La trace originale",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-PRE2010-2",
        "chapter": 2,
        "missionId": "ruins-ancient-guardian",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-PRE2010-3",
        "chapter": 3,
        "missionId": "swamp-hydra",
        "title": "La menace qui revient",
        "requiredScore": 74,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-PRE2010-4",
        "chapter": 4,
        "missionId": "volcano-bad-blood",
        "title": "La chasse et le clan",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-PRE2010-5",
        "chapter": 5,
        "missionId": "ice-cryostalker",
        "title": "La preuve sans masque",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-PRE2010-6",
        "chapter": 6,
        "missionId": "fungal-hivemind",
        "title": "Choix du dernier serment",
        "requiredScore": 86,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-berserker-pre2010",
    "title": "Dernières chasses de Berserker",
    "preface": "Un chef de traque brutal négocie une trêve exceptionnelle avec un autre Bad Blood. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-BERSERKER-PRE2010-1",
        "chapter": 1,
        "missionId": "ruins-ancient-guardian",
        "title": "La trace originale",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-PRE2010-2",
        "chapter": 2,
        "missionId": "swamp-hydra",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 71,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-PRE2010-3",
        "chapter": 3,
        "missionId": "volcano-bad-blood",
        "title": "La menace qui revient",
        "requiredScore": 75,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-PRE2010-4",
        "chapter": 4,
        "missionId": "ice-cryostalker",
        "title": "La chasse et le clan",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-PRE2010-5",
        "chapter": 5,
        "missionId": "fungal-hivemind",
        "title": "La preuve sans masque",
        "requiredScore": 83,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-PRE2010-6",
        "chapter": 6,
        "missionId": "ocean-leviathan",
        "title": "Choix du dernier serment",
        "requiredScore": 87,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-falconer-pre2010",
    "title": "Dernières chasses de Falconer",
    "preface": "Le pilote du drone organomécanique accepte une trêve de chasse risquée. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-FALCONER-PRE2010-1",
        "chapter": 1,
        "missionId": "swamp-hydra",
        "title": "La trace originale",
        "requiredScore": 68,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-PRE2010-2",
        "chapter": 2,
        "missionId": "volcano-bad-blood",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 72,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-PRE2010-3",
        "chapter": 3,
        "missionId": "ice-cryostalker",
        "title": "La menace qui revient",
        "requiredScore": 76,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-PRE2010-4",
        "chapter": 4,
        "missionId": "fungal-hivemind",
        "title": "La chasse et le clan",
        "requiredScore": 80,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-PRE2010-5",
        "chapter": 5,
        "missionId": "ocean-leviathan",
        "title": "La preuve sans masque",
        "requiredScore": 84,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-PRE2010-6",
        "chapter": 6,
        "missionId": "jungle-vey",
        "title": "Choix du dernier serment",
        "requiredScore": 88,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-tracker-pre2010",
    "title": "Dernières chasses de Tracker",
    "preface": "Le maître de meute exige une chasse commune en territoire hostile. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-TRACKER-PRE2010-1",
        "chapter": 1,
        "missionId": "volcano-bad-blood",
        "title": "La trace originale",
        "requiredScore": 65,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-PRE2010-2",
        "chapter": 2,
        "missionId": "ice-cryostalker",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 69,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-PRE2010-3",
        "chapter": 3,
        "missionId": "fungal-hivemind",
        "title": "La menace qui revient",
        "requiredScore": 73,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-PRE2010-4",
        "chapter": 4,
        "missionId": "ocean-leviathan",
        "title": "La chasse et le clan",
        "requiredScore": 77,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-PRE2010-5",
        "chapter": 5,
        "missionId": "jungle-vey",
        "title": "La preuve sans masque",
        "requiredScore": 81,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-PRE2010-6",
        "chapter": 6,
        "missionId": "desert-sandmaw",
        "title": "Choix du dernier serment",
        "requiredScore": 85,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-fugitive-pre2018",
    "title": "Dernières chasses de Fugitive Predator",
    "preface": "Le Fugitive conserve une mission et une cargaison secrètes, sans être reconnu Bad Blood sur son seul nom. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-PRE2018-1",
        "chapter": 1,
        "missionId": "ice-cryostalker",
        "title": "La trace originale",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-PRE2018-2",
        "chapter": 2,
        "missionId": "fungal-hivemind",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-PRE2018-3",
        "chapter": 3,
        "missionId": "ocean-leviathan",
        "title": "La menace qui revient",
        "requiredScore": 74,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-PRE2018-4",
        "chapter": 4,
        "missionId": "jungle-vey",
        "title": "La chasse et le clan",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-PRE2018-5",
        "chapter": 5,
        "missionId": "desert-sandmaw",
        "title": "La preuve sans masque",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-PRE2018-6",
        "chapter": 6,
        "missionId": "ruins-ancient-guardian",
        "title": "Choix du dernier serment",
        "requiredScore": 86,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-upgrade-pre2018",
    "title": "Dernières chasses de Upgrade Predator",
    "preface": "L'Upgrade n'est pas un compagnon honorable : trêve fictionnelle réservée à la voie renégate. Le contrat s'achève à son départ filmique, même si la loyauté est accomplie.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-UPGRADE-PRE2018-1",
        "chapter": 1,
        "missionId": "fungal-hivemind",
        "title": "La trace originale",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-PRE2018-2",
        "chapter": 2,
        "missionId": "ocean-leviathan",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 71,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-PRE2018-3",
        "chapter": 3,
        "missionId": "jungle-vey",
        "title": "La menace qui revient",
        "requiredScore": 75,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-PRE2018-4",
        "chapter": 4,
        "missionId": "desert-sandmaw",
        "title": "La chasse et le clan",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-PRE2018-5",
        "chapter": 5,
        "missionId": "ruins-ancient-guardian",
        "title": "La preuve sans masque",
        "requiredScore": 83,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-PRE2018-6",
        "chapter": 6,
        "missionId": "swamp-hydra",
        "title": "Choix du dernier serment",
        "requiredScore": 87,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "avpr-wolf-memory",
    "title": "Mémoire et chasse de Vor'Kel · Gardien des Dernières Braises",
    "preface": "Un original du cercle des nettoyeurs recherche les traces de Wolf et veut empêcher un nouveau désastre de ruche. Aucun lien familial canonique ni masque historique offert. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-AVPR-WOLF-MEMORY-1",
        "chapter": 1,
        "missionId": "swamp-hydra",
        "title": "La trace originale",
        "requiredScore": 68,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-MEMORY-2",
        "chapter": 2,
        "missionId": "volcano-bad-blood",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 72,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-MEMORY-3",
        "chapter": 3,
        "missionId": "ice-cryostalker",
        "title": "La menace qui revient",
        "requiredScore": 76,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-MEMORY-4",
        "chapter": 4,
        "missionId": "fungal-hivemind",
        "title": "La chasse et le clan",
        "requiredScore": 80,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-MEMORY-5",
        "chapter": 5,
        "missionId": "ocean-leviathan",
        "title": "La preuve sans masque",
        "requiredScore": 84,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-AVPR-WOLF-MEMORY-6",
        "chapter": 6,
        "missionId": "jungle-vey",
        "title": "Choix du dernier serment",
        "requiredScore": 88,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-crucified-memory",
    "title": "Mémoire et chasse de Rha'Kel · Gardien du Prisonnier",
    "preface": "Un chasseur original d'une tradition affrontant les réserves de proies. Il commémore le prisonnier de 2010 et ne prétend pas être le Classic ressuscité. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-MEMORY-1",
        "chapter": 1,
        "missionId": "volcano-bad-blood",
        "title": "La trace originale",
        "requiredScore": 65,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-MEMORY-2",
        "chapter": 2,
        "missionId": "ice-cryostalker",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 69,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-MEMORY-3",
        "chapter": 3,
        "missionId": "fungal-hivemind",
        "title": "La menace qui revient",
        "requiredScore": 73,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-MEMORY-4",
        "chapter": 4,
        "missionId": "ocean-leviathan",
        "title": "La chasse et le clan",
        "requiredScore": 77,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-MEMORY-5",
        "chapter": 5,
        "missionId": "jungle-vey",
        "title": "La preuve sans masque",
        "requiredScore": 81,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-CRUCIFIED-MEMORY-6",
        "chapter": 6,
        "missionId": "desert-sandmaw",
        "title": "Choix du dernier serment",
        "requiredScore": 85,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-berserker-memory",
    "title": "Mémoire et chasse de Draz'Kor · Voix du Crâne Rouge",
    "preface": "Un Yautja original du groupe des chasseurs rouges, ni fils prouvé ni copie génétique de Mr. Black. Alliance réservée à la voie renégate. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-BERSERKER-MEMORY-1",
        "chapter": 1,
        "missionId": "ice-cryostalker",
        "title": "La trace originale",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-MEMORY-2",
        "chapter": 2,
        "missionId": "fungal-hivemind",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-MEMORY-3",
        "chapter": 3,
        "missionId": "ocean-leviathan",
        "title": "La menace qui revient",
        "requiredScore": 74,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-MEMORY-4",
        "chapter": 4,
        "missionId": "jungle-vey",
        "title": "La chasse et le clan",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-MEMORY-5",
        "chapter": 5,
        "missionId": "desert-sandmaw",
        "title": "La preuve sans masque",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-BERSERKER-MEMORY-6",
        "chapter": 6,
        "missionId": "ruins-ancient-guardian",
        "title": "Choix du dernier serment",
        "requiredScore": 86,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-falconer-memory",
    "title": "Mémoire et chasse de Tael'Vesh · Veilleur des Ailes",
    "preface": "Chasseur original des traditions techniques de Falconer. Un nouveau drone doit être fabriqué et enregistré séparément, sans duplicata automatique. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-FALCONER-MEMORY-1",
        "chapter": 1,
        "missionId": "fungal-hivemind",
        "title": "La trace originale",
        "requiredScore": 67,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-MEMORY-2",
        "chapter": 2,
        "missionId": "ocean-leviathan",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 71,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-MEMORY-3",
        "chapter": 3,
        "missionId": "jungle-vey",
        "title": "La menace qui revient",
        "requiredScore": 75,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-MEMORY-4",
        "chapter": 4,
        "missionId": "desert-sandmaw",
        "title": "La chasse et le clan",
        "requiredScore": 79,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-MEMORY-5",
        "chapter": 5,
        "missionId": "ruins-ancient-guardian",
        "title": "La preuve sans masque",
        "requiredScore": 83,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FALCONER-MEMORY-6",
        "chapter": 6,
        "missionId": "swamp-hydra",
        "title": "Choix du dernier serment",
        "requiredScore": 87,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-tracker-memory",
    "title": "Mémoire et chasse de Ghor'Nath · Maître des Pistes",
    "preface": "Maître de chiens original associé aux techniques du Tracker. Les hounds sont des êtres individuels qui nécessitent dressage, soin et place dans l'équipe. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-TRACKER-MEMORY-1",
        "chapter": 1,
        "missionId": "ocean-leviathan",
        "title": "La trace originale",
        "requiredScore": 68,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-MEMORY-2",
        "chapter": 2,
        "missionId": "jungle-vey",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 72,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-MEMORY-3",
        "chapter": 3,
        "missionId": "desert-sandmaw",
        "title": "La menace qui revient",
        "requiredScore": 76,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-MEMORY-4",
        "chapter": 4,
        "missionId": "ruins-ancient-guardian",
        "title": "La chasse et le clan",
        "requiredScore": 80,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-MEMORY-5",
        "chapter": 5,
        "missionId": "swamp-hydra",
        "title": "La preuve sans masque",
        "requiredScore": 84,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-TRACKER-MEMORY-6",
        "chapter": 6,
        "missionId": "volcano-bad-blood",
        "title": "Choix du dernier serment",
        "requiredScore": 88,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-fugitive-memory",
    "title": "Mémoire et chasse de Sei'Ran · L'Émissaire Fugitif",
    "preface": "Un éclaireur original défend les archives du Fugitive. Exil et accusation restent différents d'une condamnation Bad Blood ; aucun équipement Predator Killer ne revient au joueur. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-MEMORY-1",
        "chapter": 1,
        "missionId": "jungle-vey",
        "title": "La trace originale",
        "requiredScore": 65,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-MEMORY-2",
        "chapter": 2,
        "missionId": "desert-sandmaw",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 69,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-MEMORY-3",
        "chapter": 3,
        "missionId": "ruins-ancient-guardian",
        "title": "La menace qui revient",
        "requiredScore": 73,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-MEMORY-4",
        "chapter": 4,
        "missionId": "swamp-hydra",
        "title": "La chasse et le clan",
        "requiredScore": 77,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-MEMORY-5",
        "chapter": 5,
        "missionId": "volcano-bad-blood",
        "title": "La preuve sans masque",
        "requiredScore": 81,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-FUGITIVE-MEMORY-6",
        "chapter": 6,
        "missionId": "ice-cryostalker",
        "title": "Choix du dernier serment",
        "requiredScore": 85,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  },
  {
    "id": "pred-upgrade-memory",
    "title": "Mémoire et chasse de Brax'Kar · Veilleur de l'Augmentation",
    "preface": "Gardien original d'un dossier d'augmentation Yautja, sans parenté garantie, sans mutation génétique gratuite et sans retour du Predator assassin. Aucune compétence héritée ne se débloque gratuitement.",
    "chapters": [
      {
        "questId": "LOYPLAY-PRED-UPGRADE-MEMORY-1",
        "chapter": 1,
        "missionId": "desert-sandmaw",
        "title": "La trace originale",
        "requiredScore": 66,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Vérifier la piste et la disponibilité du vrai personnage",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-MEMORY-2",
        "chapter": 2,
        "missionId": "ruins-ancient-guardian",
        "title": "Un pacte ne se vend pas",
        "requiredScore": 70,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-MEMORY-3",
        "chapter": 3,
        "missionId": "swamp-hydra",
        "title": "La menace qui revient",
        "requiredScore": 74,
        "requiredScans": 2,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-MEMORY-4",
        "chapter": 4,
        "missionId": "volcano-bad-blood",
        "title": "La chasse et le clan",
        "requiredScore": 78,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Évacuer le partenaire avant de prendre un trophée",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-MEMORY-5",
        "chapter": 5,
        "missionId": "ice-cryostalker",
        "title": "La preuve sans masque",
        "requiredScore": 82,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Traquer en duo, préserver les preuves et les droits des autres",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "respect",
            "label": "Reconnaître la preuve et le choix personnel du chasseur",
            "ending": null,
            "accepted": true
          },
          {
            "id": "rupture",
            "label": "Falsifier les traces ou voler l'identité d'un mort",
            "ending": null,
            "accepted": false
          }
        ]
      },
      {
        "questId": "LOYPLAY-PRED-UPGRADE-MEMORY-6",
        "chapter": 6,
        "missionId": "fungal-hivemind",
        "title": "Choix du dernier serment",
        "requiredScore": 86,
        "requiredScans": 3,
        "requiredPresence": "selected-triad-member",
        "objective": "Conclure son propre pacte de chasse sans importer de biens du prédécesseur",
        "fieldChallenge": "Nouvelle sortie de campagne avec acteur physiquement déployé, extraction vivante, score/scans requis et débrief réel aux archives.",
        "choiceOptions": [
          {
            "id": "pledged",
            "label": "Signer un serment de coopération libre",
            "ending": "pledged",
            "accepted": true
          },
          {
            "id": "independent",
            "label": "Se séparer dans le respect de son clan",
            "ending": "independent",
            "accepted": true
          }
        ]
      }
    ]
  }
] as const;
export const ALL_HEROES_SOURCE_COVERAGE_V20 = [
  {
    "presetId": "jungle-hunter",
    "character": "Jungle Hunter",
    "source": "Predator (1987)",
    "storyYear": 1987,
    "fate": "dead",
    "plan": "already-playable",
    "successorId": "pred-jungle-memory",
    "medium": "film",
    "rosterId": "Y-118",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "city-hunter",
    "character": "City Hunter",
    "source": "Predator 2 (1990 film, 1997 story)",
    "storyYear": 1997,
    "fate": "dead",
    "plan": "already-playable",
    "successorId": "pred2-city-memory",
    "medium": "film",
    "rosterId": "Y-049",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "scar",
    "character": "Scar",
    "source": "Alien vs. Predator (2004)",
    "storyYear": 2004,
    "fate": "dead",
    "plan": "already-playable",
    "successorId": "avp-scar-memory",
    "medium": "film",
    "rosterId": "Y-175",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "celtic",
    "character": "Celtic",
    "source": "Alien vs. Predator (2004)",
    "storyYear": 2004,
    "fate": "dead",
    "plan": "already-playable",
    "successorId": "avp-celtic-memory",
    "medium": "film",
    "rosterId": "Y-044",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "chopper",
    "character": "Chopper",
    "source": "Alien vs. Predator (2004)",
    "storyYear": 2004,
    "fate": "dead",
    "plan": "already-playable",
    "successorId": "avp-chopper-memory",
    "medium": "film",
    "rosterId": "Y-045",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "wolf",
    "character": "Wolf",
    "source": "AVPR (film sorti en 2007, histoire en 2004)",
    "storyYear": 2004,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "avpr-wolf-memory",
    "medium": "film",
    "rosterId": "Y-250",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "classic-captive",
    "character": "Crucified Predator",
    "source": "Predators (2010)",
    "storyYear": 2010,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "pred-crucified-memory",
    "medium": "film",
    "rosterId": "Y-058",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "berserker",
    "character": "Berserker",
    "source": "Predators (2010)",
    "storyYear": 2010,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "pred-berserker-memory",
    "medium": "film",
    "rosterId": "Y-024",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "falconer",
    "character": "Falconer",
    "source": "Predators (2010)",
    "storyYear": 2010,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "pred-falconer-memory",
    "medium": "film",
    "rosterId": "Y-083",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "tracker",
    "character": "Tracker",
    "source": "Predators (2010)",
    "storyYear": 2010,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "pred-tracker-memory",
    "medium": "film",
    "rosterId": "Y-222",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "fugitive",
    "character": "Fugitive Predator",
    "source": "The Predator (2018)",
    "storyYear": 2018,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "pred-fugitive-memory",
    "medium": "film",
    "rosterId": "Y-092",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "assassin",
    "character": "Upgrade Predator",
    "source": "The Predator (2018)",
    "storyYear": 2018,
    "fate": "dead",
    "plan": "hero-playable-in-v20",
    "successorId": "pred-upgrade-memory",
    "medium": "film",
    "rosterId": "Y-237",
    "sourceYearVerified": true,
    "notes": "Playable only after authentic consent, rank, time, alignment and real berth; never free."
  },
  {
    "presetId": "greyback",
    "character": "Greyback / Golden Angel",
    "source": "Predator 2",
    "storyYear": 1997,
    "fate": "alive",
    "plan": "independent-elder",
    "successorId": null,
    "medium": "film-and-comics",
    "rosterId": "Y-103",
    "sourceYearVerified": true,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "avp-elder",
    "character": "AVP Elder (not Greyback)",
    "source": "Alien vs. Predator",
    "storyYear": 2004,
    "fate": "alive",
    "plan": "clan-elder-nonrecruit",
    "successorId": null,
    "medium": "film",
    "rosterId": "Y-258",
    "sourceYearVerified": true,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "feral-hunter",
    "character": "Feral Predator",
    "source": "Prey (1719 in-story)",
    "storyYear": 1719,
    "fate": "dead",
    "plan": "warp-only-historical",
    "successorId": "prey-feral-heir-design-only",
    "medium": "film",
    "rosterId": "Y-085",
    "sourceYearVerified": true,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "kok-jotun",
    "character": "Viking Segment Hunter",
    "source": "Predator: Killer of Killers",
    "storyYear": 841,
    "fate": "dead",
    "plan": "warp-only-historical",
    "successorId": "kok-jotun-heir-design-only",
    "medium": "animated-film",
    "rosterId": null,
    "sourceYearVerified": true,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "kok-oni",
    "character": "Feudal Japan Hunter",
    "source": "Predator: Killer of Killers",
    "storyYear": 1609,
    "fate": "dead",
    "plan": "warp-only-historical",
    "successorId": "kok-oni-heir-design-only",
    "medium": "animated-film",
    "rosterId": null,
    "sourceYearVerified": true,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "kok-pilot",
    "character": "WWII Pilot Hunter",
    "source": "Predator: Killer of Killers",
    "storyYear": 1942,
    "fate": "dead",
    "plan": "warp-only-historical",
    "successorId": "kok-pilot-heir-design-only",
    "medium": "animated-film",
    "rosterId": null,
    "sourceYearVerified": true,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "kok-warlord",
    "character": "Warlord of the Arena",
    "source": "Predator: Killer of Killers",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "independent-antagonist",
    "successorId": null,
    "medium": "animated-film",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "kok-captive",
    "character": "Captive Yautja (NOT Crucified of 2010)",
    "source": "Predator: Killer of Killers",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "source-review",
    "successorId": null,
    "medium": "animated-film",
    "rosterId": "Y-259",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "dek",
    "character": "Dek",
    "source": "Predator: Badlands",
    "storyYear": null,
    "fate": "alive",
    "plan": "independent-clan-alliance",
    "successorId": null,
    "medium": "film",
    "rosterId": "Y-066",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "kwei",
    "character": "Kwei",
    "source": "Predator: Badlands",
    "storyYear": null,
    "fate": "dead",
    "plan": "future-memory-proposal",
    "successorId": "kwei-memory-design-only",
    "medium": "film",
    "rosterId": "Y-127",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "dek-father",
    "character": "Njohrr",
    "source": "Predator: Badlands",
    "storyYear": null,
    "fate": "dead",
    "plan": "future-antagonist",
    "successorId": "njohrr-retainer-design-only",
    "medium": "film",
    "rosterId": "Y-151",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "dek-mother",
    "character": "Mother of Dek",
    "source": "Predator: Badlands",
    "storyYear": null,
    "fate": "alive",
    "plan": "source-unseen",
    "successorId": null,
    "medium": "film",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "avp-dark-guest",
    "character": "Dark",
    "source": "Aliens vs. Predator (2010 videogame)",
    "storyYear": null,
    "fate": "alive",
    "plan": "existing-cross-continuity-guest",
    "successorId": null,
    "medium": "game",
    "rosterId": "Y-063",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "phg-exalted-guest",
    "character": "Exalted One",
    "source": "Predator: Hunting Grounds",
    "storyYear": null,
    "fate": "alive",
    "plan": "existing-cross-continuity-guest",
    "successorId": null,
    "medium": "game",
    "rosterId": "Y-080",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "scarface",
    "character": "Scarface",
    "source": "Predator: Concrete Jungle",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "expanded-guest-source-review",
    "successorId": null,
    "medium": "game",
    "rosterId": "Y-177",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "broken-tusk",
    "character": "Dachande / Broken Tusk",
    "source": "Aliens vs. Predator: Prey (comics/novel)",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "expanded-mentor-source-review",
    "successorId": null,
    "medium": "comic-novel",
    "rosterId": "Y-061",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "ahab",
    "character": "Ahab",
    "source": "Predator: Fire and Stone",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "expanded-independent-pact",
    "successorId": null,
    "medium": "comic",
    "rosterId": "Y-004",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "big-mama",
    "character": "Big Mama",
    "source": "AVP: Deadliest of the Species",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "expanded-independent-mentor",
    "successorId": null,
    "medium": "comic",
    "rosterId": "Y-027",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "alpha",
    "character": "Alpha Predator",
    "source": "Predator: Hunting Grounds / NECA",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "mythic-origin-source-review",
    "successorId": null,
    "medium": "game-figurine",
    "rosterId": "Y-008",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "samurai",
    "character": "Samurai Predator",
    "source": "Predator: Hunting Grounds",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "source-review-guest",
    "successorId": null,
    "medium": "game",
    "rosterId": "Y-174",
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "emissary-one",
    "character": "Emissary Predator 1",
    "source": "The Predator (deleted scenes)",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "deleted-scene-alternate",
    "successorId": null,
    "medium": "film-deleted",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "emissary-two",
    "character": "Emissary Predator 2",
    "source": "The Predator (deleted scenes)",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "deleted-scene-alternate",
    "successorId": null,
    "medium": "film-deleted",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "youngblood",
    "character": "Young Blood (generic)",
    "source": "Yautja archetype",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "not-a-distinct-individual",
    "successorId": null,
    "medium": "general",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "enforcer",
    "character": "Enforcer (role / comic)",
    "source": "Predator: Bad Blood",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "role-needs-official-mandate",
    "successorId": null,
    "medium": "comic",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  },
  {
    "presetId": "witch",
    "character": "Witch Predator",
    "source": "Predator: Hunting Grounds",
    "storyYear": null,
    "fate": "unconfirmed",
    "plan": "source-review-guest",
    "successorId": null,
    "medium": "game",
    "rosterId": null,
    "sourceYearVerified": false,
    "notes": "Catalogued source only, not a recruited physical companion."
  }
] as const;
export const HERO_COVERAGE_SUMMARY_V20 = Object.freeze({
  sourceCharacters:ALL_HEROES_SOURCE_COVERAGE_V20.length,
  existingOrNewFilmActors:5+ADDITIONAL_HISTORICAL_HEROES_V20.length,
  addedHistoricalActors:ADDITIONAL_HISTORICAL_HEROES_V20.length,
  addedIndependentHeirs:ADDITIONAL_MEMORIAL_HEIRS_V20.length,
  addedLoyaltyChapters:ADDITIONAL_HERO_LOYALTY_CONTRACTS_V20.reduce((s,a)=>s+a.chapters.length,0),
  artGenerated:0,
  art1to1Verified:0,
});
