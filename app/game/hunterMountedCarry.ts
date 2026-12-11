import { multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { HUNTER_WEAPONS_V3 } from "./hunterVisuals";
import { producedArsenalVisualFor, type ProducedArsenalBounds } from "./producedArsenal";
import type { HunterAppearance, WeaponId } from "./types";
import { CLAN_LEADER_TENTACLE_V264 } from "./hunterClanLeaderTentacleV266";
import { hunterWeaponIsCarried } from "./systems/huntSystems";
import { clanLeaderShoulderSelectedV265 } from "./hunterClanLeaderTentacleV265";
import type { UserHunterSourceRectV1 } from "./userHunterSourceRectV1";

export interface MountedWeaponCarryLayer {
  readonly equipmentId: WeaponId;
  readonly assetId: string;
  readonly src: string;
  readonly position: "back" | "hip";
  readonly ownerBone: "torso" | "pelvis";
  readonly state: string;
  readonly produced: boolean;
  /** Source pixels and their ordinary arsenal scale are preserved. */
  readonly placement: ProducedArsenalBounds;
  readonly sourceBounds: ProducedArsenalBounds;
  readonly sourceRect?: UserHunterSourceRectV1;
  readonly matrix: AffineMatrix;
  readonly sourceScale: number;
  readonly attachment: RigPoint;
}

const BUILT_IN_CARRY = {
  combistick: { id: "native-combistick-folded", src: HUNTER_WEAPONS_V3.combistickFolded,
    bounds: { x: 177, y: 215, width: 74, height: 28 }, state: "folded" },
  "smart-disc": { id: "native-smart-disc", src: HUNTER_WEAPONS_V3.smartDisc,
    bounds: { x: 201, y: 192, width: 35, height: 76 }, state: "default" },
  "yautja-bow": { id: "native-yautja-bow", src: HUNTER_WEAPONS_V3.yautjaBow,
    bounds: { x: 184, y: 153, width: 58, height: 154 }, state: "default" },
} as const;

export function isMountedHandWeapon(id: WeaponId): boolean {
  // The wrist shield/gauntlet and articulated shoulder arm already have their
  // own attachment. Recon drones use their companion presentation. Sharing the
  // on-foot ownership rule avoids a second copy attached to the rider's hip.
  return hunterWeaponIsCarried(id);
}

/**
 * Mounted carry is a placement of existing pixels, not a new painted pose or a
 * canon claim. Long weapons follow the back; compact weapons follow the hip.
 * A folded/coiled image is used only when the selected logical model owns it.
 * Never exchange an absent model image for another character's weapon.
 */
export function mountedHunterCarryLayers(appearance: HunterAppearance, weaponIds: readonly WeaponId[],
  frame: HunterRigFrame): readonly MountedWeaponCarryLayer[] {
  const occupied = { back: 0, hip: 0 };
  return [...new Set(weaponIds)].filter(isMountedHandWeapon).flatMap(equipmentId => {
    const visual = producedArsenalVisualFor(appearance, equipmentId, equipmentId === "whip" ? "coiled" : "folded");
    // The explicit V264 wrist attachment remains on its arm with hands free.
    // Historical left-wrist selections keep their existing presentation.
    if (clanLeaderShoulderSelectedV265(appearance, visual)
      || visual?.id === CLAN_LEADER_TENTACLE_V264.visualId && visual.registration.wristSide === "right") return [];
    const fallback = BUILT_IN_CARRY[equipmentId as keyof typeof BUILT_IN_CARRY];
    if (!visual && !fallback) return [];
    const src = visual?.src ?? fallback!.src;
    const assetId = visual?.id ?? fallback!.id;
    const bounds = visual?.bounds ?? fallback!.bounds;
    const width = visual?.width ?? 256, height = visual?.height ?? 384;
    const longSide = visual?.registration.longSideRigPx ?? Math.max(bounds.width, bounds.height);
    const scale = longSide / Math.max(bounds.width, bounds.height);
    const state = visual?.state ?? fallback!.state;
    const compact = longSide <= 110 || ["smart-disc", "shuriken", "hook", "grappling-hook"].includes(equipmentId);
    const position = compact ? "hip" : "back";
    const index = occupied[position]++;
    const ownerBone = compact ? "pelvis" : "torso";
    // The rear shoulder's own anatomy supplies the lateral offset. No limb,
    // equipment silhouette or weapon is scaled to fit a different body.
    const rearShoulder = Math.abs(frame.localMatrices.armBackUpper.e);
    const attachment = { x: -Math.max(31, rearShoulder * .9) - index * 22,
      y: compact ? 8 + index * 5 : -42 + index * 8 };
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const sourceAxis = bounds.height >= bounds.width ? Math.PI / 2 : 0;
    const carryAxis = (compact ? 85 - index * 9 : 72 - index * 6) * Math.PI / 180;
    const angle = carryAxis - sourceAxis;
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const local: AffineMatrix = { a: cosine * scale, b: sine * scale, c: -sine * scale, d: cosine * scale,
      e: attachment.x - (cosine * center.x - sine * center.y) * scale,
      f: attachment.y - (sine * center.x + cosine * center.y) * scale };
    return [{ equipmentId, assetId, src, position, ownerBone, state, produced: !!visual,
      placement: visual?.sourceRect ? { x: visual.sourceRect.x, y: visual.sourceRect.y,
        width: visual.sourceRect.width, height: visual.sourceRect.height } : { x: 0, y: 0, width, height },
      sourceRect: visual?.sourceRect, sourceBounds: bounds,
      matrix: multiplyAffine(frame.bones[ownerBone], local), sourceScale: scale,
      attachment: transformPoint(frame.bones[ownerBone], attachment) }];
  });
}
