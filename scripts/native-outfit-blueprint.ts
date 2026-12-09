/** Authoring recipe only. Runtime consumes the extracted PNGs, never these fits. */
import {
  HUNTER_ARMOR_KEEP_CLIP_V145, HUNTER_ARMOR_MODULES, HUNTER_BODY_PART_BONES,
  HUNTER_BODY_PART_IDS, HUNTER_EQUIPMENT_V3, HUNTER_GEAR_V3, HUNTER_TROPHIES_V3,
  HUNTER_WEAPONS_V3, hunterArmorPath, hunterGreaveMatrixV145,
  hunterShoulderPlateMatrixV145, hunterWristbladeRegistrationMatrix,
} from "../app/game/hunterVisuals";
import { hunterNativeEquipmentMatrix } from "../app/game/hunterNativeEquipmentFit";
import { gauntletFrontArmMatrixV145, gauntletRigSpriteV139 } from "../app/game/systems/gauntletRigSpritesV139";
import type { AffineMatrix } from "../app/game/hunterRig";
import type { HunterBodyMorphId } from "../app/game/types";

const root = "/game/assets/v3/actors/yautja/hunter";
const identity: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const morphs: HunterBodyMorphId[] = ["classic", "elder", "super", "feral", "huntress", "young"];
const bodyOrder = ["thigh-back", "shin-back", "foot-back", "upper-arm-back", "lower-arm-back", "hand-back", "pelvis", "torso", "head", "thigh-front", "shin-front", "foot-front", "upper-arm-front", "lower-arm-front", "hand-front"] as const;
const chests = ["chest-classic", "chest-city", "chest-avp", "chest-super"];
const shoulders = ["shoulder-classic", "shoulder-avp", "shoulder-super", "shoulder-feral"];

export function nativeOutfitBlueprint() {
  return {
    schema: 1, canvas: { width: 256, height: 384 },
    status: "generated-unvalidated", sourceArt: "existing-native-pixels",
    presets: HUNTER_ARMOR_MODULES, chests, shoulders,
    accessoryInventory: {
      nativeEquipmentSolids: 11, laserEffect: 1, gauntletFactoryIdentities: 54,
      dreads: ["classic", "elder", "feral", "huntress", "ringed", "temple", "braided", "veteran"],
      weapons: HUNTER_WEAPONS_V3, gear: HUNTER_GEAR_V3, trophies: HUNTER_TROPHIES_V3,
      notes: [
        "The 7 caster solids are a rigid articulated assembly. There is no separate native backpack sprite.",
        "Gauntlet shells/lids, blade housing and caster solids are included in six equipped contact masters and extracted for review.",
        "Factory and custom gauntlet colours, lids, mask families, dreads and produced weapons retain their existing dynamic runtime contracts.",
        "Accessory review cutouts do not replace all catalogue variants, nor count repeated colours as new outfits.",
        "The original full bodies and all 90 body segments remain byte-identical. No anatomy is redrawn.",
      ],
    },
    morphs: morphs.map(morph => {
      const plate = (id: string, bone: string, z: number, wrap?: { part: string; z: number }, side?: "front" | "back") => ({
        key: id === "shin" || id === "thigh-lower" ? `${id}-${side ?? "front"}` : id,
        id, side, bone, z, wrap, src: hunterArmorPath(id),
        matrix: id.startsWith("shoulder-") ? hunterShoulderPlateMatrixV145(morph)
          : id === "shin" || id === "thigh-lower" ? hunterGreaveMatrixV145(morph, id, side ?? "front")
          : hunterNativeEquipmentMatrix(morph, id) ?? identity,
        keep: HUNTER_ARMOR_KEEP_CLIP_V145[id],
      });
      const accessory = (key: string, src: string, bone: string, z: number, matrix = identity, contactPart?: string, runtime = "retained-dynamic-contract") => ({ key, src, bone, z, matrix, contactPart, runtime });
      return {
        morph,
        originalBody: `${root}/body/${morph}/full.webp`,
        body: bodyOrder.map((id, index) => ({ id, src: `${root}/body/${morph}/parts/${id}.webp`, z: 20 + index * 2, bone: HUNTER_BODY_PART_BONES[id] })),
        originalPartIds: HUNTER_BODY_PART_IDS,
        plates: [
          ...chests.map(id => plate(id, "torso", 35)),
          ...shoulders.map(id => plate(id, "armFrontUpper", 35, { part: "upper-arm-front", z: 45 })),
          plate("belt", "pelvis", 39), plate("bracer", "armFrontLower", 47),
          plate("thigh", "legFrontUpper", 37, { part: "thigh-front", z: 39 }),
          plate("knee", "legFrontLower", 41),
          ...(["front", "back"] as const).flatMap(side => (["thigh-lower", "shin"] as const).map(id => plate(id,
            side === "front" ? "legFrontLower" : "legBackLower", side === "front" ? 39 : 21,
            { part: `shin-${side}`, z: side === "front" ? 41 : 23 }, side))),
        ],
        accessories: [
          accessory("gauntlet-factory-base", gauntletRigSpriteV139("jungle-hunter", "base"), "armFrontLower", 62, gauntletFrontArmMatrixV145(morph, true), "lower-arm-front"),
          accessory("gauntlet-factory-lid", gauntletRigSpriteV139("jungle-hunter", "lid"), "armFrontLower", 63, gauntletFrontArmMatrixV145(morph, true), "lower-arm-front"),
          accessory("gauntlet-native-base", HUNTER_EQUIPMENT_V3.gauntlet.base, "armFrontLower", 62, gauntletFrontArmMatrixV145(morph, false), "lower-arm-front"),
          accessory("gauntlet-native-lid", HUNTER_EQUIPMENT_V3.gauntlet.lid, "armFrontLower", 63, gauntletFrontArmMatrixV145(morph, false), "lower-arm-front"),
          accessory("blade-housing", HUNTER_EQUIPMENT_V3.wristblades.housing, "armBackLower", 31, hunterWristbladeRegistrationMatrix(morph), "lower-arm-back"),
          accessory("blades", HUNTER_EQUIPMENT_V3.wristblades.blades, "armBackLower", 30, hunterWristbladeRegistrationMatrix(morph)),
          ...Object.entries(HUNTER_EQUIPMENT_V3.plasma).filter(([id]) => id !== "laser").map(([id, src], index) => accessory(
            `caster-${id}`, src, ["casterShoulderMount", "casterUpperArm", "casterLowerArm", "casterYoke", "casterCannon", "casterBarrel", "casterMuzzle"][index],
            index < 3 ? 15 + index : 56 + index, identity, id === "mount" ? "torso" : undefined)),
        ],
      };
    }),
  };
}
