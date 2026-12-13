import type { Loadout } from '../types';
import { isShipId, type ShipId } from '../shipCatalogue';
import type { ReserveHuntDraftV1 } from './reserveHuntV1';
import { reservePreyNaturalWeaponsV2, reservePreyContainmentV2, reservePreyV1, reservePreyLabelV1, reserveWorldV1, type ReserveTransportV1 } from './reserveHuntCatalogueV1';
import { stepReserveHuntFieldV2, reserveHuntFieldValidV2, type ReserveHybridStateV2, type ReserveSquadOrderV2 } from './reserveHuntSimulationV2';
import { reserveHuntRecoveryValidV1, type ReserveHuntRecoveryV1 } from './reserveHuntMedicalV1';
import type { ReserveHuntDeploymentStateV1 } from './reserveHuntDeploymentV1';
import { reserveHuntPresentationValidV1, type ReserveHuntPresentationV1 } from './reserveHuntPresentationV1';

export const RESERVE_HUNT_HZ_V1 = 30;
export interface ReserveHuntInputV1 {
  move?: -1 | 0 | 1; attack?: 'stun' | 'lethal'; capture?: boolean; extract?: boolean; cloak?: boolean; mount?: boolean;
  /** Hybrid terrain: screen-space intent, transformed to the current ground plane. */
  moveY?: -1 | 0 | 1; jump?: boolean; interact?: boolean; dodge?: boolean; scan?: boolean; order?: ReserveSquadOrderV2;
  /** Accepted only by an explicitly launched habitat-v2 sortie. */
  dive?: 'stun' | 'lethal';
  /** Accepted only when support-rescue-v1 was frozen at departure. */
  rescue?: boolean;
}
export type ReservePreyStatusV1 = 'descending' | 'active' | 'stunned' | 'captured' | 'dead' | 'escaped';
export interface ReserveFieldPreyV1 {
  id: string; definitionId: string; source: 'stasis' | 'wild'; x: number; y: number; facing: -1 | 1;
  hp: number; stun: number; status: ReservePreyStatusV1; landTick: number; cooldown: number;
  stunnedUntil: number; captureTicks: number; transport: ReserveTransportV1;
}
export interface ReserveFieldSupportV1 {
  id: string; kind: 'acolyte' | 'hound' | 'mount'; name: string; x: number; y: number; facing: -1 | 1;
  hp: number; maxHealth: number; cooldown: number; landTick: number; transport: ReserveTransportV1;
  status: 'descending' | 'active' | 'down' | 'extracted';
}
export interface ReserveHuntFieldV1 {
  version: 1; runId: string; worldId: string; shipId: ShipId; tick: number;
  phase: 'insertion' | 'hunt' | 'extraction' | 'returned' | 'incapacitated';
  draft: ReserveHuntDraftV1; loadout: Loadout; paidCost: number; launchRevision: number;
  player: { x: number; y: number; hp: number; energy: number; facing: -1 | 1; cooldown: number;
    cloak: boolean; mounted: boolean; landTick: number; previousCloak: boolean; previousMount: boolean };
  prey: ReserveFieldPreyV1[]; supports: ReserveFieldSupportV1[];
  extractionTicks: number; honorIncidents: number; lastEvent: string;
  /** Absent on legacy sorties, which keep their original physics until return. */
  hybrid?: ReserveHybridStateV2;
  /** Frozen at departure; injury recovery never changes a live run's physics. */
  recoveryV1?: ReserveHuntRecoveryV1;
  /** Explicitly frozen on new airdrop departures; absent on every older replay. */
  deploymentV1?: ReserveHuntDeploymentStateV1;
  /** Optional, versioned appearance snapshot; historical departures stay unchanged. */
  presentationV1?: ReserveHuntPresentationV1;
}
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const approach = (at: number, target: number, speed: number) => at + clamp(target - at, -speed, speed);
export function reserveHuntInputValidV1(input: unknown): input is ReserveHuntInputV1 {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const i = input as Record<string, unknown>;
  if (Object.keys(i).some(key => !['move', 'attack', 'capture', 'extract', 'cloak', 'mount', 'moveY', 'jump', 'interact', 'dodge', 'scan', 'order', 'dive', 'rescue'].includes(key))) return false;
  return (i.move === undefined || i.move === -1 || i.move === 0 || i.move === 1) &&
    (i.moveY === undefined || i.moveY === -1 || i.moveY === 0 || i.moveY === 1) &&
    (i.order === undefined || ['follow', 'hold', 'track'].includes(i.order as string)) &&
    (i.attack === undefined || i.attack === 'stun' || i.attack === 'lethal') &&
    (i.dive === undefined || i.dive === 'stun' || i.dive === 'lethal') &&
    ['capture', 'extract', 'cloak', 'mount', 'jump', 'interact', 'dodge', 'scan', 'rescue'].every(key => i[key] === undefined || typeof i[key] === 'boolean');
}
export function createReserveHuntFieldV1(input: {
  runId: string; shipId: ShipId; draft: ReserveHuntDraftV1; loadout: Loadout; paidCost: number; launchRevision: number;
  prey: { id: string; definitionId: string; source: 'stasis' | 'wild' }[]; supports: Pick<ReserveFieldSupportV1, 'id' | 'name' | 'kind' | 'maxHealth'>[];
}): ReserveHuntFieldV1 {
  const world = reserveWorldV1(input.draft.worldId)!;
  const drop = world.dropZones.find(zone => zone.id === input.draft.dropZoneId)!;
  const hunterLand = 120 + input.draft.headStartSeconds * RESERVE_HUNT_HZ_V1;
  return { version: 1, runId: input.runId, worldId: world.id, shipId: input.shipId, tick: 0, phase: 'insertion',
    draft: structuredClone(input.draft), loadout: structuredClone(input.loadout), paidCost: input.paidCost, launchRevision: input.launchRevision,
    player: { x: world.returnX, y: 0, hp: 100, energy: 100, facing: 1, cooldown: 0, cloak: false, mounted: false,
      landTick: hunterLand, previousCloak: false, previousMount: false },
    prey: input.prey.map((prey, index) => {
      const def = reservePreyV1(prey.definitionId)!;
      return { ...prey, x: drop.x + index * 90, y: prey.source === 'wild' ? 438 : 0, facing: 1, hp: def.maxHealth, stun: 0,
        status: prey.source === 'wild' ? 'active' : 'descending', landTick: prey.source === 'wild' ? 0 : (def.transport === 'heavy' ? 100 : def.transport === 'pod' ? 75 : 60) + index * 12,
        cooldown: 0, stunnedUntil: 0, captureTicks: 0, transport: def.transport };
    }),
    supports: input.supports.map((support, index) => ({ ...support, x: world.returnX + 55 + index * 65, y: 0,
      hp: support.maxHealth, facing: 1, cooldown: 0, status: 'descending',
      landTick: hunterLand + (support.kind === 'mount' ? 60 : 15 + index * 12),
      transport: support.kind === 'mount' ? 'heavy' : support.kind === 'hound' ? 'pod' : 'parachute' })),
    extractionTicks: 0, honorIncidents: 0, lastEvent: input.draft.source === 'wild'
      ? 'Une proie locale adulte est repérée. Aucun captif n’a été prélevé dans la soute.'
      : 'Caissons engagés. Les proies descendent avant le groupe de chasse.' };
}
function attackRanges(field: ReserveHuntFieldV1) {
  if (field.draft.equipment === 'unarmed') return { stun: 60, lethal: 0, stunDamage: 22, lethalDamage: 0, cooldown: 18 };
  if (field.draft.equipment === 'blades') return { stun: 70, lethal: 78, stunDamage: 25, lethalDamage: 32, cooldown: 17 };
  const net = field.loadout.gearIds.includes('netgun');
  const ranged = field.loadout.weaponIds.some(id => ['plasma-caster', 'smart-disc', 'yautja-bow'].includes(id));
  return { stun: net ? 420 : 92, lethal: ranged ? 470 : 100, stunDamage: net ? 42 : 29,
    lethalDamage: ranged ? 35 : 32, cooldown: ranged ? 20 : 16 };
}
/** Fixed 30 Hz, immutable deterministic simulation. Never consumes campaign inventory;
 * only the reducer can commit this exact replay and settle a terminal result. */
