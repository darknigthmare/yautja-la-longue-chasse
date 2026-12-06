import siegeData from "../data/clanWarSiegeV1.json";

/**
 * Clan war — Siège V1.
 *
 * Implements the campaign Bible war arc G-6 « Le siège » (the player leads the
 * assault on the rival city, RTS + mêlée), with the G-5 wall/kennel quarters as
 * the fortified layout, under the Bible honour code: unarmed people and
 * kennel keepers are never targets, a yielding adversary is spared, and
 * cloaks drop in melee (armes égales).
 *
 * Pure deterministic simulation: every function returns a new state. Time is a
 * fixed tick (`tickSeconds`), positions are lane coordinates in [0, 100]
 * (0 = player camp, 100 = back of the rival keep). Randomness comes either from
 * the state's own seeded generator (`rngState`) or from an injected `rand`.
 * Gameplay values live in `app/game/data/clanWarSiegeV1.json`.
 */

export type SiegeRankV1 = "Young Blood" | "Blooded" | "Elite";
export type SiegeOutcomeV1 = "victory" | "defeat" | "retreat";
/** approche: walls intact · breche: a breach is open, counter-waves come · donjon: waves spent, take the brazier · fin: resolved. */
export type SiegePhaseV1 = "approche" | "breche" | "donjon" | "fin";
/** camp: waiting at camp (or uncommitted reserve) · advance · hold · down: out of the fight. */
export type SiegeSquadModeV1 = "camp" | "advance" | "hold" | "down";
export type SiegeRandomV1 = () => number;

export interface SiegeLaneConfigV1 {
  id: string; label: string; barrierLabel: string; barrierHp: number; wallShooters: number;
  capacity: number; unarmedMin: number; unarmedMax: number; evacuationIntervalSeconds: number;
}
export interface SiegeRankConfigV1 { attackMul: number; armorMul: number; cloakDrainMul: number }
export interface SiegeSquadConfigV1 {
  id: string; label: string; rank: SiegeRankV1; unitId: string; members: number; memberHp: number;
  attack: number; breach: number; speed: number; reserve: boolean;
}
export interface SiegeWaveConfigV1 {
  id: string; atSeconds: number; label: string; rank: SiegeRankV1; members: number;
  memberHp: number; attack: number; speed: number;
}
/** Shape of `clanWarSiegeV1.json`. */
export interface SiegeConfigV1 {
  schema: string; source: string; tickSeconds: number; timeLimitSeconds: number;
  field: { campX: number; killZoneStartX: number; wallX: number; keepX: number; contactRange: number; dangerCloseRange: number };
  lanes: SiegeLaneConfigV1[];
  ranks: Record<SiegeRankV1, SiegeRankConfigV1>;
  squads: SiegeSquadConfigV1[];
  cloak: { energyMax: number; drainPerSecond: number; regenPerSecond: number; minEnergyToActivate: number; hitChanceMul: number };
  wallFire: { shotsPerSecondPerShooter: number; hitChance: number; damage: number };
  thermal: { cooldownSeconds: number; revealSeconds: number };
  barrage: { charges: number; cooldownSeconds: number; barrierDamage: number; shooterKills: number; hostileDamage: number; hostileRadius: number };
  melee: { variance: number; holdDamageTakenMul: number };
  routFraction: number;
  maxHostilesAlive: number;
  waves: SiegeWaveConfigV1[];
  keepGuard: { label: string; rank: SiegeRankV1; members: number; memberHp: number; attack: number };
  captureSeconds: number;
  honourCode: string[];
}

export interface SiegeLaneScanV1 { at: number; unarmed: number; shooters: number; hostiles: number }
export interface SiegeLaneStateV1 {
  id: string; barrierHp: number; barrierMax: number; breached: boolean; shooters: number;
  /** Unarmed people (artisans, younglings, kennel keepers, disarmed survivors) still in the sector. Never targetable. */
  unarmed: number; evacuationTimer: number; fireAccumulator: number;
  scan: SiegeLaneScanV1 | null; scannedUntil: number;
}
export interface SiegeSquadStateV1 {
  id: string; label: string; rank: SiegeRankV1; unitId: string; lane: string; x: number;
  hp: number; maxHp: number; memberHp: number; mode: SiegeSquadModeV1; cloaked: boolean;
  energy: number; reserve: boolean; committed: boolean; engaged: boolean;
}
export interface SiegeHostileStateV1 {
  id: string; label: string; rank: SiegeRankV1; kind: "wave" | "guard";
  /** `null` for the keep guard, which faces whoever reaches the keep from any lane. */
  lane: string | null; x: number; hp: number; maxHp: number; memberHp: number;
  attack: number; speed: number; engaged: boolean;
}
export interface SiegeEventV1 { t: number; kind: "info" | "good" | "warn" | "honour"; text: string }
export interface SiegeHonourLedgerV1 {
  /** Adversaries who yielded and were let go. */
  spared: number;
  /** Fire orders refused by the code because unarmed people were in the sector. */
  refusedShots: number;
  /** Cloaks dropped on melee contact. */
  cloakDrops: number;
  /** Always 0: the simulation exposes no way to harm an unarmed person. Kept for the debrief and tests. */
  unarmedHarmed: number;
}
export interface SiegeStateV1 {
  version: 1; seed: number; rngState: number; tick: number; time: number;
  phase: SiegePhaseV1; outcome: SiegeOutcomeV1 | null; outcomeReason: string | null;
  lanes: SiegeLaneStateV1[]; squads: SiegeSquadStateV1[]; hostiles: SiegeHostileStateV1[];
  spawnedWaves: number; breachTime: number | null; hostileSerial: number;
  barrageCharges: number; barrageReadyAt: number; thermalReadyAt: number;
  captureProgress: number; reserveCommitted: boolean;
  honour: SiegeHonourLedgerV1; fallen: string[]; adversariesDown: number;
  events: SiegeEventV1[];
}

