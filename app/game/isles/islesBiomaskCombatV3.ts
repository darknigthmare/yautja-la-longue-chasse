/** Apply one real incoming hit to the existing health/defence rules, then to
 * the worn biomask only when the resolved ray met the front of the head.
 * This is a gameplay envelope, not a per-mask collision mesh. */
import { canHuntMeleeParry, isHuntMeleeDodgeInvulnerable } from "../systems/huntMeleeCombat";
import { biomaskWornV1 } from "../systems/biomaskLifecycleV1";
import { damageIslesBiomaskV1, type IslesBiomaskInputV1, type IslesBiomaskResultV1,
  type IslesBiomaskSessionV1 } from "./islesBiomaskV1";
import { mitigateIslesHitV268, type IslesEquipmentV268 } from "./islesEquipmentV268";
import type { IslesShotContactV3 } from "./islesShotContactV3";
import type { IslesIncomingHitV284 } from "./islesWeaponActivationsV284";

export interface IslesBiomaskCombatResultV3 {
  healthDamage: number;
  biomask: IslesBiomaskResultV1 | null;
}

/** Use the orientation recorded at contact, not a later camera/player turn.
 * Companions, unsupported poses and stale positions cannot wear the local item. */
export function isIslesBiomaskContactV3(contact: IslesShotContactV3 | undefined,
  input: IslesBiomaskInputV1, attackerId?: string): boolean {
  if (!contact || contact.version !== 3 || contact.kind !== "hitscan" || contact.targetId ||
    contact.zone !== "head" || contact.targetProfile !== "registered-native-upright-v3" ||
    contact.targetVolume?.zone !== "head" || !Number.isFinite(contact.targetVolume.yaw) ||
    ![contact.normal?.x, contact.normal?.y, contact.normal?.z,
      contact.targetFeet?.x, contact.targetFeet?.y, contact.targetFeet?.z].every(Number.isFinite)) return false;
  if (attackerId && attackerId !== contact.sourceId && attackerId !== `person:${contact.sourceId}`) return false;
  if (Math.hypot(contact.targetFeet.x - input.actor.x, contact.targetFeet.y - input.actor.y,
    contact.targetFeet.z - input.actor.z) > .001) return false;
  const normalLength = Math.hypot(contact.normal.x, contact.normal.y, contact.normal.z);
  if (Math.abs(normalLength - 1) > .001) return false;
  return contact.normal.x * Math.sin(contact.targetVolume.yaw) + contact.normal.z * Math.cos(contact.targetVolume.yaw) > 0;
}

export function mitigateIslesBiomaskHitV3(equipment: IslesEquipmentV268, session: IslesBiomaskSessionV1,
  amount: number, attackerId: string | undefined, contact: IslesShotContactV3 | undefined,
  input: IslesBiomaskInputV1, context?: IslesIncomingHitV284): IslesBiomaskCombatResultV3 {
  if (!Number.isFinite(input.actor.health) || input.actor.health <= 0)
    return { healthDamage: 0, biomask: null };
  // Parry consumes its window. Capture that decision before calling the shared
  // mitigation function so its residual HP damage cannot also strike the mask.
  const intercepted = isHuntMeleeDodgeInvulnerable(equipment.melee) || canHuntMeleeParry(equipment.melee);
  const healthDamage = mitigateIslesHitV268(equipment, amount, attackerId, context);
  const wear = healthDamage > 0 && !intercepted && !input.paused && biomaskWornV1(session.item?.mask) &&
    isIslesBiomaskContactV3(contact, input, attackerId);
  // The directional shield has already paid for the absorbed part of this hit.
  // Only the remaining impact reaches the shell; never run mitigation twice.
  return { healthDamage, biomask: wear ? damageIslesBiomaskV1(session, { amount: healthDamage, hit: "head" }, input) : null };
}
