import type { BiomeId, MissionId } from '../types';
import type { GalaxyBodyOrbit, GalaxyBodyRegistryEntry, GalaxyBodyType, GalaxyRegistryPosition,
  GalaxySectorRegistryEntry, GalaxySystemRegistryEntry } from '../galaxyRegistry';

/** Original locations for this game. Neither names nor ecology assert franchise canon.
 * The 44 historical identities and 40 reconnaissance profiles are recovered data.
 * Ancillary descriptions, new chart geometry and six new system charts are authored
 * reconstruction; they do not claim a recovered byte-for-byte 92-body registry. */
export type PlanetaryTerrainV1 = 'canopy' | 'savanna' | 'karst' | 'ice-shelf' | 'basalt' | 'marsh'
  | 'dunes' | 'tidal' | 'fungal' | 'ruins' | 'storm' | 'industrial';
export type PlanetaryAccessV1 = 'campaign-hunt' | 'survey-expedition' | 'orbital-only';
export interface PlanetarySurveyProfileV1 {
  terrain: PlanetaryTerrainV1;
  region: string;
  landing: string;
  landmark: string;
  evidence: string;
  ecology: string;
  lowRoute: string;
  highRoute: string;
}
export interface PlanetaryDestinationV1 {
  bodyId: string;
  systemId: string;
  name: string;
  bodyType: GalaxyBodyType;
  biome: BiomeId;
  origin: 'project-original';
  access: PlanetaryAccessV1;
  missionId: MissionId | null;
  surface: Readonly<PlanetarySurveyProfileV1> | null;
  accessReason: string;
}
interface DestinationIdentityV1 {
  bodyId: string; systemId: string; name: string; bodyType: GalaxyBodyType;
  biome: BiomeId; missionId: MissionId | null;
}
interface SurveyIdentityV1 {
  bodyId: string; systemId: string; name: string; biome: BiomeId; surface: PlanetarySurveyProfileV1;
}