export type SiegeCommandV1 =
  | { type: "advance"; squadId: string }
  | { type: "hold"; squadId: string }
  | { type: "lane"; squadId: string; lane: string }
  | { type: "cloak"; squadId: string; on: boolean }
  | { type: "thermal"; lane: string }
  | { type: "barrage"; lane: string }
  | { type: "commitReserve"; lane?: string }
  | { type: "retreat" };

export interface SiegeCommandResultV1 { state: SiegeStateV1; accepted: boolean; message: string }

const RANKS: readonly SiegeRankV1[] = ["Young Blood", "Blooded", "Elite"];
const MAX_EVENTS = 40;

/* ------------------------------------------------------------------ data */

/**
 * Validates a raw siege configuration. Returns human-readable problems; an
 * empty array means the data is usable by the simulation.
 */
export function validateSiegeConfigV1(raw: unknown): string[] {
  const problems: string[] = [];
  const c = raw as Partial<SiegeConfigV1> | null;
  const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
  const nonNeg = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const unit = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  const int = (v: unknown) => Number.isInteger(v);
  if (!c || typeof c !== "object") return ["configuration absente"];
  if (c.schema !== "yautja.clan-war-siege.v1") problems.push("schéma inattendu");
  if (!pos(c.tickSeconds) || (c.tickSeconds as number) > 0.5) problems.push("tickSeconds doit être dans ]0, 0.5]");
  if (!pos(c.timeLimitSeconds)) problems.push("timeLimitSeconds doit être positif");
  const f = c.field;
  if (!f || !(f.campX >= 0 && f.campX < f.killZoneStartX && f.killZoneStartX < f.wallX && f.wallX < f.keepX && f.keepX <= 100))
    problems.push("field: il faut 0 ≤ campX < killZoneStartX < wallX < keepX ≤ 100");
  if (f && (!pos(f.contactRange) || !pos(f.dangerCloseRange))) problems.push("field: portées positives requises");
  const lanes = Array.isArray(c.lanes) ? c.lanes : [];
  if (lanes.length < 2) problems.push("au moins deux secteurs d’assaut requis");
  const laneIds = new Set<string>();
  for (const l of lanes) {
    if (!l.id || laneIds.has(l.id)) problems.push(`secteur ${l.id}: identifiant manquant ou dupliqué`);
    laneIds.add(l.id);
    if (!l.label || !l.barrierLabel) problems.push(`secteur ${l.id}: libellés requis`);
    if (!pos(l.barrierHp)) problems.push(`secteur ${l.id}: barrierHp positif requis`);
    if (!int(l.wallShooters) || l.wallShooters < 0) problems.push(`secteur ${l.id}: wallShooters entier ≥ 0`);
    if (!int(l.capacity) || l.capacity < 1) problems.push(`secteur ${l.id}: capacity entier ≥ 1`);
    if (!int(l.unarmedMin) || !int(l.unarmedMax) || l.unarmedMin < 0 || l.unarmedMax < l.unarmedMin)
      problems.push(`secteur ${l.id}: 0 ≤ unarmedMin ≤ unarmedMax entiers`);
    if (!pos(l.evacuationIntervalSeconds)) problems.push(`secteur ${l.id}: evacuationIntervalSeconds positif`);
  }
  for (const r of RANKS) {
    const rank = c.ranks?.[r];
    if (!rank || !pos(rank.attackMul) || !pos(rank.armorMul) || !pos(rank.cloakDrainMul)) problems.push(`rang ${r}: multiplicateurs positifs requis`);
  }
  const squads = Array.isArray(c.squads) ? c.squads : [];
  if (squads.length < 2) problems.push("au moins deux escouades requises");
  if (squads.filter(s => s.reserve).length > 1) problems.push("une seule réserve permise");
  if (!squads.some(s => !s.reserve)) problems.push("au moins une escouade hors réserve requise");
  const squadIds = new Set<string>();
  for (const s of squads) {
    if (!s.id || squadIds.has(s.id)) problems.push(`escouade ${s.id}: identifiant manquant ou dupliqué`);
    squadIds.add(s.id);
    if (!RANKS.includes(s.rank)) problems.push(`escouade ${s.id}: rang inconnu`);
    if (!/^W3-U\d\d$/.test(s.unitId ?? "")) problems.push(`escouade ${s.id}: unitId W3 requis`);
    if (!int(s.members) || s.members < 1) problems.push(`escouade ${s.id}: members entier ≥ 1`);
    for (const k of ["memberHp", "attack", "breach", "speed"] as const) if (!pos(s[k])) problems.push(`escouade ${s.id}: ${k} positif`);
  }
  const cl = c.cloak;
  if (!cl || !pos(cl.energyMax) || !pos(cl.drainPerSecond) || !nonNeg(cl.regenPerSecond) || !unit(cl.hitChanceMul) || !(cl.minEnergyToActivate >= 0 && cl.minEnergyToActivate <= cl.energyMax))
    problems.push("cloak: valeurs invalides");
  const wf = c.wallFire;
  if (!wf || !nonNeg(wf.shotsPerSecondPerShooter) || !unit(wf.hitChance) || !nonNeg(wf.damage)) problems.push("wallFire: valeurs invalides");
  if (!c.thermal || !nonNeg(c.thermal.cooldownSeconds) || !pos(c.thermal.revealSeconds)) problems.push("thermal: valeurs invalides");
  const b = c.barrage;
  if (!b || !int(b.charges) || b.charges < 0 || !nonNeg(b.cooldownSeconds) || !nonNeg(b.barrierDamage) || !int(b.shooterKills) || !nonNeg(b.hostileDamage) || !nonNeg(b.hostileRadius))
    problems.push("barrage: valeurs invalides");
  if (!c.melee || !unit(c.melee.variance) || !pos(c.melee.holdDamageTakenMul) || c.melee.holdDamageTakenMul > 1) problems.push("melee: valeurs invalides");
  if (!(typeof c.routFraction === "number" && c.routFraction > 0 && c.routFraction < 1)) problems.push("routFraction doit être dans ]0, 1[");
  if (!int(c.maxHostilesAlive) || (c.maxHostilesAlive as number) < 1) problems.push("maxHostilesAlive entier ≥ 1");
  const waves = Array.isArray(c.waves) ? c.waves : [];
  if (waves.length < 1) problems.push("au moins une contre-vague requise");
  let previous = -1;
  for (const w of waves) {
    if (!nonNeg(w.atSeconds) || w.atSeconds < previous) problems.push(`vague ${w.id}: atSeconds croissant requis`);
    previous = w.atSeconds;
    if (!RANKS.includes(w.rank)) problems.push(`vague ${w.id}: rang inconnu`);
    if (!int(w.members) || w.members < 1 || !pos(w.memberHp) || !pos(w.attack) || !pos(w.speed)) problems.push(`vague ${w.id}: valeurs invalides`);
  }
  const g = c.keepGuard;
  if (!g || !RANKS.includes(g.rank) || !int(g.members) || g.members < 1 || !pos(g.memberHp) || !pos(g.attack)) problems.push("keepGuard: valeurs invalides");
  if (!pos(c.captureSeconds)) problems.push("captureSeconds positif requis");
  if (!Array.isArray(c.honourCode) || c.honourCode.length === 0) problems.push("honourCode requis");
  return problems;
}

