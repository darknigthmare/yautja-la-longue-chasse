/** V266 port of PR318 V264: one existing Clan Leader tentacle, explicitly mounted on either wrist.
 * NECA documents wrist/shoulder sockets; these 2D fits are game adaptations.
 * The right socket rotates the same source. It never mirrors or scales its pixels. */
import type { HunterAppearance } from "./types";
import type { ProducedArsenalVisual, ProducedArsenalAsset } from "./producedArsenal";
import { HUNTER_RIG_BIND_POINTS } from "./hunterRig";
import { modularWeaponKit } from "./modularWeapons";

export const CLAN_LEADER_TENTACLE_V264 = Object.freeze({
  modelId: "clan-leader-tentacle-neca",
  visualId: "clan-leader-tentacle-neca",
  sha256: "f0439f8f5891f038dddb8f77846816858c795936dd75df7174415fe6526fb2ae",
  leftReference: "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche",
  rightReference: "v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit",
  sourceUrl: "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader",
});
type MountAppearanceV264 = Pick<HunterAppearance,
  "clanLeaderTentacleMountV264" | "producedArsenalSelections" | "officialSelectionsV181">;

/** A stored reference alone used to be a wish, not a visible socket selection.
 * Only a new explicit choice enables the right mount; old saves stay on the left. */
export function normalizeClanLeaderTentacleMountV264(raw: unknown, appearance: MountAppearanceV264): "right" | undefined {
  return raw === "right"
    && appearance.producedArsenalSelections?.whip === CLAN_LEADER_TENTACLE_V264.modelId
    && appearance.officialSelectionsV181?.["bras-droit"] === CLAN_LEADER_TENTACLE_V264.rightReference
    && appearance.officialSelectionsV181?.["bras-gauche"] !== CLAN_LEADER_TENTACLE_V264.leftReference
    ? "right" : undefined;
}

export function applyClanLeaderTentacleSelectionV264(
  appearance: HunterAppearance, referenceId: string, modelId: string,
): HunterAppearance {
  if (modelId !== CLAN_LEADER_TENTACLE_V264.modelId
    || !([CLAN_LEADER_TENTACLE_V264.leftReference, CLAN_LEADER_TENTACLE_V264.rightReference] as readonly string[]).includes(referenceId)) return appearance;
  const next = { ...appearance, officialSelectionsV181: { ...appearance.officialSelectionsV181 } };
  if (referenceId === CLAN_LEADER_TENTACLE_V264.rightReference) {
    if (next.officialSelectionsV181["bras-gauche"] === CLAN_LEADER_TENTACLE_V264.leftReference)
      delete next.officialSelectionsV181["bras-gauche"];
    next.clanLeaderTentacleMountV264 = "right";
  } else {
    if (next.officialSelectionsV181["bras-droit"] === CLAN_LEADER_TENTACLE_V264.rightReference)
      delete next.officialSelectionsV181["bras-droit"];
    delete next.clanLeaderTentacleMountV264;
  }
  return next;
}

const rightVisuals = new WeakMap<ProducedArsenalVisual, ProducedArsenalVisual>();
export function clanLeaderRightWristVisualV264(visual: ProducedArsenalVisual): ProducedArsenalVisual | null {
  if (visual.id !== CLAN_LEADER_TENTACLE_V264.visualId || visual.sha256 !== CLAN_LEADER_TENTACLE_V264.sha256
    || visual.registration.anchor !== "wrist-gauntlet" || visual.registration.wristSide !== undefined
    || visual.registration.rigPivot.x !== 205 || visual.registration.rigPivot.y !== 220
    || visual.registration.rotationDegrees !== 0 || visual.registration.longSideRigPx !== 225
    || visual.registration.flipX !== undefined) return null;
  const cached = rightVisuals.get(visual); if (cached) return cached;
  const p = HUNTER_RIG_BIND_POINTS;
  const angle = Math.atan2(p.handBack.y - p.armBackLower.y, p.handBack.x - p.armBackLower.x)
    - Math.atan2(p.handFront.y - p.armFrontLower.y, p.handFront.x - p.armFrontLower.x);
  const c = Math.cos(angle), s = Math.sin(angle), dx = visual.registration.rigPivot.x - p.handFront.x,
    dy = visual.registration.rigPivot.y - p.handFront.y;
  const result: ProducedArsenalVisual = Object.freeze({ ...visual, registration: Object.freeze({ ...visual.registration,
    wristSide: "right" as const,
    rigPivot: Object.freeze({ x: p.handBack.x + c * dx - s * dy, y: p.handBack.y + s * dx + c * dy }),
    rotationDegrees: angle * 180 / Math.PI,
  }) });
  rightVisuals.set(visual, result); return result;
}

export function clanLeaderSelectedVisualV264(appearance: MountAppearanceV264, visual: ProducedArsenalVisual): ProducedArsenalVisual {
  return normalizeClanLeaderTentacleMountV264(appearance.clanLeaderTentacleMountV264, appearance) === "right"
    ? clanLeaderRightWristVisualV264(visual) ?? visual : visual;
}

/** Anatomical side is stable when the whole hunter changes facing. */
export function producedArsenalWristOwnerV264(visual: ProducedArsenalAsset): "armFrontLower" | "armBackLower" {
  return visual.registration.anchor === "wrist-gauntlet" && visual.registration.wristSide === "right"
    ? "armBackLower" : "armFrontLower";
}

/** Seven existing native source pieces form one assembly. Preloading callers
 * must keep the complete master until every exact part is decoded at its size. */
export function clanLeaderTentacleSourcesV266(visual: ProducedArsenalVisual | null | undefined) {
  if (visual?.id !== CLAN_LEADER_TENTACLE_V264.visualId || visual.sha256 !== CLAN_LEADER_TENTACLE_V264.sha256) return [];
  const kit = modularWeaponKit(visual.id);
  if (kit?.masterSha256 !== visual.sha256 || kit.parts.length !== 7) return [];
  return kit.parts.map(part => ({ src: part.src, width: part.sourceRect.width, height: part.sourceRect.height }));
}

export function clanLeaderTentacleImagesReadyV266(visual: ProducedArsenalVisual,
  imageFor: (src: string) => { readonly naturalWidth: number; readonly naturalHeight: number } | null | undefined): boolean {
  const sources = clanLeaderTentacleSourcesV266(visual);
  return sources.length === 7 && sources.every(source => {
    const image = imageFor(source.src);
    return image?.naturalWidth === source.width && image.naturalHeight === source.height;
  });
}
