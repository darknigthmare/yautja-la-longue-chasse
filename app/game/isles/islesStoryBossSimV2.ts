/**
 * The Isles V2 · a deterministic simulation of the boss fights (decision of 13 December 2026: « boss : simulation puis
 * navigateur »). The values of app/game/data/islesBossesV1.json « n'ont pas encore été jouées »
 * (docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, section 8): this module plays them, many times, with the real engine
 * (islesBossV1) against a hunter driven by a simple rule, and says whether each boss can be beaten and is dangerous.
 * Data: app/game/data/islesStoryV2.json, `bossSim`.
 * Lot AD (19 December 2026): the simulation now plays every boss that runs on islesBossV1 (the siege's major and Mara
 * la Grise too) against three hunters, within the bounds of `bossSim.bounds` (tests/isles-lot-ad-boss-jouables.test.mjs);
 * Hale's aim was lowered so that a skilled hunter wins (docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md, § 3).
 *
 * It measures the numbers, not the feel: a browser session is still needed after it. Pure and deterministic: the same
 * rules, boss, profile and seed give the same fight (the boss draws from its own seeded generator, the hunter from another).
 */
import {createIslesBossV1, createIslesHeatV1, stepIslesBossV1, stepIslesHeatV1, type IslesBossesRulesV1, type IslesBossInputV1, type IslesBossWeaponV1} from "./islesBossV1";

/** The hunter of the simulation: the `player` values of the free hunt, and his speed. */
export interface IslesStorySimHunterV2 {
  health: number; regenPerSecond: number; regenDelay: number;
  strikeDamage: number; strikeRange: number; strikeSeconds: number;
  plasmaDamage: number; plasmaRange: number; plasmaSeconds: number; plasmaHeat: number; plasmaCoolPerSecond: number; plasmaOverheat: number;
  speed: number;
}

/** How the hunter is played. */
export interface IslesStorySimProfileV2 {
  cloaked: boolean;
  /** Share of the steps he is moving (a moving target is harder to hit). */
  movingShare: number;
  strikeHitRate: number; plasmaHitRate: number;
  /** He aims at the part to destroy while a phase needs it; he climbs above the gas after `gasReactionSeconds`. */
  aimsPart: boolean; climbsGas: boolean; gasReactionSeconds: number;
  /** Under this share of his health he falls back `retreatMeters` from the arena until he is back above `returnAbove`. */
  retreatBelow: number; returnAbove: number; retreatMeters: number;
  plasmaKeepMeters: number;
  /** With a heat gauge: under `warmBelow` of it he goes to the source of heat, and stays until `warmTo` of it (0: never). */
  warmBelow: number; warmTo: number;
}

export interface IslesStorySimScenarioV2 { weapon: IslesBossWeaponV1; heat: boolean; blizzard?: boolean;
  /** Metres from the arena to a source of heat (the fall-back point when the scenario has a heat gauge). */
  sourceMeters?: number }

/** Lot AD: the bounds a simulated boss fight must stay in. `bosses`: every boss played; the skilled profile wins often enough
 * (`criteria.beatable.minWinRate`), in `skilledMinSeconds` to `skilledMaxSeconds` on average, losing `skilledMinDamageShare`
 * to `skilledMaxDamageShare` of his health; the clumsy profile loses at least `clumsyMinLosses` fights of the `seeds`. */
export interface IslesStoryBossSimBoundsV2 {
  bosses: string[];
  skilledProfile: string; skilledMinSeconds: number; skilledMaxSeconds: number; skilledMinDamageShare: number; skilledMaxDamageShare: number;
  clumsyProfile: string; clumsyMinLosses: number;
}

export interface IslesStoryBossSimRulesV2 {
  dt: number; maxSeconds: number; seeds: number; startMeters: number;
  hunter: IslesStorySimHunterV2;
  profiles: Record<string, IslesStorySimProfileV2>;
  scenarios: Record<string, IslesStorySimScenarioV2>;
  criteria: {beatable: {profile: string; minWinRate: number}; dangerous: {profile: string; minDamageShare: number; carelessProfile: string; carelessMinDamageShare: number; carelessMaxWinRate: number}};
  /** Lot AD: absent in rules written before it. */
  bounds?: IslesStoryBossSimBoundsV2;
}

/** One fight: how it ended, how long it took, the damage the hunter took (in all, and as a share of his health), his lowest
 * health, and the phase the boss was in at the end. */
export interface IslesStorySimFightV2 { outcome: "win" | "loss" | "timeout"; seconds: number; damageTaken: number; damageShare: number; lowestHealth: number; phase: number }

/** Many fights of one boss with one profile. */
export interface IslesStorySimReportV2 {
  boss: string; profile: string; fights: number;
  wins: number; losses: number; timeouts: number; winRate: number;
  meanSeconds: number; meanDamageShare: number; lowestHealth: number;
}

