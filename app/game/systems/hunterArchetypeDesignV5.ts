/** 22 ARCHETYPES de métier et combat, pas 22 races Yautja.
 * Ce registre n'est PAS une attribution runtime, une vente ou une promotion.
 * Les six morphologies du jeu doivent être QA individuellement.
 */
export const HUNTER_ARCHETYPE_DESIGNS_V5 = [
  {
    "id": "scout-pisteur",
    "label": "Pisteur de la longue chasse",
    "faction": "hunter",
    "minimumRank": "young-blood",
    "tier": 1,
    "recommendedLevel": 1,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "tracking",
      "perception",
      "stealth"
    ],
    "weaknesses": [
      "low-armor",
      "light-loadout"
    ],
    "sourceFiles": [
      "companionResidence",
      "homeworldNpcVariantsV84"
    ],
    "unlockProposal": {
      "method": "quest",
      "gate": "Connaissance d’un biome et preuves de trace réelle"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "canopy-ranger",
    "label": "Chasseur de canopée",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 2,
    "recommendedLevel": 11,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "vertical-traversal",
      "ambush",
      "cloaking"
    ],
    "weaknesses": [
      "restricted-heavy-armor"
    ],
    "sourceFiles": [
      "hunterLore",
      "homeworldRegionHuntV1"
    ],
    "unlockProposal": {
      "method": "quest",
      "gate": "Reconnaissance forêt et rite de chasse vertical"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "desert-strider",
    "label": "Traqueur des dunes",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 2,
    "recommendedLevel": 11,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "sand-tracking",
      "stamina",
      "range"
    ],
    "weaknesses": [
      "heat-exhaustion"
    ],
    "sourceFiles": [
      "homeworldRegionHuntV1",
      "mobility/catalogue"
    ],
    "unlockProposal": {
      "method": "quest",
      "gate": "Mission désert et présentation au clan local"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "cryo-hunter",
    "label": "Sentinelle des glaces",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 2,
    "recommendedLevel": 11,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "cold-resistance",
      "sensors",
      "ranged"
    ],
    "weaknesses": [
      "acid-vulnerability"
    ],
    "sourceFiles": [
      "homeworldRegionHuntV1"
    ],
    "unlockProposal": {
      "method": "reward",
      "gate": "Retour réel de Nivalis-K et inspection du masque"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "swamp-hunter",
    "label": "Traqueur des eaux toxiques",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 2,
    "recommendedLevel": 11,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "swim",
      "toxic-defense",
      "stealth"
    ],
    "weaknesses": [
      "dry-land-slowness"
    ],
    "sourceFiles": [
      "homeworldRegionHuntV1"
    ],
    "unlockProposal": {
      "method": "quest",
      "gate": "Épreuve marais, respirateur et protection validés"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "combistick-duelist",
    "label": "Duelliste de combistick",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 2,
    "recommendedLevel": 11,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "melee",
      "parry",
      "counterattack"
    ],
    "weaknesses": [
      "limited-range"
    ],
    "sourceFiles": [
      "hunterLore",
      "pit"
    ],
    "unlockProposal": {
      "method": "tournament",
      "gate": "Duel loyal et maîtrise de l’arme prouvée"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "netmaster",
    "label": "Maître des filets et captures",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "netgun",
      "restraint",
      "tracking"
    ],
    "weaknesses": [
      "slow-reload"
    ],
    "sourceFiles": [
      "enemyRosterV7",
      "hunterLore"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Contrat de capture vivante et montage de filet"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "plasma-artificer",
    "label": "Artificier au plasma",
    "faction": "hunter",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "plasma",
      "power-management",
      "cooling"
    ],
    "weaknesses": [
      "thermal-signature"
    ],
    "sourceFiles": [
      "hunterKitRegistry",
      "mobility/catalogue"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Formation armurerie et conditions de capacité"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "clan-warden",
    "label": "Gardien de sas et de trophées",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "shielding",
      "defense",
      "confinement"
    ],
    "weaknesses": [
      "limited-traversal"
    ],
    "sourceFiles": [
      "clanShipOperations",
      "companionResidence"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Contrat de seuil et vraie affectation"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "combat-medic",
    "label": "Soigneur de la chasse",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "medical",
      "extraction",
      "support"
    ],
    "weaknesses": [
      "low-dps"
    ],
    "sourceFiles": [
      "clanShipOperations",
      "mobility/catalogue"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Quête médicale et disponibilité de l’infirmerie"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "clan-armorer",
    "label": "Forgeron des canons et gauntlets",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "forge",
      "weapon-repair",
      "loadout"
    ],
    "weaknesses": [
      "low-stealth"
    ],
    "sourceFiles": [
      "clanShipOperations",
      "hunterLore"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Audit râtelier puis accord professionnel"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "hound-master",
    "label": "Maître-chenil des pistes",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "animal-training",
      "scent",
      "tracking"
    ],
    "weaknesses": [
      "restricted-heavy-weapons"
    ],
    "sourceFiles": [
      "houndKennelV147",
      "homeworldNpcVariantsV84"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Accord du gardien et chenil physique"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "beast-rider",
    "label": "Cavalier de guerre et montures",
    "faction": "hunter",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "mounted-combat",
      "bond",
      "traversal"
    ],
    "weaknesses": [
      "dismount-penalty"
    ],
    "sourceFiles": [
      "mountsV153",
      "mountRidingV156"
    ],
    "unlockProposal": {
      "method": "tournament",
      "gate": "Tournoi, monture réelle, sellerie et entraînement"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "ship-navigator",
    "label": "Navigateur du Clan Ship",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "navigation",
      "sensor",
      "route-planning"
    ],
    "weaknesses": [
      "low-melee"
    ],
    "sourceFiles": [
      "clanShipOperations",
      "shipCatalogue"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Cartographie réelle et poste en équipage"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "hull-engineer",
    "label": "Ingénieur de coques et réacteurs",
    "faction": "hunter",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "propulsion",
      "repair",
      "hull-armor"
    ],
    "weaknesses": [
      "slow-combat"
    ],
    "sourceFiles": [
      "shipAcquisitionV89",
      "clanHullProjectV171"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Examen chantier et droits de maintenance"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "enforcer-tracker",
    "label": "Intercepteur Enforcer",
    "faction": "enforcer",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "lawful-capture",
      "intercept",
      "forensics"
    ],
    "weaknesses": [
      "mandate-required"
    ],
    "sourceFiles": [
      "justice",
      "honorTribunalV147"
    ],
    "unlockProposal": {
      "method": "faction",
      "gate": "Mandat signé/juridiction, preuves, mission d’interception"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "enforcer-warden",
    "label": "Gardien judiciaire Enforcer",
    "faction": "enforcer",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "containment",
      "evidence",
      "security"
    ],
    "weaknesses": [
      "mandate-required"
    ],
    "sourceFiles": [
      "justice",
      "clanShipOperations"
    ],
    "unlockProposal": {
      "method": "faction",
      "gate": "Conseil et mandat judiciaires distincts du biomask"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "bad-blood-raider",
    "label": "Raider Bad Blood",
    "faction": "bad-blood",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "sabotage",
      "ambush",
      "outlaw-trade"
    ],
    "weaknesses": [
      "unstable-loyalty"
    ],
    "sourceFiles": [
      "justice",
      "enemyRosterV7"
    ],
    "unlockProposal": {
      "method": "faction",
      "gate": "Rupture réelle + contact du réseau renégat"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "bad-blood-hunter",
    "label": "Traqueur dissident Bad Blood",
    "faction": "bad-blood",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "cloaking",
      "terror",
      "tracking"
    ],
    "weaknesses": [
      "tribunal-pursuit"
    ],
    "sourceFiles": [
      "justice",
      "enemyRosterV7"
    ],
    "unlockProposal": {
      "method": "faction",
      "gate": "Pacte clandestin distinct d’un exil non coupable"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "blooded-mentor",
    "label": "Mentor du rite du sang",
    "faction": "hunter",
    "minimumRank": "elder",
    "tier": 5,
    "recommendedLevel": 41,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "training",
      "ritual",
      "discipline"
    ],
    "weaknesses": [
      "not-player-subordinate"
    ],
    "sourceFiles": [
      "elderMentoringV168",
      "clanChronicle"
    ],
    "unlockProposal": {
      "method": "agreement",
      "gate": "Rang authentique, accord de conseil et rôle de mentor"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "elite-pit-gladiator",
    "label": "Gladiateur de la Fosse",
    "faction": "neutral",
    "minimumRank": "elite",
    "tier": 4,
    "recommendedLevel": 31,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "melee-combo",
      "grapple",
      "endurance"
    ],
    "weaknesses": [
      "pit-roster-separate"
    ],
    "sourceFiles": [
      "pit",
      "clanChronicle"
    ],
    "unlockProposal": {
      "method": "tournament",
      "gate": "Déblocage combat The PIT indépendant d’une recrue en campagne"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  },
  {
    "id": "clan-scout-pilot",
    "label": "Pilote éclaireur de Clan Ship",
    "faction": "hunter",
    "minimumRank": "blooded",
    "tier": 3,
    "recommendedLevel": 21,
    "targetCap": 50,
    "playableStatus": "design-only",
    "independentOfSpecies": true,
    "compatibleBodyMorphsToValidate": [
      "classic",
      "elder",
      "super",
      "feral",
      "huntress",
      "young"
    ],
    "statsFocus": [
      "piloting",
      "docking",
      "evasion"
    ],
    "weaknesses": [
      "ship-license"
    ],
    "sourceFiles": [
      "clanShipOperations",
      "shipFlightV87"
    ],
    "unlockProposal": {
      "method": "clan-contract",
      "gate": "Qualification de pilote et vaisseau réellement disponible"
    },
    "limits": [
      "Le statut de classe n'accorde ni grade, ni mandat, ni équipement",
      "Les stats de métier sont des cibles; aucune puissance gratuite",
      "Rigueur rig et pivot sur chaque corps avant activation"
    ]
  }
] as const;

export const hunterArchetypeDesignV5 = (id:unknown) =>
  HUNTER_ARCHETYPE_DESIGNS_V5.find(archetype=>archetype.id===id);

export const HUNTER_ARCHETYPE_COUNTS_V5 = Object.freeze({
  proposed: HUNTER_ARCHETYPE_DESIGNS_V5.length,
  canonicalNewSpecies: 0,
  currentlyEquippedByThisCatalogue: 0,
  factions: Object.fromEntries([...new Set(HUNTER_ARCHETYPE_DESIGNS_V5.map(item=>item.faction))]
    .map(faction=>[faction,HUNTER_ARCHETYPE_DESIGNS_V5.filter(item=>item.faction===faction).length])),
});
