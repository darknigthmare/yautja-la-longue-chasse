/** Existing campaign partners and melee rules, adapted to the Isles' metric ground plane. */
import type { HunterAppearance, Loadout, SaveGame, WeaponId } from "../types";
import { isShipId, type ShipId } from "../shipCatalogue";
import { expeditionBoardingIssue } from "../systems/companionResidence";
import { activeKennelHoundV147 } from "../systems/houndKennelV147";
import {
  activeHoundV147, createHoundFieldV147, damageHoundFieldV147, houndOrderModeV147,
  houndOrdersV147, isResidentHoundIdV147, issueHoundOrderV147, nextHoundOrderV147,
  normalizeHuntingHoundsV147, stepHoundFieldV147, HOUND_MARK_SECONDS_V147,
  HOUND_TARGET_RANGE_V147, HOUND_FIELD_V147, type HoundFieldV147, type HoundOrderIdV147, type HoundV147,
} from "../systems/huntingHoundsV147";
import {
  EXPEDITION_MEMBER_ATTACK, EXPEDITION_MEMBER_HEALTH, EXPEDITION_MEMBER_SIZE,
  expeditionMember, expeditionMemberAppearance, expeditionMemberLoadout, inspectExpeditionRoster,
  type ExpeditionMemberId,
} from "../systems/planetInsertion";
import { hurtHuntCompanion, type HuntCompanion } from "../systems/huntInsertion";
import {
  huntMeleeStaminaMultiplier, requestHuntMeleeTechniqueAttack, stepHuntMeleeVerticalReaction, type HuntMeleeTechniqueKind,
} from "../systems/huntMeleeCombat";
import { resolveWeaponModelGameplay, requestWeaponMechanismFire, weaponMechanismMessage, weaponMeleeDeploymentSeconds } from "../systems/weaponModelGameplay";
import {
  ISLES_HUNT_PIXELS_PER_METRE_V268, islesMeleeWeaponForV283, islesWeaponModelIdV283, resolveIslesWeaponAttackV283,
  type IslesEquipmentV268, type IslesPointV268,
  type IslesArsenalTargetV268,
} from "./islesEquipmentV268";
import type { IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";
import { interceptIslesMaterialStrikeV6, type IslesGroundMaterialHitV6 } from "./islesMaterialStrikeV6";

const PX = ISLES_HUNT_PIXELS_PER_METRE_V268;
const distance = (a: IslesPointV268, b: IslesPointV268) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const groundDistance = (a: IslesPointV268, b: IslesPointV268) => Math.hypot(a.x - b.x, a.z - b.z);
const finitePoint = (p: IslesPointV268) => [p.x, p.y, p.z].every(Number.isFinite);
const copy = <T>(value: T): T => structuredClone(value);

export interface IslesSupportCompanionDefinitionV268 {
  id: ExpeditionMemberId;
  name: string;
  appearance: HunterAppearance;
  loadout: Loadout;
}
/** Entitlements are copied from the real save; a catalogue entry is never proof of ownership. */
export interface IslesHunterSupportSnapshotV268 {
  version: 1;
  ownerCreatedAt: string;
  shipId: ShipId | null;
  hound: HoundV147 | null;
  companions: readonly IslesSupportCompanionDefinitionV268[];
  loadout: Loadout;
  unlockedWeaponIds: readonly WeaponId[];
}

export function createIslesHunterSupportSnapshotV268(
  save: SaveGame, options: { shipId?: ShipId } = {},
): IslesHunterSupportSnapshotV268 {
  const shipId = isShipId(options.shipId) ? options.shipId : null;
  const hounds = normalizeHuntingHoundsV147(save.houndsV147);
  const hound = shipId ? activeKennelHoundV147({ ...save, houndsV147: hounds }, shipId) : activeHoundV147(hounds);
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  const companions = shipId ? (roster?.members ?? []).filter(member =>
    member.availability === "ready" && member.assignedShipId === shipId &&
    expeditionBoardingIssue(save, member.id, shipId) === null,
  ).map(({ id }) => ({ id, name: expeditionMember(id)!.name,
    appearance: expeditionMemberAppearance(id), loadout: expeditionMemberLoadout(id) })) : [];
  return {
    version: 1, ownerCreatedAt: save.createdAt, shipId,
    hound: hound && (shipId || !isResidentHoundIdV147(hound.catalogueId)) ? copy(hound) : null,
    companions: copy(companions), loadout: copy(save.loadout), unlockedWeaponIds: [...save.inventory.unlockedWeaponIds],
  };
}

export interface IslesSupportHoundV268 extends IslesPointV268 {
  id: string; name: string; bond: number; catalogueId: string | null;
  appearance?: HoundV147["appearance"];
  field: HoundFieldV147;
  facing: number;
  blockedSeconds: number;
}
export interface IslesSupportCompanionV268 extends IslesPointV268, IslesSupportCompanionDefinitionV268 {
  health: number; maxHealth: number; order: "follow" | "hold"; status: "active" | "downed";
  attackCooldown: number; invulnerability: number; facing: number; blockedSeconds: number;
}
/** Live session only. No campaign write, bond award, recruitment or extraction receipt is produced. */
export interface IslesHunterSupportV268 {
  elapsed: number;
  hound: IslesSupportHoundV268 | null;
  companions: IslesSupportCompanionV268[];
  marks: Record<string, number>;
  message: string;
}
export interface IslesSupportTargetV268 extends IslesArsenalTargetV268 {
  health?: number; maxHealth?: number; boss?: boolean; threatening?: boolean;
  telegraphing?: boolean; trailAge?: number; damage?: number;
}
export interface IslesSupportWorldV268 {
  /** null excludes water, off-map positions or any surface this actor cannot stand on. */
  groundAt(x: number, z: number): number | null;
  clear(a: IslesPointV268, b: IslesPointV268): boolean;
}
export interface IslesHunterSupportInputV268 extends IslesSupportWorldV268 {
  dt: number;
  actor: IslesPointV268 & { facing: number; grounded: boolean; health?: number };
  targets: readonly IslesSupportTargetV268[];
  groundBiomaskV6?: () => IslesGroundMaskSurfaceV5 | null;
  paused?: boolean;
  locked?: boolean;
}
export interface IslesSupportHitV268 {
  targetId: string; amount: number; source: "hound" | "companion"; sourceId: string;
}
export interface IslesHunterSupportStepV268 {
  hits: IslesSupportHitV268[];
  groundBiomaskHitsV6: IslesGroundMaterialHitV6[];
  marks: { targetId: string; seconds: number }[];
  pushes: { targetId: string; dx: number; dz: number }[];
  noise: number;
}
export interface IslesSupportCommandResultV268 { accepted: boolean; reason: string | null }

export function createIslesHunterSupportV268(
  snapshot: IslesHunterSupportSnapshotV268, at: IslesPointV268 & { facing?: number },
  options: { companionIds?: readonly ExpeditionMemberId[] } = {},
): IslesHunterSupportV268 {
  if (!finitePoint(at)) throw new RangeError("A finite support spawn is required");
  const selected = options.companionIds ?? snapshot.companions.slice(0, 2).map(member => member.id);
  const members = [...new Set(selected)].slice(0, 2).flatMap(id => {
    const definition = snapshot.companions.find(member => member.id === id);
    return definition ? [{ ...copy(definition), x: at.x, y: at.y, z: at.z,
      health: EXPEDITION_MEMBER_HEALTH[id], maxHealth: EXPEDITION_MEMBER_HEALTH[id],
      order: "follow" as const, status: "active" as const, attackCooldown: .7,
      invulnerability: 0, facing: at.facing ?? 0, blockedSeconds: 0 }] : [];
  });
  const owned = snapshot.hound;
  const hound: IslesSupportHoundV268 | null = owned?.condition === "ready" && !owned.diedAt ? {
    id: owned.id, name: owned.name, bond: owned.bond, catalogueId: owned.catalogueId,
    ...(owned.appearance ? { appearance: copy(owned.appearance) } : {}),
    x: at.x, y: at.y, z: at.z, field: createHoundFieldV147(owned, { x: at.x * PX, y: at.z * PX }),
    facing: at.facing ?? 0, blockedSeconds: 0,
  } : null;
  return { elapsed: 0, hound, companions: members, marks: {}, message: "" };
}

function usable(input: Pick<IslesHunterSupportInputV268, "paused" | "locked" | "actor">): boolean {
  return !input.paused && !input.locked && (input.actor.health ?? 1) > 0 && finitePoint(input.actor);
}
const sightPoint = (point: IslesPointV268, height = .7): IslesPointV268 => ({ ...point, y: point.y + height });

/** A short real ground step; neither walls nor steep drops cause a snap to the player. */
function moveOnGround(from: IslesPointV268, desired: IslesPointV268, world: IslesSupportWorldV268): IslesPointV268 | null {
  const y = world.groundAt(desired.x, desired.z);
  if (y === null || !Number.isFinite(y) || Math.abs(y - from.y) > .75) return null;
  const next = { x: desired.x, y, z: desired.z };
  return world.clear(sightPoint(from), sightPoint(next)) ? next : null;
}

function houndPrey(state: IslesHunterSupportV268, input: IslesHunterSupportInputV268, tracking: boolean) {
  const hound = state.hound;
  if (!hound) return [];
  return input.targets.filter(target => {
    if (target.dead) return target.id === hound.field.targetId;
    const floor = input.groundAt(target.x, target.z);
    return floor !== null && Number.isFinite(floor) && (tracking || !target.boss && target.y - floor <= 60 / PX) &&
      input.clear(sightPoint(hound), sightPoint({ ...target, y: floor }));
  }).map(target => ({ id: target.id, x: target.x * PX, y: target.z * PX,
    alive: !target.dead, trailAge: target.trailAge }));
}

export function commandIslesHoundV268(
  state: IslesHunterSupportV268, order: HoundOrderIdV147 | "cycle", input: IslesHunterSupportInputV268,
  requestedTargetId?: string,
): IslesSupportCommandResultV268 {
  if (!usable(input)) return { accepted: false, reason: "locked" };
  const hound = state.hound;
  if (!hound) return { accepted: false, reason: "no-hound" };
  const prey = houndPrey(state, input, false).filter(prey => prey.alive);
  const candidates = input.targets.filter(target => prey.some(prey => prey.id === target.id) &&
    distance(input.actor, target) <= HOUND_TARGET_RANGE_V147 / PX);
  const front = (target: IslesSupportTargetV268) => (target.x - input.actor.x) * Math.sin(input.actor.facing) +
    (target.z - input.actor.z) * Math.cos(input.actor.facing) >= 0;
  candidates.sort((a, b) => Number(front(b)) - Number(front(a)) || distance(input.actor, a) - distance(input.actor, b));
  const target = requestedTargetId ? candidates.find(target => target.id === requestedTargetId) : candidates[0];
  const next = order === "cycle" ? nextHoundOrderV147(hound.field.order, hound.bond, !!target, hound.field.aptitude) : order;
  const definition = houndOrdersV147(hound.field.aptitude).find(item => item.id === next);
  const needsTarget = houndOrderModeV147(next, hound.field.aptitude) === "attack";
  const result = issueHoundOrderV147(hound.field, next, hound.bond, needsTarget ? target?.id ?? null : null);
  if (!result.ok) {
    state.message = result.reason === "dead" ? `${hound.name} est mort.`
      : result.reason === "wounded" ? `${hound.name} est blessé : il ne répond qu’au rappel.`
        : result.reason === "locked" ? `${definition?.label ?? next} : lien ${definition?.bond ?? "?"} requis (${hound.bond}).`
          : result.reason === "no-target" ? `${hound.name} : aucune proie au sol à portée.`
            : `${hound.name} ne peut pas exécuter cet ordre.`;
    return { accepted: false, reason: result.reason };
  }
  hound.field = result.field;
  state.message = `${hound.name} : ${definition?.label ?? next}.`;
  return { accepted: true, reason: null };
}

export function commandIslesCompanionV268(
  state: IslesHunterSupportV268, id: ExpeditionMemberId, order: "follow" | "hold" | "aid",
  input: IslesHunterSupportInputV268, equipment?: Pick<IslesEquipmentV268, "medicomps">,
): IslesSupportCommandResultV268 {
  if (!usable(input)) return { accepted: false, reason: "locked" };
  const member = state.companions.find(member => member.id === id);
  if (!member) return { accepted: false, reason: "not-deployed" };
  if (order === "aid") {
    if (!input.actor.grounded || member.health >= member.maxHealth || !equipment || equipment.medicomps < 1 ||
        distance(input.actor, member) > 125 / PX || !input.clear(sightPoint(input.actor, 1.4), sightPoint(member, 1.4)))
      return { accepted: false, reason: "aid-unavailable" };
    equipment.medicomps -= 1;
    member.health = Math.min(member.maxHealth, member.health + member.maxHealth * .55);
    member.status = "active"; member.order = "follow"; member.invulnerability = 1.2; member.blockedSeconds = 0;
    state.message = `${member.name} stabilisé : une charge de médicomp utilisée.`;
  } else {
    if (member.status !== "active") return { accepted: false, reason: "downed" };
    member.order = order; state.message = `${member.name} : ${order === "follow" ? "je te suis" : "je tiens la position"}.`;
  }
  return { accepted: true, reason: null };
}

/** The shared damage helper retains its real invulnerability/downed rules. */
export function damageIslesHunterSupportV268(state: IslesHunterSupportV268, id: string, amount: number): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (state.hound?.id === id) {
    if (state.hound.field.dead) return false;
    state.hound.field = damageHoundFieldV147(state.hound.field, amount);
    if (state.hound.field.dead) state.marks = {};
    return true;
  }
  const member = state.companions.find(member => member.id === id);
  if (!member) return false;
  const proxy: HuntCompanion = { ...member, x: member.x * PX, y: member.z * PX,
    ...EXPEDITION_MEMBER_SIZE, facing: 1, grounded: true, climbing: false,
    velocityX: 0, velocityY: 0, attackFlash: 0, jumpTargetX: null };
  if (!hurtHuntCompanion(proxy, amount)) return false;
  member.health = proxy.health; member.status = proxy.status === "downed" ? "downed" : "active";
  member.invulnerability = proxy.invulnerability;
  return true;
}

