import { USER_HUNTER_BODY_SLOTS, type UserHunterSlot } from './userHunterVariants';

/** Transient rendering option; never part of a hunter's saved appearance. */
export type HunterInspectionModeV1 = 'biomask';

const INSPECTION_SLOTS: ReadonlySet<UserHunterSlot> = new Set<UserHunterSlot>([...USER_HUNTER_BODY_SLOTS, 'mask']);

/** Keep the selected anatomical art, including any clothing already painted in it.
 * A separate accessory is hidden; an unavailable bare replacement is never invented.
 */
export function biomaskInspectionAllowsUserSlotV1(slot: UserHunterSlot): boolean {
  return INSPECTION_SLOTS.has(slot);
}
