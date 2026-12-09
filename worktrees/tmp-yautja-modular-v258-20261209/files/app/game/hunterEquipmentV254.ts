import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import type { AffineMatrix, HunterRigFrame, HunterRigInput } from "./hunterRig";
import type { HuntMeleeState } from "./systems/huntMeleeCombat";
import { BOAR_CHEST_V258, boarChestReferenceV258, boarChestSelectedV258, boarChestAssetsV258,
  selectBoarChestV258, clearBoarChestV258, boarChestV258, drawBoarChestV258, type BoarChestLayerV258 } from "./hunterBoarChestV258";
import { wristComputerAssetsV254, wristComputerProfileV254, wristComputerSelectedV254,
  selectWristComputerV254, clearWristComputerV254, wristComputerV254, drawWristComputerAssemblyV254,
  type WristComputerAssemblyV254 } from "./hunterWristComputerV254";
import { FERAL_SHIELD_V254, feralShieldAssetsV254, feralShieldReferenceV254, feralShieldSelectedV254,
  selectFeralShieldV254, clearFeralShieldV254, feralShieldStateV254, feralShieldJointRotationsV254,
  feralShieldV254, drawFeralShieldLayerV254, type FeralShieldLayerV254, type FeralShieldStateV254 } from "./hunterFeralShieldV254";
import { LASERSHOT_CLAW_V254, lasershotClawAssetsV254, lasershotClawReferenceV254, lasershotClawSelectedV254,
  selectLasershotClawV254, clearLasershotClawV254, lasershotClawV254, drawLasershotClawLayerV254,
  type LasershotClawLayerV254 } from "./hunterLasershotClawV254";

/** Image loading shares a small structural contract. These cosmetic assemblies
 * do not pretend to be weapon models or acquire an inventory binding. */
export interface HunterEquipmentAssetV254 {
  readonly id: string; readonly src: string; readonly width: number; readonly height: number;
}
type Appearance = Pick<HunterAppearance, "officialSelectionsV181">;
export interface HunterEquipmentUseV254 {
  readonly gauntletOpen?: number | boolean;
  readonly handsOccupied?: boolean;
  readonly mountedGrip?: boolean;
  readonly leftHandOccupied?: boolean;
  readonly melee?: HuntMeleeState | null;
  readonly shieldInspectionState?: FeralShieldStateV254;
}
export interface HunterEquipmentInfoV254 {
  readonly kind: "wrist-computer" | "shield" | "hand-replacement" | "armor-overlay";
  readonly slot: HunterOfficialSlotV181;
  readonly label: string;
  readonly referenceId: string;
  readonly description: string;
}

export function hunterEquipmentInfoV254(referenceId: unknown): HunterEquipmentInfoV254 | null {
  if (boarChestReferenceV258(referenceId)) return { kind: "armor-overlay", slot: "armure-piece",
    label: "Plastron Boar NECA", referenceId: BOAR_CHEST_V258.referenceId,
    description: "Le plastron détaché de la figurine Ultimate suit le torse et remplace la plaque pectorale actuelle. Ses deux lobes et son extension asymétrique gardent leurs proportions. Le retrait rétablit les pièces précédentes. L’intérieur sombre du col appartient à la source conservée." };
  const wrist = wristComputerProfileV254(referenceId);
  if (wrist) return { kind: "wrist-computer", slot: "gauntlet", label: wrist.label, referenceId: wrist.referenceId,
    description: "La coque suit l’avant-bras et le couvercle s’ouvre pendant le scan ou l’extraction. Il reste fermé aux commandes d’une monture. Les vues séparées sont reconstruites ; l’extérieur fermé City est interprété." };
  if (feralShieldReferenceV254(referenceId)) return { kind: "shield", slot: "bouclier", label: "Bouclier Feral", referenceId: referenceId as string,
    description: "La manchette gauche se déploie pendant la vraie parade du Freeroam. L’inspection montre ses deux vues ; elle ne déclenche pas une garde et ne modifie pas sa résistance. Les deux états sont des vues distinctes, sans animation de lamelles produite." };
  if (lasershotClawReferenceV254(referenceId)) return { kind: "hand-replacement", slot: "trophee", label: "Main mécanique Lasershot", referenceId: referenceId as string,
    description: "Elle remplace la main et le gant gauches, avec une pose libre et une pose de prise reconstruite. Le raccord suit le poignet et les poignées ; les pièces précédentes reviennent au retrait." };
  return null;
}
export const hunterEquipmentReferenceV254 = (referenceId: unknown): boolean => !!hunterEquipmentInfoV254(referenceId);
export function hunterEquipmentAppliedV254(appearance: Appearance, referenceId: unknown): boolean {
  const info = hunterEquipmentInfoV254(referenceId);
  return !!info && (info.kind === "shield" ? feralShieldSelectedV254(appearance)
    : appearance.officialSelectionsV181?.[info.slot] === info.referenceId);
}
export function selectHunterEquipmentV254(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  const kind = hunterEquipmentInfoV254(referenceId)?.kind;
  return kind === "wrist-computer" ? selectWristComputerV254(appearance, referenceId)
    : kind === "armor-overlay" ? selectBoarChestV258(appearance, referenceId)
    : kind === "shield" ? selectFeralShieldV254(appearance, referenceId)
    : kind === "hand-replacement" ? selectLasershotClawV254(appearance, referenceId) : appearance;
}
export function clearHunterEquipmentV254(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!hunterEquipmentAppliedV254(appearance, referenceId)) return appearance;
  const kind = hunterEquipmentInfoV254(referenceId)?.kind;
  return kind === "wrist-computer" ? clearWristComputerV254(appearance)
    : kind === "armor-overlay" ? clearBoarChestV258(appearance)
    : kind === "shield" ? clearFeralShieldV254(appearance)
    : kind === "hand-replacement" ? clearLasershotClawV254(appearance) : appearance;
}
export function hunterEquipmentAssetsV254(appearance: Appearance): readonly HunterEquipmentAssetV254[] {
  return [...wristComputerAssetsV254(appearance), ...feralShieldAssetsV254(appearance), ...lasershotClawAssetsV254(appearance), ...boarChestAssetsV258(appearance)]
    .map(({ id, src, width, height }) => ({ id, src, width, height }));
}
/** Suppress the whole superseded part, including its pigment/pattern/net pass.
 * This decision also removes hidden sources from readiness and preload checks. */
