/** V243 · Original biome tactics. Geometry is shared by simulation and rendering.
 * This module has no clock, storage, random source or world mutation of its own.
 */
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { HuntAttackV242, HuntAttackShapeV242, HuntEnemyV242, HuntPointV242, HuntsStateV242 } from './homeworldHuntsV242';

export interface RegionalEnemyStateV243 {
  profileId: HomeworldRegionIdV68; windupTotal: number; recoveryTotal: number; chargeLength: number;
}
export interface RegionalCombatStateV243 { version: 243; attackCommitTicks: number }
export interface RegionalZoneCombatV243 { hazards: RegionalHazardV243[]; serial: number; hitCooldown: number }
export interface RegionalHazardV243 {
  id: string; enemyId: string; zoneId: string; label: string; kind: 'echo' | 'pool' | 'shards';
  shape: HuntAttackShapeV242; origin: HuntPointV242; phase: 'warning' | 'active'; remaining: number; total: number;
  warningTicks: number; activeTicks: number; damage: number; pulseEvery: number; pulseIn: number; hit: boolean;
}
interface HazardRecipeV243 {
  kind: RegionalHazardV243['kind']; on: HuntAttackV242; shape: 'same' | 'target-disc' | 'charge-trail' | 'expanded-ring';
  label: string; warning: number; duration: number; damage: number; pulseEvery: number;
}
export interface RegionalCombatProfileV243 {
  id: HomeworldRegionIdV68; label: string; counter: string; accent: string;
  cycles: readonly HuntAttackV242[]; guardCycle: readonly HuntAttackV242[];
  windupBonus: number; recoveryBonus: number; chargeExtra: number; chargeRecoveryBonus: number;
  guard: { halfAngle: number; frontMultiplier: number; flankMultiplier: number } | null;
  hazard: HazardRecipeV243 | null;
}
export const REGIONAL_HAZARD_LIMIT_V243 = 12;
export const REGIONAL_PLAYER_ATTACK_COMMIT_V243 = 18;
export const REGIONAL_HAZARD_HIT_COOLDOWN_V243 = 30;

const profile = (value: RegionalCombatProfileV243): Readonly<RegionalCombatProfileV243> => Object.freeze({ ...value,
  cycles: Object.freeze([...value.cycles]), guardCycle: Object.freeze([...value.guardCycle]),
  guard: value.guard ? Object.freeze({ ...value.guard }) : null, hazard: value.hazard ? Object.freeze({ ...value.hazard }) : null });
