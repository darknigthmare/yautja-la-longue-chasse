/**
 * V242 · Deterministic hunts in caves and the late-game regional wilds.
 * Original regional quarry of this game, not a claim about a film's creatures.
 * Movement/portals stay with their scene. This module owns only hunt combat,
 * objective receipts and a settlement calculated from replayed evidence.
 */
import { HOMEWORLD_REGION_IDS_V68, HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { RankId } from '../types';
import { regionalAttackV243, regionalAttackTimingV243, regionalCombatProfileV243, regionalDamageMultiplierV243,
  regionalShapeContainsV243, cloneRegionalShapeV243, createRegionalHazardV243, REGIONAL_HAZARD_LIMIT_V243,
  REGIONAL_HAZARD_HIT_COOLDOWN_V243, REGIONAL_PLAYER_ATTACK_COMMIT_V243,
  type RegionalEnemyStateV243, type RegionalCombatStateV243, type RegionalZoneCombatV243 } from './homeworldRegionalCombatV243';

export interface HuntPointV242 { x: number; y: number }
export type HuntRoleV242 = 'guard' | 'boss' | 'giant' | 'world-boss';
export type HuntAttackV242 = 'claw' | 'charge' | 'slam' | 'ring';
export interface HuntsSetupV242 { rankId: RankId; expeditions: string[]; completedContracts: string[] }
export interface HuntEnemySpawnV242 extends HuntPointV242 { id: string; role: HuntRoleV242 }
export interface HuntEnemyV242 extends HuntPointV242 {
  id: string; zoneId: string; region: HomeworldRegionIdV68; role: HuntRoleV242; label: string; artId: string;
  home: HuntPointV242; radius: number; hp: number; maxHp: number;
  phase: 'idle' | 'pursuit' | 'windup' | 'strike' | 'recovery' | 'returning' | 'down' | 'sealed';
  phaseTicks: number; phaseIndex: 1 | 2 | 3; attack: HuntAttackV242; target: HuntPointV242;
  attackOrigin: HuntPointV242; attackRadius: number; heading: number; attackSerial: number; cooldown: number;
  path: HuntPointV242[]; pathTicks: number; lostTicks: number; strikeHit: boolean;
  /** Absent in every historical V242 departure. */
  regionalCombatV243?: RegionalEnemyStateV243;
}
export interface HuntEffectV242 extends HuntPointV242 {
  id: string; zoneId: string; kind: 'melee' | 'plasma' | 'dodge' | 'hit' | 'defeat' | 'phase'; target?: HuntPointV242;
  ttl: number; total: number; enemyId?: string;
}
export interface HuntZoneStateV242 { id: string; enemies: HuntEnemyV242[]; enteredTick: number; regionalCombatV243?: RegionalZoneCombatV243 }
export interface HuntsStateV242 {
  version: 242; activeZoneId: string | null; progression: HuntsSetupV242; zones: Record<string, HuntZoneStateV242>;
  kills: string[]; records: string[]; visitedZones: string[];
  meleeCooldown: number; rangedCooldown: number; dodgeCooldown: number; invulnerableTicks: number;
  dodgeHeld: boolean; effects: HuntEffectV242[]; tick: number;
  regionalCombatV243?: RegionalCombatStateV243;
}
export interface HuntPlayerV242 extends HuntPointV242 { heading: number; health: number; energy: number }
export interface HuntInputV242 { melee?: boolean; ranged?: boolean; dodge?: boolean }
export interface HuntSceneV242 {
  zoneId: string; region: HomeworldRegionIdV68; kind: 'cave' | 'elite'; level: number;
  width: number; height: number; spawn: HuntPointV242;
  enemySpawns?: readonly HuntEnemySpawnV242[]; recordedFeatures?: readonly string[];
  regionalCombatVersion?: 243;
  collision: (point: HuntPointV242, radius: number, from?: HuntPointV242) => boolean;
  navigate?: (from: HuntPointV242, to: HuntPointV242, radius: number) => readonly HuntPointV242[];
}
export interface HuntEventV242 { type: 'hunt'; action: 'attack' | 'damage' | 'defeat' | 'phase' | 'dodge' | 'awakened'; text: string; enemyId?: string; amount?: number }
export interface HuntRewardV242 { honor: number; marks: number; materials: Record<string, number>; trophy?: string }
export interface HuntContractViewV242 {
  id: string; region: HomeworldRegionIdV68; label: string; description: string;
  status: 'active' | 'ready' | 'claimed'; steps: { id: string; label: string; done: boolean }[]; reward: HuntRewardV242;
}
export interface HuntsCampaignStateV242 { version: 242; owner: string; settledRuns: string[]; completedContracts: string[]; claimedRewards: string[] }
export interface HuntTrophyV242 { id: string; label: string; region: HomeworldRegionIdV68; tier: string; by: 'player'; runId: string }
export interface HuntsSettlementV242 {
  state: HuntsCampaignStateV242; honorDelta: number; marksDelta: number; materials: Record<string, number>;
  trophies: HuntTrophyV242[]; lines: string[];
}

const roles: readonly HuntRoleV242[] = ['guard', 'boss', 'giant', 'world-boss'];
const ranks: readonly RankId[] = ['young-blood', 'blooded', 'elite', 'elder'];
const distance = (a: HuntPointV242, b: HuntPointV242) => Math.hypot(a.x - b.x, a.y - b.y);
const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const point = (p: HuntPointV242): HuntPointV242 => ({ x: p.x, y: p.y });
const finitePoint = (p: HuntPointV242): boolean => Number.isFinite(p.x) && Number.isFinite(p.y);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const validRegion = (v: unknown): v is HomeworldRegionIdV68 => typeof v === 'string' && (HOMEWORLD_REGION_IDS_V68 as readonly string[]).includes(v);
const uniqueStrings = (v: unknown, maximum: number): v is string[] => Array.isArray(v) && v.length <= maximum && v.every(x => typeof x === 'string') && new Set(v).size === v.length;
const contractIds = new Set(HOMEWORLD_REGION_IDS_V68.flatMap(region => [`cave-${region}-survey`, `cave-${region}-guardian`, `elite-${region}-apex`]));
const validReward = (id: string) => contractIds.has(id) || /^hunt-(?:cave|elite)-/.test(id) && id.length < 180;

/** Fixed content identities. The named animals are original elders of regional fauna. */
export const HUNT_REGIONAL_QUARRY_V242: Readonly<Record<HomeworldRegionIdV68, { guard: string; boss: string; giant: string; worldBoss: string; material: string }>> = Object.freeze({
  'ash-marches': { guard: 'Traqueur des scories', boss: 'Brise-Basalte', giant: 'Dos-de-Fournaise', worldBoss: 'L’Ancien des Coulées', material: 'plaques de basalte vivant' },
  'glass-desert': { guard: 'Fouisseur des éclats', boss: 'Mâchoire de Verre', giant: 'Briseur de Dunes', worldBoss: 'L’Ancien sous les Miroirs', material: 'écailles vitrifiées' },
  'pillar-jungle': { guard: 'Traqueur des racines', boss: 'Griffe des Piliers', giant: 'Porte-Canopée', worldBoss: 'Le Patriarche des Racines', material: 'tendons de traqueur' },
  'luminous-marshes': { guard: 'Carapace des eaux sombres', boss: 'Veilleuse des Vasques', giant: 'Porte-Racines', worldBoss: 'La Matriarche des Eaux Noires', material: 'plaques bioluminescentes' },
  'storm-chain': { guard: 'Chasseur des corniches', boss: 'Serre des Trois Vents', giant: 'Aile-de-Basalte', worldBoss: 'L’Ancien des Orages', material: 'crêtes conductrices' },
  'leviathan-coast': { guard: 'Chasseur des récifs', boss: 'Brise-Marée', giant: 'Dos des Profondeurs', worldBoss: 'Le Grand Veilleur du Ressac', material: 'carapaces du rivage' },
  'thermal-caves': { guard: 'Rampant des fumerolles', boss: 'Gueule des Forges Basses', giant: 'Porte-Cheminées', worldBoss: 'Le Cœur de la Roche Chaude', material: 'plaques thermorésistantes' },
  'cold-crown': { guard: 'Pisteur du givre noir', boss: 'Croc du Dernier Givre', giant: 'Échine des Hautes Neiges', worldBoss: 'Le Patriarche du Glacier', material: 'fourrures isolantes' },
  'first-city-ruins': { guard: 'Traqueur des jardins de pierre', boss: 'Serpent des Soubassements', giant: 'Colosse des Colonnes', worldBoss: 'La Sentinelle des Premières Chasses', material: 'crêtes minéralisées' },
  'forbidden-reserve': { guard: 'Prédateur du vallon isolé', boss: 'Griffe du Confinement', giant: 'Briseur de l’Arche', worldBoss: 'L’Apex de la Roche-Voilée', material: 'plaques de prédateur confiné' },
});

export function validHuntsSetupV242(value: unknown): value is HuntsSetupV242 {
  return record(value) && Object.keys(value).length === 3 && ranks.includes(value.rankId as RankId) && uniqueStrings(value.expeditions, 10) && value.expeditions.every(validRegion) &&
    uniqueStrings(value.completedContracts, 30) && value.completedContracts.every(id => contractIds.has(id));
}
export function createHuntsV242(setup: HuntsSetupV242): HuntsStateV242 {
  if (!validHuntsSetupV242(setup)) throw new TypeError('V242: invalid progression snapshot');
  return { version: 242, activeZoneId: null, progression: { ...setup, expeditions: [...setup.expeditions], completedContracts: [...setup.completedContracts] },
    zones: {}, kills: [], records: [], visitedZones: [], meleeCooldown: 0, rangedCooldown: 0, dodgeCooldown: 0, invulnerableTicks: 0,
    dodgeHeld: false, effects: [], tick: 0 };
}
export function emptyHuntsCampaignV242(owner: string): HuntsCampaignStateV242 {
  return { version: 242, owner, settledRuns: [], completedContracts: [], claimedRewards: [] };
}
export function normalizeHuntsCampaignV242(value: unknown, owner: string): HuntsCampaignStateV242 | undefined {
  if (!record(value) || value.version !== 242 || value.owner !== owner || !uniqueStrings(value.settledRuns, 200) ||
    !value.settledRuns.every(id => /^[\w-]{8,64}$/.test(id)) || !uniqueStrings(value.completedContracts, 30) ||
    !value.completedContracts.every(id => contractIds.has(id)) || !uniqueStrings(value.claimedRewards, 2000) || !value.claimedRewards.every(validReward)) return undefined;
  return { version: 242, owner, settledRuns: [...value.settledRuns], completedContracts: [...value.completedContracts], claimedRewards: [...value.claimedRewards] };
}
export function eliteAccessV242(setup: HuntsSetupV242, region: HomeworldRegionIdV68): { allowed: boolean; reason: string } {
  if (setup.rankId !== 'elite' && setup.rankId !== 'elder') return { allowed: false, reason: 'Le rang Élite est requis pour ce territoire de grande chasse.' };
  if (!setup.expeditions.includes(region)) return { allowed: false, reason: 'Rapporte d’abord l’expédition de cette région au clan.' };
  if (!setup.completedContracts.includes(`cave-${region}-guardian`)) return { allowed: false, reason: 'Achève la chasse de la chambre profonde et rapporte son contrat au clan.' };
  return { allowed: true, reason: '' };
}

/** Body radii remain small enough for the native cave passages. Giants are outdoors only. */
export const HUNT_ROLE_STATS_V242 = Object.freeze({
  guard: { hp: 82, eliteHp: 190, radius: 25, speed: 99, damage: 9, notice: 520, leash: 1100, windup: 48, recovery: 62 },
  boss: { hp: 380, eliteHp: 620, radius: 54, speed: 90, damage: 18, notice: 650, leash: 1200, windup: 66, recovery: 104 },
  giant: { hp: 1000, eliteHp: 1000, radius: 105, speed: 77, damage: 27, notice: 1050, leash: 1900, windup: 96, recovery: 125 },
  'world-boss': { hp: 1700, eliteHp: 1700, radius: 150, speed: 81, damage: 34, notice: 1400, leash: 2500, windup: 112, recovery: 138 },
});

const caveSpawns = (scene: HuntSceneV242): HuntEnemySpawnV242[] => [
  { id: `${scene.zoneId}-guard-1`, role: 'guard', x: 1130, y: 2050 },
  { id: `${scene.zoneId}-guard-2`, role: 'guard', x: 1050, y: 1770 },
  { id: `${scene.zoneId}-guard-3`, role: 'guard', x: 3910, y: 580 },
  ...(scene.level === -2 ? [{ id: `${scene.zoneId}-guardian`, role: 'boss' as const, x: 4150, y: 1010 }] : []),
];
function safeSpawn(scene: HuntSceneV242, source: HuntEnemySpawnV242, radius: number): HuntPointV242 {
  for (const shift of [0, 60, 120, 180, 260]) for (let j = 0; j < (shift ? 16 : 1); j++) {
    const p = { x: source.x + Math.cos(j * Math.PI / 8) * shift, y: source.y + Math.sin(j * Math.PI / 8) * shift };
    if (distance(p, scene.spawn) >= 300 + radius && !scene.collision(p, radius)) return p;
  }
  throw new Error('V242: unsafe enemy spawn ' + source.id);
}
function createZone(scene: HuntSceneV242, tick: number): HuntZoneStateV242 {
  const definitions = scene.enemySpawns ?? (scene.kind === 'cave' ? caveSpawns(scene) : []);
  if (definitions.length > 64 || new Set(definitions.map(e => e.id)).size !== definitions.length) throw new TypeError('V242: invalid encounter catalogue');
  return { id: scene.zoneId, enteredTick: tick,
    ...(scene.regionalCombatVersion === 243 ? { regionalCombatV243: { hazards: [], serial: 0, hitCooldown: 0 } } : {}), enemies: definitions.map(source => {
    if (!roles.includes(source.role) || !finitePoint(source) || source.id.length > 160) throw new TypeError('V242: invalid encounter');
    const stats = HUNT_ROLE_STATS_V242[source.role], p = safeSpawn(scene, source, stats.radius), quarry = HUNT_REGIONAL_QUARRY_V242[scene.region];
    const hp = scene.kind === 'elite' ? stats.eliteHp : stats.hp;
    const enemy: HuntEnemyV242 = { ...p, id: source.id, zoneId: scene.zoneId, region: scene.region, role: source.role,
      label: source.role === 'world-boss' ? quarry.worldBoss : quarry[source.role], artId: scene.region + '-' + source.role,
      home: point(p), radius: stats.radius, hp, maxHp: hp, phase: source.role === 'world-boss' ? 'sealed' as const : 'idle' as const,
      phaseTicks: 0, phaseIndex: 1 as const, attack: 'claw' as const, target: point(p), attackOrigin: point(p), attackRadius: stats.radius + 100,
      heading: Math.PI, attackSerial: 0, cooldown: 0, path: [], pathTicks: 0, lostTicks: 0, strikeHit: false };
    if (scene.regionalCombatVersion === 243) enemy.regionalCombatV243 = regionalAttackTimingV243(enemy, stats.windup, stats.recovery);
    return enemy;
  }) };
}
/** V244 adds distinct quest fauna through the same construction, collisions,
 * combat and art as ordinary quarry. Historical callers never use this path. */
export function withQuestEnemiesV244(previous: HuntsStateV242, scene: HuntSceneV242, spawns: readonly HuntEnemySpawnV242[], activeIds: readonly string[], tick: number): HuntsStateV242 {
  if (!spawns.length && !previous.zones[scene.zoneId]?.enemies.some(enemy => enemy.id.includes('-quest-') && enemy.hp === 0)) return previous;
  const zone = previous.zones[scene.zoneId] ?? createZone(scene, tick);
  const keep = zone.enemies.filter(enemy => !enemy.id.includes('-quest-') || enemy.hp > 0 || activeIds.includes(enemy.id));
  const missing = spawns.filter(source => !keep.some(enemy => enemy.id === source.id) && !previous.kills.includes(source.id));
  if (missing.length > 20 || missing.some(source => !source.id.includes('-quest-') || source.role !== 'guard')) throw new TypeError('V244: invalid quest quarry');
  const added = missing.length ? createZone({ ...scene, enemySpawns: missing }, tick).enemies : [];
  return { ...previous, zones: { ...previous.zones, [scene.zoneId]: { ...zone, enemies: [...keep, ...added] } } };
}
/** V245 rosters use native guard bodies and damage. Placement also reserves
 * space around existing fauna and earlier members of this same encounter.
 * Historical V242/V244 callers never enter this adapter. */
export function withQuestEnemiesV245(previous: HuntsStateV242, scene: HuntSceneV242, spawns: readonly HuntEnemySpawnV242[], activeIds: readonly string[], tick: number): HuntsStateV242 {
  if (!spawns.length && !previous.zones[scene.zoneId]?.enemies.some(enemy => enemy.id.includes('-quest-v245-') && enemy.hp === 0)) return previous;
  const zone = previous.zones[scene.zoneId] ?? createZone(scene, tick);
  const keep = zone.enemies.filter(enemy => !enemy.id.includes('-quest-v245-') || enemy.hp > 0 || activeIds.includes(enemy.id));
  const missing = spawns.filter(source => !keep.some(enemy => enemy.id === source.id) && !previous.kills.includes(source.id));
  if (missing.length > 3 || new Set(missing.map(source => source.id)).size !== missing.length
    || missing.some(source => !source.id.includes('-quest-v245-') || source.role !== 'guard')) throw new TypeError('V245: invalid quest roster');
  const enemies = [...keep];
  for (const source of missing) {
    const occupied = enemies.filter(enemy => enemy.hp > 0);
    const sceneWithBodies = { ...scene, enemySpawns: [source],
      collision: (p: HuntPointV242, radius: number, from?: HuntPointV242) => scene.collision(p, radius, from)
        || occupied.some(enemy => distance(enemy, p) < enemy.radius + radius + 16) };
    enemies.push(...createZone(sceneWithBodies, tick).enemies);
  }
  return { ...previous, zones: { ...previous.zones, [scene.zoneId]: { ...zone, enemies } } };
}
function cloneActive(previous: HuntsStateV242, scene: HuntSceneV242, tick: number): HuntsStateV242 {
  const previousZone = previous.zones[scene.zoneId];
  const continuous = previous.activeZoneId === scene.zoneId && tick === previous.tick + 1;
  return { ...previous, activeZoneId: scene.zoneId,
    ...(scene.regionalCombatVersion === 243 ? { regionalCombatV243: { version: 243 as const, attackCommitTicks: previous.regionalCombatV243?.attackCommitTicks ?? 0 } } : {}),
    zones: { ...previous.zones, [scene.zoneId]: previousZone ? { ...previousZone,
      ...(scene.regionalCombatVersion === 243 ? { regionalCombatV243: { serial: previousZone.regionalCombatV243?.serial ?? 0,
        hitCooldown: previousZone.regionalCombatV243?.hitCooldown ?? 0,
        hazards: (previousZone.regionalCombatV243?.hazards ?? []).map(hazard => ({ ...hazard, origin: point(hazard.origin), shape: cloneRegionalShapeV243(hazard.shape) })) } } : {}),
      enemies: previousZone.enemies.map(enemy => ({ ...enemy, home: point(enemy.home), target: point(enemy.target), attackOrigin: point(enemy.attackOrigin), path: enemy.path.map(point),
        ...(scene.regionalCombatVersion === 243 ? { regionalCombatV243: enemy.regionalCombatV243 ? { ...enemy.regionalCombatV243 }
          : regionalAttackTimingV243(enemy, HUNT_ROLE_STATS_V242[enemy.role].windup, HUNT_ROLE_STATS_V242[enemy.role].recovery) } : {}) })) } : createZone(scene, tick) },
    kills: [...previous.kills], records: [...previous.records], visitedZones: [...previous.visitedZones],
    effects: continuous ? previous.effects.map(e => ({ ...e, ttl: e.ttl - 1 })).filter(e => e.ttl > 0 && e.zoneId === scene.zoneId) : [] };
}

export type HuntAttackShapeV242 =
  | { kind: 'cone'; origin: HuntPointV242; heading: number; radius: number; halfAngle: number }
  | { kind: 'capsule'; from: HuntPointV242; to: HuntPointV242; radius: number }
  | { kind: 'disc'; center: HuntPointV242; radius: number }
  | { kind: 'ring'; center: HuntPointV242; innerRadius: number; outerRadius: number };
export function huntAttackShapeV242(enemy: HuntEnemyV242): HuntAttackShapeV242 {
  if (enemy.attack === 'charge') return { kind: 'capsule', from: enemy.attackOrigin, to: enemy.target, radius: enemy.radius + 22 };
  if (enemy.attack === 'slam') return { kind: 'disc', center: enemy.target, radius: enemy.attackRadius };
  if (enemy.attack === 'ring') return { kind: 'ring', center: enemy.attackOrigin, innerRadius: enemy.radius + 50, outerRadius: enemy.attackRadius };
  return { kind: 'cone', origin: enemy.attackOrigin, heading: enemy.heading, radius: enemy.attackRadius, halfAngle: Math.PI * .38 };
}
function segmentDistance(p: HuntPointV242, a: HuntPointV242, b: HuntPointV242): number {
  const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return distance(p, { x: a.x + dx * t, y: a.y + dy * t });
}
export function huntShapeContainsV242(shape: HuntAttackShapeV242, p: HuntPointV242, radius = 10): boolean {
  return regionalShapeContainsV243(shape, p, radius);
}
export function hasHuntThreatV242(hunts: HuntsStateV242 | undefined, zoneId: string, player: HuntPointV242): boolean {
  return !!hunts?.zones[zoneId]?.enemies.some(enemy => enemy.hp > 0 && !['idle', 'sealed', 'down', 'returning'].includes(enemy.phase) &&
    distance(player, enemy) < HUNT_ROLE_STATS_V242[enemy.role].leash);
}
/** Live quarry has a physical body, including a dormant world boss. Moving out
 * of an existing overlap remains legal so pursuit can never trap the hunter. */
export function huntBodyCollisionV242(hunts: HuntsStateV242 | undefined, zoneId: string, destination: HuntPointV242, radius = 10, from?: HuntPointV242): boolean {
  if (!finitePoint(destination) || !Number.isFinite(radius) || radius < 0 || from && !finitePoint(from)) return true;
  return !!hunts?.zones[zoneId]?.enemies.some(enemy => {
    if (enemy.hp <= 0 || enemy.phase === 'down') return false;
    const body = enemy.radius + radius;
    if (from && distance(from, enemy) < body && distance(destination, enemy) > distance(from, enemy) &&
      (from.x - enemy.x) * (destination.x - from.x) + (from.y - enemy.y) * (destination.y - from.y) >= 0) return false;
    return from ? segmentDistance(enemy, from, destination) < body : distance(enemy, destination) < body;
  });
}
export function recordHuntFeatureV242(hunts: HuntsStateV242, zoneId: string, featureId: string): HuntsStateV242 {
  if (!hunts.visitedZones.includes(zoneId) || featureId !== `${zoneId}-record` || hunts.records.includes(featureId)) return hunts;
  return { ...hunts, records: [...hunts.records, featureId] };
}

function addEffect(hunts: HuntsStateV242, effect: Omit<HuntEffectV242, 'id' | 'zoneId' | 'ttl' | 'total'>, duration: number): void {
  hunts.effects.push({ ...effect, id: `${hunts.tick}-${hunts.effects.length}-${effect.kind}`, zoneId: hunts.activeZoneId!, ttl: duration, total: duration });
  if (hunts.effects.length > 36) hunts.effects.shift();
}
function moveEnemy(enemy: HuntEnemyV242, destination: HuntPointV242, scene: HuntSceneV242, speed: number): boolean {
  const delta = Math.min(distance(enemy, destination), speed / 60); if (delta < .001) return true;
  const desired = Math.atan2(destination.y - enemy.y, destination.x - enemy.x);
  for (const offset of [0, .35, -.35, .7, -.7, 1.1, -1.1]) {
    const p = { x: enemy.x + Math.cos(desired + offset) * delta, y: enemy.y + Math.sin(desired + offset) * delta };
    if (!scene.collision(p, enemy.radius, enemy)) { enemy.x = p.x; enemy.y = p.y; enemy.heading = desired + offset; return true; }
  }
  return false;
}
function attackFor(enemy: HuntEnemyV242): HuntAttackV242 {
  if (enemy.role === 'guard') return 'claw';
  if (enemy.role === 'boss') return enemy.attackSerial % 2 ? 'charge' : 'claw';
  if (enemy.role === 'giant') return (['slam', 'ring', 'charge'] as const)[enemy.attackSerial % 3];
  return (['ring', 'charge', 'slam', 'ring'] as const)[enemy.attackSerial % 4];
}
function armAttack(enemy: HuntEnemyV242, player: HuntPlayerV242, scene: HuntSceneV242): void {
  const regional = scene.regionalCombatVersion === 243;
  enemy.attack = regional ? regionalAttackV243(enemy) : attackFor(enemy); enemy.attackOrigin = point(enemy); enemy.target = point(player);
  enemy.heading = Math.atan2(player.y - enemy.y, player.x - enemy.x); enemy.phase = 'windup';
  enemy.phaseTicks = HUNT_ROLE_STATS_V242[enemy.role].windup; enemy.strikeHit = false; enemy.path = [];
  if (regional) {
    enemy.regionalCombatV243 = regionalAttackTimingV243(enemy, enemy.phaseTicks, HUNT_ROLE_STATS_V242[enemy.role].recovery);
    enemy.phaseTicks = enemy.regionalCombatV243.windupTotal;
  }
  enemy.attackRadius = enemy.attack === 'ring' ? enemy.radius + (enemy.role === 'world-boss' ? 350 : 240)
    : enemy.attack === 'slam' ? enemy.radius + 110 : enemy.radius + 100;
  if (enemy.attack === 'charge') {
    const extra = regional ? regionalCombatProfileV243(enemy.region).chargeExtra * (enemy.role === 'guard' ? .5 : 1) : 0;
    const length = Math.min(distance(enemy, player) + 60 + extra, (enemy.role === 'world-boss' ? 680 : 480) + extra);
    enemy.target = point(enemy);
    for (let d = 12; d <= length; d += 12) {
      const p = { x: enemy.attackOrigin.x + Math.cos(enemy.heading) * d, y: enemy.attackOrigin.y + Math.sin(enemy.heading) * d };
      if (scene.collision(p, enemy.radius, enemy.target)) break;
      enemy.target = p;
    }
    if (regional) enemy.regionalCombatV243!.chargeLength = distance(enemy.attackOrigin, enemy.target);
  }
}
function hitEnemy(hunts: HuntsStateV242, enemy: HuntEnemyV242, base: number, events: HuntEventV242[], attacker?: HuntPointV242): void {
  const vulnerable = enemy.phase === 'recovery', multiplier = attacker && enemy.regionalCombatV243
    ? regionalDamageMultiplierV243(enemy, attacker) : enemy.role === 'guard' ? 1 : vulnerable ? 1.7 : .62;
  const amount = Math.round(base * multiplier); enemy.hp = Math.max(0, enemy.hp - amount);
  addEffect(hunts, { ...point(enemy), kind: 'hit', enemyId: enemy.id }, 16);
  events.push({ type: 'hunt', action: 'damage', text: `${enemy.label} : ${amount} dégâts${vulnerable ? ' — ouverture exploitée'
    : attacker && multiplier < .6 ? ' — garde frontale' : attacker && multiplier > 1 ? ' — flanc exposé' : ''}.`, enemyId: enemy.id, amount });
  if (enemy.hp === 0) {
    enemy.phase = 'down'; enemy.phaseTicks = 0;
    if (!hunts.kills.includes(enemy.id)) hunts.kills.push(enemy.id);
    addEffect(hunts, { ...point(enemy), kind: 'defeat', enemyId: enemy.id }, 70);
    events.push({ type: 'hunt', action: 'defeat', text: `${enemy.label} abattu. La prise devra être rapportée au clan.`, enemyId: enemy.id });
  } else if (enemy.phase === 'idle') enemy.phase = 'pursuit';
}
function canTarget(enemy: HuntEnemyV242, player: HuntPlayerV242, scene: HuntSceneV242, range: number, angle: number): boolean {
  return enemy.hp > 0 && enemy.phase !== 'sealed' && distance(player, enemy) <= range + enemy.radius &&
    Math.abs(angleDelta(Math.atan2(enemy.y - player.y, enemy.x - player.x), player.heading)) <= angle && !scene.collision(enemy, 4, player);
}

/** Local clocks continue only in the active scene; source death never erases an
 * already announced danger. One shared hit interval prevents stacked pools. */
function stepRegionalHazardsV243(hunts: HuntsStateV242, player: HuntPlayerV242, scene: HuntSceneV242, events: HuntEventV242[]): void {
  const regional = hunts.zones[scene.zoneId].regionalCombatV243!;
  regional.hitCooldown = Math.max(0, regional.hitCooldown - 1);
  for (const hazard of regional.hazards) {
    if (hazard.phase === 'warning') {
      if (--hazard.remaining <= 0) { hazard.phase = 'active'; hazard.remaining = hazard.activeTicks; hazard.total = hazard.activeTicks; }
      continue;
    }
    hazard.pulseIn = Math.max(0, hazard.pulseIn - 1);
    if ((!hazard.hit || hazard.pulseEvery > 0) && hazard.pulseIn === 0 && regional.hitCooldown === 0 && hunts.invulnerableTicks === 0 &&
      huntShapeContainsV242(hazard.shape, player) && !scene.collision(player, 4, hazard.origin)) {
      player.health = Math.max(0, player.health - hazard.damage); hazard.hit = true; hazard.pulseIn = hazard.pulseEvery;
      regional.hitCooldown = REGIONAL_HAZARD_HIT_COOLDOWN_V243;
      addEffect(hunts, { ...point(player), kind: 'hit', enemyId: hazard.enemyId }, 18);
      events.push({ type: 'hunt', action: 'damage', enemyId: hazard.enemyId, amount: hazard.damage,
        text: `${hazard.label} : −${hazard.damage} santé. Quitte la zone annoncée.` });
    }
    hazard.remaining--;
  }
  regional.hazards = regional.hazards.filter(hazard => hazard.remaining > 0);
}
function leaveRegionalHazardV243(hunts: HuntsStateV242, enemy: HuntEnemyV242): void {
  const regional = hunts.zones[enemy.zoneId].regionalCombatV243!;
  const hazard = createRegionalHazardV243(enemy, huntAttackShapeV242(enemy), regional.serial + 1);
  if (!hazard || regional.hazards.some(existing => existing.enemyId === enemy.id) || regional.hazards.length >= REGIONAL_HAZARD_LIMIT_V243) return;
  regional.serial++; regional.hazards.push(hazard);
}

/** One 60 Hz combat step. Input and previous state are never mutated. */
export function stepHuntsV242(previous: HuntsStateV242, currentPlayer: HuntPlayerV242, scene: HuntSceneV242, input: HuntInputV242, tick: number):
  { hunts: HuntsStateV242; player: HuntPlayerV242; events: HuntEventV242[] } {
  if (!validRegion(scene.region) || !finitePoint(currentPlayer) || !Number.isInteger(tick) || tick < 0) throw new TypeError('V242: invalid combat scene');
  const hunts = cloneActive(previous, scene, tick), player = { ...currentPlayer }, events: HuntEventV242[] = [];
  hunts.tick = tick;
  if (!hunts.visitedZones.includes(scene.zoneId)) hunts.visitedZones.push(scene.zoneId);
  for (const id of scene.recordedFeatures ?? []) if (id === `${scene.zoneId}-record` && !hunts.records.includes(id)) hunts.records.push(id);
  const enemies = hunts.zones[scene.zoneId].enemies;
  const regional = scene.regionalCombatVersion === 243;
  if (regional) hunts.regionalCombatV243!.attackCommitTicks = Math.max(0, hunts.regionalCombatV243!.attackCommitTicks - 1);
  hunts.meleeCooldown = Math.max(0, hunts.meleeCooldown - 1); hunts.rangedCooldown = Math.max(0, hunts.rangedCooldown - 1);
  hunts.dodgeCooldown = Math.max(0, hunts.dodgeCooldown - 1); hunts.invulnerableTicks = Math.max(0, hunts.invulnerableTicks - 1);
  const dodgePressed = !!input.dodge && !hunts.dodgeHeld; hunts.dodgeHeld = !!input.dodge;
  if (player.health <= 0) return { hunts, player, events };
  // Stamina regenerates slowly in a fight, faster outside it; plasma and evasion share the resource.
  player.energy = Math.min(100, player.energy + (hasHuntThreatV242(hunts, scene.zoneId, player) ? 5 : 10) / 60);
  if (dodgePressed && hunts.dodgeCooldown === 0 && player.energy >= 20) {
    const origin = point(player);
    for (let distance = 10; distance <= 150; distance += 10) {
      const next = { x: origin.x + Math.cos(player.heading) * distance, y: origin.y + Math.sin(player.heading) * distance };
      if (scene.collision(next, 10, player) || huntBodyCollisionV242(hunts, scene.zoneId, next, 10, player)) break;
      player.x = next.x; player.y = next.y;
    }
    player.energy -= 20; hunts.dodgeCooldown = 62; hunts.invulnerableTicks = 24;
    addEffect(hunts, { ...origin, kind: 'dodge', target: point(player) }, 22);
    events.push({ type: 'hunt', action: 'dodge', text: 'Esquive — bref déplacement protégé.' });
  }
  if (input.melee && hunts.meleeCooldown === 0 && hunts.invulnerableTicks === 0 && (!regional || hunts.regionalCombatV243!.attackCommitTicks === 0)) {
    if (regional) hunts.regionalCombatV243!.attackCommitTicks = REGIONAL_PLAYER_ATTACK_COMMIT_V243;
    hunts.meleeCooldown = 35; addEffect(hunts, { ...point(player), target: { x: player.x + Math.cos(player.heading) * 112, y: player.y + Math.sin(player.heading) * 112 }, kind: 'melee' }, 15);
    const target = enemies.filter(enemy => canTarget(enemy, player, scene, 110, Math.PI * .4)).sort((a, b) => distance(a, player) - distance(b, player))[0];
    if (target) hitEnemy(hunts, target, 46, events, regional ? player : undefined);
    events.push({ type: 'hunt', action: 'attack', text: 'Lames de poignet.', enemyId: target?.id });
  }
  if (input.ranged && hunts.rangedCooldown === 0 && hunts.invulnerableTicks === 0 && player.energy >= 12 && (!regional || hunts.regionalCombatV243!.attackCommitTicks === 0)) {
    if (regional) hunts.regionalCombatV243!.attackCommitTicks = REGIONAL_PLAYER_ATTACK_COMMIT_V243;
    hunts.rangedCooldown = 48; player.energy -= 12;
    const target = enemies.filter(enemy => canTarget(enemy, player, scene, 650, Math.PI * .19)).sort((a, b) => distance(a, player) - distance(b, player))[0];
    let endpoint = target ? point(target) : point(player);
    if (!target) for (let d = 10; d <= 650; d += 10) {
      const next = { x: player.x + Math.cos(player.heading) * d, y: player.y + Math.sin(player.heading) * d };
      if (scene.collision(next, 2, endpoint)) break;
      endpoint = next;
    }
    addEffect(hunts, { ...point(player), target: endpoint, kind: 'plasma' }, 18);
    if (target) hitEnemy(hunts, target, 58, events, regional ? player : undefined);
    events.push({ type: 'hunt', action: 'attack', text: 'Tir plasma — 12 énergie.', enemyId: target?.id });
  }
  if (regional) stepRegionalHazardsV243(hunts, player, scene, events);
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const stats = HUNT_ROLE_STATS_V242[enemy.role]; enemy.cooldown = Math.max(0, enemy.cooldown - 1);
    if (enemy.phase === 'sealed') {
      const bosses = enemies.filter(other => other.role === 'boss' || other.role === 'giant');
      if (bosses.length >= 2 && bosses.every(other => other.hp <= 0)) {
        enemy.phase = 'idle'; enemy.cooldown = 120;
        events.push({ type: 'hunt', action: 'awakened', text: `${enemy.label} répond à la chute des deux dominants.`, enemyId: enemy.id });
      }
      continue;
    }
    const phaseIndex: 1 | 2 | 3 = enemy.hp <= enemy.maxHp * .3 ? 3 : enemy.hp <= enemy.maxHp * .6 ? 2 : 1;
    if (phaseIndex > enemy.phaseIndex && enemy.role !== 'guard') {
      enemy.phaseIndex = phaseIndex; addEffect(hunts, { ...point(enemy), kind: 'phase', enemyId: enemy.id }, 50);
      events.push({ type: 'hunt', action: 'phase', text: `${enemy.label} · phase ${phaseIndex}.`, enemyId: enemy.id });
    }
    const d = distance(player, enemy), sight = d < stats.notice && !scene.collision(player, 4, enemy);
    if (enemy.phase === 'idle') { if (sight && tick - hunts.zones[scene.zoneId].enteredTick >= 90) enemy.phase = 'pursuit'; else continue; }
    if (enemy.phase !== 'returning' && (distance(player, enemy.home) > stats.leash || player.health <= 0)) {
      enemy.phase = 'returning'; enemy.path = []; enemy.pathTicks = 0;
    }
    if (enemy.phase === 'returning') {
      if (scene.navigate && scene.collision(enemy.home, enemy.radius, enemy) && enemy.pathTicks-- <= 0) {
        enemy.path = [...scene.navigate(enemy, enemy.home, enemy.radius)].map(point).filter(p => distance(p, enemy) > 15); enemy.pathTicks = 90;
      }
      if (enemy.path.length && distance(enemy, enemy.path[0]) < 22) enemy.path.shift();
      moveEnemy(enemy, enemy.path[0] ?? enemy.home, scene, stats.speed * 1.4);
      if (distance(enemy, enemy.home) < 8) { enemy.x = enemy.home.x; enemy.y = enemy.home.y; enemy.hp = enemy.maxHp; enemy.phase = 'idle'; enemy.phaseIndex = 1; enemy.lostTicks = 0; enemy.cooldown = 120; }
      continue;
    }
    if (enemy.phase === 'windup') {
      if (--enemy.phaseTicks <= 0) { enemy.phase = 'strike'; enemy.phaseTicks = enemy.attack === 'charge'
        ? regional ? Math.max(24, Math.ceil((enemy.regionalCombatV243?.chargeLength ?? 0) / (1600 / 60))) : 24 : 10; }
      continue;
    }
    if (enemy.phase === 'strike') {
      if (enemy.attack === 'charge') moveEnemy(enemy, enemy.target, scene, 1600);
      if (!enemy.strikeHit && hunts.invulnerableTicks === 0 && huntShapeContainsV242(huntAttackShapeV242(enemy), player) && !scene.collision(player, 4, enemy.attackOrigin)) {
        // A charge only hurts when its moving body reaches the player, never along its future path.
        if (enemy.attack !== 'charge' || distance(enemy, player) <= enemy.radius + 32) {
          const amount = stats.damage + (scene.kind === 'elite' && enemy.role === 'guard' ? 5 : 0) + (enemy.phaseIndex - 1) * 3;
          player.health = Math.max(0, player.health - amount); enemy.strikeHit = true;
          addEffect(hunts, { ...point(player), kind: 'hit', enemyId: enemy.id }, 18);
          events.push({ type: 'hunt', action: 'damage', text: `${enemy.label} te touche : −${amount} santé.`, enemyId: enemy.id, amount });
        }
      }
      if (--enemy.phaseTicks <= 0) {
        if (regional) leaveRegionalHazardV243(hunts, enemy);
        enemy.phase = 'recovery'; enemy.phaseTicks = regional ? enemy.regionalCombatV243!.recoveryTotal : stats.recovery; enemy.attackSerial++;
      }
      continue;
    }
    if (enemy.phase === 'recovery') { if (--enemy.phaseTicks <= 0) { enemy.phase = 'pursuit'; enemy.cooldown = Math.max(28, 62 - enemy.phaseIndex * 10); } continue; }
    // Pursuit navigation is requested at most once per 90 simulation steps.
    enemy.lostTicks = sight ? 0 : enemy.lostTicks + 1;
    if (enemy.lostTicks > 360) { enemy.phase = 'returning'; enemy.path = []; continue; }
    const reach = enemy.role === 'guard' ? enemy.radius + 92 : enemy.role === 'boss' ? 230 : enemy.role === 'giant' ? 430 : 570;
    if (d <= reach && enemy.cooldown === 0 && !scene.collision(player, 4, enemy)) { armAttack(enemy, player, scene); continue; }
    if (!sight && scene.navigate && enemy.pathTicks-- <= 0) {
      enemy.path = [...scene.navigate(enemy, player, enemy.radius)].map(point).filter(p => distance(p, enemy) > 15); enemy.pathTicks = 90;
    }
    if (enemy.path.length && distance(enemy, enemy.path[0]) < 22) enemy.path.shift();
    moveEnemy(enemy, sight ? player : enemy.path[0] ?? player, scene, stats.speed * (1 + (enemy.phaseIndex - 1) * .1));
  }
  return { hunts, player, events };
}