function mulberry(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let v = Math.imul(a ^ (a >>> 15), 1 | a);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One simulated fight. The hunter starts `startMeters` from the boss. Each step he chooses a distance (blade range, plasma
 * range while he aims at a part or stands above the gas, far away while he falls back), walks toward it at his speed, strikes
 * or fires when he can, and takes what the boss and the cold give him. He wins when the boss is defeated or brought to its
 * final choice; he loses when his health is gone; the fight times out after `maxSeconds`.
 */
export function simulateIslesStoryBossFightV2(bosses: IslesBossesRulesV1, sim: IslesStoryBossSimRulesV2, bossId: string, profileId: string, seed: number): IslesStorySimFightV2 {
  const def = bosses.bosses[bossId], profile = sim.profiles[profileId], H = sim.hunter;
  const scenario: IslesStorySimScenarioV2 = sim.scenarios[bossId] ?? {weapon: "blade", heat: false};
  if (!def) throw new Error("islesStoryBossSimV2: boss inconnu " + bossId);
  if (!profile) throw new Error("islesStoryBossSimV2: profil inconnu " + profileId);
  const random = mulberry(seed ^ 0x51ed270b);
  let boss = createIslesBossV1(bosses, bossId, {x: 0, y: 0, z: 0}, seed);
  let heat = scenario.heat ? createIslesHeatV1(bosses.heat) : null;
  const hunter = {x: sim.startMeters, y: 0, z: 0};
  let health = H.health, lowest = health, taken = 0, sinceHurt = Infinity, strikeWait = 0, plasmaWait = 0, plasmaHeat = 0, gasSeconds = 0, retreating = false, warming = false;
  for (let seconds = 0; seconds < sim.maxSeconds; seconds += sim.dt) {
    const dt = sim.dt, phase = def.phases[Math.max(0, boss.phase)];
    const part = profile.aimsPart && phase.until.part !== undefined && (boss.parts[phase.until.part] ?? 0) > 0 ? phase.until.part : null;
    gasSeconds = boss.gas ? gasSeconds + dt : 0;
    const perched = boss.gas && profile.climbsGas && gasSeconds >= profile.gasReactionSeconds;
    if (health <= profile.retreatBelow * H.health) retreating = true;
    else if (health >= profile.returnAbove * H.health) retreating = false;
    if (heat && heat.heat <= profile.warmBelow * bosses.heat.max && profile.warmBelow > 0) warming = true;
    else if (!heat || heat.heat >= profile.warmTo * bosses.heat.max) warming = false;
    const cold = warming && scenario.sourceMeters !== undefined;
    const fallBack = (retreating && !boss.doorsClosed) || cold;
    // Where he wants to stand, measured from the boss (or, falling back, from the arena).
    const dx = hunter.x - boss.x, dz = hunter.z - boss.z, away = Math.hypot(dx, dz) || 1e-6;
    const usePlasma = part !== null || perched || scenario.weapon === "plasma";
    const wanted = usePlasma ? Math.min(profile.plasmaKeepMeters, H.plasmaRange - 1) : H.strikeRange * 0.8;
    let moved = false;
    if (fallBack) {
      const goal = cold && scenario.sourceMeters !== undefined ? scenario.sourceMeters : profile.retreatMeters;
      const from = Math.hypot(hunter.x, hunter.z) || 1e-6, stride = Math.min(H.speed * dt, Math.abs(goal - from));
      if (stride > 1e-6) { const sign = goal > from ? 1 : -1; hunter.x += hunter.x / from * stride * sign; hunter.z += hunter.z / from * stride * sign; moved = true; }
    } else if (!perched && Math.abs(away - wanted) > 0.05) {
      const stride = Math.min(H.speed * dt, Math.abs(away - wanted)), sign = away > wanted ? -1 : 1;
      hunter.x += dx / away * stride * sign; hunter.z += dz / away * stride * sign; moved = true;
    }
    hunter.y = perched && phase.gas ? phase.gas.safeHeight : 0;
    const distance = Math.hypot(hunter.x - boss.x, hunter.z - boss.z);
    // His blows.
    const hits: IslesBossInputV1["hits"] = [];
    strikeWait = Math.max(0, strikeWait - dt); plasmaWait = Math.max(0, plasmaWait - dt); plasmaHeat = Math.max(0, plasmaHeat - H.plasmaCoolPerSecond * dt);
    if (boss.status === "fighting" && !fallBack) {
      if (usePlasma) {
        if (distance <= H.plasmaRange && plasmaWait <= 0 && plasmaHeat + H.plasmaHeat <= H.plasmaOverheat) {
          plasmaWait = H.plasmaSeconds; plasmaHeat += H.plasmaHeat;
          if (random() < profile.plasmaHitRate) hits.push({damage: H.plasmaDamage, weapon: "plasma", ...(part ? {target: part} : {})});
        }
      } else if (distance <= H.strikeRange && strikeWait <= 0) {
        strikeWait = H.strikeSeconds;
        if (random() < profile.strikeHitRate) hits.push({damage: H.strikeDamage, weapon: "blade", ...(part ? {target: part} : {})});
      }
    }
    const moving = moved || random() < profile.movingShare;
    const out = stepIslesBossV1(bosses, boss, {hunter: {...hunter}, cloaked: profile.cloaked, moving, hits}, dt);
    boss = out.state;
    let hurt = out.hunterDamage;
    if (heat) {
      const near = scenario.sourceMeters !== undefined && Math.abs(Math.hypot(hunter.x, hunter.z) - scenario.sourceMeters) < 1;
      const cooled = stepIslesHeatV1(bosses.heat, heat, {exposed: true, blizzard: scenario.blizzard === true, nearSource: near, dt});
      heat = cooled.state; hurt += cooled.damage;
    }
    if (hurt > 0) { health -= hurt; taken += hurt; sinceHurt = 0; lowest = Math.min(lowest, health); }
    else { sinceHurt += dt; if (sinceHurt >= H.regenDelay) health = Math.min(H.health, health + H.regenPerSecond * dt); }
    const done = (outcome: IslesStorySimFightV2["outcome"]): IslesStorySimFightV2 =>
      ({outcome, seconds: seconds + dt, damageTaken: taken, damageShare: taken / H.health, lowestHealth: Math.max(0, lowest), phase: boss.phase});
    if (boss.status === "defeated" || boss.status === "awaitingChoice" || boss.status === "resolved") return done("win");
    if (health <= 0) return done("loss");
  }
  return {outcome: "timeout", seconds: sim.maxSeconds, damageTaken: taken, damageShare: taken / H.health, lowestHealth: Math.max(0, lowest), phase: boss.phase};
}

/** `seeds` fights of one boss with one profile (seeds 1 to `seeds` of the data when absent). */
export function simulateIslesStoryBossV2(bosses: IslesBossesRulesV1, sim: IslesStoryBossSimRulesV2, bossId: string, profileId: string, seeds = sim.seeds): IslesStorySimReportV2 {
  const fights = Array.from({length: Math.max(1, seeds)}, (_, index) => simulateIslesStoryBossFightV2(bosses, sim, bossId, profileId, index + 1));
  const count = (outcome: IslesStorySimFightV2["outcome"]) => fights.filter(fight => fight.outcome === outcome).length;
  const mean = (pick: (fight: IslesStorySimFightV2) => number) => fights.reduce((sum, fight) => sum + pick(fight), 0) / fights.length;
  const wins = count("win");
  return {boss: bossId, profile: profileId, fights: fights.length, wins, losses: count("loss"), timeouts: count("timeout"), winRate: wins / fights.length,
    meanSeconds: mean(fight => fight.seconds), meanDamageShare: mean(fight => fight.damageShare), lowestHealth: Math.min(...fights.map(fight => fight.lowestHealth))};
}

/** The verdict on one boss: beatable (the skilled profile wins often enough), dangerous (it costs him enough, and the careless
 * profile pays dearly or seldom wins), the two reports and, when a criterion fails, why. */
export function islesStoryBossVerdictV2(bosses: IslesBossesRulesV1, sim: IslesStoryBossSimRulesV2, bossId: string):
  {boss: string; beatable: boolean; dangerous: boolean; skilled: IslesStorySimReportV2; careless: IslesStorySimReportV2; reasons: string[]} {
  const c = sim.criteria, skilled = simulateIslesStoryBossV2(bosses, sim, bossId, c.beatable.profile);
  const careless = simulateIslesStoryBossV2(bosses, sim, bossId, c.dangerous.carelessProfile), reasons: string[] = [];
  const percent = (value: number) => Math.round(value * 100) + " %";
  const beatable = skilled.winRate >= c.beatable.minWinRate;
  if (!beatable) reasons.push("le profil " + c.beatable.profile + " ne gagne que " + percent(skilled.winRate) + " des combats (seuil " + percent(c.beatable.minWinRate) + ")");
  const costly = skilled.meanDamageShare >= c.dangerous.minDamageShare, punishing = careless.meanDamageShare >= c.dangerous.carelessMinDamageShare || careless.winRate <= c.dangerous.carelessMaxWinRate;
  if (!costly) reasons.push("le profil " + c.dangerous.profile + " n'y laisse que " + percent(skilled.meanDamageShare) + " de sa vie (seuil " + percent(c.dangerous.minDamageShare) + ")");
  if (!punishing) reasons.push("le profil " + c.dangerous.carelessProfile + " gagne " + percent(careless.winRate) + " des combats (plafond " + percent(c.dangerous.carelessMaxWinRate) +
    ") en n'y laissant que " + percent(careless.meanDamageShare) + " de sa vie (seuil " + percent(c.dangerous.carelessMinDamageShare) + ")");
  return {boss: bossId, beatable, dangerous: costly && punishing, skilled, careless, reasons};
}