export const REGIONAL_COMBAT_PROFILES_V243: Readonly<Record<HomeworldRegionIdV68, Readonly<RegionalCombatProfileV243>>> = Object.freeze({
  'ash-marches': profile({ id: 'ash-marches', label: 'Scories brûlantes', accent: '#f19658',
    counter: 'La frappe laisse une braise annoncée. Quitte son disque avant l’embrasement et attaque depuis le bord.',
    cycles: ['slam', 'charge', 'ring'], guardCycle: ['claw'], windupBonus: 8, recoveryBonus: 12, chargeExtra: 0, chargeRecoveryBonus: 0, guard: null,
    hazard: { kind: 'pool', on: 'slam', shape: 'same', label: 'Braise au sol', warning: 54, duration: 180, damage: 6, pulseEvery: 45 } }),
  'glass-desert': profile({ id: 'glass-desert', label: 'Charge des éclats', accent: '#ead28e',
    counter: 'La charge dépasse le point visé. Écarte-toi du couloir, puis exploite la longue récupération sans revenir sur les éclats annoncés.',
    cycles: ['charge', 'claw', 'charge', 'ring'], guardCycle: ['claw', 'claw', 'charge'], windupBonus: 18, recoveryBonus: 0, chargeExtra: 220, chargeRecoveryBonus: 80, guard: null,
    hazard: { kind: 'shards', on: 'charge', shape: 'charge-trail', label: 'Traînée de verre', warning: 54, duration: 150, damage: 5, pulseEvery: 45 } }),
  'pillar-jungle': profile({ id: 'pillar-jungle', label: 'Racines de traque', accent: '#9ac783',
    counter: 'Les charges alternent avec les griffes. La frappe prépare une zone de racines : change d’appui avant leur arrivée.',
    cycles: ['charge', 'claw', 'slam', 'claw'], guardCycle: ['claw', 'charge'], windupBonus: 4, recoveryBonus: 20, chargeExtra: 80, chargeRecoveryBonus: 28, guard: null,
    hazard: { kind: 'pool', on: 'slam', shape: 'same', label: 'Racines fouettantes', warning: 66, duration: 180, damage: 4, pulseEvery: 45 } }),
  'luminous-marshes': profile({ id: 'luminous-marshes', label: 'Vasques irritantes', accent: '#77dcc0',
    counter: 'La nappe annoncée reste après la frappe, même si sa source tombe. Rejoins un sol libre avant de reprendre le combat ou le relevé.',
    cycles: ['slam', 'ring', 'claw'], guardCycle: ['claw'], windupBonus: 12, recoveryBonus: 14, chargeExtra: 0, chargeRecoveryBonus: 0, guard: null,
    hazard: { kind: 'pool', on: 'slam', shape: 'same', label: 'Nappe des vasques', warning: 75, duration: 240, damage: 4, pulseEvery: 45 } }),
  'storm-chain': profile({ id: 'storm-chain', label: 'Écho des orages', accent: '#a9ccff',
    counter: 'Après l’onde, un second impact est annoncé sur le point visé. Le premier avertissement terminé ne rend pas ce point sûr.',
    cycles: ['ring', 'charge', 'slam'], guardCycle: ['claw'], windupBonus: 10, recoveryBonus: 18, chargeExtra: 60, chargeRecoveryBonus: 20, guard: null,
    hazard: { kind: 'echo', on: 'ring', shape: 'target-disc', label: 'Second impact des orages', warning: 66, duration: 12, damage: 8, pulseEvery: 0 } }),
  'leviathan-coast': profile({ id: 'leviathan-coast', label: 'Double ressac', accent: '#80d3e6',
    counter: 'Une seconde onde plus extérieure est annoncée après la première. Reste dans le centre sûr ou franchis les deux limites.',
    cycles: ['ring', 'slam', 'charge'], guardCycle: ['claw'], windupBonus: 8, recoveryBonus: 20, chargeExtra: 0, chargeRecoveryBonus: 0, guard: null,
    hazard: { kind: 'echo', on: 'ring', shape: 'expanded-ring', label: 'Seconde onde du ressac', warning: 72, duration: 12, damage: 9, pulseEvery: 0 } }),
  'thermal-caves': profile({ id: 'thermal-caves', label: 'Souffle des fumerolles', accent: '#f5ae78',
    counter: 'La frappe prépare un évent temporaire. Son disque annonce chaque zone dangereuse ; contourne-le et attends l’accalmie.',
    cycles: ['slam', 'claw', 'ring'], guardCycle: ['claw', 'slam'], windupBonus: 14, recoveryBonus: 20, chargeExtra: 0, chargeRecoveryBonus: 0, guard: null,
    hazard: { kind: 'pool', on: 'slam', shape: 'same', label: 'Évent de vapeur', warning: 60, duration: 165, damage: 5, pulseEvery: 40 } }),
  'cold-crown': profile({ id: 'cold-crown', label: 'Élan du givre', accent: '#b9ecf4',
    counter: 'Le prédateur prolonge sa charge sur la glace. Laisse passer son corps, puis frappe pendant sa longue reprise d’appui.',
    cycles: ['charge', 'ring', 'claw'], guardCycle: ['claw', 'charge'], windupBonus: 16, recoveryBonus: 12, chargeExtra: 180, chargeRecoveryBonus: 64, guard: null, hazard: null }),
  'first-city-ruins': profile({ id: 'first-city-ruins', label: 'Garde des pierres', accent: '#e5c486',
    counter: 'Le secteur doré protège la face avant. Contourne-le pendant l’anticipation figée ou frappe durant la récupération ouverte.',
    cycles: ['claw', 'ring', 'slam'], guardCycle: ['claw'], windupBonus: 18, recoveryBonus: 24, chargeExtra: 0, chargeRecoveryBonus: 0,
    guard: { halfAngle: Math.PI / 3, frontMultiplier: .35, flankMultiplier: 1.1 }, hazard: null }),
  'forbidden-reserve': profile({ id: 'forbidden-reserve', label: 'Cuirasse du confinement', accent: '#d59ee6',
    counter: 'La cuirasse protège un secteur frontal étroit. Évite la charge, puis frappe le flanc exposé ou la récupération.',
    cycles: ['charge', 'claw', 'ring', 'slam'], guardCycle: ['claw', 'charge'], windupBonus: 12, recoveryBonus: 20, chargeExtra: 100, chargeRecoveryBonus: 32,
    guard: { halfAngle: Math.PI / 4, frontMultiplier: .42, flankMultiplier: 1.05 }, hazard: null }),
});

export const regionalCombatProfileV243 = (region: HomeworldRegionIdV68): Readonly<RegionalCombatProfileV243> => REGIONAL_COMBAT_PROFILES_V243[region];
const distance = (a: HuntPointV242, b: HuntPointV242) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const copyPoint = (p: HuntPointV242) => ({ x: p.x, y: p.y });
export function cloneRegionalShapeV243(shape: HuntAttackShapeV242): HuntAttackShapeV242 {
  if (shape.kind === 'cone') return { ...shape, origin: copyPoint(shape.origin) };
  if (shape.kind === 'capsule') return { ...shape, from: copyPoint(shape.from), to: copyPoint(shape.to) };
  return { ...shape, center: copyPoint(shape.center) };
}
/** This preserves the historical V242 equations exactly, and is shared by its
 * public hit-shape helper and the new hazard / guard accessors. */