function defeatCount(hunts: HuntsStateV242, zoneId: string, role: HuntRoleV242): number {
  return hunts.zones[zoneId]?.enemies.filter(enemy => !enemy.id.includes('-quest-') && enemy.role === role && enemy.hp === 0 && hunts.kills.includes(enemy.id)).length ?? 0;
}
export function huntContractViewsV242(hunts: HuntsStateV242, region?: HomeworldRegionIdV68): HuntContractViewV242[] {
  return (region ? [region] : HOMEWORLD_REGION_IDS_V68).flatMap(id => {
    const upper = `cave-${id}-upper`, lower = `cave-${id}-lower`, elite = `elite-${id}`, quarry = HUNT_REGIONAL_QUARRY_V242[id];
    const definition = HOMEWORLD_REGIONS_V68[id];
    const contracts = [
      { id: `cave-${id}-survey`, label: 'Pistes sous la roche', description: `${definition.clan} demande le relevé de la galerie haute et la sécurisation de son passage.`,
        steps: [{ id: 'enter', label: 'Atteindre la galerie haute', done: hunts.visitedZones.includes(upper) },
          { id: 'guards', label: 'Abattre deux prédateurs de la galerie', done: defeatCount(hunts, upper, 'guard') >= 2 },
          { id: 'record', label: 'Relever les marques de passage', done: hunts.records.includes(upper + '-record') }],
        reward: { honor: 6, marks: 8, materials: { [quarry.material]: 2 } } },
      { id: `cave-${id}-guardian`, label: 'La chasse de la chambre profonde', description: `Prouver la présence de ${quarry.boss}, le vaincre et rapporter le relevé au clan. Ce rapport ouvre la voie vers le territoire élite.`,
        steps: [{ id: 'enter', label: 'Atteindre la chambre profonde', done: hunts.visitedZones.includes(lower) },
          { id: 'boss', label: 'Vaincre ' + quarry.boss, done: defeatCount(hunts, lower, 'boss') >= 1 },
          { id: 'record', label: 'Consigner la chambre profonde', done: hunts.records.includes(lower + '-record') }],
        reward: { honor: 16, marks: 20, materials: { [quarry.material]: 4 } } },
      { id: `elite-${id}-apex`, label: id === 'first-city-ruins' ? 'Les gardiens des archives' : 'La grande chasse du territoire',
        description: id === 'first-city-ruins' ? 'Écarter le prédateur et neutraliser les deux sentinelles qui menacent les accès aux archives. Les noyaux des automates sont consignés comme vestiges, jamais comme crânes.'
          : `Abattre les deux dominants pour attirer ${quarry.worldBoss}, puis revenir porter le récit de cette chasse.`,
        steps: [{ id: 'boss', label: 'Vaincre ' + quarry.boss, done: defeatCount(hunts, elite, 'boss') >= 1 },
          { id: 'giant', label: 'Vaincre ' + quarry.giant, done: defeatCount(hunts, elite, 'giant') >= 1 },
          { id: 'world-boss', label: 'Vaincre ' + quarry.worldBoss, done: defeatCount(hunts, elite, 'world-boss') >= 1 }],
        reward: { honor: 40, marks: 55, materials: { [quarry.material]: 8 } } },
    ];
    return contracts.map(contract => ({ ...contract, region: id,
      status: hunts.progression.completedContracts.includes(contract.id) ? 'claimed' as const : contract.steps.every(step => step.done) ? 'ready' as const : 'active' as const }));
  });
}