/** Stable IDs preserve saved campaign missions and previously drawn portraits. */
const HISTORICAL_IDENTITIES: readonly DestinationIdentityV1[] = [
  {"bodyId": "planet-oseris-iv", "systemId": "system-oseris", "name": "Oseris-IV", "bodyType": "planet", "biome": "jungle", "missionId": "jungle-vey"},
  {"bodyId": "planet-oseris-ii", "systemId": "system-oseris", "name": "Oseris-II", "bodyType": "planet", "biome": "jungle", "missionId": null},
  {"bodyId": "moon-khepri", "systemId": "system-oseris", "name": "Lune Khepri", "bodyType": "moon", "biome": "ruins", "missionId": null},
  {"bodyId": "belt-saal", "systemId": "system-oseris", "name": "Ceinture Saal", "bodyType": "asteroid-belt", "biome": "desert", "missionId": null},
  {"bodyId": "planet-nivalis-k", "systemId": "system-nivalis", "name": "Nivalis-K", "bodyType": "planet", "biome": "ice", "missionId": "ice-cryostalker"},
  {"bodyId": "planet-nivalis-c", "systemId": "system-nivalis", "name": "Nivalis-C", "bodyType": "planet", "biome": "ice", "missionId": null},
  {"bodyId": "giant-boreal", "systemId": "system-nivalis", "name": "Géante Boréal", "bodyType": "gas-giant", "biome": "ocean", "missionId": null},
  {"bodyId": "moon-kite", "systemId": "system-nivalis", "name": "Lune Kite", "bodyType": "moon", "biome": "ice", "missionId": null},
  {"bodyId": "planet-cinder-12", "systemId": "system-cinder", "name": "Cinder-12", "bodyType": "planet", "biome": "volcano", "missionId": "volcano-bad-blood"},
  {"bodyId": "planet-ferrum-6", "systemId": "system-cinder", "name": "Ferrum-6", "bodyType": "planet", "biome": "volcano", "missionId": null},
  {"bodyId": "moon-pyre", "systemId": "system-cinder", "name": "Lune Pyre", "bodyType": "moon", "biome": "volcano", "missionId": null},
  {"bodyId": "belt-forge-ring", "systemId": "system-cinder", "name": "Anneau Forge", "bodyType": "asteroid-belt", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-naraka-delta", "systemId": "system-naraka", "name": "Naraka-Delta", "bodyType": "planet", "biome": "swamp", "missionId": "swamp-hydra"},
  {"bodyId": "planet-naraka-theta", "systemId": "system-naraka", "name": "Naraka-Theta", "bodyType": "planet", "biome": "swamp", "missionId": null},
  {"bodyId": "moon-blackwater", "systemId": "system-naraka", "name": "Lune Blackwater", "bodyType": "moon", "biome": "swamp", "missionId": null},
  {"bodyId": "belt-ghar-wreck-reef", "systemId": "system-naraka", "name": "Récif d’épaves Ghar", "bodyType": "asteroid-belt", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-serekh-9", "systemId": "system-serekh", "name": "Serekh-9", "bodyType": "planet", "biome": "desert", "missionId": "desert-sandmaw"},
  {"bodyId": "planet-serekh-prime", "systemId": "system-serekh", "name": "Serekh-Prime", "bodyType": "planet", "biome": "desert", "missionId": null},
  {"bodyId": "moon-ossuary", "systemId": "system-serekh", "name": "Lune Ossuaire", "bodyType": "moon", "biome": "ruins", "missionId": null},
  {"bodyId": "station-pilgrim-relay", "systemId": "system-serekh", "name": "Relais du Pèlerin", "bodyType": "station", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-pelagos-m", "systemId": "system-pelagos", "name": "Pelagos-M", "bodyType": "planet", "biome": "ocean", "missionId": "ocean-leviathan"},
  {"bodyId": "planet-thalassa-8", "systemId": "system-pelagos", "name": "Thalassa-8", "bodyType": "planet", "biome": "ocean", "missionId": null},
  {"bodyId": "giant-tempest", "systemId": "system-pelagos", "name": "Géante Tempest", "bodyType": "gas-giant", "biome": "ocean", "missionId": null},
  {"bodyId": "station-watcher-platform", "systemId": "system-pelagos", "name": "Plateforme Watcher", "bodyType": "station", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-mycora-v", "systemId": "system-mycora", "name": "Mycora-V", "bodyType": "planet", "biome": "fungal", "missionId": "fungal-hivemind"},
  {"bodyId": "planet-mycora-nox", "systemId": "system-mycora", "name": "Mycora-Nox", "bodyType": "planet", "biome": "fungal", "missionId": null},
  {"bodyId": "moon-quarantine", "systemId": "system-mycora", "name": "Lune Quarantaine", "bodyType": "moon", "biome": "fungal", "missionId": null},
  {"bodyId": "anomaly-spore-drift", "systemId": "system-mycora", "name": "Dérive des Spores", "bodyType": "anomaly", "biome": "fungal", "missionId": null},
  {"bodyId": "planet-acheron-sigma", "systemId": "system-acheron", "name": "Acheron-Sigma", "bodyType": "planet", "biome": "ruins", "missionId": "ruins-ancient-guardian"},
  {"bodyId": "planet-acheron-tau", "systemId": "system-acheron", "name": "Acheron-Tau", "bodyType": "planet", "biome": "ruins", "missionId": null},
  {"bodyId": "station-acheron-orbital-city", "systemId": "system-acheron", "name": "Cité orbitale Acheron", "bodyType": "station", "biome": "ruins", "missionId": null},
  {"bodyId": "moon-obsidian", "systemId": "system-acheron", "name": "Lune Obsidienne", "bodyType": "moon", "biome": "volcano", "missionId": null},
  {"bodyId": "planet-kaail-prime", "systemId": "system-kaail", "name": "Kaail-Prime", "bodyType": "planet", "biome": "jungle", "missionId": null},
  {"bodyId": "planet-kaail-rook", "systemId": "system-kaail", "name": "Kaail-Rook", "bodyType": "planet", "biome": "ruins", "missionId": null},
  {"bodyId": "station-herd-sanctuary", "systemId": "system-kaail", "name": "Sanctuaire de Harde", "bodyType": "station", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-vardos-iii", "systemId": "system-vardos", "name": "Vardos-III", "bodyType": "planet", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-carcer-7", "systemId": "system-vardos", "name": "Carcer-7", "bodyType": "planet", "biome": "desert", "missionId": null},
  {"bodyId": "station-vardos-shipyard", "systemId": "system-vardos", "name": "Chantier Vardos", "bodyType": "station", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-umbra-terminus", "systemId": "system-umbra", "name": "Umbra-Terminus", "bodyType": "planet", "biome": "fungal", "missionId": null},
  {"bodyId": "planet-noctis-4", "systemId": "system-umbra", "name": "Noctis-4", "bodyType": "planet", "biome": "ice", "missionId": null},
  {"bodyId": "station-pulsar-beacon", "systemId": "system-umbra", "name": "Balise du Pulsar", "bodyType": "station", "biome": "ruins", "missionId": null},
  {"bodyId": "planet-aeris", "systemId": "system-tempest", "name": "Aeris", "bodyType": "planet", "biome": "ocean", "missionId": null},
  {"bodyId": "planet-fulmen", "systemId": "system-tempest", "name": "Fulmen", "bodyType": "planet", "biome": "volcano", "missionId": null},
  {"bodyId": "giant-core", "systemId": "system-tempest", "name": "Cœur de Géante", "bodyType": "gas-giant", "biome": "ocean", "missionId": null},
];

/** The full 40 profiles are a single source shared by catalogue and reconnaissance. */
const SURVEY_PROFILES: readonly SurveyIdentityV1[] = [
  {
    "bodyId": "planet-oseris-ii",
    "systemId": "system-oseris",
    "name": "Oseris-II",
    "biome": "jungle",
    "surface": {
      "terrain": "savanna",
      "region": "Steppes des Grandes Fougères",
      "landing": "Butte hors de la migration",
      "landmark": "Gué des fougères géantes",
      "evidence": "Empreintes dans la vase du gué",
      "ecology": "Troupeaux migratoires sans proie nouvelle attribuée",
      "lowRoute": "Berge des fougères",
      "highRoute": "Crête de la migration"
    }
  },
  {
    "bodyId": "planet-nivalis-c",
    "systemId": "system-nivalis",
    "name": "Nivalis-C",
    "biome": "ice",
    "surface": {
      "terrain": "ice-shelf",
      "region": "Moraine des Mousses Carmin",
      "landing": "Gravier haut du refuge",
      "landmark": "Station météo de la toundra",
      "evidence": "Dépôt salin au bord du dégel",
      "ecology": "Mousses carmin et pistes de grands fouisseurs",
      "lowRoute": "Dépression saline",
      "highRoute": "Crête de la moraine"
    }
  },
  {
    "bodyId": "planet-ferrum-6",
    "systemId": "system-cinder",
    "name": "Ferrum-6",
    "biome": "volcano",
    "surface": {
      "terrain": "basalt",
      "region": "Carrière de la Limaille",
      "landing": "Dalle de la carrière",
      "landmark": "Broyeur hors service",
      "evidence": "Dépôt ferrique sur la rampe",
      "ecology": "Pistes lithophages distinctes des machines",
      "lowRoute": "Fond du ravin ferrique",
      "highRoute": "Rampe de la carrière"
    }
  },
  {
    "bodyId": "planet-naraka-theta",
    "systemId": "system-naraka",
    "name": "Naraka-Theta",
    "biome": "swamp",
    "surface": {
      "terrain": "marsh",
      "region": "Mangrove des Chants Bas",
      "landing": "Racine au-dessus de la marée",
      "landmark": "Arche de la forêt noire",
      "evidence": "Vibration d’une racine après la marée",
      "ecology": "Signatures grégaires observables sans omniscience",
      "lowRoute": "Chenal des chants",
      "highRoute": "Chaussée des racines"
    }
  },
  {
    "bodyId": "planet-serekh-prime",
    "systemId": "system-serekh",
    "name": "Serekh-Prime",
    "biome": "desert",
    "surface": {
      "terrain": "savanna",
      "region": "Mesas des Herbes Minérales",
      "landing": "Butte de la savane ocre",
      "landmark": "Mesa des pistes croisées",
      "evidence": "Herbes couchées dans un passage abrité",
      "ecology": "Grands chasseurs sociaux seulement signalés par leurs pistes",
      "lowRoute": "Plaine des herbes",
      "highRoute": "Épaulement des mesas"
    }
  },
  {
    "bodyId": "planet-thalassa-8",
    "systemId": "system-pelagos",
    "name": "Thalassa-8",
    "biome": "ocean",
    "surface": {
      "terrain": "tidal",
      "region": "Falaises des Courants Longs",
      "landing": "Terrasse hors du ressac",
      "landmark": "Fissure des courants",
      "evidence": "Coquilles déposées par la dernière marée",
      "ecology": "Faune côtière aux abris distincts",
      "lowRoute": "Estran des coquilles",
      "highRoute": "Corniche du courant"
    }
  },
  {
    "bodyId": "planet-mycora-nox",
    "systemId": "system-mycora",
    "name": "Mycora-Nox",
    "biome": "fungal",
    "surface": {
      "terrain": "fungal",
      "region": "Ravin de l’Arbre Creux",
      "landing": "Racine de la lisière",
      "landmark": "Souche aux mycéliums lumineux",
      "evidence": "Spores retenues sur le pont de racines",
      "ecology": "Écologie locale distincte du Cœur-Mère de Mycora-V",
      "lowRoute": "Fond du ravin noir",
      "highRoute": "Pont des racines tressées"
    }
  },
  {
    "bodyId": "planet-acheron-tau",
    "systemId": "system-acheron",
    "name": "Acheron-Tau",
    "biome": "ruins",
    "surface": {
      "terrain": "ruins",
      "region": "Cour des Strates Muettes",
      "landing": "Parvis extérieur dégagé",
      "landmark": "Mur des trois occupations",
      "evidence": "Usure différente des trois couches du seuil",
      "ecology": "Traces récentes sans identification des bâtisseurs",
      "lowRoute": "Cour basse",
      "highRoute": "Voie des terrasses"
    }
  },
  {
    "bodyId": "planet-kaail-prime",
    "systemId": "system-kaail",
    "name": "Kaail-Prime",
    "biome": "jungle",
    "surface": {
      "terrain": "savanna",
      "region": "Gué des Arbres Parasols",
      "landing": "Belvédère hors du troupeau",
      "landmark": "Borne des pistes migratoires",
      "evidence": "Empreintes superposées près du gué",
      "ecology": "Mégafaune de savane, pas faune forestière par défaut technique",
      "lowRoute": "Gué migratoire",
      "highRoute": "Plateau des arbres parasols"
    }
  },
  {
    "bodyId": "planet-kaail-rook",
    "systemId": "system-kaail",
    "name": "Kaail-Rook",
    "biome": "ruins",
    "surface": {
      "terrain": "industrial",
      "region": "Périmètre des Forteresses Mobiles",
      "landing": "Dalle hors de la voie militaire",
      "landmark": "Ancienne borne de roulage",
      "evidence": "Ornière de chenille sur la voie abandonnée",
      "ecology": "Relevé extérieur sans transformer les habitants en ennemis",
      "lowRoute": "Ancienne voie de roulage",
      "highRoute": "Butte d’observation"
    }
  },
  {
    "bodyId": "planet-vardos-iii",
    "systemId": "system-vardos",
    "name": "Vardos-III",
    "biome": "ruins",
    "surface": {
      "terrain": "industrial",
      "region": "Quais de Service de Vardos",
      "landing": "Quai technique autorisé",
      "landmark": "Accès technique du métro aérien",
      "evidence": "Cycles de vapeur du quai évacué",
      "ecology": "Population civile hors du périmètre, aucune cible automatique",
      "lowRoute": "Canal technique",
      "highRoute": "Passerelle de service"
    }
  },
  {
    "bodyId": "planet-carcer-7",
    "systemId": "system-vardos",
    "name": "Carcer-7",
    "biome": "desert",
    "surface": {
      "terrain": "dunes",
      "region": "Canyon Extérieur de Carcer",
      "landing": "Mesa hors du pénitencier",
      "landmark": "Borne de périmètre désaffectée",
      "evidence": "Sable accumulé sur une route abandonnée",
      "ecology": "Aucun détenu converti en proie pour ce relevé",
      "lowRoute": "Canyon des balises",
      "highRoute": "Rebord extérieur"
    }
  },
  {
    "bodyId": "planet-umbra-terminus",
    "systemId": "system-umbra",
    "name": "Umbra-Terminus",
    "biome": "fungal",
    "surface": {
      "terrain": "fungal",
      "region": "Frontière des Feuilles de Cuivre",
      "landing": "Abri du seuil tempéré",
      "landmark": "Héliostat de la frontière",
      "evidence": "Variation thermique au bord de l’ombre",
      "ecology": "Pistes thermiques à distinguer du relief chauffé",
      "lowRoute": "Creux de l’ombre",
      "highRoute": "Corniche tempérée"
    }
  },
  {
    "bodyId": "planet-noctis-4",
    "systemId": "system-umbra",
    "name": "Noctis-4",
    "biome": "ice",
    "surface": {
      "terrain": "ice-shelf",
      "region": "Banquise des Lueurs Basses",
      "landing": "Dalle proche d’un ancien refuge",
      "landmark": "Fissure lumineuse sous la glace",
      "evidence": "Reflet sous-glaciaire sans cible révélée",
      "ecology": "Faune aveugle signalée par des marques locales",
      "lowRoute": "Dépression de la banquise",
      "highRoute": "Crête du refuge"
    }
  },
  {
    "bodyId": "planet-aeris",
    "systemId": "system-tempest",
    "name": "Aeris",
    "biome": "ocean",
    "surface": {
      "terrain": "storm",
      "region": "Arches des Nids Migrateurs",
      "landing": "Plateforme naturelle sous le vent",
      "landmark": "Arche entre deux plateaux",
      "evidence": "Plumes retenues dans un ancrage rocheux",
      "ecology": "Faune volante observée depuis des appuis solides",
      "lowRoute": "Passage sous les arches",
      "highRoute": "Corniche des nids"
    }
  },
  {
    "bodyId": "planet-fulmen",
    "systemId": "system-tempest",
    "name": "Fulmen",
    "biome": "volcano",
    "surface": {
      "terrain": "storm",
      "region": "Plateau des Marques de Foudre",
      "landing": "Abri basaltique du départ",
      "landmark": "Aiguille conductrice",
      "evidence": "Fulgurite récente dans une fissure",
      "ecology": "Pistes d’ailés conducteurs, sans rencontre garantie",
      "lowRoute": "Dépression du plateau",
      "highRoute": "Rebord des aiguilles"
    }
  },
  {
    "bodyId": "planet-oseris-vi",
    "systemId": "system-oseris",
    "name": "Oseris-VI",
    "biome": "jungle",
    "surface": {
      "terrain": "canopy",
      "region": "Mesas des Brumes",
      "landing": "Clairière du plateau oriental",
      "landmark": "Arbre creux des trois passages",
      "evidence": "Stries de griffes sur les appuis secs",
      "ecology": "Pollinisateurs des brumes ; la piste ne révèle pas leur prédateur",
      "lowRoute": "Fond du canyon moussu",
      "highRoute": "Corniche des arbres creux"
    }
  },
  {
    "bodyId": "planet-nivalis-r",
    "systemId": "system-nivalis",
    "name": "Nivalis-R",
    "biome": "ice",
    "surface": {
      "terrain": "ice-shelf",
      "region": "Plateau des Souffles",
      "landing": "Dalle abritée du nord",
      "landmark": "Cheminée du Souffle Blanc",
      "evidence": "Dépôts chauds protégés par une croûte de glace",
      "ecology": "Terriers occupés sous les évents ; aucune proie classée",
      "lowRoute": "Défilé des évents",
      "highRoute": "Crête des névés"
    }
  },
  {
    "bodyId": "planet-cinder-ashen",
    "systemId": "system-cinder",
    "name": "Cendre-Quatre",
    "biome": "volcano",
    "surface": {
      "terrain": "basalt",
      "region": "Plaine des Tubes Froids",
      "landing": "Plateforme de basalte sec",
      "landmark": "Tube de lave ouvert",
      "evidence": "Strates de cendre autour d’un évent intermittent",
      "ecology": "Essaims thermophiles ; passages à observer après la vapeur",
      "lowRoute": "Couloir des fumerolles",
      "highRoute": "Dos de la coulée refroidie"
    }
  },
  {
    "bodyId": "planet-naraka-rho",
    "systemId": "system-naraka",
    "name": "Naraka-Rho",
    "biome": "swamp",
    "surface": {
      "terrain": "marsh",
      "region": "Îlots des Racines Dérivantes",
      "landing": "Îlot de roche noire",
      "landmark": "Radeau enraciné à la berge",
      "evidence": "Niveau des eaux sur une racine ancienne",
      "ecology": "Petits amphibiens dans les nappes calmes",
      "lowRoute": "Chenal de la tourbe",
      "highRoute": "Levée des racines sèches"
    }
  },
  {
    "bodyId": "planet-serekh-kyre",
    "systemId": "system-serekh",
    "name": "Kyre",
    "biome": "desert",
    "surface": {
      "terrain": "dunes",
      "region": "Méandre des Caravanes",
      "landing": "Table de grès du départ",
      "landmark": "Balise du méandre fossilisé",
      "evidence": "Empreintes abritées sous une dalle",
      "ecology": "Fouisseurs de berge ; vibration distincte d’une présence confirmée",
      "lowRoute": "Lit du fleuve sec",
      "highRoute": "Corniche de grès"
    }
  },
  {
    "bodyId": "planet-pelagos-n",
    "systemId": "system-pelagos",
    "name": "Pelagos-N",
    "biome": "ocean",
    "surface": {
      "terrain": "tidal",
      "region": "Terrasses de la Marée Froide",
      "landing": "Anse de galets abritée",
      "landmark": "Arche du courant polaire",
      "evidence": "Ligne d’algues sur la paroi de l’arche",
      "ecology": "Nids côtiers à préserver pendant le relevé",
      "lowRoute": "Estran sous l’arche",
      "highRoute": "Sentier de falaise"
    }
  },
  {
    "bodyId": "planet-mycora-delta",
    "systemId": "system-mycora",
    "name": "Mycora-Delta",
    "biome": "fungal",
    "surface": {
      "terrain": "fungal",
      "region": "Dalles des Spores Errantes",
      "landing": "Dalle stérile en lisière",
      "landmark": "Racine minéralisée suspendue",
      "evidence": "Spores retenues dans une fissure protégée",
      "ecology": "Brouteurs locaux ; aucun lien établi avec le Cœur-Mère de Mycora-V",
      "lowRoute": "Dépression des lamelles",
      "highRoute": "Dalle ventilée"
    }
  },
  {
    "bodyId": "planet-acheron-eta",
    "systemId": "system-acheron",
    "name": "Acheron-Êta",
    "biome": "ruins",
    "surface": {
      "terrain": "ruins",
      "region": "Arches de l’Aqueduc Muet",
      "landing": "Parvis de pierre intact",
      "landmark": "Pilier aux marques superposées",
      "evidence": "Deux couches de gravure de dates inconnues",
      "ecology": "Traces récentes distinctes de la construction ancienne",
      "lowRoute": "Galerie des piliers",
      "highRoute": "Passage de l’aqueduc"
    }
  },
  {
    "bodyId": "planet-kaail-mora",
    "systemId": "system-kaail",
    "name": "Kaail-Mora",
    "biome": "jungle",
    "surface": {
      "terrain": "savanna",
      "region": "Gorge des Traversées",
      "landing": "Butte à l’écart du troupeau",
      "landmark": "Gué des empreintes croisées",
      "evidence": "Marques de passage de tailles différentes",
      "ecology": "Troupeau observé sans déclencher sa fuite",
      "lowRoute": "Berge du gué",
      "highRoute": "Éperon du veilleur"
    }
  },
  {
    "bodyId": "planet-vardos-vii",
    "systemId": "system-vardos",
    "name": "Vardos-VII",
    "biome": "ruins",
    "surface": {
      "terrain": "industrial",
      "region": "Digues de l’Usine Basse",
      "landing": "Plateforme de maintenance désaffectée",
      "landmark": "Vanne de vidange numérotée",
      "evidence": "Pression résiduelle de la conduite extérieure",
      "ecology": "Zone technique évacuée ; les habitants ne deviennent pas des cibles",
      "lowRoute": "Canal de maintenance",
      "highRoute": "Passerelle des conduites"
    }
  },
  {
    "bodyId": "planet-umbra-vesper",
    "systemId": "system-umbra",
    "name": "Umbra-Vesper",
    "biome": "fungal",
    "surface": {
      "terrain": "fungal",
      "region": "Replis de la Pénombre",
      "landing": "Dalle du seuil tempéré",
      "landmark": "Feuillage de la faille froide",
      "evidence": "Résidu thermique sur une feuille abritée",
      "ecology": "Faune locale non identifiée à distance par la seule chaleur",
      "lowRoute": "Faille ombragée",
      "highRoute": "Dos des dalles"
    }
  },
  {
    "bodyId": "planet-tempest-ravel",
    "systemId": "system-tempest",
    "name": "Ravel",
    "biome": "volcano",
    "surface": {
      "terrain": "storm",
      "region": "Aiguilles des Fulgurites",
      "landing": "Dépression sous le vent",
      "landmark": "Aiguille aux impacts superposés",
      "evidence": "Verre fraîchement fondu sur le basalte",
      "ecology": "Indices d’abri dans les fissures, sans proie attribuée",
      "lowRoute": "Couloir sous les rafales",
      "highRoute": "Corniche des ancrages"
    }
  },
  {
    "bodyId": "planet-eryndor-v",
    "systemId": "system-eryndor",
    "name": "Eryndor-V",
    "biome": "jungle",
    "surface": {
      "terrain": "karst",
      "region": "Dolines de la Cloche Muette",
      "landing": "Clairière au-dessus du torrent",
      "landmark": "Cloche de veille de la doline",
      "evidence": "Trait de crue et joints du pont ancien",
      "ecology": "Mousses, fougères et passages de petite faune",
      "lowRoute": "Lit du torrent",
      "highRoute": "Corniche de la hêtraie"
    }
  },
  {
    "bodyId": "planet-eryndor-ii",
    "systemId": "system-eryndor",
    "name": "Eryndor-II",
    "biome": "swamp",
    "surface": {
      "terrain": "marsh",
      "region": "Bassins des Roseaux Blancs",
      "landing": "Levée de carbonate",
      "landmark": "Roselière pétrifiée",
      "evidence": "Bulles retenues sous la croûte du bassin",
      "ecology": "Roseaux vivants aux marges des concrétions",
      "lowRoute": "Bassin des empreintes",
      "highRoute": "Levée des roseaux secs"
    }
  },
  {
    "bodyId": "planet-sequoia-ix",
    "systemId": "system-sequoia",
    "name": "Sequoia-IX",
    "biome": "jungle",
    "surface": {
      "terrain": "canopy",
      "region": "Ravin de la Scierie Muette",
      "landing": "Souche du débarcadère",
      "landmark": "Monte-charge des grands troncs",
      "evidence": "Usure du tendeur et empreintes sur le tronc tombé",
      "ecology": "Polypores et petits fouisseurs de souche",
      "lowRoute": "Ravin des racines",
      "highRoute": "Chemin des troncs hauts"
    }
  },
  {
    "bodyId": "planet-sequoia-vi",
    "systemId": "system-sequoia",
    "name": "Sequoia-VI",
    "biome": "jungle",
    "surface": {
      "terrain": "storm",
      "region": "Tables des Nids Abrités",
      "landing": "Creux de la première table",
      "landmark": "Dalle percée par les pluies",
      "evidence": "Accumulation de brindilles sous le vent",
      "ecology": "Petits nicheurs hors de la zone de relevé",
      "lowRoute": "Creux des tables",
      "highRoute": "Arête des dalles"
    }
  },
  {
    "bodyId": "planet-khar-sul",
    "systemId": "system-khar-sul",
    "name": "Khar-Sul",
    "biome": "ruins",
    "surface": {
      "terrain": "karst",
      "region": "Vallée des Ancrages",
      "landing": "Refuge de la première corniche",
      "landmark": "Ancrage du sentier suspendu",
      "evidence": "Érosion autour de l’ancrage et lecture de la girouette",
      "ecology": "Lichens d’altitude et traces de visiteurs distinctes",
      "lowRoute": "Fond de la vallée",
      "highRoute": "Sentier des ancrages"
    }
  },
  {
    "bodyId": "planet-khar-sul-vesh",
    "systemId": "system-khar-sul",
    "name": "Vesh",
    "biome": "desert",
    "surface": {
      "terrain": "dunes",
      "region": "Plateaux du Sel Pâle",
      "landing": "Dalle hors des dépôts",
      "landmark": "Ravin des strates blanches",
      "evidence": "Empreinte protégée sous une dalle de sel",
      "ecology": "Petite faune des anfractuosités, sans proie dominante attribuée",
      "lowRoute": "Bassin de poussière",
      "highRoute": "Bord du plateau"
    }
  },
  {
    "bodyId": "planet-aruun-prime",
    "systemId": "system-aruun",
    "name": "Aruun-Prime",
    "biome": "ocean",
    "surface": {
      "terrain": "tidal",
      "region": "Lagunes des Deux Passages",
      "landing": "Racine de la rive sèche",
      "landmark": "Arche des racines salines",
      "evidence": "Sel récent sur une racine normalement sèche",
      "ecology": "Crustacés des vasques ; passage préservé pendant le relevé",
      "lowRoute": "Chenal de liaison",
      "highRoute": "Arche des racines"
    }
  },
  {
    "bodyId": "planet-aruun-sere",
    "systemId": "system-aruun",
    "name": "Aruun-Sère",
    "biome": "desert",
    "surface": {
      "terrain": "savanna",
      "region": "Cuvettes de la Pluie Rare",
      "landing": "Épaulement au-dessus de l’eau",
      "landmark": "Citerne naturelle des trois strates",
      "evidence": "Niveau ancien de l’eau et traces récentes",
      "ecology": "Abreuvoir partagé ; aucun prélèvement ne vide la cuvette",
      "lowRoute": "Dépression de l’abreuvoir",
      "highRoute": "Épaulement des strates"
    }
  },
  {
    "bodyId": "planet-velsith-iv",
    "systemId": "system-velsith",
    "name": "Velsith-IV",
    "biome": "fungal",
    "surface": {
      "terrain": "fungal",
      "region": "Terrasses de la Vapeur Basse",
      "landing": "Dalle froide en lisière",
      "landmark": "Bassin aux filaments pendants",
      "evidence": "Filaments arrachés au bord de l’évent",
      "ecology": "Détritivores locaux sans réseau mental supposé",
      "lowRoute": "Bassin des filaments",
      "highRoute": "Terrasse ventilée"
    }
  },
  {
    "bodyId": "planet-velsith-rim",
    "systemId": "system-velsith",
    "name": "Velsith-Rim",
    "biome": "volcano",
    "surface": {
      "terrain": "basalt",
      "region": "Rift des Ponts Froids",
      "landing": "Plateau de la première arche",
      "landmark": "Pont de basalte stratifié",
      "evidence": "Dépôt récent au pied d’une ancienne fissure",
      "ecology": "Extrêmophiles confinés aux marges chaudes",
      "lowRoute": "Fond du rift",
      "highRoute": "Dos du pont refroidi"
    }
  },
  {
    "bodyId": "planet-thren-ii",
    "systemId": "system-thren",
    "name": "Thren-II",
    "biome": "jungle",
    "surface": {
      "terrain": "savanna",
      "region": "Mares des Dalles Noires",
      "landing": "Dalle de la rive haute",
      "landmark": "Mare sous les colonnes de basalte",
      "evidence": "Pistes de contournement du ravin noyé",
      "ecology": "Troupeaux mobiles ; la carte enregistre le passage et non leur position",
      "lowRoute": "Lisière des mares",
      "highRoute": "Dalles du haut ravin"
    }
  },
  {
    "bodyId": "planet-thren-vaal",
    "systemId": "system-thren",
    "name": "Thren-Vaal",
    "biome": "ruins",
    "surface": {
      "terrain": "ruins",
      "region": "Terrasses des Usages Perdus",
      "landing": "Parvis dégagé de la dune",
      "landmark": "Mur aux plaques résonnantes",
      "evidence": "Traces d’usure autour des plaques",
      "ecology": "Faune de sable hors des chambres fermées",
      "lowRoute": "Cour ensablée",
      "highRoute": "Terrasse des murs ouverts"
    }
  }
];

const profileById = new Map(SURVEY_PROFILES.map(entry => [entry.bodyId, entry]));
const position = (x: number, y: number): Readonly<GalaxyRegistryPosition> => Object.freeze({ x, y });
const orbit = (radius: number, angleDegrees: number, inclinationDegrees: number): Readonly<GalaxyBodyOrbit> =>
  Object.freeze({ radius, angleDegrees, inclinationDegrees });
/** Same compatibility projection as the original registry, without a runtime cycle. */
function chartPosition(value: Readonly<GalaxyBodyOrbit>): Readonly<GalaxyRegistryPosition> {
  const angle = value.angleDegrees * Math.PI / 180;
  const round = (n: number) => Math.round(n * 100) / 100;
  return position(round(40 + Math.cos(angle) * 36 * value.radius),
    round(50 + Math.sin(angle) * 31 * value.radius * Math.cos(value.inclinationDegrees * Math.PI / 180)));
}
type BodyInputV1 = Omit<GalaxyBodyRegistryEntry, 'position'>;
const body = (entry: BodyInputV1): Readonly<GalaxyBodyRegistryEntry> =>
  Object.freeze({ ...entry, orbit: Object.freeze(entry.orbit), position: chartPosition(entry.orbit) });
const terrainHazards: Readonly<Record<PlanetaryTerrainV1, string>> = Object.freeze({
  canopy: 'Écarts entre les appuis et racines humides', savanna: 'Ravines exposées et ruissellement',
  karst: 'Crues du torrent et falaises', 'ice-shelf': 'Glace et rafales froides',
  basalt: 'Évents et ruptures de basalte', marsh: 'Eaux montantes et sol détrempé',
  dunes: 'Sable mobile et couloirs exposés', tidal: 'Montée de la marée', fungal: 'Nappes de spores et relief humide',
  ruins: 'Passages érodés et dalles disjointes', storm: 'Rafales et décharges', industrial: 'Vapeur résiduelle et passerelles',
});
type PlanetOrbitRowV1 = readonly [id: string, radius: number, angle: number, inclination: number, accent: string];
const NEW_PLANET_ORBITS: readonly PlanetOrbitRowV1[] = [
  ["planet-oseris-vi", 0.7, 140, 11, "#75b98a"],
  ["planet-nivalis-r", 0.68, 292, -16, "#a9dce6"],
  ["planet-cinder-ashen", 0.76, 316, 9, "#dc9c6e"],
  ["planet-naraka-rho", 0.78, 174, -8, "#80b193"],
  ["planet-serekh-kyre", 0.72, 258, 14, "#dbc88d"],
  ["planet-pelagos-n", 0.68, 194, -11, "#70c7cd"],
  ["planet-mycora-delta", 0.72, 308, 13, "#b68dd0"],
  ["planet-acheron-eta", 0.72, 266, -10, "#bcb8a4"],
  ["planet-kaail-mora", 0.74, 180, 7, "#b7be71"],
  ["planet-vardos-vii", 0.77, 282, -15, "#baa692"],
  ["planet-umbra-vesper", 0.74, 235, 17, "#9180b5"],
  ["planet-tempest-ravel", 0.71, 250, -6, "#a8b7d3"],
  ["planet-eryndor-v", 0.45, 218, 8, "#a4bf9e"],
  ["planet-eryndor-ii", 0.73, 44, -12, "#8dc1b0"],
  ["planet-sequoia-ix", 0.46, 170, 7, "#789865"],
  ["planet-sequoia-vi", 0.75, 324, -16, "#b5b897"],
  ["planet-khar-sul", 0.44, 224, -4, "#aab0a5"],
  ["planet-khar-sul-vesh", 0.72, 30, 12, "#cebd91"],
  ["planet-aruun-prime", 0.38, 238, -9, "#81cdbd"],
  ["planet-aruun-sere", 0.6, 55, 14, "#c7c080"],
  ["planet-velsith-iv", 0.44, 178, 12, "#b38eb2"],
  ["planet-velsith-rim", 0.71, 320, -8, "#ce927a"],
  ["planet-thren-ii", 0.42, 208, -5, "#adc08c"],
  ["planet-thren-vaal", 0.7, 28, 13, "#c3ab8d"],
];
const addedPlanets = NEW_PLANET_ORBITS.map(([id, radius, angle, inclination, accent]) => {
  const profile = profileById.get(id);
  if (!profile) throw new Error(`Profil de reconnaissance absent : ${id}`);
  return { systemId: profile.systemId, entry: body({ id, name: profile.name, type: 'planet', status: 'surveyed',
    biome: profile.biome, environment: profile.surface.region,
    summary: `${profile.surface.landmark}. ${profile.surface.ecology}.`,
    population: profile.surface.ecology, signal: profile.surface.evidence,
    hazard: terrainHazards[profile.surface.terrain], orbit: orbit(radius, angle, inclination), accent, missionPlanetName: null }) };
});

type OrbitalRowV1 = readonly [system: string, id: string, name: string, type: GalaxyBodyType, biome: BiomeId,
  environment: string, summary: string, population: string, signal: string, hazard: string,
  radius: number, angle: number, inclination: number, accent: string];
/** Orbital objects have no surface host or fictional station service. */
const NEW_ORBITAL_BODIES: readonly OrbitalRowV1[] = [
  ["oseris", "moon-saal-ridge", "Lune des Crêtes de Saal", "moon", "ruins", "Crêtes sans atmosphère", "Ce satellite d’Oseris-VI expose des strates rocheuses sur sa face éclairée.", "Aucun habitat confirmé", "Réflexions des crêtes", "Vide et débris en orbite", 0.77, 164, 9, "#a6afa2"],
  ["nivalis", "station-boreal-outpost", "Vigie Boréal", "station", "ruins", "Station de veille extérieure", "Une vigie cartographiée au-delà des routes intérieures de Nivalis.", "Occupation non confirmée", "Balise de navigation", "Amarrage indisponible", 0.87, 205, 5, "#a6cedb"],
  ["cinder", "moon-ferrum-shard", "Éclat de Ferrum", "moon", "volcano", "Éclat rocheux ferrique", "Un satellite de Ferrum-6 présente des ravins sombres et des crêtes brillantes.", "Aucune population établie", "Albédo ferrique variable", "Éboulis et vide", 0.54, 190, -6, "#b88f7a"],
  ["serekh", "moon-serekh-dusk", "Lune du Crépuscule", "moon", "desert", "Plateaux de poussière", "Serekh-Prime et ses plaines ocres dominent l’horizon de ce satellite.", "Aucun habitat confirmé", "Contraste thermique des plateaux", "Vide et températures extrêmes", 0.59, 141, 8, "#bfb18c"],
  ["pelagos", "moon-thalassa-shell", "Coquille de Thalassa", "moon", "ice", "Croûte glacée fracturée", "Cette lune de Thalassa-8 conserve une croûte claire traversée de fissures.", "Aucune biosignature interprétée", "Réflexions sous la croûte", "Vide et fractures de glace", 0.81, 337, -9, "#bdd8d7"],
  ["kaail", "moon-kaail-watch", "Lune de la Veille", "moon", "ruins", "Plateau de surveillance", "Un relief dégagé suit le déplacement apparent de Kaail-Prime.", "Aucune installation accessible", "Réflexions périodiques", "Vide et relief escarpé", 0.55, 305, 10, "#b4b1a0"],
  ["vardos", "moon-vardos-foundation", "Fondation de Vardos", "moon", "ruins", "Roche excavée", "Des terrassements anciens marquent ce satellite de Vardos-III.", "Sites fermés sans accès confirmé", "Balises espacées", "Vide et poussières abrasives", 0.51, 182, -6, "#b6aaa1"],
  ["umbra", "moon-umbra-occulter", "Occulteur d’Umbra", "moon", "ice", "Satellite sombre rétrograde", "Ce satellite d’Umbra-Terminus décrit une orbite rétrograde dans la carte du jeu.", "Aucun habitat confirmé", "Occultations régulières", "Vide et éclairement très faible", 0.57, 99, 19, "#9b95b6"],
  ["eryndor", "moon-eryndor-cairn", "Cairn d’Eryndor", "moon", "ruins", "Collines rocheuses", "Une lune d’Eryndor-V dont les crêtes portent de larges dépôts clairs.", "Aucun habitat confirmé", "Relief du terminateur", "Vide et éboulis", 0.53, 247, 11, "#b6b9a2"],
  ["eryndor", "station-eryndor-wayhouse", "Relais d’Eryndor", "station", "ruins", "Relais de transit", "Un relais cartographié surveille les approches du système.", "Services non accessibles", "Identification du relais", "Amarrage indisponible", 0.27, 45, 2, "#b6ccbc"],
  ["eryndor", "belt-eryndor-ruin-field", "Champ des Strates d’Eryndor", "asteroid-belt", "ruins", "Fragments stratifiés", "Des fragments de compositions variées occupent une large ceinture extérieure.", "Aucun habitat confirmé", "Échos dispersés", "Collisions et visibilité réduite", 0.94, 125, 18, "#b2b3a5"],
  ["sequoia", "moon-sequoia-bark", "Écorce de Sequoia", "moon", "ruins", "Stries rocheuses", "Cette lune de Sequoia-IX doit son nom de carte à ses longues stries parallèles.", "Aucun habitat confirmé", "Ombres de crêtes parallèles", "Vide et fractures", 0.54, 196, 10, "#b7ac91"],
  ["sequoia", "station-sequoia-canopy", "Relais de la Canopée", "station", "ruins", "Relais orbital forestier", "Une station de transit suit les accès cartographiés aux deux mondes de Sequoia.", "Services non accessibles", "Balise du relais", "Amarrage indisponible", 0.26, 48, -3, "#c3bd98"],
  ["khar-sul", "moon-khar-sul-echo", "Écho de Khar-Sul", "moon", "ruins", "Ravines sèches", "Les ravines de cette lune de Khar-Sul restent visibles durant ses passages éclairés.", "Aucun habitat confirmé", "Réflexions des ravines", "Vide et crêtes friables", 0.52, 253, -7, "#c2bbb0"],
  ["khar-sul", "station-khar-sul-foundry", "Relais des Ancrages", "station", "ruins", "Plateforme de navigation", "Un relais balise les abords du système sans service de surface disponible.", "Services non accessibles", "Balise des Ancrages", "Amarrage indisponible", 0.25, 74, 3, "#b9bca8"],
  ["khar-sul", "belt-khar-sul-glass", "Ceinture de Verre de Khar-Sul", "asteroid-belt", "desert", "Fragments vitrifiés", "Des roches à reflets vitreux traversent les routes extérieures.", "Aucun habitat confirmé", "Éclats brefs dans les poussières", "Débris coupants et collisions", 0.93, 152, -16, "#cbbfac"],
  ["aruun", "giant-aruun-nacre", "Géante Nacre", "gas-giant", "ocean", "Bandes atmosphériques nacrées", "Une géante gazeuse aux bandes claires domine les orbites extérieures d’Aruun.", "Signaux atmosphériques non résolus", "Variations des couches nuageuses", "Pression et gravité incompatibles avec un débarquement", 0.86, 173, 10, "#c3d6c6"],
  ["aruun", "moon-aruun-vel", "Lune Vel", "moon", "ice", "Glaces sous une géante", "Vel orbite autour de Nacre ; ses zones brillantes répondent à son éclairage.", "Aucun habitat confirmé", "Reflets de la croûte glacée", "Vide et fractures", 0.93, 203, 12, "#bedbd6"],
  ["aruun", "station-aruun-tidewatch", "Vigie des Marées", "station", "ruins", "Relais de mesure orbital", "Une vigie de la carte locale suit les cycles visibles des mondes d’Aruun.", "Services non accessibles", "Mesures de navigation", "Amarrage indisponible", 0.23, 320, -3, "#9acdc3"],
  ["velsith", "moon-velsith-lacuna", "Lacune de Velsith", "moon", "volcano", "Cavités basaltiques", "Ce satellite de Velsith-IV porte des cavités et des nappes de roche sombre.", "Aucun habitat confirmé", "Anomalies d’albédo locales", "Vide et cavités instables", 0.52, 207, 14, "#a79ba8"],
  ["velsith", "station-velsith-lens", "Relais de la Lentille", "station", "ruins", "Observatoire de navigation", "Une station de la carte relève les approches des deux mondes de Velsith.", "Services non accessibles", "Balise de l’observatoire", "Amarrage indisponible", 0.25, 52, 1, "#c2a8c0"],
  ["thren", "moon-thren-palisade", "Palissade de Thren", "moon", "ruins", "Crêtes alignées", "Une succession de crêtes marque le satellite de Thren-II.", "Aucun habitat confirmé", "Ombres étirées des crêtes", "Vide et parois instables", 0.5, 236, -9, "#bbae96"],
  ["thren", "station-thren-repeater", "Relais de Thren", "station", "ruins", "Répéteur de navigation", "Une station cartographiée relaie l’identification des routes de Thren.", "Services non accessibles", "Pulses du répéteur", "Amarrage indisponible", 0.24, 80, 2, "#c1c09f"],
  ["thren", "anomaly-thren-resonance", "Résonance de Thren", "anomaly", "ruins", "Signal non attribué", "Un signal récurrent demeure sans origine établie dans les relevés orbitaux.", "Aucune présence déduite du signal", "Résonance intermittente", "Origine et accès inconnus", 0.91, 301, 17, "#b6a8ce"],
];
const addedOrbitalBodies = NEW_ORBITAL_BODIES.map(([system, id, name, type, biome, environment, summary,
  population, signal, hazard, radius, angle, inclination, accent]) => ({ systemId: `system-${system}`,
  entry: body({ id, name, type, status: 'charted', biome, environment, summary, population, signal, hazard,
    orbit: orbit(radius, angle, inclination), accent, missionPlanetName: null }) }));
const addedBodies = [...addedPlanets, ...addedOrbitalBodies];
export const PLANETARY_BODY_ADDITIONS_V1: Readonly<Record<string, readonly GalaxyBodyRegistryEntry[]>> = Object.freeze(
  Object.fromEntries([...new Set(addedBodies.map(item => item.systemId))].map(systemId => [systemId,
    Object.freeze(addedBodies.filter(item => item.systemId === systemId).map(item => item.entry))])));

type SystemRowV1 = readonly [id: string, starName: string, starClass: string, summary: string, x: number, y: number,
  accent: string, backgroundKey: string, orbitScale: number, eccentricity: number, tilt: number, glow: string];
const NEW_SYSTEMS: readonly SystemRowV1[] = [
  ["system-eryndor", "Eryndor", "Naine jaune G8V", "Des plateaux karstiques et des bassins de roseaux occupent les approches d’une étoile douce.", 8, 48, "#a9c5a5", "eryndor-karst-light", 0.96, 0.07, -8, "#eed0a1"],
  ["system-sequoia", "Sequoia", "Naine orange K4V", "Des mondes de grands arbres et de tables rocheuses suivent des orbites distinctes.", 22, 43, "#a3b78a", "sequoia-forest-haze", 0.93, 0.11, 7, "#e7b77d"],
  ["system-khar-sul", "Khar-Sul", "Naine jaune G5V", "Vallées hautes et routes de grès bordent une ceinture de fragments vitreux.", 14, 62, "#c5bf9e", "khar-sul-pale-height", 0.98, 0.09, -12, "#efdbb1"],
  ["system-aruun", "Aruun", "Naine orange K1V", "Lagunes, cuvettes sèches et la géante Nacre partagent les routes d’Aruun.", 86, 45, "#9ecfc4", "aruun-tide-glow", 0.95, 0.1, 5, "#f1c394"],
  ["system-velsith", "Velsith", "Naine rouge M0V", "Des terrasses fongiques et des rifts de basalte occupent les deux mondes intérieurs.", 94, 59, "#b7a0b7", "velsith-vapour-rim", 0.94, 0.13, -6, "#dc9f93"],
  ["system-thren", "Thren", "Naine jaune G9V", "Des mares de savane et des terrasses de ruines forment deux destinations séparées.", 79, 64, "#c3bd94", "thren-quiet-echo", 0.97, 0.06, 9, "#e8c99a"],
];
export const PLANETARY_SYSTEM_ADDITIONS_V1: readonly GalaxySystemRegistryEntry[] = Object.freeze(
  NEW_SYSTEMS.map(([id, starName, starClass, summary, x, y, accent, backgroundKey, orbitScale, orbitEccentricity,
    orbitTiltDegrees, starGlow]) => Object.freeze({ id, name: `Système ${starName}`, starName, starClass, summary,
    position: position(x, y), accent, visualProfile: Object.freeze({ backgroundKey, orbitScale, orbitEccentricity,
      orbitTiltDegrees, starGlow }), bodies: PLANETARY_BODY_ADDITIONS_V1[id] })));
export const PLANETARY_SECTOR_ADDITIONS_V1: readonly GalaxySectorRegistryEntry[] = Object.freeze([
  Object.freeze({ id: 'sector-eryndor-reaches', name: 'Lisières d’Eryndor',
    description: 'Les dolines, grands arbres et vallées hautes d’Eryndor, Sequoia et Khar-Sul partagent cette lisière.',
    accent: '#aabc9a', position: position(12, 49), systems: Object.freeze([
      Object.freeze({ systemId: 'system-eryndor', position: position(24, 28) }),
      Object.freeze({ systemId: 'system-sequoia', position: position(72, 39) }),
      Object.freeze({ systemId: 'system-khar-sul', position: position(42, 75) }),
    ]) }),
  Object.freeze({ id: 'sector-aruun-horizon', name: 'Horizon d’Aruun',
    description: 'Les lagunes d’Aruun, terrasses de Velsith et mares de Thren bordent les routes de cet horizon.',
    accent: '#a4b9c3', position: position(88, 49), systems: Object.freeze([
      Object.freeze({ systemId: 'system-aruun', position: position(30, 27) }),
      Object.freeze({ systemId: 'system-velsith', position: position(74, 54) }),
      Object.freeze({ systemId: 'system-thren', position: position(28, 76) }),
    ]) }),
]);

/** Additive and idempotent: the original body ordering and identities stay intact. */
export function extendPlanetarySystemsV1(base: readonly GalaxySystemRegistryEntry[]): readonly GalaxySystemRegistryEntry[] {
  const ids = new Set(base.map(item => item.id));
  const expanded = base.map(system => {
    const present = new Set(system.bodies.map(item => item.id));
    const extras = (PLANETARY_BODY_ADDITIONS_V1[system.id] ?? []).filter(item => !present.has(item.id));
    return extras.length ? Object.freeze({ ...system, bodies: Object.freeze([...system.bodies, ...extras]) }) : system;
  });
  return Object.freeze([...expanded, ...PLANETARY_SYSTEM_ADDITIONS_V1.filter(item => !ids.has(item.id))]);
}
export function extendPlanetarySectorsV1(base: readonly GalaxySectorRegistryEntry[]): readonly GalaxySectorRegistryEntry[] {
  const ids = new Set(base.map(item => item.id));
  return Object.freeze([...base, ...PLANETARY_SECTOR_ADDITIONS_V1.filter(item => !ids.has(item.id))]);
}
const allIdentities: readonly DestinationIdentityV1[] = [...HISTORICAL_IDENTITIES,
  ...addedBodies.map(({ systemId, entry }) => ({ bodyId: entry.id, systemId, name: entry.name, bodyType: entry.type,
    biome: entry.biome, missionId: null }))];
export const PLANETARY_DESTINATIONS_V1: readonly Readonly<PlanetaryDestinationV1>[] = Object.freeze(
  allIdentities.map(identity => {
    const profile = profileById.get(identity.bodyId);
    const access: PlanetaryAccessV1 = identity.missionId ? 'campaign-hunt' : profile ? 'survey-expedition' : 'orbital-only';
    return Object.freeze({ ...identity, origin: 'project-original' as const, access,
      surface: profile ? Object.freeze({ ...profile.surface }) : null,
      accessReason: access === 'campaign-hunt' ? 'Contrat historique ; progression de campagne conservée.'
        : access === 'survey-expedition' ? 'Reconnaissance locale avec deux approches, relevés et retour au vaisseau.'
        : 'Consultation orbitale ; aucun parcours de reconnaissance de surface associé à ce corps.' });
  }));
const destinationById = new Map(PLANETARY_DESTINATIONS_V1.map(entry => [entry.bodyId, entry]));
export function planetaryDestinationV1(bodyId: unknown): Readonly<PlanetaryDestinationV1> | null {
  return typeof bodyId === 'string' ? destinationById.get(bodyId) ?? null : null;
}
const countType = (type: GalaxyBodyType) => PLANETARY_DESTINATIONS_V1.filter(item => item.bodyType === type).length;
export const PLANETARY_DESTINATION_COUNTS_V1 = Object.freeze({
  bodies: PLANETARY_DESTINATIONS_V1.length,
  systems: new Set(PLANETARY_DESTINATIONS_V1.map(item => item.systemId)).size,
  sectors: 5 + PLANETARY_SECTOR_ADDITIONS_V1.length,
  planets: countType('planet'), moons: countType('moon'), stations: countType('station'),
  asteroidBelts: countType('asteroid-belt'), gasGiants: countType('gas-giant'), anomalies: countType('anomaly'),
  historicHunts: PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'campaign-hunt').length,
  surveyExpeditions: PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition').length,
  orbitalOnly: PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'orbital-only').length,
  terrainFamilies: new Set(SURVEY_PROFILES.map(item => item.surface.terrain)).size,
});

/** Verification reads the real assembled registry: counts alone cannot pass coverage. */
export function validatePlanetaryDestinationsV1(systems: readonly GalaxySystemRegistryEntry[],
  sectors: readonly GalaxySectorRegistryEntry[]): string[] {
  const errors: string[] = [], seenSystems = new Set<string>(), seenBodies = new Set<string>();
  const expectedTypes: Record<GalaxyBodyType, number> = { planet: 48, moon: 20, station: 13,
    'asteroid-belt': 5, 'gas-giant': 4, anomaly: 2 };
  const actualTypes: Record<GalaxyBodyType, number> = { planet: 0, moon: 0, station: 0,
    'asteroid-belt': 0, 'gas-giant': 0, anomaly: 0 };
  for (const system of systems) {
    if (seenSystems.has(system.id)) errors.push(`Système répété : ${system.id}`);
    seenSystems.add(system.id);
    const localBodies = new Map(system.bodies.map(item => [item.id, item]));
    for (const entry of system.bodies) {
      if (seenBodies.has(entry.id)) errors.push(`Corps répété : ${entry.id}`);
      seenBodies.add(entry.id);
      actualTypes[entry.type]++;
      const target = destinationById.get(entry.id);
      if (!target || target.systemId !== system.id || target.name !== entry.name || target.biome !== entry.biome ||
        target.bodyType !== entry.type) errors.push(`Identité non concordante : ${entry.id}`);
      if (target?.access === 'campaign-hunt' ? entry.missionPlanetName !== target.name || entry.status !== 'active'
        : entry.missionPlanetName !== null) errors.push(`Pont de mission non concordant : ${entry.id}`);
      if (target?.access === 'survey-expedition' && (entry.type !== 'planet' || !target.surface || target.missionId))
        errors.push(`Reconnaissance non concordante : ${entry.id}`);
      if (entry.type === 'moon') {
        const parent = entry.orbitalMotion?.parentBodyId ? localBodies.get(entry.orbitalMotion.parentBodyId) : undefined;
        if (!parent || !['planet', 'gas-giant'].includes(parent.type)) errors.push(`Parent de lune absent ou invalide : ${entry.id}`);
      } else if (entry.orbitalMotion?.parentBodyId) errors.push(`Parent réservé aux lunes : ${entry.id}`);
      if (!entry.orbitalMotion || !Number.isFinite(entry.orbitalMotion.periodGameMs) || entry.orbitalMotion.periodGameMs <= 0)
        errors.push(`Mouvement orbital absent ou invalide : ${entry.id}`);
    }
  }
  for (const entry of PLANETARY_DESTINATIONS_V1) if (!seenBodies.has(entry.bodyId)) errors.push(`Destination sans corps : ${entry.bodyId}`);
  const seenSectors = new Set<string>(), membership = new Map<string, number>();
  for (const sector of sectors) {
    if (seenSectors.has(sector.id)) errors.push(`Secteur répété : ${sector.id}`);
    seenSectors.add(sector.id);
    for (const placement of sector.systems) {
      if (!seenSystems.has(placement.systemId)) errors.push(`Système de secteur inconnu : ${placement.systemId}`);
      membership.set(placement.systemId, (membership.get(placement.systemId) ?? 0) + 1);
    }
  }
  for (const id of seenSystems) if (membership.get(id) !== 1) errors.push(`Appartenance sectorielle non unique : ${id}`);
  if (systems.length !== 18 || sectors.length !== 7 || seenBodies.size !== 92) errors.push('Le catalogue doit contenir 92 corps, 18 systèmes et 7 secteurs.');
  for (const type of Object.keys(expectedTypes) as GalaxyBodyType[]) if (actualTypes[type] !== expectedTypes[type])
    errors.push(`Nombre de corps ${type} : ${actualTypes[type]} au lieu de ${expectedTypes[type]}`);
  if (destinationById.size !== 92 || SURVEY_PROFILES.length !== 40 || profileById.size !== 40 ||
    PLANETARY_DESTINATION_COUNTS_V1.terrainFamilies !== 12 || PLANETARY_DESTINATION_COUNTS_V1.historicHunts !== 8)
    errors.push('Les identités, les 40 profils, les 12 terrains ou les huit chasses historiques sont incomplets.');
  for (const profile of SURVEY_PROFILES) {
    const target = destinationById.get(profile.bodyId);
    if (target?.access !== 'survey-expedition' || target.systemId !== profile.systemId || target.name !== profile.name ||
      target.biome !== profile.biome || Object.values(profile.surface).some(value => !value.trim()) ||
      profile.surface.lowRoute === profile.surface.highRoute) errors.push(`Profil incomplet : ${profile.bodyId}`);
  }
  return errors;
}