/** Call after the owning combat reducer has applied a bite, with the actual surviving prey. */
export function resolveIslesSupportHitV268(
  state: IslesHunterSupportV268, hit: IslesSupportHitV268, target: { dead?: boolean; damage?: number },
): void {
  if (hit.source === "hound" && state.hound?.id === hit.sourceId && !target.dead)
    damageIslesHunterSupportV268(state, hit.sourceId, Math.max(1, (target.damage ?? 0) * .35));
}

export function stepIslesHunterSupportV268(state: IslesHunterSupportV268, input: IslesHunterSupportInputV268): IslesHunterSupportStepV268 {
  const out: IslesHunterSupportStepV268 = { hits: [], groundBiomaskHitsV6: [], marks: [], pushes: [], noise: 0 };
  if (!usable(input)) return out;
  const dt = Number.isFinite(input.dt) ? Math.max(0, Math.min(.05, input.dt)) : 0;
  if (dt === 0) return out;
  state.elapsed += dt;
  for (const id of Object.keys(state.marks)) if (state.marks[id] <= state.elapsed) delete state.marks[id];
  const hound = state.hound;
  if (hound && !hound.field.dead) {
    const previous = hound.field;
    const tracking = houndOrderModeV147(previous.order, previous.aptitude) === "track";
    const result = stepHoundFieldV147(previous, { dt,
      player: { x: input.actor.x * PX, y: input.actor.z * PX }, prey: houndPrey(state, input, tracking) });
    const desired = { x: result.field.x / PX, y: hound.y, z: result.field.y / PX };
    const next = moveOnGround(hound, desired, input);
    if (!next) {
      hound.field = { ...previous, biteCooldown: result.field.biteCooldown };
      hound.blockedSeconds = Math.min(10, hound.blockedSeconds + dt);
    } else {
      if (groundDistance(hound, next) > .001) hound.facing = Math.atan2(next.x - hound.x, next.z - hound.z);
      Object.assign(hound, next); hound.field = result.field; hound.blockedSeconds = 0;
      for (const event of result.events) {
        if (event.type === "bite") {
          const target = input.targets.find(target => target.id === event.preyId && !target.dead);
          const contact = target ? interceptIslesMaterialStrikeV6({ kind: "bite", sourceId: hound.id,
            from: hound, target, targetRadius: target.radius, range: HOUND_FIELD_V147.biteDistance / PX,
            surface: input.groundBiomaskV6?.(), clear: input.clear }) : null;
          if (contact) {
            // A signature still consumes its one action/cooldown. Intercepting
            // the shell cannot credit successful work on the intended prey.
            hound.field.ordersCompleted = previous.ordersCompleted;
            out.groundBiomaskHitsV6.push({ amount: event.damage, kind: "bite", sourceId: hound.id, contact });
          }
          else out.hits.push({ targetId: event.preyId, amount: event.damage, source: "hound", sourceId: hound.id });
        }
        else if (event.type === "marked") {
          const seconds = event.visibleSeconds ?? HOUND_MARK_SECONDS_V147;
          state.marks[event.preyId] = state.elapsed + seconds; out.marks.push({ targetId: event.preyId, seconds });
        } else if (event.type === "push") {
          const target = input.targets.find(target => target.id === event.preyId && !target.dead);
          if (target && moveOnGround(target, { ...target, x: target.x + event.dx / PX, z: target.z + event.dy / PX }, input))
            out.pushes.push({ targetId: event.preyId, dx: event.dx / PX, dz: event.dy / PX });
        } else if (event.type === "returned") state.message = `${hound.name} est au pied.`;
      }
    }
  }
  for (const [index, member] of state.companions.entries()) {
    member.attackCooldown = Math.max(0, member.attackCooldown - dt);
    member.invulnerability = Math.max(0, member.invulnerability - dt);
    if (member.status !== "active") continue;
    // Same restraint as the expedition controller: only a live observed threat,
    // never a peaceful nearby prey or a target remembered behind a wall.
    const target = input.targets.filter(target => !target.dead && !target.boss && target.threatening === true &&
      distance(input.actor, target) <= 720 / PX && Math.abs(target.y - member.y) < 90 / PX &&
      distance(member, target) <= (member.order === "hold" ? 100 : 240) / PX &&
      input.clear(sightPoint(member, 1.4), sightPoint(target, 1.1)))
      .sort((a, b) => distance(member, a) - distance(member, b))[0];
    const behind = (100 + index * 95) / PX;
    let goal = { x: input.actor.x - Math.sin(input.actor.facing) * behind, y: member.y,
      z: input.actor.z - Math.cos(input.actor.facing) * behind };
    if (target) {
      const gap = groundDistance(member, target) || 1;
      goal = { x: target.x - (target.x - member.x) / gap * 76 / PX, y: member.y,
        z: target.z - (target.z - member.z) / gap * 76 / PX };
    }
    const gap = groundDistance(member, goal);
    if (member.order === "follow" && gap > 16 / PX) {
      const speed = member.health < member.maxHealth * .3 ? 125 / PX : 205 / PX;
      const travel = Math.min(gap, Math.min(speed, gap * 3) * dt);
      const desired = { x: member.x + (goal.x - member.x) / gap * travel, y: member.y,
        z: member.z + (goal.z - member.z) / gap * travel };
      const next = moveOnGround(member, desired, input);
      if (next) { member.facing = Math.atan2(next.x - member.x, next.z - member.z); Object.assign(member, next); member.blockedSeconds = 0; }
      else member.blockedSeconds = Math.min(10, member.blockedSeconds + dt);
    }
    if (target && member.attackCooldown === 0 && distance(member, target) <= 108 / PX &&
        input.clear(sightPoint(member, 1.4), sightPoint(target, 1.1))) {
      const attack = EXPEDITION_MEMBER_ATTACK[member.id]; member.attackCooldown = attack.cooldown;
      member.facing = Math.atan2(target.x - member.x, target.z - member.z);
      const contact = interceptIslesMaterialStrikeV6({ kind: "melee", sourceId: member.id, from: member, target,
        targetRadius: target.radius, range: 108 / PX, surface: input.groundBiomaskV6?.(), clear: input.clear });
      if (contact) out.groundBiomaskHitsV6.push({ amount: attack.damage, kind: "melee", sourceId: member.id, contact });
      else out.hits.push({ targetId: target.id, amount: attack.damage, source: "companion", sourceId: member.id });
      out.noise = Math.max(out.noise, 250 / PX);
    }
  }
  return out;
}

