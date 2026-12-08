/** The production compositor, exact native pieces and public visual frame API. */
import { createModularHunterCanvasRenderer, type ModularHunterCanvasFrame } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import type { HunterBodyMorphId, Loadout } from "../../app/game/types";
import { DEFAULT_CHROMATICS_V113 } from "../../app/game/hunterChromaticsV113";
import { createVisionCanvasContext, withVisionSignature, visionCanvasStats } from "../../app/game/visionCanvas";

const morphs: HunterBodyMorphId[] = ["classic", "elder", "super", "feral", "huntress", "young"];
const requested = new URLSearchParams(location.search).get("morph") as HunterBodyMorphId;
const morph = morphs.includes(requested) ? requested : "classic";
const save = defaultSave("2026-12-08T00:00:00.000Z");
const appearance = { ...save.appearance, userVariant: undefined, bodyMorphId: morph, headStyleId: "reference" as const,
  biomaskId: morph === "feral" ? "feral" as const : "jungle" as const,
  producedArsenalSelections: undefined, skinPatternIdV146: undefined,
  chromaticsV113: { ...DEFAULT_CHROMATICS_V113, ...save.appearance.chromaticsV113, skinHex: "#9339d4", armorHex: "#f2eadc" },
};
const loadout: Loadout = { armorId: "hunter", weaponIds: ["plasma-caster", "wristblades"], gearIds: ["motion-sensor", "audio-decoy"] };
const before = JSON.stringify({ appearance, loadout });
const pixels = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data;
const equal = (a: Uint8ClampedArray, b: Uint8ClampedArray, alphaOnly = false) => a.length === b.length && a.every((v, i) => alphaOnly && i % 4 !== 3 || v === b[i]);
const alphaComparison = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
  let changed = 0, intersection = 0, union = 0, coverageA = 0, coverageB = 0, absoluteError = 0;
  for (let i = 3; i < a.length; i += 4) {
    if (a[i] !== b[i]) changed++;
    const x = a[i] >= 128, y = b[i] >= 128;
    if (x && y) intersection++; if (x || y) union++;
    coverageA += a[i] / 255; coverageB += b[i] / 255; absoluteError += Math.abs(a[i] - b[i]) / 255;
  }
  return { changed, intersectionOverUnion: union ? intersection / union : 1,
    coverageRatio: coverageA ? coverageB / coverageA : 1, normalizedError: coverageA ? absoluteError / coverageA : 0 };
};
const stats = (data: Uint8ClampedArray) => {
  let opaque = 0, warm = 0, cold = 0, brightGreen = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 220) continue;
    opaque++;
    if (data[i] > 170 && data[i] > data[i + 2] * 2) warm++;
    if (data[i + 2] > data[i] * 2 && data[i + 2] > data[i + 1] * 1.1) cold++;
    if (data[i + 1] > 150) brightGreen++;
  }
  return { opaque, warm, cold, brightGreen };
};
type Result = Record<string, unknown>;
declare global { interface Window { hunterVisionV269: { ready: boolean; result?: Result; failure?: string } } }
window.hunterVisionV269 = { ready: false };

async function review() {
  const renderer = await createModularHunterCanvasRenderer({ appearance, loadout, reducedMotion: true });
  const base: ModularHunterCanvasFrame = { seconds: 1, pose: "idle", phase: 0, facing: 1, maskWorn: true, weaponSlot: 0 };
  const cases: { id: string; label: string; frame: Partial<ModularHunterCanvasFrame> }[] = [
    { id: "normal", label: "Naturelle · pigments conservés", frame: { visionMode: "normal" } },
    { id: "thermal", label: "Thermique · peau / plaques", frame: { visionMode: "thermal" } },
    { id: "electro", label: "Électromagnétique · appareils", frame: { visionMode: "electro" } },
    { id: "predtech", label: "Technologie Yautja · équipement", frame: { visionMode: "predtech" } },
    { id: "mud", label: "Thermique · boue sur la peau", frame: { visionMode: "thermal", mud: 1 } },
    { id: "charge", label: "Thermique · canon en charge", frame: { visionMode: "thermal", weaponChargeSeconds: 2 } },
    { id: "residual", label: "Thermique · chaleur après changement d’arme", frame: { visionMode: "thermal", weaponSlot: 1, plasmaHeat: .95 } },
    { id: "unmasked", label: "Thermique · cible sans masque", frame: { visionMode: "thermal", maskWorn: false } },
  ];
  const images: Record<string, Uint8ClampedArray> = {}, summaries: Record<string, unknown> = {}, timing: Record<string, number> = {};
  document.querySelector("h1")!.textContent += " · " + morph;
  for (const item of cases) {
    const start = performance.now(); renderer.render({ ...base, ...item.frame }); timing[item.id] = performance.now() - start;
    images[item.id] = pixels(renderer.canvas); summaries[item.id] = stats(images[item.id]);
    const figure = document.createElement("figure"), canvas = document.createElement("canvas"), caption = document.createElement("figcaption");
    canvas.width = renderer.canvas.width; canvas.height = renderer.canvas.height;
    canvas.getContext("2d")!.drawImage(renderer.canvas, 0, 0); canvas.dataset.case = item.id;
    caption.textContent = item.label; figure.append(canvas, caption); document.querySelector("#sheets")!.append(figure);
  }
  renderer.render(base);
  const naturalRestored = equal(images.normal, pixels(renderer.canvas));
  renderer.render({ ...base, visionMode: "thermal", alive: false, deadFor: 120 });
  const cooled = stats(pixels(renderer.canvas));
  renderer.render({ ...base, visionMode: "thermal" });
  const converted = pixels(renderer.canvas);
  const copy = document.createElement("canvas"); copy.width = renderer.canvas.width; copy.height = renderer.canvas.height;
  const copyContext = createVisionCanvasContext(copy.getContext("2d", { willReadFrequently: true })!, "thermal");
  withVisionSignature(copyContext, { material: "plasma" }, () => copyContext.drawImage(renderer.canvas, 0, 0));
  const noDoubleConversion = equal(converted, pixels(copy));
  const changedPixels = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 220 && (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) > 25) changed++;
    return changed;
  };
  const alphaPreserved = ["thermal", "electro", "predtech", "mud", "charge", "residual"].every(id => equal(images.normal, images[id], true));
  const alphaComparisons = Object.fromEntries(["thermal", "electro", "predtech", "mud", "charge", "residual"].map(id => [id, alphaComparison(images.normal, images[id])]));
  const sourceUnchanged = before === JSON.stringify({ appearance, loadout });
  window.hunterVisionV269.result = { morph, missingAssets: renderer.missingAssets, summaries, timing,
    alphaPreserved, alphaComparisons, naturalRestored, noDoubleConversion, sourceUnchanged, cooled,
    chargePixels: changedPixels(images.thermal, images.charge), residualPixels: changedPixels(images.thermal, images.residual),
    cache: visionCanvasStats(), nativeCanvas: [renderer.canvas.width, renderer.canvas.height] };
  renderer.dispose();
  window.hunterVisionV269.result.disposedCanvas = [renderer.canvas.width, renderer.canvas.height];
  window.hunterVisionV269.ready = true;
}
void review().catch(error => { window.hunterVisionV269.failure = String(error?.stack ?? error); window.hunterVisionV269.ready = true; });
