import type { MissionId } from "../types";
import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
import { ecologyV8EnemyForId } from "../ecologyV8";
import { TROPHY_WALL_HUNTS_V5 } from "./trophyWallHuntsV5";
import { trophyWallPreyV5 } from "./trophyWallPreyV5";

/**
 * Original instanced hunt sites. All coordinates anchor to an existing body.
 * Film references are deliberately saved *training memories*, NOT a claim that
 * the movie's characters are alive, cloned, killed twice, or present here.
 *
 * The species ids already exist in ecology V8 and have native sprite slots.
 * A screen-accurate likeness is a separate art audit, not implied by the id.
 */
export type SpaceHuntKindV4 = "planet" | "station" | "derelict" | "memory" | "ship";
export type SpaceHuntReferenceV4 = "none" | "badlands" | "predator-2" | "avp-2004" | "predators-2010"
  | "avpr-2007" | "avp2-primal-hunt";

export interface SpaceHuntSiteV4 {
  id: string;
  title: string;
  systemId: string;
  anchorBodyId: string;
  kind: SpaceHuntKindV4;
  /** A real, previously-authored mission provides mechanics and geometry. */
  hostMissionId: MissionId;
  waveSpeciesId: string;
  bossSpeciesId: string;
  description: string;
  location: string;
  objective: string;
  reference: SpaceHuntReferenceV4;
  /** Historic records are simulations, not interstellar travel to their era. */
  referenceYear: number | null;
  difficulty: 1 | 2 | 3 | 4;
  original: boolean;
  /** A source skull, only for playable ANALOGUE memory training scenarios. */
  trophySkullId?: string;
  /** A full native boarding class; allowed only on these authored sites. */
  shipClassId?: string;
  /** Verified in-game epoch. An archive year never unlocks a future ship. */
  requiredEra?: readonly [minYear: number, maxYear: number];
}

