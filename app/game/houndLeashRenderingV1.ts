import { drawHuntSupportSpriteV1, type HuntSupportAssetBankV1 } from "./huntSupportArtV1";
import { houndLeashLinksV1, type HoundLeashPointV1, type HoundLeashStateV1 } from "./systems/houndLeashV1";

/** Historical companions keep their original socket in foot coordinates. */
export const HOUND_COLLAR_OFFSET_V1 = Object.freeze({ x: 0, y: -34 });
/** Neck sockets measured on the delivered 54-unit bodies, mirrored with them. */
export function houndCollarOffsetV1(catalogueId: string | null | undefined, facing: -1 | 1 = 1): HoundLeashPointV1 {
  if (catalogueId === "tracker-hound-2010") return { x: 26 * facing, y: -30 };
  if (catalogueId === "user-preddog-2018") return { x: 27 * facing, y: -31 };
  return { ...HOUND_COLLAR_OFFSET_V1 };
}
export const HOUND_LEASH_SPRITES_V1 = ["chain-link", "chain-clasp", "hound-collar"] as const;

export interface HoundLeashDrawResultV1 {
  linksDrawn: number;
  missingIds: string[];
}

/**
 * Draw after the hound silhouette, in world coordinates. Every visible piece is
 * a native transparent bitmap; missing artwork never becomes a procedural line.
 * Alternating edge-on links are a render transform, not additional art frames.
 */
export function drawHoundLeashV1(
  context: CanvasRenderingContext2D,
  bank: HuntSupportAssetBankV1,
  field: { x: number; y: number; leashV1?: HoundLeashStateV1 },
  facing: -1 | 1 = 1,
  collarOffset: HoundLeashPointV1 = HOUND_COLLAR_OFFSET_V1,
  collarRotation: number = -0.95 * facing,
): HoundLeashDrawResultV1 {
  const result: HoundLeashDrawResultV1 = { linksDrawn: 0, missingIds: [] };
  const state = field.leashV1;
  if (!state) return result;
  const missing = (id: string) => { if (!result.missingIds.includes(id)) result.missingIds.push(id); };
  const collar = { x: field.x + collarOffset.x, y: field.y + collarOffset.y };
  // The authored pivot is the metal D-ring. The band follows the neck while
  // the clasp and the physical endpoint continue to share that exact socket.
  if (!drawHuntSupportSpriteV1(context, bank, "hound-collar", collar.x, collar.y,
    { width: 28, facing, rotation: Number.isFinite(collarRotation) ? collarRotation : -0.95 * facing, anchor: "authored" })) missing("hound-collar");
  const links = houndLeashLinksV1(state);
  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    if (!Number.isFinite(link.length) || link.length < 0.1) continue;
    context.save();
    context.translate(link.x, link.y);
    context.rotate(link.angle);
    // Alternate broad and edge-on views. Width follows actual segment length;
    // a small overlap connects the rings without stretching the whole chain.
    context.scale(1, i % 2 ? 0.48 : 1);
    const drawn = drawHuntSupportSpriteV1(context, bank, "chain-link", 0, 0,
      { width: link.length + 1.4, opacity: i % 2 ? 0.92 : 1 });
    context.restore();
    if (drawn) result.linksDrawn++;
    else missing("chain-link");
  }
  if (state.attached) {
    const angle = links.at(-1)?.angle ?? 0;
    if (!drawHuntSupportSpriteV1(context, bank, "chain-clasp", collar.x, collar.y,
      { width: 13, rotation: angle })) missing("chain-clasp");
  }
  return result;
}