export const ISLES_HUNTER_TECHNIQUES_V268: readonly { id: HuntMeleeTechniqueKind; label: string }[] = [
  { id: "heavy", label: "Attaque lourde" }, { id: "aerial", label: "Frappe aérienne" },
  { id: "guard-break", label: "Brise-garde" }, { id: "throw", label: "Projection" },
  { id: "execution", label: "Exécution" },
];
export interface IslesTechniqueInputV268 extends Pick<IslesHunterSupportInputV268, "actor" | "targets" | "clear" | "paused" | "locked"> {
  snapshot: IslesHunterSupportSnapshotV268;
  loadout: Loadout;
  targetId?: string;
}
/** Starts the shared attack; stepIslesEquipmentV268 alone owns timing and real impacts. */
export function requestIslesHunterTechniqueV268(
  equipment: IslesEquipmentV268, input: IslesTechniqueInputV268, kind: HuntMeleeTechniqueKind,
): IslesSupportCommandResultV268 {
  if (!usable(input) || equipment.healRemaining > 0 || !ISLES_HUNTER_TECHNIQUES_V268.some(item => item.id === kind))
    return { accepted: false, reason: "locked" };
  const active = input.loadout.weaponIds[equipment.selected];
  const weapon = islesMeleeWeaponForV283(equipment, active), modelId = islesWeaponModelIdV283(equipment, weapon);
  if (!input.snapshot.loadout.weaponIds.includes(active) || !input.snapshot.unlockedWeaponIds.includes(active) ||
      !input.snapshot.unlockedWeaponIds.includes(weapon)) return { accepted: false, reason: "not-owned" };
  const attack = resolveIslesWeaponAttackV283(equipment, weapon);
  const cost = attack.staminaCost * huntMeleeStaminaMultiplier(kind);
  if (!Number.isFinite(equipment.stamina) || equipment.stamina < cost) return { accepted: false, reason: "stamina" };
  const reach = attack.meleeReachPx / PX * (kind === "throw" || kind === "execution" ? .62 : .96);
  const targets = input.targets.filter(target => !target.dead && distance(input.actor, target) <= reach &&
    (target.x - input.actor.x) * Math.sin(input.actor.facing) + (target.z - input.actor.z) * Math.cos(input.actor.facing) >= 0 &&
    input.clear(sightPoint(input.actor, 1.35), sightPoint(target, 1)));
  const target = input.targetId ? targets.find(target => target.id === input.targetId) :
    targets.sort((a, b) => distance(input.actor, a) - distance(input.actor, b))[0];
  const result = requestHuntMeleeTechniqueAttack(equipment.melee, { weaponId: weapon,
    damage: attack.damage * equipment.armor.meleeDamageMultiplier, cooldownSeconds: attack.cooldownSeconds,
    reachPx: attack.meleeReachPx, maxTargetHits: attack.maxTargetHits, noiseLoudness: attack.noiseLoudness, noiseRadius: attack.noiseRadius,
    ...(modelId ? { modelId, deploymentSeconds: weaponMeleeDeploymentSeconds(equipment.weaponMechanics,
      resolveWeaponModelGameplay(weapon, modelId)) } : {}) },
  1, kind, { grounded: input.actor.grounded, targetId: target?.id, targetInRange: !!target,
    targetHealthRatio: target && target.health !== undefined && target.maxHealth && target.maxHealth > 0 ? target.health / target.maxHealth : null,
    targetIsBoss: target?.boss ?? false, targetTelegraphing: target?.telegraphing === true });
  if (!result.accepted) return { accepted: false, reason: "context" };
  if (modelId) {
    const mechanism = requestWeaponMechanismFire(equipment.weaponMechanics,
      resolveWeaponModelGameplay(weapon, modelId), -1, 0, true, { grounded: input.actor.grounded });
    equipment.weaponMechanics = mechanism.state;
    if (!mechanism.accepted) {
      equipment.message = weaponMechanismMessage(mechanism.reason);
      return { accepted: false, reason: "locked" };
    }
  }
  equipment.melee = result.state; equipment.stamina = Math.max(0, equipment.stamina - cost);
  equipment.chargeSeconds = 0; equipment.chargeWeapon = null;
  equipment.message = `${ISLES_HUNTER_TECHNIQUES_V268.find(item => item.id === kind)!.label} engagée.`;
  return { accepted: true, reason: null };
}

