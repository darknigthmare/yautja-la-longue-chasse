import { multiplyAffine, type AffineMatrix } from "../hunterRig";
import { producedArsenalRigPlacement, type ProducedArsenalAsset } from "../producedArsenal";
import type { WeaponMechanismState } from "./weaponModelGameplay";

/** One native visual component of the existing Feral Crossbolt. This registry
 * grants neither an inventory identity nor a damage/collision primitive. */
export const PHG_CROSSBOLT_V282 = Object.freeze({
  id: "feral-crossbolt-bolt-v282",
  modelId: "feral-crossbolt-gun-phg",
  weaponVisualId: "feral-crossbolt-gun-phg-v280",
  weaponSha256: "d12932916f1fe79fa17d402deedb8767c7065cfa0506e48da4f9b560bfb78fd4",
  src: "/assets/phg-crossbolt-v282/crossbolt.png",
  width: 2172, height: 724, bytes: 203731,
  sha256: "d4c6818f1c8a183458336a5cce7a57550fbe11ff7efc88ce3967314eed07c5a9",
  bounds: Object.freeze({ x: 103, y: 338, width: 1965, height: 48 }),
  tip: Object.freeze({ x: 2068, y: 362 }),
  rear: Object.freeze({ x: 103, y: 362 }),
  loadedTip: Object.freeze({ x: 2115, y: 260 }),
  loadedRear: Object.freeze({ x: 720, y: 260 }),
  artStatus: "generated-unvalidated",
  canonicalFidelity: "not-certified-1-to-1",
});

export function phgCrossboltVisualV282(visual: ProducedArsenalAsset | null | undefined): visual is ProducedArsenalAsset {
  return visual?.id === PHG_CROSSBOLT_V282.weaponVisualId && visual.sha256 === PHG_CROSSBOLT_V282.weaponSha256;
}

export type PhgCrossboltMechanismV283 = Readonly<Pick<WeaponMechanismState,
  "weaponId" | "modelId" | "magazineRemaining" | "reloadRemainingSeconds">>;

/** A chambered bolt follows both the shot cooldown and the actual magazine.
 * Before the first mechanism selection, the normal initial reserve is ready.
 * Once that mechanism exists, an empty/interrupted magazine cannot borrow a
 * round visually from the reserve. A live projectile elsewhere is independent. */
export function phgCrossboltLoadedV282(modelId: string | null | undefined, ammo: number | undefined,
  cooldown: number | undefined, mechanism?: PhgCrossboltMechanismV283): boolean {
  return modelId === PHG_CROSSBOLT_V282.modelId && Number.isFinite(ammo) && (ammo! > 0 || ammo === -1) &&
    Number.isFinite(cooldown) && cooldown! <= 0 && (mechanism === undefined ||
      mechanism.weaponId === "spear-gun" && mechanism.modelId === modelId &&
      Number.isSafeInteger(mechanism.magazineRemaining) && mechanism.magazineRemaining > 0 &&
      mechanism.reloadRemainingSeconds === 0);
}

/** Inspected 2D placement above the rail. The original gun grip and launch point
 * remain unchanged; this is a source-image registration, not a physical measure. */
export function phgCrossboltLoadedMatrixV282(weapon: ProducedArsenalAsset): AffineMatrix | null {
  if (!phgCrossboltVisualV282(weapon)) return null;
  const { tip, rear, loadedTip, loadedRear } = PHG_CROSSBOLT_V282;
  const scale = (loadedTip.x - loadedRear.x) / (tip.x - rear.x);
  return multiplyAffine(producedArsenalRigPlacement(weapon).sourceToRig, {
    a: scale, b: 0, c: 0, d: scale,
    e: loadedTip.x - tip.x * scale, f: loadedTip.y - tip.y * scale,
  });
}

/** The visible tip follows the existing projectile point. It changes no range,
 * sweep radius, guidance, hit count, lifetime or recovery rules. */
export function phgCrossboltFlightMatrixV282(weapon: ProducedArsenalAsset,
  x: number, y: number, heading: number, worldScale: number): AffineMatrix | null {
  const loaded = phgCrossboltLoadedMatrixV282(weapon);
  if (!loaded || ![x, y, heading, worldScale].every(Number.isFinite) || worldScale <= 0) return null;
  const scale = Math.hypot(loaded.a, loaded.b) * worldScale;
  const a = Math.cos(heading) * scale, b = Math.sin(heading) * scale;
  const { tip } = PHG_CROSSBOLT_V282;
  return { a, b, c: -b, d: a, e: x - a * tip.x + b * tip.y, f: y - b * tip.x - a * tip.y };
}

export function drawPhgCrossboltV282(context: CanvasRenderingContext2D, image: CanvasImageSource | null | undefined,
  matrix: AffineMatrix | null): boolean {
  if (!image || !matrix || !Object.values(matrix).every(Number.isFinite)) return false;
  context.save();
  try {
    context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    context.drawImage(image, 0, 0, PHG_CROSSBOLT_V282.width, PHG_CROSSBOLT_V282.height);
  } finally { context.restore(); }
  return true;
}