export const SPACE_HUNT_SITES_V4: readonly SpaceHuntSiteV4[] = Object.freeze([
  {
    id: "sh-oseris-amber", title: "L'embuscade de l'ambre",
    systemId: "system-oseris", anchorBodyId: "planet-oseris-iv",
    kind: "planet", hostMissionId: "jungle-vey",
    waveSpeciesId: "oseris-iv--canopy-razorwing", bossSpeciesId: "oseris-iv--amber-jaw-stalker",
    description: "Chasse d'embuscade au milieu des lianes prédatrices d'Oseris-IV. Repérer le mâle dominant avant d'entrer dans son territoire.",
    location: "Oseris-IV · canopée méridionale", objective: "Traquer un prédateur adulte et extraire le dossier de chasse.",
    reference: "none", referenceYear: null, difficulty: 2, original: true,
  },
  {
    id: "sh-nivalis-frost", title: "Les traques de la couronne froide",
    systemId: "system-nivalis", anchorBodyId: "planet-nivalis-k",
    kind: "planet", hostMissionId: "ice-cryostalker",
    waveSpeciesId: "nivalis-k--snow-prowler", bossSpeciesId: "nivalis-k--cryostalker-alpha-spawn",
    description: "Meute cryogénique de la banquise. Thermographie, pistes sous la neige et repli sous les aurores.",
    location: "Nivalis-K · glaces hautes", objective: "Débusquer l'Alpha cryogénique en respectant les traces de la meute.",
    reference: "none", referenceYear: null, difficulty: 3, original: true,
  },
  {
    id: "sh-cinder-hounds", title: "Les molosses des scories",
    systemId: "system-cinder", anchorBodyId: "planet-cinder-12",
    kind: "planet", hostMissionId: "volcano-bad-blood",
    waveSpeciesId: "cinder-12--ember-crawler", bossSpeciesId: "cinder-12--hell-hound-stalker",
    description: "Des molosses extraterrestres rôdent dans les cendres. Cette espèce originale évoque les chiens de chasse de la franchise sans remplacer leurs individus.",
    location: "Cinder-12 · failles volcaniques", objective: "Observer les trajectoires des molosses et défier le dominant.",
    reference: "predators-2010", referenceYear: 2010, difficulty: 3, original: true,
  },
  {
    id: "sh-naraka-delta", title: "Le roi des marais noirs",
    systemId: "system-naraka", anchorBodyId: "planet-naraka-delta",
    kind: "planet", hostMissionId: "swamp-hydra",
    waveSpeciesId: "naraka-delta--bog-stalker", bossSpeciesId: "naraka-delta--delta-hydra-juvenile",
    description: "Marais corrosif abritant une hydre agressive. L'honneur impose de vérifier que la bête chasse réellement.",
    location: "Naraka-Delta · chenaux acides", objective: "Suivre l'hydre adulte et extraire le relevé des chenaux.",
    reference: "none", referenceYear: null, difficulty: 3, original: true,
  },
  {
    id: "sh-serekh-sand", title: "Sous les dunes de verre",
    systemId: "system-serekh", anchorBodyId: "planet-serekh-9",
    kind: "planet", hostMissionId: "desert-sandmaw",
    waveSpeciesId: "serekh-9--glass-scorpion", bossSpeciesId: "serekh-9--sandmaw-juvenile",
    description: "Une faille révèle les pistes du Sandmaw et ses scorpions de verre. Chasse dans les vents abrasifs.",
    location: "Serekh-9 · erg du verre", objective: "Affronter le Sandmaw et sortir des dunes avant la tempête.",
    reference: "none", referenceYear: null, difficulty: 3, original: true,
  },
  {
    id: "sh-pelagos-reef", title: "L'appel du léviathan",
    systemId: "system-pelagos", anchorBodyId: "planet-pelagos-m",
    kind: "planet", hostMissionId: "ocean-leviathan",
    waveSpeciesId: "pelagos-m--reef-stalker", bossSpeciesId: "pelagos-m--leviathan-spawn",
    description: "Archipel de récifs, marées dangereuses et créatures abyssales. Ne pas chasser les animaux sans défense.",
    location: "Pelagos-M · archipel abyssal", objective: "Identifier le grand prédateur et rejoindre le point d'extraction.",
    reference: "none", referenceYear: null, difficulty: 4, original: true,
  },
  {
    id: "sh-mycora-spores", title: "La mémoire des sporophores",
    systemId: "system-mycora", anchorBodyId: "planet-mycora-v",
    kind: "planet", hostMissionId: "fungal-hivemind",
    waveSpeciesId: "mycora-v--spore-hound", bossSpeciesId: "mycora-v--hive-avatar",
    description: "Le réseau fongique surveille chaque pas. Les proies se coordonnent entre elles sur les terrasses de spores.",
    location: "Mycora-V · canopée fongique", objective: "Couper la route au gardien fongique et quitter les spores.",
    reference: "none", referenceYear: null, difficulty: 4, original: true,
  },
  {
    id: "sh-acheron-guard", title: "Le gardien des dalles",
    systemId: "system-acheron", anchorBodyId: "planet-acheron-sigma",
    kind: "planet", hostMissionId: "ruins-ancient-guardian",
    waveSpeciesId: "acheron-sigma--sentinel-drone", bossSpeciesId: "acheron-sigma--ancient-guardian",
    description: "Automates et fauves de la mégalopole ruinée. Un combat technique, non une prise de prisonniers civils.",
    location: "Acheron-Sigma · cryptes métalliques", objective: "Neutraliser le gardien défensif et archiver son protocole.",
    reference: "none", referenceYear: null, difficulty: 4, original: true,
  },
  {
    id: "sh-kaail-herd", title: "Le verrou de la harde",
    systemId: "system-kaail", anchorBodyId: "station-herd-sanctuary",
    kind: "station", hostMissionId: "jungle-vey",
    waveSpeciesId: "oseris-iv--mist-pouncer", bossSpeciesId: "oseris-iv--amber-jaw-stalker",
    description: "Des prédateurs d'enclos se sont échappés des modules de stase. Défendre les salles et épargner les animaux paisibles.",
    location: "Sanctuaire de Harde · modules de confinement", objective: "Neutraliser le prédateur qui a forcé les sas d'accès.",
    reference: "none", referenceYear: null, difficulty: 3, original: true,
  },
  {
    id: "sh-vardos-wreck", title: "Les automates du chantier",
    systemId: "system-vardos", anchorBodyId: "station-vardos-shipyard",
    kind: "station", hostMissionId: "jungle-vey",
    waveSpeciesId: "acheron-sigma--sentinel-drone", bossSpeciesId: "acheron-sigma--ancient-guardian",
    description: "Intervention ponctuelle dans un atelier verrouillé pour repousser des automates anciens. Aucun droit de propriété sur les coques.",
    location: "Chantier Vardos · atelier dépressurisé", objective: "Traverser les sas industriels et désactiver le gardien.",
    reference: "none", referenceYear: null, difficulty: 3, original: true,
  },
  {
    id: "sh-pilgrim-parasite", title: "La cale du Pèlerin",
    systemId: "system-serekh", anchorBodyId: "station-pilgrim-relay",
    kind: "station", hostMissionId: "jungle-vey",
    waveSpeciesId: "serekh-9--fossil-parasite", bossSpeciesId: "serekh-9--desert-temple-guardian",
    description: "Une cale vide du relais neutre émet des signaux organiques. Les marchands et civils restent hors de l'épreuve.",
    location: "Relais du Pèlerin · cale scellée", objective: "Éliminer la menace non humaine sans toucher aux marchands.",
    reference: "none", referenceYear: null, difficulty: 2, original: true,
  },
  {
    id: "sh-derelict-ice", title: "Épave des veilleurs",
    systemId: "system-nivalis", anchorBodyId: "moon-kite",
    kind: "derelict", hostMissionId: "jungle-vey",
    waveSpeciesId: "nivalis-k--rime-automaton", bossSpeciesId: "nivalis-k--mining-exosuit",
    description: "Épave originale sans équipage près d'une lune froide. Des automates protègent ses archives ; ce n'est pas un vaisseau officiel d'un personnage historique.",
    location: "Lune Kite · épave anonyme", objective: "Traverser les coursives, neutraliser la sécurité et ressortir.",
    reference: "none", referenceYear: null, difficulty: 3, original: true,
  },
  {
    id: "sh-derelict-spore", title: "Le vaisseau aux spores",
    systemId: "system-mycora", anchorBodyId: "anomaly-spore-drift",
    kind: "derelict", hostMissionId: "jungle-vey",
    waveSpeciesId: "mycora-v--spore-hound", bossSpeciesId: "mycora-v--hive-avatar",
    description: "Un transport d'origine non identifiée dérive près des spores. Des bêtes ont envahi les coursives vides.",
    location: "Mycora · transport dérivant", objective: "Isoler les nuisibles organiques et extraire le rapport.",
    reference: "none", referenceYear: null, difficulty: 4, original: true,
  },
  {
    id: "sh-derelict-badblood", title: "Coque profanée",
    systemId: "system-cinder", anchorBodyId: "moon-pyre",
    kind: "derelict", hostMissionId: "volcano-bad-blood",
    waveSpeciesId: "cinder-12--bad-blood-initiate", bossSpeciesId: "cinder-12--bad-blood-duelist",
    description: "Un vaisseau abandonné par des parias. Le duel ne crée pas automatiquement un mandat judiciaire Enforcer.",
    location: "Pyre · coque profanée", objective: "Vaincre le chef armé qui bloque le retour à l'écoutille.",
    reference: "none", referenceYear: null, difficulty: 4, original: true,
  },
  {
    id: "sh-echo-genna-bison", title: "Écho : les os de Genna",
    systemId: "system-kaail", anchorBodyId: "station-herd-sanctuary",
    kind: "memory", hostMissionId: "desert-sandmaw",
    waveSpeciesId: "serekh-9--glass-scorpion", bossSpeciesId: "serekh-9--boneback-carrier",
    description: "Simulation de biomask faisant écho au bison osseux de Badlands. Cible : espèce analogue originale de Serekh, PAS l'individu du film.",
    location: "Sanctuaire de Harde · salle de mémoire", objective: "Étudier un herbivore cuirassé adulte devenu territorial.",
    reference: "badlands", referenceYear: null, difficulty: 2, original: true,
  },
  {
    id: "sh-echo-genna-kalisk", title: "Écho : la bête inépuisable",
    systemId: "system-kaail", anchorBodyId: "station-herd-sanctuary",
    kind: "memory", hostMissionId: "ice-cryostalker",
    waveSpeciesId: "nivalis-k--rime-claw", bossSpeciesId: "nivalis-k--kalisk-juvenile",
    description: "Épreuve simulée avec le Kalisk juvénile de Nivalis présent dans le bestiaire du jeu ; n'est PAS le Kalisk adulte de Genna, ni Bud.",
    location: "Sanctuaire de Harde · chambre cryomémoire", objective: "Résister à un prédateur régénérant dans une simulation d'archives.",
    reference: "badlands", referenceYear: null, difficulty: 4, original: true,
  },
  {
    id: "sh-echo-avp-rite", title: "Écho : les trois lames",
    systemId: "system-serekh", anchorBodyId: "station-pilgrim-relay",
    kind: "memory", hostMissionId: "ruins-ancient-guardian",
    waveSpeciesId: "acheron-sigma--temple-xeno", bossSpeciesId: "acheron-sigma--temple-xeno",
    description: "Rite holographique évoquant la pyramide d'AVP (2004). Drone anonyme du bestiaire, pas Grid, Scar ou la Reine du film ressuscités.",
    location: "Relais du Pèlerin · archives des rites", objective: "Affronter une menace de ruche sous les murs mobiles d'une simulation.",
    reference: "avp-2004", referenceYear: 2004, difficulty: 4, original: true,
  },
  {
    id: "sh-echo-pred2-heat", title: "Écho : la traque dans la chaleur",
    systemId: "system-serekh", anchorBodyId: "station-pilgrim-relay",
    kind: "memory", hostMissionId: "jungle-vey",
    waveSpeciesId: "oseris-iv--owlf-counterhunter", bossSpeciesId: "oseris-iv--owlf-counterhunter",
    description: "Simulation inspirée de la chaleur et du piège de l'abattoir de Predator 2 (1997). Opposants holographiques armés et anonymes, sans victimes historiques réinventées.",
    location: "Relais du Pèlerin · reconstitution de chasse 1997",
    objective: "Déjouer un piège thermique sans frapper les spectateurs désarmés.",
    reference: "predator-2", referenceYear: 1997, difficulty: 3, original: true,
  },
  {
    id: "sh-echo-game-preserve", title: "Écho : la meute de la réserve",
    systemId: "system-kaail", anchorBodyId: "station-herd-sanctuary",
    kind: "memory", hostMissionId: "volcano-bad-blood",
    waveSpeciesId: "cinder-12--ember-crawler", bossSpeciesId: "cinder-12--hell-hound-stalker",
    description: "Épreuve de meute inspirée des Hell-Hounds de Predators (2010), avec la variante originale de Cinder déjà dessinée dans le jeu.",
    location: "Sanctuaire de Harde · simulation de meute",
    objective: "Affronter le dominant dans un environnement contrôlé sans tuer de younglings.",
    reference: "predators-2010", referenceYear: 2010, difficulty: 3, original: true,
  },
  {
    id: "sh-future-marine-escort", title: "L'escorte des frontières",
    systemId: "system-vardos", anchorBodyId: "station-vardos-shipyard",
    kind: "ship", hostMissionId: "jungle-vey", shipClassId: "escorte-coloniale",
    waveSpeciesId: "oseris-iv--vey-jungle-marine", bossSpeciesId: "oseris-iv--corporate-juggernaut",
    description: "Patrouilleur militaire humain original d'une époque future compatible avec les USCM. L'escorte est armée ; aucun civil ni marine historique nommé n'est ajouté au film.",
    location: "Vardos · escorte militaire interstellaire",
    objective: "Passer les sas, la soute, l'armurerie et la passerelle ; défier les soldats armés et regagner le vaisseau.",
    reference: "none", referenceYear: null, requiredEra: [2179, 2204], difficulty: 4, original: true,
  },
  {
    id: "sh-future-synth-freighter", title: "Le transport des automates",
    systemId: "system-pelagos", anchorBodyId: "station-watcher-platform",
    kind: "ship", hostMissionId: "jungle-vey", shipClassId: "transport-synth",
    waveSpeciesId: "acheron-sigma--sentinel-drone", bossSpeciesId: "acheron-sigma--war-construct",
    description: "Transport civil original désormais isolé et contrôlé par des systèmes de sécurité hors service. Aucun équipage civil n'est une proie.",
    location: "Pelagos · transport de récupération autonome",
    objective: "Neutraliser les robots hostiles, accéder au réacteur puis extraire les données de navigation.",
    reference: "none", referenceYear: null, requiredEra: [2104, 2385], difficulty: 3, original: true,
  },
  {
    id: "sh-renegade-scout", title: "Le rôdeur brouilleur",
    systemId: "system-cinder", anchorBodyId: "moon-pyre",
    kind: "ship", hostMissionId: "volcano-bad-blood", shipClassId: "brouilleur-renegat",
    waveSpeciesId: "cinder-12--bad-blood-initiate", bossSpeciesId: "cinder-12--bad-blood-duelist",
    description: "Rôdeur original abandonné par des parias armés, remobilisé pour une chasse d'abordage. La criminalité Yautja se décide par jugement réel, pas par silhouette.",
    location: "Pyre · rôdeur renégat capturé",
    objective: "Traverser les passerelles, éviter les pièges, affronter le meneur et sortir par le sas de sécurité.",
    reference: "none", referenceYear: null, difficulty: 4, original: true,
  },
  ...TROPHY_WALL_HUNTS_V5,
]);