/** Validated gameplay data from `app/game/data/clanWarSiegeV1.json`. Throws at load if the data is broken. */
export const SIEGE_CONFIG_V1: SiegeConfigV1 = (() => {
  const problems = validateSiegeConfigV1(siegeData);
  if (problems.length) throw new Error("clanWarSiegeV1.json invalide : " + problems.join(" ; "));
  return siegeData as SiegeConfigV1;
})();

/* ------------------------------------------------------------------- rng */

function mulberryNext(stateIn: number): [number, number] {
  const state = (stateIn + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, state];
}

/** Seeded generator (mulberry32) returning values in [0, 1). Same seed, same sequence. */
export function createSiegeRngV1(seed: number): SiegeRandomV1 {
  let state = seed >>> 0;
  return () => {
    const [value, next] = mulberryNext(state);
    state = next;
    return value;
  };
}

/* ----------------------------------------------------------------- setup */

function event(state: SiegeStateV1, kind: SiegeEventV1["kind"], text: string) {
  state.events.push({ t: round(state.time), kind, text });
  if (state.events.length > MAX_EVENTS) state.events.splice(0, state.events.length - MAX_EVENTS);
}
const round = (v: number) => Math.round(v * 1000) / 1000;
const clone = (s: SiegeStateV1): SiegeStateV1 => JSON.parse(JSON.stringify(s)) as SiegeStateV1;

/**
 * Creates the opening state of a siege. The seed fixes how many unarmed
 * people each sector shelters and every later roll made through `rngState`.
 */
