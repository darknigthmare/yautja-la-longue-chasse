import { getVisionResponse, type VisionRenderMode, type VisionSignature } from "./visionMaterials.ts";

type Rgba = readonly [number, number, number, number];
const clamp = (value: number, upper = 1) => Math.max(0, Math.min(upper, value));
const parsed = new Map<string, Rgba | null>();
const MAX_PARSED_COLORS = 512;
let resolver: CanvasRenderingContext2D | null | undefined;

/** Canvas usually normalizes assigned styles to hex/RGBA. Gradient stops keep
 * their CSS syntax, so the browser resolves uncommon names/HSL in a 1px surface.
 * This surface never reads a sprite and cannot taint the scene's canvas. */
function parseColor(value: string): Rgba | null {
  const text = value.trim().toLowerCase();
  if (text === "transparent") return [0, 0, 0, 0];
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(text);
  if (hex) {
    const digits = hex[1].length <= 4 ? [...hex[1]].map(digit => digit + digit).join("") : hex[1];
    return [parseInt(digits.slice(0, 2), 16), parseInt(digits.slice(2, 4), 16),
      parseInt(digits.slice(4, 6), 16), digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1];
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(text);
  if (rgb) {
    const tokens = rgb[1].trim().split(/\s*[,/]\s*|\s+/).filter(Boolean);
    if (tokens.length === 3 || tokens.length === 4) {
      const channels = tokens.map((token, index) => {
        const numeric = Number(token.endsWith("%") ? token.slice(0, -1) : token);
        if (!Number.isFinite(numeric)) return NaN;
        return clamp(token.endsWith("%") ? numeric / 100 * (index < 3 ? 255 : 1) : numeric, index < 3 ? 255 : 1);
      });
      if (channels.every(Number.isFinite)) return [channels[0], channels[1], channels[2], channels[3] ?? 1];
    }
  }
  if (typeof document === "undefined") return null;
  if (resolver === undefined) {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
    resolver = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!resolver) return null;
  // Two sentinels distinguish an invalid assignment from a valid sentinel colour.
  resolver.fillStyle = "#010203"; resolver.fillStyle = value;
  const first = resolver.fillStyle;
  resolver.fillStyle = "#040506"; resolver.fillStyle = value;
  if (first !== resolver.fillStyle) return null;
  resolver.clearRect(0, 0, 1, 1); resolver.fillRect(0, 0, 1, 1);
  const bytes = resolver.getImageData(0, 0, 1, 1).data;
  return [bytes[0], bytes[1], bytes[2], bytes[3] / 255];
}

/** Original alpha and neutral black contribution are preserved. RGB paint is
 * shading only; the object's signature supplies heat/electrical/technology. */
export function spectralCanvasColorV271(value: string, mode: VisionRenderMode,
  signature: VisionSignature = { material: "terrain" }, blackNeutral = false): string {
  if (mode === "normal") return value;
  let color = parsed.get(value);
  if (color === undefined) {
    color = parseColor(value);
    // A name may first be queried in a server-side test and later in a browser.
    if (color !== null || typeof document !== "undefined") {
      if (parsed.size >= MAX_PARSED_COLORS) parsed.delete(parsed.keys().next().value!);
      parsed.set(value, color);
    }
  }
  if (!color) return value;
  const [r, g, b, alpha] = color;
  const rgb = getVisionResponse(mode, signature, (r * .2126 + g * .7152 + b * .0722) / 255);
  const intensity = blackNeutral ? Math.max(r, g, b) / 255 : 1;
  const mapped = rgb.map(channel => Math.round(channel * intensity));
  return alpha === 1 ? `#${mapped.map(channel => channel.toString(16).padStart(2, "0")).join("")}`
    : `rgba(${mapped.join(",")},${alpha})`;
}