export const SPACE_HUNT_SITE_BY_ID_V4: ReadonlyMap<string, SpaceHuntSiteV4> =
  new Map(SPACE_HUNT_SITES_V4.map(site => [site.id, site]));
export const spaceHuntSiteV4 = (id: string) => SPACE_HUNT_SITE_BY_ID_V4.get(id) ?? null;
export const spaceHuntSitesInV4 = (systemId: string) =>
  SPACE_HUNT_SITES_V4.filter(site => site.systemId === systemId);

/** Strict data audit, callable from tests and the build pipeline. */
export function auditSpaceHuntSitesV4(): readonly string[] {
  const issues: string[] = [];
  if (new Set(SPACE_HUNT_SITES_V4.map(site => site.id)).size !== SPACE_HUNT_SITES_V4.length)
    issues.push("duplicate site ID");
  for (const site of SPACE_HUNT_SITES_V4) {
    const system = GALAXY_SYSTEM_REGISTRY.find(item => item.id === site.systemId);
    if (!system?.bodies.some(body => body.id === site.anchorBodyId))
      issues.push(site.id + ": missing body in source system");
    const boss = ecologyV8EnemyForId(site.bossSpeciesId);
    const wave = ecologyV8EnemyForId(site.waveSpeciesId);
    if (!boss || boss.category === "flora") issues.push(site.id + ": invalid boss species");
    if (!wave || wave.category === "flora") issues.push(site.id + ": invalid wave species");
    if (site.kind === "station" || site.kind === "memory") {
      if (!system?.bodies.some(body => body.id === site.anchorBodyId && body.type === "station"))
        issues.push(site.id + ": station/memory must anchor a real station");
    }
    if (site.kind === "memory" && site.reference === "none")
      issues.push(site.id + ": archive mission needs a reference");
    if (site.trophySkullId && !trophyWallPreyV5(site.trophySkullId))
      issues.push(site.id + ": referenced wall skull is not in the source catalogue");
    if (site.kind === "ship" && !site.shipClassId)
      issues.push(site.id + ": a physical ship requires a registered boarding class");
    if (site.requiredEra && (!Number.isSafeInteger(site.requiredEra[0]) ||
      !Number.isSafeInteger(site.requiredEra[1]) || site.requiredEra[0] > site.requiredEra[1]))
      issues.push(site.id + ": invalid era window");
    if (site.kind !== "memory" && site.reference === "badlands" && site.referenceYear !== null)
      issues.push(site.id + ": unproven future canonical year");
  }
  return issues;
}