export function createSiegeStateV1(seed: number, config: SiegeConfigV1 = SIEGE_CONFIG_V1): SiegeStateV1 {
  let rngState = (Number.isFinite(seed) ? Math.trunc(seed) : 0) >>> 0;
  const roll = () => { const [v, n] = mulberryNext(rngState); rngState = n; return v; };
  const lanes: SiegeLaneStateV1[] = config.lanes.map(l => ({
    id: l.id, barrierHp: l.barrierHp, barrierMax: l.barrierHp, breached: false, shooters: l.wallShooters,
    unarmed: l.unarmedMin + Math.floor(roll() * (l.unarmedMax - l.unarmedMin + 1)),
    evacuationTimer: 0, fireAccumulator: 0, scan: null, scannedUntil: -1,
  }));
  const defaultLane = config.lanes[Math.min(1, config.lanes.length - 1)].id;
  const squads: SiegeSquadStateV1[] = config.squads.map(s => ({
    id: s.id, label: s.label, rank: s.rank, unitId: s.unitId, lane: defaultLane, x: config.field.campX,
    hp: s.members * s.memberHp, maxHp: s.members * s.memberHp, memberHp: s.memberHp,
    mode: "camp", cloaked: false, energy: config.cloak.energyMax, reserve: s.reserve, committed: !s.reserve, engaged: false,
  }));
  const g = config.keepGuard;
  const state: SiegeStateV1 = {
    version: 1, seed, rngState, tick: 0, time: 0, phase: "approche", outcome: null, outcomeReason: null,
    lanes, squads,
    hostiles: [{
      id: "garde-brasier", label: g.label, rank: g.rank, kind: "guard", lane: null, x: config.field.keepX + 2,
      hp: g.members * g.memberHp, maxHp: g.members * g.memberHp, memberHp: g.memberHp, attack: g.attack, speed: 0, engaged: false,
    }],
    spawnedWaves: 0, breachTime: null, hostileSerial: 0,
    barrageCharges: config.barrage.charges, barrageReadyAt: 0, thermalReadyAt: 0,
    captureProgress: 0, reserveCommitted: false,
    honour: { spared: 0, refusedShots: 0, cloakDrops: 0, unarmedHarmed: 0 },
    fallen: [], adversariesDown: 0, events: [],
  };
  event(state, "info", "Le parti de guerre se rassemble au camp. Choisissez vos secteurs d’assaut.");
  return state;
}

/* --------------------------------------------------------------- queries */

/** Members still standing in a squad or hostile group. */
export function siegeMembersV1(unit: { hp: number; memberHp: number }): number {
  return unit.hp <= 0 ? 0 : Math.ceil(unit.hp / unit.memberHp - 1e-9);
}

/** True when the thermal scan of `laneId` is still fresh at the current time. */
export function siegeScanFreshV1(state: SiegeStateV1, laneId: string): boolean {
  const lane = state.lanes.find(l => l.id === laneId);
  return !!lane && lane.scan !== null && state.time <= lane.scannedUntil;
}

/** Seconds left before the rival clan's reinforcements end the siege. */
export function siegeTimeLeftV1(state: SiegeStateV1, config: SiegeConfigV1 = SIEGE_CONFIG_V1): number {
  return Math.max(0, config.timeLimitSeconds - state.time);
}

function hostileInContact(state: SiegeStateV1, squad: SiegeSquadStateV1, config: SiegeConfigV1): SiegeHostileStateV1 | null {
  let best: SiegeHostileStateV1 | null = null;
  let bestDistance = Infinity;
  for (const h of state.hostiles) {
    if (h.hp <= 0 || (h.lane !== null && h.lane !== squad.lane)) continue;
    const d = Math.abs(h.x - squad.x);
    if (d <= config.field.contactRange + 1e-9 && d < bestDistance) { best = h; bestDistance = d; }
  }
  return best;
}

function squadInContact(state: SiegeStateV1, hostile: SiegeHostileStateV1, config: SiegeConfigV1): SiegeSquadStateV1 | null {
  let best: SiegeSquadStateV1 | null = null;
  let bestDistance = Infinity;
  for (const s of state.squads) {
    if (s.mode === "down" || s.mode === "camp" || (hostile.lane !== null && hostile.lane !== s.lane)) continue;
    const d = Math.abs(hostile.x - s.x);
    if (d <= config.field.contactRange + 1e-9 && d < bestDistance) { best = s; bestDistance = d; }
  }
  return best;
}

/* -------------------------------------------------------------- commands */

/**
 * Applies one player order. Orders are validated against the state and the
 * honour code; refused orders leave the state untouched and explain why.
 */
