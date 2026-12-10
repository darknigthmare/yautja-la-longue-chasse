/** The Isles shares material responses with the hunt; no whole-screen colour filter. */
import { getVisionResponse, type VisionRenderMode, type VisionSignature } from "../visionMaterials.ts";

export const ISLES_VISION_INDEX_V268: Record<VisionRenderMode, number> = { normal: 0, thermal: 1, electro: 2, predtech: 3, "native-red": 4 };

/** Temperature is independent of the authored paint. Red cars and blue jackets do not change heat. */
export function islesTileVisionSignatureV268(kind: string): VisionSignature {
  if (kind === "lava") return { material: "fire", heat: 1 };
  if (kind === "water" || kind === "ford") return { material: "water", heat: 0.06 };
  if (kind === "snow") return { material: "mineral", heat: 0.01 };
  if (["tree", "pine", "palm", "bush", "crop", "reed", "grass", "jungle", "cactus", "savanna"].includes(kind)) {
    return { material: "vegetation", heat: 0.1, life: 0.35 };
  }
  if (["rail", "container", "car", "wreck-car", "barrel", "bin", "fence"].includes(kind)) return { material: "metal", heat: 0.14 };
  if (["lamp", "post"].includes(kind)) return { material: "technology", heat: 0.22, electrical: 0.7 };
  if (["rock", "pillar", "ruin", "building", "wall", "roof"].includes(kind)) return { material: "mineral", heat: 0.12 };
  return { material: "terrain", heat: 0.1 };
}

export function islesEntityVisionSignatureV268(entity: {
  kind: string; downed?: boolean; alive?: boolean; deadFor?: number; heat?: number; moving?: boolean; signature?: VisionSignature;
}): VisionSignature {
  if (entity.signature) return entity.signature;
  const living = entity.kind === "human" || entity.kind === "npc" || entity.kind === "animal" || entity.kind === "prey" || entity.kind === "yautja";
  if (living) {
    const material = entity.kind === "yautja" ? "yautja" : entity.kind === "animal" || entity.kind === "prey" ? "fauna" : "human";
    return { material, ...(entity.heat !== undefined ? { heat: entity.heat } : {}), alive: entity.alive??!entity.downed, deadFor: entity.deadFor ?? 0 };
  }
  if (entity.kind === "vehicle" || entity.kind === "plane") return { material: "technology", heat: entity.moving ? 0.65 : 0.2, electrical: 0.65 };
  if (entity.kind === "projectile") return { material: "plasma", heat: 1, electrical: 1, predtech: 1 };
  // The scene reapplies this signature on every render, including its aiming,
  // wristcomp and leap markers. Keep their authored technological emission.
  if (entity.kind === "marker") return { material: "technology", predtech: 1 };
  if (entity.kind === "piece" || entity.kind === "beacon") return { material: "technology", electrical: 0.7 };
  return { material: "mineral", heat: 0.12 };
}

/** Three shades in linear RGB, then encodes once for the display. The common palettes are sRGB bytes. */
const linearChannel = (byte: number) => {
  const channel=byte/255;
  return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
};

/** Two luminance endpoints keep the texture and shape readable in the material shader. */
export function islesVisionPaletteV268(signature: VisionSignature, includeNative = false): number[][] {
  const modes: VisionRenderMode[] = includeNative ? ["thermal", "electro", "predtech", "native-red"] : ["thermal", "electro", "predtech"];
  return modes.flatMap(mode => [0.12, 0.9].map(luminance =>
    getVisionResponse(mode, signature, luminance).map(linearChannel)));
}

export function islesTerrainVisionColorsV268(kind: string, includeNative = false): number[][] {
  const modes: VisionRenderMode[] = includeNative ? ["thermal", "electro", "predtech", "native-red"] : ["thermal", "electro", "predtech"];
  return modes.map(mode =>
    getVisionResponse(mode, islesTileVisionSignatureV268(kind), 0.58).map(linearChannel));
}
