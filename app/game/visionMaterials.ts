/** Shared spectral response for Canvas sprites and The Isles' Three materials.
 * Values are authored game signatures (0..1), not measured temperatures.
 * Sources and palette choices: docs/RESTORATION_PARITY_VISION_20261208.md.
 */
export const VISION_MODES = [
  { id: "normal", label: "Naturelle" },
  { id: "thermal", label: "Thermique" },
  { id: "electro", label: "Électromagnétique" },
  { id: "predtech", label: "Technologie Yautja" },
] as const;
export type VisionMode = typeof VISION_MODES[number]["id"];
/** Native sight is a rendering state of an unassisted hunter, never a fifth
 * selectable electronic mode or a persisted device preference. */
export type VisionRenderMode = VisionMode | "native-red";
export type VisionMaterial = "terrain" | "vegetation" | "water" | "mineral" | "metal" |
  "human" | "fauna" | "xenomorph" | "yautja" | "synthetic" | "technology" | "plasma" | "fire" | "corpse";
export interface VisionSignature {
  material: VisionMaterial;
  heat?: number;
  electrical?: number;
  predtech?: number;
  life?: number;
  mud?: number;
  alive?: boolean;
  deadFor?: number;
}
export type VisionRgb = readonly [number, number, number];
const unit = (value: number | undefined, fallback: number) => Number.isFinite(value)
  ? Math.max(0, Math.min(1, value!)) : fallback;
const DEFAULTS: Record<VisionMaterial, readonly [number, number, number]> = {
  terrain: [.12, 0, 0], vegetation: [.17, .01, 0], water: [.08, 0, 0], mineral: [.12, 0, 0], metal: [.14, .04, 0],
  human: [.77, .05, 0], fauna: [.71, .05, 0], xenomorph: [.22, .94, 0], yautja: [.73, .24, .93],
  synthetic: [.37, .88, 0], technology: [.34, .82, .18], plasma: [.98, 1, 1], fire: [1, .14, 0], corpse: [.39, .02, 0],
};

export function normalizeVisionMode(value: unknown): VisionMode {
  return VISION_MODES.some(mode => mode.id === value) ? value as VisionMode : "normal";
}
export function cycleVisionMode(mode: VisionMode): VisionMode {
  return VISION_MODES[(VISION_MODES.findIndex(item => item.id === mode) + 1) % VISION_MODES.length].id;
}
export function effectiveVisionMode(mode: VisionMode, maskWorn: boolean): VisionMode {
  return maskWorn ? normalizeVisionMode(mode) : "normal";
}
export function visionSignal(signature: VisionSignature): { heat: number; electrical: number; predtech: number } {
  const base = DEFAULTS[signature.material] ?? DEFAULTS.terrain;
  let heat = unit(signature.heat, base[0]);
  let electrical = unit(signature.electrical, base[1]);
  let predtech = unit(signature.predtech, base[2]);
  // Cooling follows death age, not image brightness or the corpse's pigment.
  if (signature.alive === false) {
    const age = Number.isFinite(signature.deadFor) ? Math.max(0, signature.deadFor!) : 60;
    heat = .14 + (heat - .14) * Math.exp(-age / 24);
    if (signature.material !== "technology" && signature.material !== "plasma") electrical *= Math.exp(-age / 2);
    if (signature.material === "yautja") predtech *= .55; // equipped technology remains detectable
  }
  heat = .13 + (heat - .13) * (1 - unit(signature.mud, 0) * .9);
  return { heat: unit(heat, .12), electrical, predtech };
}

const THERMAL_STOPS: readonly (readonly [number, VisionRgb])[] = [
  [0, [3, 5, 28]], [.12, [12, 21, 94]], [.28, [20, 77, 202]], [.42, [42, 184, 224]],
  [.55, [232, 224, 52]], [.7, [255, 104, 13]], [.85, [235, 21, 29]], [1, [255, 247, 215]],
];
/** Authored interpretation of Jungle Hunter's unmasked 1987 POV. This narrower
 * red/orange range is deliberately separate from the biomask's false-colour
 * thermal palette. It is not a universal Yautja biology claim or film sampling. */