export function hunterEquipmentReplacesSlotV254(appearance: Appearance, slot: string): boolean {
  if (BOAR_CHEST_V258.replacesUserSlots.includes(slot)) return boarChestSelectedV258(appearance);
  return slot === "gauntlet-front" ? wristComputerSelectedV254(appearance)
    : slot === "gauntlet-back" ? feralShieldSelectedV254(appearance)
    : (slot === "hand-back" || slot === "glove-back") && lasershotClawSelectedV254(appearance);
}
export function hunterEquipmentShieldStateV254(appearance: Appearance, use: HunterEquipmentUseV254 = {}): FeralShieldStateV254 | null {
  return feralShieldStateV254(appearance, use.melee, { handsOccupied: use.handsOccupied || use.mountedGrip,
    inspectionState: use.shieldInspectionState });
}
export function hunterEquipmentJointRotationsV254(appearance: Appearance, use: HunterEquipmentUseV254 = {}): HunterRigInput["jointRotations"] {
  return feralShieldJointRotationsV254(hunterEquipmentShieldStateV254(appearance, use));
}

type Bounds = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
export type HunterEquipmentDrawV254 = {
  readonly id: string; readonly ownerBone: "armFrontLower" | "armBackLower" | "handBack" | "torso";
  readonly z: number; readonly visual: HunterEquipmentAssetV254;
  readonly bounds: readonly { readonly matrix: AffineMatrix; readonly source: Bounds }[];
} & ({ readonly kind: "wrist-computer"; readonly assembly: WristComputerAssemblyV254 }
  | { readonly kind: "shield"; readonly layer: FeralShieldLayerV254 }
  | { readonly kind: "armor-overlay"; readonly layer: BoarChestLayerV258 }
  | { readonly kind: "hand-replacement"; readonly layer: LasershotClawLayerV254 });

/** Receives the final anatomical frame exactly once, including mounted IK.
 * A wrist computer is one draw operation so cloak alpha cannot expose controls
 * through its closed lid. The source remains available for readiness checks. */
export function hunterEquipmentLayersV254(appearance: Appearance, frame: HunterRigFrame,
  use: HunterEquipmentUseV254 = {}): readonly HunterEquipmentDrawV254[] {
  const result: HunterEquipmentDrawV254[] = [];
  const chest = boarChestV258(appearance, frame);
  if (chest) result.push({ kind: "armor-overlay", id: chest.id, layer: chest, ownerBone: chest.ownerBone,
    z: chest.z, visual: chest.visual, bounds: [{ matrix: chest.matrix, source: chest.sourceVisibleBounds }] });
  const wrist = wristComputerV254(appearance, frame, { openProgress: use.gauntletOpen,
    handsOccupied: use.handsOccupied || use.mountedGrip });
  if (wrist?.layers.length) result.push({ kind: "wrist-computer", id: "wrist-computer-v254", assembly: wrist,
    ownerBone: wrist.ownerBone, z: wrist.layers[0].z, visual: wrist.layers[0].visual,
    bounds: wrist.layers.map(layer => { const xs = layer.clip.map(p => p.x), ys = layer.clip.map(p => p.y);
      return { matrix: layer.matrix, source: { x: Math.min(...xs), y: Math.min(...ys),
        width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) } }; }) });
  const shieldState = hunterEquipmentShieldStateV254(appearance, use);
  const shield = shieldState && feralShieldV254(appearance, frame, shieldState);
  if (shield) result.push({ kind: "shield", id: shield.id, layer: shield, ownerBone: shield.ownerBone,
    z: shield.z, visual: shield.visual, bounds: [{ matrix: shield.matrix, source: shield.sourceVisibleBounds }] });
  const claw = lasershotClawV254(appearance, frame, { mountedGrip: use.mountedGrip,
    leftHandOccupied: use.leftHandOccupied || use.handsOccupied });
  if (claw) result.push({ kind: "hand-replacement", id: claw.id, layer: claw, ownerBone: claw.ownerBone,
    z: claw.z, visual: claw.visual, bounds: [{ matrix: claw.matrix, source: claw.sourceVisibleBounds }] });
  return result.sort((a, b) => a.z - b.z);
}
export function drawHunterEquipmentV254(context: CanvasRenderingContext2D, draw: HunterEquipmentDrawV254,
  image: CanvasImageSource | null | undefined): boolean {
  return draw.kind === "wrist-computer" ? drawWristComputerAssemblyV254(context, draw.assembly, image)
    : draw.kind === "armor-overlay" ? drawBoarChestV258(context, draw.layer, image)
    : draw.kind === "shield" ? drawFeralShieldLayerV254(context, draw.layer, image)
    : drawLasershotClawLayerV254(context, draw.layer, image);
}

/** Small stable identities used by save/selection code without a renderer cycle. */
export const HUNTER_EQUIPMENT_REFERENCES_V254 = {
  shield: FERAL_SHIELD_V254.referenceIds, claw: LASERSHOT_CLAW_V254.referenceId,
} as const;