export function applySiegeCommandV1(stateIn: SiegeStateV1, command: SiegeCommandV1, config: SiegeConfigV1 = SIEGE_CONFIG_V1): SiegeCommandResultV1 {
  const refuse = (message: string, honourRefusal = false): SiegeCommandResultV1 => {
    if (!honourRefusal) return { state: stateIn, accepted: false, message };
    const s = clone(stateIn);
    s.honour.refusedShots += 1;
    event(s, "honour", message);
    return { state: s, accepted: false, message };
  };
  if (stateIn.outcome) return refuse("Le siège est terminé.");
  const s = clone(stateIn);
  const ok = (message: string, kind: SiegeEventV1["kind"] = "info"): SiegeCommandResultV1 => { event(s, kind, message); return { state: s, accepted: true, message }; };
  const findSquad = (id: string) => s.squads.find(q => q.id === id);
  const laneConfig = (id: string) => config.lanes.find(l => l.id === id);

  switch (command.type) {
    case "advance": {
      const q = findSquad(command.squadId);
      if (!q || q.mode === "down") return refuse("Cette escouade ne peut plus combattre.");
      if (!q.committed) return refuse("La réserve attend votre ordre d’engagement.");
      if (q.mode === "advance") return refuse(`${q.label} avance déjà.`);
      q.mode = "advance";
      return ok(`${q.label} avance sur ${laneConfig(q.lane)?.label}.`);
    }
    case "hold": {
      const q = findSquad(command.squadId);
      if (!q || q.mode === "down") return refuse("Cette escouade ne peut plus combattre.");
      if (q.mode !== "advance") return refuse(`${q.label} n’est pas en marche.`);
      q.mode = "hold";
      return ok(`${q.label} tient sa position.`);
    }
    case "lane": {
      const q = findSquad(command.squadId);
      const lane = laneConfig(command.lane);
      if (!q || q.mode === "down") return refuse("Cette escouade ne peut plus combattre.");
      if (!lane) return refuse("Secteur inconnu.");
      if (q.x >= config.field.killZoneStartX) return refuse(`${q.label} est déjà engagée sous les murs.`);
      if (q.lane === lane.id) return refuse(`${q.label} vise déjà ${lane.label}.`);
      q.lane = lane.id;
      return ok(`${q.label} vise ${lane.label}.`);
    }
    case "cloak": {
      const q = findSquad(command.squadId);
      if (!q || q.mode === "down") return refuse("Cette escouade ne peut plus combattre.");
      if (!command.on) {
        if (!q.cloaked) return refuse(`${q.label} est déjà visible.`);
        q.cloaked = false;
        return ok(`${q.label} coupe son camouflage.`);
      }
      if (q.cloaked) return refuse(`${q.label} est déjà camouflée.`);
      if (q.engaged || hostileInContact(s, q, config)) return refuse("Armes égales : pas de camouflage au corps-à-corps.");
      if (q.energy < config.cloak.minEnergyToActivate) return refuse(`${q.label} : énergie insuffisante pour le camouflage.`);
      q.cloaked = true;
      return ok(`${q.label} active son camouflage.`);
    }
    case "thermal": {
      const lane = s.lanes.find(l => l.id === command.lane);
      if (!lane) return refuse("Secteur inconnu.");
      if (s.time < s.thermalReadyAt) return refuse(`Vision thermique en recharge (${Math.ceil(s.thermalReadyAt - s.time)} s).`);
      const hostiles = s.hostiles.filter(h => h.hp > 0 && h.lane === lane.id).length;
      lane.scan = { at: round(s.time), unarmed: lane.unarmed, shooters: lane.shooters, hostiles };
      lane.scannedUntil = round(s.time + config.thermal.revealSeconds);
      s.thermalReadyAt = round(s.time + config.thermal.cooldownSeconds);
      const who = lane.unarmed ? `${lane.unarmed} désarmé${lane.unarmed > 1 ? "s" : ""} — tir interdit` : "aucun désarmé";
      return ok(`Balayage thermique, ${laneConfig(lane.id)?.label} : ${who}, ${lane.shooters} tireur${lane.shooters > 1 ? "s" : ""} au mur.`, lane.unarmed ? "honour" : "info");
    }
    case "barrage": {
      const lane = s.lanes.find(l => l.id === command.lane);
      const lc = laneConfig(command.lane);
      if (!lane || !lc) return refuse("Secteur inconnu.");
      if (s.barrageCharges <= 0) return refuse("Plus aucune charge de barrage.");
      if (s.time < s.barrageReadyAt) return refuse(`Canons d’épaule en recharge (${Math.ceil(s.barrageReadyAt - s.time)} s).`);
      if (!siegeScanFreshV1(s, lane.id)) return refuse("Le code exige un balayage thermique récent du secteur avant tout tir.");
      // Honour code: the truth of the sector decides, not the age of the scan.
      if (lane.unarmed > 0) return refuse(`Code d’honneur : des désarmés se trouvent encore dans ${lc.label}. Tir refusé.`, true);
      if (s.squads.some(q => q.mode !== "down" && q.lane === lane.id && Math.abs(q.x - config.field.wallX) <= config.field.dangerCloseRange))
        return refuse("Des frères sont au pied du mur : le barrage les toucherait.");
      if (lane.breached && lane.shooters === 0 && !s.hostiles.some(h => h.hp > 0 && h.lane === lane.id))
        return refuse("Rien à frapper dans ce secteur.");
      s.barrageCharges -= 1;
      s.barrageReadyAt = round(s.time + config.barrage.cooldownSeconds);
      lane.shooters = Math.max(0, lane.shooters - config.barrage.shooterKills);
      for (const h of s.hostiles) {
        if (h.hp > 0 && h.lane === lane.id && Math.abs(h.x - config.field.wallX) <= config.barrage.hostileRadius) h.hp -= config.barrage.hostileDamage;
      }
      if (!lane.breached) {
        lane.barrierHp = Math.max(0, lane.barrierHp - config.barrage.barrierDamage);
        if (lane.barrierHp <= 0) openBreach(s, lane, config);
      }
      resolveCasualties(s, config);
      return ok(`Barrage de plasma sur ${lc.label}.`, "good");
    }
    case "commitReserve": {
      const q = s.squads.find(x => x.reserve);
      if (!q || q.mode === "down") return refuse("Aucune réserve disponible.");
      if (s.reserveCommitted) return refuse("La réserve est déjà engagée.");
      s.reserveCommitted = true;
      q.committed = true;
      const breached = s.lanes.filter(l => l.breached);
      const wanted = command.lane ? breached.find(l => l.id === command.lane) : undefined;
      const target = wanted ?? (breached.length ? [...breached].sort((a, b) => pressure(s, b.id) - pressure(s, a.id))[0] : undefined);
      if (target) {
        q.lane = target.id;
        q.x = config.field.wallX;
        q.mode = "hold";
        return ok(`La réserve franchit la brèche de ${laneConfig(target.id)?.label} et la tient.`, "good");
      }
      if (command.lane && laneConfig(command.lane)) q.lane = command.lane;
      q.mode = "advance";
      return ok(`La réserve quitte le camp vers ${laneConfig(q.lane)?.label}.`);
    }
    case "retreat": {
      s.outcome = "retreat";
      s.phase = "fin";
      s.outcomeReason = "Vous avez sonné la retraite : le parti de guerre se replie en emportant ses morts.";
      return ok(s.outcomeReason, "warn");
    }
  }
}

