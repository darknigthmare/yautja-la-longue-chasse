import { trophyWallPreyV5, type TrophyWallPreyV5 } from "./trophyWallPreyV5";

/**
 * Gameplay forecasts for ORIGINAL LIVING ANALOGUES of mystery skulls.
 * These are NOT confirmed statistics of a film species, and do not award
 * the canonical wall's physical skull to the player.
 */
export interface TrophyWallGameplayProfileV5 {
  skullId: string;
  rank: 1 | 2 | 3 | 4;
  level: number;
  health: number;
  armor: number;
  stamina: number;
  moveSpeed: number;
  meleeDamage: number;
  projectileDamage: number;
  detectionRange: number;
  tracking: number;
  stealth: number;
  thermalSignature: number;
  acidResistance: number;
  toxinResistance: number;
  energyResistance: number;
  staggerResistance: number;
  fleeThreshold: number;
  phases: readonly ["observation", "traque", "affrontement"];
  attacks: readonly string[];
  counterplay: string;
  combatStyle: TrophyWallPreyV5["gameplayArchetype"];
  /** This is an analysis task; it is not a loot or trophy guarantee. */
  trophyStudy: string;
}

const patterns = {
  stalker: { health: 0.9, armor: 0.8, speed: 1.15, damage: 1.05, detect: 1.35,
    attacks: ["embuscade", "morsure", "bond"], counter: "Lire les traces, détecter le camouflage et ne pas le suivre dans son embuscade." },
  tank: { health: 1.4, armor: 1.5, speed: 0.72, damage: 1.3, detect: 0.75,
    attacks: ["charge blindée", "balayage massif", "écrasement"], counter: "Viser les articulations après la charge, puis frapper les zones dépourvues d'armure." },
  runner: { health: 0.8, armor: 0.55, speed: 1.45, damage: 0.8, detect: 1.12,
    attacks: ["harcèlement", "saut latéral", "attaque en meute"], counter: "Éviter de se laisser encercler et déclencher des pièges sur les couloirs de chasse." },
  flying: { health: 0.85, armor: 0.65, speed: 1.4, damage: 1.05, detect: 1.25,
    attacks: ["piqué", "vol stationnaire", "serres"], counter: "Suivre l'ombre au sol avant le plongeon et profiter de la fenêtre d'atterrissage." },
  hive: { health: 1.15, armor: 1.1, speed: 1.15, damage: 1.12, detect: 1.2,
    attacks: ["attaque coordonnée", "charge", "fente acide"], counter: "Isoler un individu ; éviter la mêlée prolongée et les projectiles de plasma indiscriminés." },
  human: { health: 0.75, armor: 0.65, speed: 1.03, damage: 0.78, detect: 0.92,
    attacks: ["tir de suppression", "repli", "couverture"], counter: "Épargner les civils et les personnes sans arme : seules des proies combattantes sont autorisées." },
  boss: { health: 1.6, armor: 1.45, speed: 0.95, damage: 1.42, detect: 1.22,
    attacks: ["charge d'apex", "onde de choc", "contre-attaque"], counter: "Identifier les télégraphes, économiser les charges et exploiter les ouvertures après un coup lourd." },
} as const;

export function trophyWallGameplayProfileV5(skullId: string): TrophyWallGameplayProfileV5 | null {
  const prey = trophyWallPreyV5(skullId);
  if (!prey || !prey.playableAnalogue || prey.gameplayArchetype === "human") return null;
  const type = prey.gameplayArchetype;
  const layout = patterns[type];
  const rank = prey.threat;
  const level = Math.min(60, rank * 9 + (type === "boss" ? 12 : type === "hive" ? 6 : 0));
  const stats = (base: number, scalar: number, factor = 1) =>
    Math.max(1, Math.round(base * scalar * factor));
  return {
    skullId: prey.id,
    rank,
    level,
    health: stats(115, layout.health, rank * 1.2),
    armor: stats(21, layout.armor, 0.65 + rank * 0.22),
    stamina: stats(80, layout.speed, 0.55 + rank * 0.19),
    moveSpeed: stats(96, layout.speed, 0.72 + rank * 0.12),
    meleeDamage: stats(9, layout.damage, 0.5 + rank * 0.33),
    projectileDamage: type === "runner" || type === "tank" ? 0
      : stats(6, layout.damage, 0.5 + rank * 0.32),
    detectionRange: stats(185, layout.detect, 0.6 + rank * 0.14),
    tracking: Math.min(100, stats(17, layout.detect, rank)),
    stealth: Math.min(100, type === "stalker" || type === "runner" ? 35 + rank * 12 : 8 + rank * 4),
    thermalSignature: type === "hive" ? 12 : type === "tank" ? 89 : type === "stalker" ? 45 : 60,
    acidResistance: type === "hive" ? 85 : 12 + rank * 6,
    toxinResistance: type === "tank" ? 85 : 24 + rank * 8,
    energyResistance: type === "boss" ? 72 : 15 + rank * 10,
    staggerResistance: Math.min(100, stats(14, layout.armor, rank)),
    fleeThreshold: type === "runner" ? 24 : type === "hive" || type === "boss" ? 0 : 13,
    phases: ["observation", "traque", "affrontement"],
    attacks: layout.attacks,
    counterplay: layout.counter,
    combatStyle: type,
    trophyStudy: "Morphologie du crâne, angles de morsure et estimation d'une espèce analogue du bestiaire V8.",
  };
}