export interface IslesHunterReactionImpactV268 {
  /** Metres per second, after the common PX conversion. Positive vertical speed means up. */
  knockbackSpeed: number;
  verticalKnockbackSpeed: number;
  hitStunSeconds: number;
  breaksGuard?: boolean;
}
export interface IslesHunterReactionV268 extends IslesPointV268 {
  vx: number; vy: number; vz: number;
  hitStunSeconds: number;
}
export type IslesHunterReactionsV268 = Map<string, IslesHunterReactionV268>;
export interface IslesHunterReactionFrameV268 extends IslesPointV268 {
  targetId: string;
  offsetY: number;
  hitStunSeconds: number;
  active: boolean;
}
export const createIslesHunterReactionsV268 = (): IslesHunterReactionsV268 => new Map();

/** One accepted live impact. The owning reducer still owns health, death and honour. */
export function applyIslesHunterReactionV268(
  book: IslesHunterReactionsV268, source: IslesPointV268 & { facing?: number }, target: IslesSupportTargetV268,
  impact: IslesHunterReactionImpactV268,
): boolean {
  if (target.dead || !finitePoint(source) || !finitePoint(target) ||
      ![impact.knockbackSpeed, impact.verticalKnockbackSpeed, impact.hitStunSeconds].every(Number.isFinite) ||
      impact.knockbackSpeed < 0 || impact.hitStunSeconds < 0) return false;
  const scale = target.boss ? .48 : 1;
  const gap = groundDistance(source, target);
  const directionX = gap > .001 ? (target.x - source.x) / gap : Math.sin(source.facing ?? 0);
  const directionZ = gap > .001 ? (target.z - source.z) / gap : Math.cos(source.facing ?? 0);
  const old = book.get(target.id);
  book.set(target.id, { x: target.x, y: old?.y ?? target.y, z: target.z,
    vx: directionX * Math.min(62.5, impact.knockbackSpeed) * scale,
    vy: Math.max(-62.5, Math.min(62.5, impact.verticalKnockbackSpeed)) * scale,
    vz: directionZ * Math.min(62.5, impact.knockbackSpeed) * scale,
    hitStunSeconds: Math.max(old?.hitStunSeconds ?? 0, impact.hitStunSeconds * scale) });
  return true;
}