export function stepReserveHuntField(previous: ReserveHuntFieldV1, input: ReserveHuntInputV1 = {}): ReserveHuntFieldV1 {
  if (!reserveHuntInputValidV1(input)) throw new TypeError('Commandes de terrain invalides.');
  if (input.dive !== undefined && !previous.hybrid?.canopy) throw new TypeError('Cette sortie ne possède pas les règles d’embuscade.');
  if (input.rescue !== undefined && !previous.hybrid?.rescue) throw new TypeError('Cette sortie ne possède pas les règles de secours du groupe.');
  if (previous.hybrid) return stepReserveHuntFieldV2(previous, input);
  if (previous.phase === 'returned' || previous.phase === 'incapacitated') return previous;
  const s = structuredClone(previous), world = reserveWorldV1(s.worldId)!;
  s.tick += 1;
  const p = s.player, mountedAnimal = s.supports.find(actor => actor.kind === 'mount' && actor.status === 'active');
  if (!mountedAnimal) p.mounted = false;
  if (p.cooldown > 0) p.cooldown -= 1;
  for (const actor of s.supports) {
    if (actor.cooldown > 0) actor.cooldown -= 1;
    if (actor.status === 'descending') {
      actor.y = clamp(438 * s.tick / actor.landTick, 0, 438);
      if (s.tick >= actor.landTick) { actor.status = 'active'; actor.y = 438; }
    }
  }
  if (s.phase === 'insertion') {
    p.y = clamp(438 * Math.max(0, s.tick - (p.landTick - 90)) / 90, 0, 438);
    if (s.tick >= p.landTick) { s.phase = 'hunt'; p.y = 438; s.lastEvent = 'Au sol. La proie connaît déjà le terrain : retrouve sa piste.'; }
  }
  if (s.phase === 'hunt') {
    if (input.mount && !p.previousMount && mountedAnimal && Math.abs(mountedAnimal.x - p.x) <= 95) p.mounted = !p.mounted;
    if (input.cloak && !p.previousCloak && s.draft.equipment === 'standard' && p.energy >= 10) p.cloak = !p.cloak;
    if (p.cloak) { p.energy = Math.max(0, p.energy - .08); if (p.energy === 0) p.cloak = false; }
    else p.energy = Math.min(100, p.energy + .025);
    const move = input.move ?? 0;
    if (move) {
      const speed = p.mounted ? 235 : 180 * (s.recoveryV1?.moveSpeedMultiplier ?? 1);
      p.facing = move; p.x = clamp(p.x + move * speed / RESERVE_HUNT_HZ_V1, 60, world.width - 60);
    }
    if (p.mounted && mountedAnimal) { mountedAnimal.x = p.x; mountedAnimal.facing = p.facing; }
    if (input.attack && p.cooldown === 0) {
      const ranges = attackRanges(s), range = input.attack === 'stun' ? ranges.stun : ranges.lethal;
      const target = s.prey.filter(prey => (prey.status === 'active' || prey.status === 'stunned') &&
        Math.abs(prey.x - p.x) <= range && (prey.x - p.x) * p.facing >= -20)
        .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (target && range > 0) {
        p.cooldown = ranges.cooldown; p.cloak = false;
        if (input.attack === 'lethal') {
          if (s.draft.doctrine === 'clan' && (target.status === 'stunned' || s.draft.preyArmament === 'disarmed' && !reservePreyNaturalWeaponsV2(target.definitionId))) s.honorIncidents += 1;
          target.hp = Math.max(0, target.hp - ranges.lethalDamage);
          if (!target.hp) { target.status = 'dead'; s.lastEvent = `${reservePreyLabelV1(target.definitionId, target.id)} a été abattu. Cet individu ne reviendra pas en stase.`; }
        } else {
          target.stun = Math.min(100, target.stun + ranges.stunDamage);
          if (target.stun >= 100) { target.status = 'stunned'; target.stunnedUntil = s.tick + 450; s.lastEvent = 'Proie immobilisée vivante. Approche et maintiens Capture pour fermer le caisson.'; }
        }
      }
    }
    for (const prey of s.prey) {
      if (prey.status === 'stunned' && input.capture && Math.abs(prey.x - p.x) <= 85) {
        prey.captureTicks += 1;
        if (prey.captureTicks >= 45) { prey.status = 'captured'; s.lastEvent = `${reservePreyLabelV1(prey.definitionId, prey.id)} sécurisé ${reservePreyContainmentV2(prey.definitionId)}. Le caisson sera transféré après ton retour.`; }
      } else if (prey.status !== 'captured') prey.captureTicks = 0;
    }
    if (input.extract && Math.abs(p.x - world.returnX) <= 75) {
      s.extractionTicks += 1;
      if (s.extractionTicks >= 45) { s.phase = 'extraction'; s.extractionTicks = 0; p.cloak = false; p.mounted = false;
        s.lastEvent = 'Rappel du groupe. Les alliés rejoignent physiquement la navette.'; }
    } else s.extractionTicks = 0;
  }
  p.previousMount = !!input.mount; p.previousCloak = !!input.cloak;
  for (const prey of s.prey) {
    const def = reservePreyV1(prey.definitionId)!;
    if (prey.cooldown > 0) prey.cooldown -= 1;
    if (prey.status === 'descending') {
      prey.y = clamp(438 * s.tick / prey.landTick, 0, 438);
      if (s.tick >= prey.landTick) { prey.status = 'active'; prey.y = 438; }
    }
    if (prey.status === 'stunned' && s.tick >= prey.stunnedUntil) { prey.status = 'active'; prey.stun = 40; prey.captureTicks = 0; }
    if (prey.status !== 'active') continue;
    const hunterVisible = s.phase !== 'insertion' && !p.cloak && Math.abs(prey.x - p.x) <= 520;
    const allies = s.supports.filter(actor => actor.status === 'active' && Math.abs(actor.x - prey.x) < 400);
    const target = allies.sort((a, b) => Math.abs(a.x - prey.x) - Math.abs(b.x - prey.x))[0];
    const targetX = target && (!hunterVisible || Math.abs(target.x - prey.x) < Math.abs(p.x - prey.x)) ? target.x : hunterVisible ? p.x : null;
    const natural = def.species === 'alien' || def.species === 'flora', armed = def.damage > 0 && (natural || s.draft.preyArmament === 'original');
    if (targetX !== null && armed && Math.abs(targetX - prey.x) <= def.range) {
      prey.facing = targetX >= prey.x ? 1 : -1;
      if (prey.cooldown === 0) {
        prey.cooldown = natural ? 40 : 65;
        const damage = Math.max(2, def.damage - (s.draft.equipment === 'standard' ? 2 : 0));
        if (target && target.x === targetX) { target.hp = Math.max(0, target.hp - def.damage); if (!target.hp) target.status = 'down'; }
        else p.hp = Math.max(0, p.hp - damage);
      }
    } else {
      const pursue = natural && targetX !== null;
      const destination = pursue ? targetX! : world.escapeX;
      prey.facing = destination >= prey.x ? 1 : -1;
      prey.x = approach(prey.x, destination, def.speed / RESERVE_HUNT_HZ_V1);
      // Reaching the rendezvous is not an instantaneous escape. The shuttle must
      // finish its launch window, leaving a playable interception even after 60s
      // of deliberately granted head start (original gameplay timing).
      if (!pursue && prey.x >= world.escapeX && s.tick >= p.landTick + 1800) { prey.status = 'escaped'; s.lastEvent = `${reservePreyLabelV1(prey.definitionId, prey.id)} a franchi la voie d’évasion.`; }
    }
  }
  for (const [index, actor] of s.supports.entries()) {
    if (actor.status !== 'active' || p.mounted && actor.kind === 'mount') continue;
    const retreat = s.phase === 'extraction';
    const threat = s.prey.filter(prey => prey.status === 'active' && Math.abs(prey.x - actor.x) < 280)
      .sort((a, b) => Math.abs(a.x - actor.x) - Math.abs(b.x - actor.x))[0];
    const destination = retreat ? world.returnX + 20 : actor.kind === 'mount' || !threat ? p.x - p.facing * (65 + index * 45) : threat.x;
    actor.facing = destination >= actor.x ? 1 : -1;
    actor.x = clamp(approach(actor.x, destination, (actor.kind === 'hound' ? 205 : actor.kind === 'mount' ? 195 : 170) / RESERVE_HUNT_HZ_V1), 65, world.width - 65);
    if (retreat && Math.abs(actor.x - world.returnX) < 90) actor.status = 'extracted';
    else if (!retreat && threat && actor.kind !== 'mount' && Math.abs(actor.x - threat.x) <= (actor.kind === 'hound' ? 65 : 85) && actor.cooldown === 0) {
      actor.cooldown = actor.kind === 'hound' ? 30 : 38;
      // Squad support restrains prey; lethal decisions remain explicit hunter input.
      threat.stun = Math.min(100, threat.stun + (actor.kind === 'hound' ? 12 : 18));
      if (threat.stun >= 100) { threat.status = 'stunned'; threat.stunnedUntil = s.tick + 450; }
    }
  }
  if (!p.hp) { s.phase = 'incapacitated'; p.mounted = false; s.lastEvent = 'Chasseur hors combat. Le secours te récupère ; le bilan distingue les alliés retrouvés et ceux restés sur place.'; }
  else if (s.phase === 'extraction') {
    s.extractionTicks += 1;
    if (s.supports.every(actor => actor.status === 'extracted' || actor.status === 'down' || actor.status === 'descending') || s.extractionTicks >= 3600) {
      s.phase = 'returned'; s.lastEvent = 'Retour confirmé. Identités, caissons et état du groupe ont été rapprochés.';
    }
  }
  return s;
}
/** Structural import validation; the authoritative writer also replays each input batch. */
export function reserveHuntFieldValidV1(value: unknown): value is ReserveHuntFieldV1 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const presentation = (value as ReserveHuntFieldV1).presentationV1;
  if (presentation !== undefined && !reserveHuntPresentationValidV1(presentation, value as ReserveHuntFieldV1)) return false;
  if ((value as ReserveHuntFieldV1).deploymentV1 !== undefined && !(value as ReserveHuntFieldV1).hybrid) return false;
  const medical = (value as ReserveHuntFieldV1).recoveryV1;
  if (medical !== undefined && !reserveHuntRecoveryValidV1(medical, (value as ReserveHuntFieldV1).runId)) return false;
  if ('hybrid' in value && (value as ReserveHuntFieldV1).hybrid !== undefined) return reserveHuntFieldValidV2(value);
  const f = value as ReserveHuntFieldV1, world = reserveWorldV1(f.worldId);
  const integer = (n: unknown, min: number, max: number) => Number.isSafeInteger(n) && (n as number) >= min && (n as number) <= max;
  const num = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
  if (!world || f.version !== 1 || !isShipId(f.shipId) || typeof f.runId !== 'string' || f.runId.length > 180 || !integer(f.tick, 0, 10_000_000) ||
      !['insertion', 'hunt', 'extraction', 'returned', 'incapacitated'].includes(f.phase) || !f.player || !f.draft || f.draft.worldId !== f.worldId ||
      !f.loadout || !Array.isArray(f.loadout.weaponIds) || f.loadout.weaponIds.length !== 2 || !Array.isArray(f.loadout.gearIds) || f.loadout.gearIds.length !== 2 ||
      !integer(f.paidCost, 0, 100000) || !integer(f.launchRevision, 1, 1_000_000_000) || !integer(f.extractionTicks, 0, 3600) ||
      !integer(f.honorIncidents, 0, f.tick) || typeof f.lastEvent !== 'string' || f.lastEvent.length > 300 ||
      !Array.isArray(f.prey) || f.prey.length < 1 || f.prey.length > 8 || !Array.isArray(f.supports) || f.supports.length > 4) return false;
  const p = f.player;
  if (!num(p.x, 60, world.width - 60) || !num(p.y, 0, 438) || !num(p.hp, 0, 100) || !num(p.energy, 0, 100) ||
      !integer(p.cooldown, 0, 20) || ![-1, 1].includes(p.facing) || !integer(p.landTick, 120, 1920) ||
      !['cloak', 'mounted', 'previousCloak', 'previousMount'].every(key => typeof p[key as keyof typeof p] === 'boolean') ||
      (f.phase === 'incapacitated') !== (p.hp === 0)) return false;
  const ids = new Set<string>();
  for (const prey of f.prey) {
    if (!prey || typeof prey !== 'object' || Array.isArray(prey)) return false;
    const def = reservePreyV1(prey.definitionId);
    if (!def || typeof prey.id !== 'string' || ids.has(prey.id) || !num(prey.x, 60, world.width - 60) || !num(prey.y, 0, 438) ||
        ![-1, 1].includes(prey.facing) || !num(prey.hp, 0, def.maxHealth) || !num(prey.stun, 0, 100) ||
        !['descending', 'active', 'stunned', 'captured', 'dead', 'escaped'].includes(prey.status) || (prey.status === 'dead') !== (prey.hp === 0) ||
        !['stasis', 'wild'].includes(prey.source) || (prey.source === 'wild' ? prey.landTick !== 0 : !integer(prey.landTick, 60, 184)) ||
        !integer(prey.cooldown, 0, 65) || !integer(prey.stunnedUntil, 0, f.tick + 450) ||
        !integer(prey.captureTicks, 0, 45) || prey.transport !== def.transport) return false;
    ids.add(prey.id);
  }
  for (const actor of f.supports) {
    if (!actor || typeof actor !== 'object' || Array.isArray(actor)) return false;
    if (typeof actor.id !== 'string' || ids.has(actor.id) || !['acolyte', 'hound', 'mount'].includes(actor.kind) ||
        typeof actor.name !== 'string' || actor.name.length > 100 || !num(actor.x, 60, world.width - 60) || !num(actor.y, 0, 438) ||
        ![-1, 1].includes(actor.facing) || !integer(actor.maxHealth, 1, 500) || !num(actor.hp, 0, actor.maxHealth) ||
        !integer(actor.cooldown, 0, 38) || !integer(actor.landTick, 120, 1990) || !['parachute', 'pod', 'heavy'].includes(actor.transport) ||
        !['descending', 'active', 'down', 'extracted'].includes(actor.status) || (actor.status === 'down') !== (actor.hp === 0)) return false;
    ids.add(actor.id);
  }
  return true;
}
