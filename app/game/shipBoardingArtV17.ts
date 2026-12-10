import catalogue from "./data/shipBoardingArtV17.json";
import { drawBoardingCaptivesV16, type BoardingArtImagesV16, type BoardingArtSceneV16,
  type BoardingArtSpriteV16 } from "./shipBoardingArtV16";
import { boardingBreachRegionsV17 } from "./systems/shipBoardingAtmosphereV17";
import { boardingNativePassengerStatusV13 } from "./systems/shipBoardingNativeSessionV13";
import type { BoardingCaptiveActorV10 } from "./systems/shipBoardingCaptivesV10";
import { withVisionSignature } from "./visionCanvas";

export const BOARDING_ART_SPRITES_V17: readonly BoardingArtSpriteV16[] = catalogue.assets;
const sprites = new Map(BOARDING_ART_SPRITES_V17.map(sprite => [sprite.id, sprite]));
const EFFECTS = {
  vacuum: { sprite: "breach-vacuum", tint: "#87bed3", opacity: .46 },
  fire: { sprite: "breach-fire", tint: "#dc7849", opacity: .62 },
  coolant: { sprite: "breach-cryo", tint: "#a4dce6", opacity: .42 },
} as const;

export function boardingArtRuntimeUrlsV17(hasAuthoredCaptive: boolean): string[] {
  return BOARDING_ART_SPRITES_V17.filter(sprite => !sprite.id.startsWith("captive-") || hasAuthoredCaptive)
    .map(sprite => sprite.runtimeUrl);
}

function available(id: string, images: BoardingArtImagesV16) {
  const sprite = sprites.get(id), image = sprite && images[sprite.runtimeUrl];
  return sprite && image && image.naturalWidth === sprite.width && image.naturalHeight === sprite.height
    ? { sprite, image } : null;
}

function draw(
  context: CanvasRenderingContext2D, id: string, images: BoardingArtImagesV16,
  x: number, y: number, height: number, facing: -1 | 1 = 1,
): boolean {
  const asset = available(id, images);
  if (!asset || height <= 0 || !Number.isFinite(height)) return false;
  const { sprite, image } = asset;
  const [left, top, right, bottom] = sprite.alphaBounds;
  const sourceWidth = right - left, sourceHeight = bottom - top;
  if (sourceWidth <= 0 || sourceHeight <= 0) return false;
  const width = sourceWidth * height / sourceHeight;
  context.save(); context.translate(x, y); context.scale(facing * sprite.facing, 1);
  context.drawImage(image, left, top, sourceWidth, sourceHeight,
    -width * sprite.pivot[0], -height * sprite.pivot[1], width, height);
  context.restore();
  return true;
}

/** Atmospheric failure is painted throughout the actual damaged compartment,
 * behind actors and mechanisms. Native elapsed time owns its animation, so
 * pause and reload cannot advance it. The original source PNGs stay intact. */
export function drawBoardingAtmosphereV17(
  context: CanvasRenderingContext2D, scene: BoardingArtSceneV16,
  images: BoardingArtImagesV16, reducedMotion = false,
): void {
  for (const region of boardingBreachRegionsV17(scene.boardingReturnV13?.escape, scene.world)) {
    if (region.x + region.width < scene.cameraX - 160 || region.x > scene.cameraX + 1440) continue;
    const effect = EFFECTS[region.kind];
    const left = Math.max(region.x, scene.cameraX - 160);
    const right = Math.min(region.x + region.width, scene.cameraX + 1440);
    if (right <= left) continue;
    context.save();
    context.beginPath(); context.rect(left, region.y, right - left, region.height); context.clip();
    context.fillStyle = effect.tint; context.globalAlpha = .07;
    context.fillRect(left, region.y, right - left, region.height);
    // Both vertical rows signal that elevated catwalks share this atmosphere.
    // Continuous slow movement, with no flash or camera shake, keeps doors and
    // living bodies readable. A fixed sample is used for reduced motion.
    const t = reducedMotion ? 0 : Math.max(0, scene.elapsed);
    const tile = 220;
    for (let column = Math.floor((left - region.x) / tile); column <= Math.ceil((right - region.x) / tile); column++) {
      for (let row = 0; row < 2; row++) {
        const phase = (t * .38 + column * .29 + row * .43) % 1;
        const drift = reducedMotion ? 0 : (phase - .5) * 55;
        const x = region.x + column * tile + tile / 2 + (region.kind === "vacuum" ? -drift : drift * .2);
        const y = region.y + region.height * (row === 0 ? .31 : .78) - (region.kind === "fire" ? drift : 0);
        context.globalAlpha = effect.opacity * (reducedMotion ? .8 : .68 + Math.sin(phase * Math.PI) * .32);
        draw(context, effect.sprite, images, x, y, Math.min(290, region.height * .64));
      }
    }
    context.globalAlpha = .55; context.strokeStyle = effect.tint; context.lineWidth = 2;
    for (const x of [region.x, region.x + region.width]) {
      context.beginPath(); context.moveTo(x, region.y); context.lineTo(x, region.y + region.height); context.stroke();
    }
    context.restore();
    const labelX = Math.max(left + 8, Math.min(right - 8, region.x + region.width / 2));
    context.save(); context.font = "bold 11px system-ui, sans-serif"; context.textAlign = "center";
    const labelWidth = Math.min(right - left, context.measureText(region.label).width + 20);
    context.fillStyle = "rgba(8, 14, 18, .9)";
    context.fillRect(labelX - labelWidth / 2, region.y + 16, labelWidth, 23);
    context.fillStyle = effect.tint; context.fillText(region.label.toLocaleUpperCase("fr"), labelX, region.y + 32, Math.max(1, labelWidth - 8));
    context.restore();
  }
}

