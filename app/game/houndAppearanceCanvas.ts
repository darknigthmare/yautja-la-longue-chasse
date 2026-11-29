import type { HoundAppearance } from "./systems/houndAppearance";
import type { HoundCatalogueEntryV147 } from "./systems/houndKennelV147";

type SpriteBounds = Pick<HoundCatalogueEntryV147, "alphaBounds" | "facing">;
export const FIELD_HOUND_SPRITE_V147 = "/game/hounds/v147/field-hound.webp";

const spriteHeight = 192;
const cache = new WeakMap<HTMLImageElement, {
  entry?: SpriteBounds;
  appearance: HoundAppearance;
  canvas: HTMLCanvasElement;
}>();

function paintMarkings(context: CanvasRenderingContext2D, marking: HoundAppearance["marking"]) {
  context.fillStyle = "#16101888";
  if (marking === "bands") {
    for (const x of [28, 36, 45, 53]) {
      context.beginPath();
      context.moveTo(x, 34);
      context.quadraticCurveTo(x + 6, 47, x + 2, 62);
      context.quadraticCurveTo(x + 1, 49, x - 4, 37);
      context.closePath();
      context.fill();
    }
  } else if (marking === "spots") {
    for (const [x, y, rx, ry] of [[24, 47, 3, 1.5], [28, 55, 2.1, 1.6], [33, 41, 2.2, 2],
      [37, 52, 3.1, 1.8], [42, 45, 2.7, 1.5], [45, 59, 2.7, 1.6], [51, 42, 2, 1.5], [54, 51, 2.3, 2]]) {
      context.beginPath();
      context.ellipse(x, y, rx, ry, -.3, 0, 2 * Math.PI);
      context.fill();
    }
  }
}

function paintHarness(context: CanvasRenderingContext2D, color: string) {
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(55, 35);
  context.quadraticCurveTo(67, 48, 60, 66);
  context.lineTo(57, 63);
  context.quadraticCurveTo(62, 49, 51, 37);
  context.closePath();
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = "#120e10";
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = "#cabd9e";
  context.fillRect(59, 47, 5, 6);
  context.fillStyle = color;
  context.fillRect(60, 48, 3, 4);
}

/** Paint at a fixed size once per source and loadout, with the original alpha.
 * Both the kennel and the native HuntCanvas consume the same composite. */
export function renderHoundAppearance(
  image: HTMLImageElement, appearance: HoundAppearance, entry?: SpriteBounds,
): HTMLCanvasElement | null {
  const cached = cache.get(image);
  if (cached?.appearance === appearance && cached.entry === entry) return cached.canvas;
  const [left, top, right, bottom] = entry?.alphaBounds ?? [0, 0, image.naturalWidth, image.naturalHeight];
  const sourceWidth = right - left, sourceHeight = bottom - top;
  if (!image.naturalWidth || sourceWidth <= 0 || sourceHeight <= 0) return null;
  const canvas = document.createElement("canvas");
  canvas.height = spriteHeight;
  canvas.width = Math.max(1, Math.round(spriteHeight * sourceWidth / sourceHeight));
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.drawImage(image, left, top, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = "source-atop";
  if (appearance.coat) {
    context.globalAlpha = .42;
    context.fillStyle = appearance.coat;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalAlpha = 1;
  }

  context.scale(canvas.width / 100, canvas.height / 100);
  if (entry?.facing === "left") {
    context.translate(100, 0);
    context.scale(-1, 1);
  }
  paintMarkings(context, appearance.marking);
  if (appearance.harness) paintHarness(context, appearance.harness);
  cache.set(image, { entry, appearance, canvas });
  return canvas;
}