function pressure(state: SiegeStateV1, laneId: string) {
  return state.hostiles.filter(h => h.hp > 0 && h.lane === laneId).length * 10 - state.squads.filter(q => q.mode !== "down" && q.lane === laneId).length;
}

function openBreach(s: SiegeStateV1, lane: SiegeLaneStateV1, config: SiegeConfigV1) {
  if (lane.breached) return;
  lane.breached = true;
  lane.barrierHp = 0;
  event(s, "good", `Brèche ouverte : ${config.lanes.find(l => l.id === lane.id)?.barrierLabel} cède.`);
  if (s.breachTime === null) {
    s.breachTime = s.time;
    s.phase = "breche";
    event(s, "warn", "Le clan rival lance ses contre-vagues vers la brèche.");
  }
}

/** Removes broken hostile groups (fallen or yielding) and downs broken squads. */
function resolveCasualties(s: SiegeStateV1, config: SiegeConfigV1) {
  const kept: SiegeHostileStateV1[] = [];
  for (const h of s.hostiles) {
    if (h.hp <= 0) {
      s.adversariesDown += 1;
      event(s, "good", `${h.label} tombent au combat, armes à la main.`);
    } else if (h.hp <= h.maxHp * config.routFraction) {
      const yielded = siegeMembersV1(h);
      s.honour.spared += yielded;
      if (h.lane) {
        const lane = s.lanes.find(l => l.id === h.lane);
        if (lane) lane.unarmed += yielded;
      }
      event(s, "honour", `${h.label} jettent leurs armes : ${yielded} épargné${yielded > 1 ? "s" : ""}, ils quittent le champ.`);
    } else kept.push(h);
  }
  s.hostiles = kept;
  for (const q of s.squads) {
    if (q.mode !== "down" && q.hp <= 0) {
      q.hp = 0; q.mode = "down"; q.cloaked = false; q.engaged = false;
      s.fallen.push(q.id);
      event(s, "warn", `${q.label} est hors de combat. Ses morts seront emportés.`);
    }
  }
}

/* ------------------------------------------------------------------ step */

/**
 * Advances the siege by one fixed tick (`config.tickSeconds`). Uses `rand`
 * when given, otherwise the state's own seeded generator (the returned state
 * then carries the advanced `rngState`). Resolved sieges are returned as is.
 */