/**
 * Reuses the native vertical response in its original pixel/downward coordinates.
 * Horizontal displacement is checked in short world-space segments; the caller
 * applies x/z to NPCs and uses offsetY for the rendered body and hit targets.
 */
export function stepIslesHunterReactionsV268(
  book: IslesHunterReactionsV268,
  input: IslesSupportWorldV268 & { dt: number; targets: readonly IslesSupportTargetV268[]; paused?: boolean },
): IslesHunterReactionFrameV268[] {
  const frames: IslesHunterReactionFrameV268[] = [];
  if (input.paused) return frames;
  const delta = Number.isFinite(input.dt) ? Math.max(0, Math.min(.05, input.dt)) : 0;
  if (delta === 0) return frames;
  for (const [id, reaction] of book) {
    const target = input.targets.find(target => target.id === id && !target.dead);
    if (!target || !finitePoint(target)) { book.delete(id); continue; }
    // NPC positions may have been advanced by the mode before their restrained
    // flag was consumed; their real position remains authoritative horizontally.
    reaction.x = target.x; reaction.z = target.z;
    let remaining = delta;
    let floor = input.groundAt(reaction.x, reaction.z);
    if (floor === null || !Number.isFinite(floor)) { book.delete(id); continue; }
    while (remaining > 1e-8) {
      const step = Math.min(remaining, 1 / 120);
      const next = { x: reaction.x + reaction.vx * step, y: reaction.y, z: reaction.z + reaction.vz * step };
      const nextFloor = input.groundAt(next.x, next.z);
      if (nextFloor !== null && Number.isFinite(nextFloor) && nextFloor <= reaction.y + .75 &&
          input.clear(sightPoint(reaction, 1), sightPoint(next, 1))) {
        reaction.x = next.x; reaction.z = next.z; floor = nextFloor;
      } else { reaction.vx = 0; reaction.vz = 0; }
      const drag = Math.exp(-8.5 * step);
      reaction.vx *= drag; reaction.vz *= drag;
      const vertical = stepHuntMeleeVerticalReaction({ y: -reaction.y * PX, velocityY: -reaction.vy * PX, restY: -floor * PX }, step);
      const y = -vertical.state.y / PX;
      if (y > reaction.y && !input.clear(sightPoint(reaction, 1), sightPoint({ ...reaction, y }, 1))) reaction.vy = 0;
      else { reaction.y = y; reaction.vy = -vertical.state.velocityY / PX; }
      reaction.hitStunSeconds = Math.max(0, reaction.hitStunSeconds - step);
      remaining -= step;
    }
    const offsetY = Math.max(0, reaction.y - floor);
    const active = reaction.hitStunSeconds > 0 || Math.hypot(reaction.vx, reaction.vz) > .01 / PX ||
      Math.abs(reaction.vy) > .01 / PX || offsetY > .01 / PX;
    frames.push({ targetId: id, x: reaction.x, y: reaction.y, z: reaction.z, offsetY,
      hitStunSeconds: reaction.hitStunSeconds, active });
    if (!active) book.delete(id);
  }
  return frames;
}