/** Only called with the replayed end-state, after the campaign owns the return.
 * A rescue/death settles no carried rewards. Boss/contract receipts are lifetime
 * identities, so a new outing cannot mint a duplicate named trophy. */
export function settleHuntsV242(previous: HuntsCampaignStateV242 | null | undefined, owner: string, runId: string, hunts: HuntsStateV242,
  context: { health: number; returned: boolean }): HuntsSettlementV242 | null {
  const state = normalizeHuntsCampaignV242(previous, owner) ?? emptyHuntsCampaignV242(owner);
  if (!/^[\w-]{8,64}$/.test(runId) || state.settledRuns.includes(runId) || hunts.version !== 242 || !validHuntsSetupV242(hunts.progression)) return null;
  state.settledRuns = [...state.settledRuns, runId].slice(-200);
  const result: HuntsSettlementV242 = { state, honorDelta: 0, marksDelta: 0, materials: {}, trophies: [], lines: [] };
  if (!context.returned || !Number.isFinite(context.health) || context.health <= 0) {
    result.lines.push('Les prises et contrats de cette sortie n’ont pas été rapportés : aucune récompense de grande chasse.'); return result;
  }
  const addReward = (reward: HuntRewardV242) => {
    result.honorDelta += reward.honor; result.marksDelta += reward.marks;
    for (const [material, amount] of Object.entries(reward.materials)) result.materials[material] = (result.materials[material] ?? 0) + amount;
  };
  for (const contract of huntContractViewsV242(hunts)) if (contract.status === 'ready' && !state.completedContracts.includes(contract.id)) {
    state.completedContracts.push(contract.id); state.claimedRewards.push(contract.id); addReward(contract.reward);
    result.lines.push(`Contrat rapporté : ${contract.label} · ${HOMEWORLD_REGIONS_V68[contract.region].name}.`);
  }
  const ordinaryPerRegion: Partial<Record<HomeworldRegionIdV68, number>> = {};
  for (const zone of Object.values(hunts.zones)) for (const enemy of zone.enemies) {
    if (enemy.id.includes('-quest-') || enemy.hp !== 0 || enemy.phase !== 'down' || !hunts.kills.includes(enemy.id) || !validRegion(enemy.region)) continue;
    const quarry = HUNT_REGIONAL_QUARRY_V242[enemy.region];
    if (enemy.role === 'guard') {
      const n = ordinaryPerRegion[enemy.region] ?? 0;
      if (n < 5) { ordinaryPerRegion[enemy.region] = n + 1; addReward({ honor: 1, marks: 0, materials: { [quarry.material]: 1 } }); }
      continue;
    }
    const rewardId = 'hunt-' + enemy.id; if (state.claimedRewards.includes(rewardId)) continue;
    state.claimedRewards.push(rewardId);
    const construct = enemy.region === 'first-city-ruins' && (enemy.role === 'giant' || enemy.role === 'world-boss');
    const material = construct ? 'fragments de sentinelle' : quarry.material;
    const reward: HuntRewardV242 = enemy.role === 'world-boss' ? { honor: construct ? 0 : 35, marks: 30, materials: { [material]: 6 } }
      : enemy.role === 'giant' ? { honor: construct ? 0 : 20, marks: 18, materials: { [material]: 4 } }
      : { honor: 10, marks: 10, materials: { [material]: 2 } };
    addReward(reward); result.trophies.push({ id: rewardId, label: (construct ? 'Noyau neutralisé · ' : 'Trophée · ') + enemy.label, region: enemy.region,
      tier: enemy.role === 'world-boss' ? 'world-boss' : enemy.role === 'giant' ? 'géant' : 'nommé', by: 'player', runId });
    result.lines.push('Prise nommée rapportée : ' + enemy.label + '.');
  }
  result.lines.unshift(`Grandes chasses : +${result.honorDelta} honneur, +${result.marksDelta} marques du clan.`);
  return result;
}