export function stepSiegeV1(stateIn: SiegeStateV1, config: SiegeConfigV1 = SIEGE_CONFIG_V1, rand?: SiegeRandomV1): SiegeStateV1 {
  if (stateIn.outcome) return stateIn;
  const s = clone(stateIn);
  let rngState = s.rngState;
  const random: SiegeRandomV1 = rand ?? (() => { const [v, n] = mulberryNext(rngState); rngState = n; return v; });
  const dt = config.tickSeconds;
  const f = config.field;
  s.tick += 1;
  s.time = round(s.tick * dt);

  // 1. Unarmed people leave their sector one by one.
  for (const lane of s.lanes) {
    if (lane.unarmed <= 0) { lane.evacuationTimer = 0; continue; }
    lane.evacuationTimer += dt;
    const interval = config.lanes.find(l => l.id === lane.id)!.evacuationIntervalSeconds;
    if (lane.evacuationTimer >= interval - 1e-9) {
      lane.evacuationTimer = 0;
      lane.unarmed -= 1;
      if (lane.unarmed === 0 && siegeScanFreshV1(s, lane.id))
        event(s, "info", `${config.lanes.find(l => l.id === lane.id)!.label} : les derniers désarmés ont quitté le secteur.`);
    }
  }

  // 2. Counter-waves, once the first breach is open.
  if (s.breachTime !== null) {
    while (s.spawnedWaves < config.waves.length) {
      const wave = config.waves[s.spawnedWaves];
      const alive = s.hostiles.filter(h => h.kind === "wave" && h.hp > 0).length;
      if (s.time + 1e-9 < s.breachTime + wave.atSeconds || alive >= config.maxHostilesAlive) break;
      const breached = s.lanes.filter(l => l.breached);
      const weight = (id: string) => s.squads.filter(q => q.mode !== "down" && q.lane === id && q.x >= f.killZoneStartX).length;
      const top = Math.max(...breached.map(l => weight(l.id)));
      const choices = breached.filter(l => weight(l.id) === top);
      const lane = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
      s.hostileSerial += 1;
      s.hostiles.push({
        id: `${wave.id}-${s.hostileSerial}`, label: wave.label, rank: wave.rank, kind: "wave", lane: lane.id,
        x: f.keepX - 4, hp: wave.members * wave.memberHp, maxHp: wave.members * wave.memberHp,
        memberHp: wave.memberHp, attack: wave.attack, speed: wave.speed, engaged: false,
      });
      s.spawnedWaves += 1;
      event(s, "warn", `${wave.label} sortent du donjon vers ${config.lanes.find(l => l.id === lane.id)!.label}.`);
    }
  }

  // 3. Movement and contact.
  for (const q of s.squads) {
    q.engaged = false;
    if (q.mode === "down" || q.mode === "camp") continue;
    const lane = s.lanes.find(l => l.id === q.lane)!;
    if (q.mode === "advance") {
      const limit = lane.breached ? f.keepX : f.wallX;
      let next = Math.min(limit, q.x + squadConfig(config, q.id).speed * dt);
      for (const h of s.hostiles) {
        if (h.hp > 0 && (h.lane === null || h.lane === q.lane) && h.x >= q.x) next = Math.min(next, Math.max(q.x, h.x - f.contactRange * 0.8));
      }
      q.x = round(next);
    }
  }
  for (const h of s.hostiles) {
    h.engaged = false;
    if (h.kind !== "wave" || h.hp <= 0) continue;
    // Counter-waves seek the nearest intruder inside the walls, otherwise man the breach.
    let goal = f.wallX + 2;
    let nearest = Infinity;
    for (const q of s.squads) {
      if (q.mode === "down" || q.mode === "camp" || q.lane !== h.lane || q.x < f.wallX - 1e-9) continue;
      const d = Math.abs(q.x - h.x);
      if (d < nearest) { nearest = d; goal = q.x; }
    }
    const stop = nearest === Infinity ? 0 : f.contactRange * 0.8;
    if (Math.abs(goal - h.x) > stop) {
      const dir = goal > h.x ? 1 : -1;
      const target = goal - dir * stop;
      h.x = round(dir > 0 ? Math.min(target, h.x + h.speed * dt) : Math.max(target, h.x - h.speed * dt));
    }
  }
  for (const q of s.squads) {
    if (q.mode === "down" || q.mode === "camp") continue;
    if (hostileInContact(s, q, config)) {
      q.engaged = true;
      if (q.cloaked) {
        q.cloaked = false;
        s.honour.cloakDrops += 1;
        event(s, "honour", `${q.label} se découvre au contact : armes égales.`);
      }
    }
  }

  // 4. Melee, resolved simultaneously from the pre-tick strength.
  const variance = config.melee.variance;
  const roll = () => 1 - variance / 2 + random() * variance;
  const toHostile = new Map<string, number>();
  const toSquad = new Map<string, number>();
  for (const q of s.squads) {
    if (!q.engaged) continue;
    const target = hostileInContact(s, q, config)!;
    const sc = squadConfig(config, q.id);
    const dmg = siegeMembersV1(q) * sc.attack * config.ranks[q.rank].attackMul * dt * roll();
    toHostile.set(target.id, (toHostile.get(target.id) ?? 0) + dmg);
  }
  for (const h of s.hostiles) {
    if (h.hp <= 0) continue;
    const target = squadInContact(s, h, config);
    if (!target) continue;
    h.engaged = true;
    const hold = target.mode === "hold" ? config.melee.holdDamageTakenMul : 1;
    const dmg = siegeMembersV1(h) * h.attack * config.ranks[h.rank].attackMul * dt * roll() * hold * config.ranks[target.rank].armorMul;
    toSquad.set(target.id, (toSquad.get(target.id) ?? 0) + dmg);
  }
  for (const h of s.hostiles) h.hp = round(h.hp - (toHostile.get(h.id) ?? 0));
  for (const q of s.squads) q.hp = round(q.hp - (toSquad.get(q.id) ?? 0));

  // 5. Sapping the barrier (only `capacity` squads fit at the foot of a wall).
  for (const lane of s.lanes) {
    if (lane.breached) continue;
    const lc = config.lanes.find(l => l.id === lane.id)!;
    const sappers = s.squads
      .filter(q => q.mode !== "down" && q.mode !== "camp" && q.lane === lane.id && q.x >= f.wallX - 1e-9 && q.hp > 0)
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, lc.capacity);
    for (const q of sappers) {
      lane.barrierHp -= siegeMembersV1(q) * squadConfig(config, q.id).breach * config.ranks[q.rank].attackMul * dt;
    }
    lane.barrierHp = round(Math.max(0, lane.barrierHp));
    if (sappers.length && lane.barrierHp <= 0) openBreach(s, lane, config);
  }

  // 6. Wall fire on squads crossing the killing ground.
  for (const lane of s.lanes) {
    if (lane.shooters <= 0) { lane.fireAccumulator = 0; continue; }
    lane.fireAccumulator += lane.shooters * config.wallFire.shotsPerSecondPerShooter * dt;
    while (lane.fireAccumulator >= 1) {
      const targets = s.squads
        // Sappers at the foot of an intact wall are exposed; once through a breach they are inside, out of the wall's arc.
        .filter(q => q.mode !== "down" && q.mode !== "camp" && q.lane === lane.id && q.hp > 0 && q.x >= f.killZoneStartX &&
          (lane.breached ? q.x < f.wallX - 1e-9 : q.x <= f.wallX + 1e-9))
        .sort((a, b) => b.x - a.x || a.id.localeCompare(b.id));
      if (!targets.length) { lane.fireAccumulator = Math.min(lane.fireAccumulator, 1) - 1; break; }
      lane.fireAccumulator -= 1;
      const target = targets[0];
      const chance = config.wallFire.hitChance * (target.cloaked ? config.cloak.hitChanceMul : 1);
      if (random() < chance) target.hp = round(target.hp - config.wallFire.damage * config.ranks[target.rank].armorMul);
    }
    lane.fireAccumulator = round(Math.max(0, lane.fireAccumulator));
  }

  // 7. Cloak energy.
  for (const q of s.squads) {
    if (q.mode === "down") continue;
    if (q.cloaked) {
      q.energy = round(q.energy - config.cloak.drainPerSecond * config.ranks[q.rank].cloakDrainMul * dt);
      if (q.energy <= 0) { q.energy = 0; q.cloaked = false; event(s, "warn", `${q.label} : camouflage épuisé.`); }
    } else q.energy = round(Math.min(config.cloak.energyMax, q.energy + config.cloak.regenPerSecond * dt));
  }

  resolveCasualties(s, config);

  // 8. Phase changes, capture, end conditions.
  if (s.phase === "breche" && s.spawnedWaves >= config.waves.length && !s.hostiles.some(h => h.kind === "wave")) {
    s.phase = "donjon";
    event(s, "good", "Les contre-vagues sont brisées. Prenez le brasier du donjon.");
  }
  const atKeep = s.squads.filter(q => q.mode !== "down" && q.x >= f.keepX - 1e-9);
  if (s.phase === "donjon" && s.hostiles.length === 0 && atKeep.length) {
    if (s.captureProgress === 0) event(s, "info", "Vos chasseurs saisissent le brasier.");
    s.captureProgress = round(s.captureProgress + dt);
    if (s.captureProgress >= config.captureSeconds - 1e-9) {
      s.outcome = "victory"; s.phase = "fin";
      s.outcomeReason = "Le brasier du donjon est à vous : la cité rivale reconnaît votre victoire.";
      event(s, "good", s.outcomeReason);
    }
  }
  if (!s.outcome && s.squads.every(q => q.mode === "down")) {
    s.outcome = "defeat"; s.phase = "fin";
    s.outcomeReason = "Le parti de guerre est brisé sous les murs.";
    event(s, "warn", s.outcomeReason);
  }
  if (!s.outcome && s.time >= config.timeLimitSeconds - 1e-9) {
    s.outcome = "defeat"; s.phase = "fin";
    s.outcomeReason = "Les renforts du clan rival arrivent : le siège est perdu.";
    event(s, "warn", s.outcomeReason);
  }
  if (!rand) s.rngState = rngState;
  return s;
}

function squadConfig(config: SiegeConfigV1, id: string): SiegeSquadConfigV1 {
  return config.squads.find(q => q.id === id)!;
}

/** Steps `ticks` times; convenience for tests and fast-forward. */
export function runSiegeTicksV1(state: SiegeStateV1, ticks: number, config: SiegeConfigV1 = SIEGE_CONFIG_V1): SiegeStateV1 {
  let s = state;
  for (let i = 0; i < ticks && !s.outcome; i++) s = stepSiegeV1(s, config);
  return s;
}