const NATIVE_RED_STOPS: readonly (readonly [number, VisionRgb])[] = [
  [0, [96, 3, 3]], [.2, [151, 9, 4]], [.45, [198, 29, 6]],
  [.7, [232, 69, 10]], [.9, [249, 118, 18]], [1, [255, 164, 30]],
];
function mix(a: VisionRgb, b: VisionRgb, t: number): VisionRgb {
  return a.map((value, i) => Math.round(value + (b[i] - value) * t)) as unknown as VisionRgb;
}
export function thermalPalette(heat: number): VisionRgb {
  const h = unit(heat, .12);
  for (let i = 1; i < THERMAL_STOPS.length; i++) {
    const [upper, b] = THERMAL_STOPS[i];
    const [lower, a] = THERMAL_STOPS[i - 1];
    if (h <= upper) return mix(a, b, (h - lower) / (upper - lower));
  }
  return THERMAL_STOPS[THERMAL_STOPS.length - 1][1];
}
export function nativeRedPaletteV1(heat: number): VisionRgb {
  const h = unit(heat, .12);
  for (let i = 1; i < NATIVE_RED_STOPS.length; i++) {
    const [upper, b] = NATIVE_RED_STOPS[i];
    const [lower, a] = NATIVE_RED_STOPS[i - 1];
    if (h <= upper) return mix(a, b, (h - lower) / (upper - lower));
  }
  return NATIVE_RED_STOPS[NATIVE_RED_STOPS.length - 1][1];
}
export function getVisionResponse(mode: VisionRenderMode, signature: VisionSignature, luminance = .5): VisionRgb {
  const light = unit(luminance, .5), signal = visionSignal(signature);
  if (mode === "native-red") {
    // Skin colour/paint is texture only. Mud, corpse cooling and actual source
    // heat still determine visibility, without electronic/tech classification.
    return nativeRedPaletteV1(signal.heat + (light - .5) * .07);
  }
  if (mode === "thermal") {
    // Restrict texture variation: a bright white tree must still remain cold/blue.
    return thermalPalette(signal.heat + (light - .5) * .16);
  }
  if (mode === "electro") {
    const background: VisionRgb = [Math.round(20 + light * 67), Math.round(3 + light * 9), Math.round(9 + light * 19)];
    return mix(background, [238, 248, 255], signal.electrical * (.66 + light * .34));
  }
  if (mode === "predtech") {
    const background: VisionRgb = [Math.round(3 + light * 9), Math.round(15 + light * 58), Math.round(9 + light * 17)];
    return mix(background, [212, 255, 188], signal.predtech * (.68 + light * .32));
  }
  const value = Math.round(light * 255);
  return [value, value, value];
}

/** Classification fallback for existing art. Runtime species/material always wins. */
export function inferVisionSignature(path: string): VisionSignature {
  const value = path.toLowerCase();
  if (/(?:plasma|muzzle|explosion|fireball)/.test(value)) return { material: "plasma" };
  if (/(?:lava|magma|fissure|flame|burning)/.test(value)) return { material: "fire" };
  if (/(?:xenomorph|(?:^|[\/_-])xeno(?:[\/_-]|$)|(?:^|[\/_-])alien(?:[\/_-]|$)|facehugger|chestburster)/.test(value)) return { material: "xenomorph" };
  if (/(?:drone|synthetic|android|automaton|mech-|security-synth)/.test(value)) return { material: "synthetic" };
  if (/(?:tree|trunk|vine|fern|reed|palm|pine|bush|leaf|foliage|canopy|root|flor[ae]|orchid|lichen|cactus)/.test(value)) return { material: "vegetation" };
  if (/(?:water|lake|river|ice|snow|ford)/.test(value)) return { material: "water" };
  if (/(?:troph|skull|bone|corpse)/.test(value)) return { material: "corpse", alive: false };
  if (/(?:biomask|gauntlet|wristcomp|caster|tech-|relay|console|sensor|decoy|terminal|cannon|smart-disc)/.test(value)) return { material: "technology", predtech: /(?:biomask|gauntlet|caster|wristcomp|smart-disc)/.test(value) ? 1 : .1 };
  if (/(?:armor|armour|weapon|blade|combistick|spear|metal|crate|platform-expedition)/.test(value)) return { material: "metal", predtech: /(?:hunter|yautja|combistick|blade)/.test(value) ? .65 : 0 };
  if (/(?:hunter|yautja|bad-blood|dreads|v62\/heads|v63\/body)/.test(value)) return { material: "yautja" };
  if (/(?:mercenar|soldier|human|marine|poacher|ranger|guard-|operative|corporate|xenobiologist)/.test(value)) return { material: "human" };
  if (/(?:fauna|beast|hound|wolf|hydra|tiger|jaguar|deer|boar|cryo|stalker|predator-animal|prey-atlas)/.test(value)) return { material: "fauna" };
  return { material: "terrain" };
}

export function visionSignatureKey(signature: VisionSignature): string {
  const { heat, electrical, predtech } = visionSignal(signature);
  return [signature.material, heat, electrical, predtech].map(value => typeof value === "number" ? Math.round(value * 32) : value).join(":");
}

/** Transient session preference. Checkpoints never replay a device activation. */
const modes = new WeakMap<object, VisionMode>();
export const getSessionVisionMode = (owner: object): VisionMode => modes.get(owner) ?? "normal";
export function setSessionVisionMode(owner: object, value: unknown): VisionMode {
  const mode = normalizeVisionMode(value); modes.set(owner, mode); return mode;
}