export function regionalShapeContainsV243(shape: HuntAttackShapeV242, p: HuntPointV242, radius = 10): boolean {
  if (shape.kind === 'capsule') {
    const dx = shape.to.x - shape.from.x, dy = shape.to.y - shape.from.y;
    const t = clamp(((p.x - shape.from.x) * dx + (p.y - shape.from.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return distance(p, { x: shape.from.x + dx * t, y: shape.from.y + dy * t }) <= shape.radius + radius;
  }
  if (shape.kind === 'disc') return distance(shape.center, p) <= shape.radius + radius;
  if (shape.kind === 'ring') { const d = distance(shape.center, p); return d + radius >= shape.innerRadius && d - radius <= shape.outerRadius; }
  return distance(shape.origin, p) <= shape.radius + radius && Math.abs(angleDelta(Math.atan2(p.y - shape.origin.y, p.x - shape.origin.x), shape.heading)) <= shape.halfAngle;
}
export function regionalAttackV243(enemy: HuntEnemyV242): HuntAttackV242 {
  const profile = regionalCombatProfileV243(enemy.region), cycle = enemy.role === 'guard' ? profile.guardCycle : profile.cycles;
  return cycle[enemy.attackSerial % cycle.length];
}
export function regionalAttackTimingV243(enemy: HuntEnemyV242, baseWindup: number, baseRecovery: number): RegionalEnemyStateV243 {
  const profile = regionalCombatProfileV243(enemy.region), factor = enemy.role === 'guard' ? .5 : 1;
  return { profileId: enemy.region, windupTotal: baseWindup + Math.round(profile.windupBonus * factor),
    recoveryTotal: baseRecovery + Math.round((profile.recoveryBonus + (enemy.attack === 'charge' ? profile.chargeRecoveryBonus : 0)) * factor), chargeLength: 0 };
}
export function regionalGuardShapeV243(enemy: HuntEnemyV242): HuntAttackShapeV242 | null {
  const guard = enemy.regionalCombatV243 ? regionalCombatProfileV243(enemy.region).guard : null;
  if (!guard || enemy.hp <= 0 || ['recovery', 'returning', 'sealed', 'down'].includes(enemy.phase)) return null;
  return { kind: 'cone', origin: copyPoint(enemy), heading: enemy.heading, radius: enemy.radius + 55, halfAngle: guard.halfAngle };
}
export function regionalDamageMultiplierV243(enemy: HuntEnemyV242, attacker: HuntPointV242): number {
  if (enemy.phase === 'recovery') return enemy.role === 'guard' ? 1 : 1.7;
  const profile = regionalCombatProfileV243(enemy.region), guard = profile.guard;
  if (!regionalGuardShapeV243(enemy) || !guard) return enemy.role === 'guard' ? 1 : .62;
  const front = Math.abs(angleDelta(Math.atan2(attacker.y - enemy.y, attacker.x - enemy.x), enemy.heading)) <= guard.halfAngle;
  return front ? guard.frontMultiplier : guard.flankMultiplier;
}
export function createRegionalHazardV243(enemy: HuntEnemyV242, primary: HuntAttackShapeV242, serial: number): RegionalHazardV243 | null {
  const recipe = regionalCombatProfileV243(enemy.region).hazard;
  if (!enemy.regionalCombatV243 || enemy.role === 'guard' || !recipe || recipe.on !== enemy.attack) return null;
  let shape = cloneRegionalShapeV243(primary);
  if (recipe.shape === 'target-disc') shape = { kind: 'disc', center: copyPoint(enemy.target), radius: enemy.radius + 95 };
  if (recipe.shape === 'charge-trail') shape = { kind: 'capsule', from: copyPoint(enemy.attackOrigin), to: copyPoint(enemy), radius: Math.min(60, enemy.radius * .3 + 25) };
  if (recipe.shape === 'expanded-ring' && shape.kind === 'ring') shape = { ...shape, innerRadius: shape.innerRadius + 80, outerRadius: shape.outerRadius + 120 };
  return { id: `${enemy.zoneId}-hazard-${serial}`, enemyId: enemy.id, zoneId: enemy.zoneId, label: recipe.label, kind: recipe.kind,
    shape, origin: copyPoint(enemy.attackOrigin), phase: 'warning', remaining: recipe.warning, total: recipe.warning,
    warningTicks: recipe.warning, activeTicks: recipe.duration, damage: recipe.damage + (enemy.role === 'world-boss' ? 4 : enemy.role === 'giant' ? 2 : 0),
    pulseEvery: recipe.pulseEvery, pulseIn: 0, hit: false };
}
export function regionalHazardsV243(hunts: HuntsStateV242 | undefined, zoneId: string): readonly RegionalHazardV243[] {
  return hunts?.zones[zoneId]?.regionalCombatV243?.hazards ?? [];
}
/** Includes announced danger. LOS agrees with actual damage. Passing the scene
 * collision callback prevents a hazard behind a wall from blocking an action. */
export function regionalHazardAtV243(hunts: HuntsStateV242 | undefined, zoneId: string, p: HuntPointV242,
  collision?: (p: HuntPointV242, radius: number, from?: HuntPointV242) => boolean, radius = 10): RegionalHazardV243 | null {
  return regionalHazardsV243(hunts, zoneId).find(hazard => regionalShapeContainsV243(hazard.shape, p, radius) &&
    (!collision || !collision(p, 4, hazard.origin))) ?? null;
}