export type BoardingProtectivePoseSelectorV17 = (actor: BoardingCaptiveActorV10) =>
  { kind: "seek-cover" | "shelter" | "brace" } | null;

/** V16 continues to own all established poses and the missing-texture fallback.
 * A protective pose changes only artwork; a standing person keeps the same
 * full physical body and can still be hit if no real cover intercepts fire. */
export function drawBoardingCaptivesV17(
  context: CanvasRenderingContext2D, scene: BoardingArtSceneV16,
  images: BoardingArtImagesV16, pass: "ground" | "carried", reducedMotion = false,
  protection?: BoardingProtectivePoseSelectorV17,
): void {
  if (pass === "carried" || !protection) {
    drawBoardingCaptivesV16(context, scene, images, pass, reducedMotion);
    return;
  }
  const drawn = new Set<string>();
  for (const actor of scene.boardingCaptivesV10 ?? []) {
    const status = boardingNativePassengerStatusV13(scene.boardingReturnV13, "captive", actor.id);
    if (actor.id !== "barge-ecorcheuse-captive-01" || actor.origin !== "project-original" ||
        actor.species !== "offworld-noncombatant" || actor.status !== "freed" || !actor.grounded ||
        Math.abs(actor.velocityX) > 2 || actor.health <= 0 ||
        ["carried", "embarked", "left-behind"].includes(status ?? "") ||
        actor.x + actor.width < scene.cameraX - 160 || actor.x > scene.cameraX + 1440) continue;
    const decision = protection(actor);
    if (!decision || decision.kind === "seek-cover") continue;
    const id = "captive-brace-0" + (reducedMotion ? 1 : Math.floor(Math.max(0, scene.elapsed) * 2) % 2 + 1);
    const facing = scene.player.x + scene.player.width / 2 < actor.x + actor.width / 2 ? -1 : 1;
    const sprite = sprites.get(id);
    const height = actor.height * (sprite?.bodyHeightReference
      ? (sprite.alphaBounds[3] - sprite.alphaBounds[1]) / sprite.bodyHeightReference : 1);
    // Admission above guarantees a living offworld noncombatant. Preserve the
    // same physical signature as V16; other species/dead actors stay in V16.
    const visible = withVisionSignature(context, { material: "fauna", alive: true }, () =>
      draw(context, id, images, actor.x + actor.width / 2, actor.y + actor.height, height, facing));
    if (!visible) continue;
    drawn.add(actor.id);
    context.save(); context.font = "bold 12px system-ui, sans-serif"; context.textAlign = "center";
    context.fillStyle = "#f1e7d0";
    context.fillText(actor.name, actor.x + actor.width / 2, actor.y - 22, 210);
    context.fillText(decision.kind === "shelter" ? "À COUVERT" : "SOUS LE FEU", actor.x + actor.width / 2, actor.y - 9, 170);
    context.restore();
  }
  drawBoardingCaptivesV16(context, drawn.size ? { ...scene,
    boardingCaptivesV10: scene.boardingCaptivesV10?.filter(actor => !drawn.has(actor.id)) } : scene,
  images, pass, reducedMotion);
}
