/**
 * One actor and one appearance profile across independent camera renderings.
 * These IDs never replace catalogue, part, asset, fighter or replay IDs.
 * No camera, animation clock, inventory grant or browser storage lives here.
 */
import type { HunterAppearance, Loadout, SaveGame } from "../types";
import type { CustomizationModeV146, CustomizationV146 } from "./hunterCustomizationV146.ts";
import { appearanceForModeV147, type ModeAppearanceSourceV147 } from "./hunterModeAppearanceV147.ts";

export interface HunterAppearanceIdentityV3 {
  readonly version: 1;
  readonly actorInstanceId: string;
  readonly appearanceProfileId: string;
}

const ACTOR_PREFIX = "hunter-actor-v3:";
const PROFILE_PREFIX = "hunter-profile-v3:";
const ID_TOKEN = /^[a-zA-Z0-9._:-]+$/;
let fallbackSequence = 0;

/** Small deterministic digest. Never use it alone as a render-cache key. */
function digest(value: string): string {
  const words = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35];
  const primes = [0x01000193, 0x27d4eb2d, 0x165667b1, 0x85ebca77];
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    for (let lane = 0; lane < words.length; lane += 1) {
      words[lane] = Math.imul(words[lane] ^ code, primes[lane]) >>> 0;
    }
  }
  return words.map(word => word.toString(16).padStart(8, "0")).join("");
}

function identityForToken(token: string): HunterAppearanceIdentityV3 {
  return { version: 1, actorInstanceId: ACTOR_PREFIX + token, appearanceProfileId: PROFILE_PREFIX + token + ":main" };
}

function newToken(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const values = globalThis.crypto.getRandomValues(new Uint32Array(4));
    return [...values].map(word => word.toString(16).padStart(8, "0")).join("");
  }
  // Older embedded hosts can lack Web Crypto. This is presentation identity,
  // never an authentication token; combine entropy, time and a local sequence.
  fallbackSequence += 1;
  return digest(`${Date.now()}:${fallbackSequence}:${Math.random()}:${Math.random()}`);
}

/** New entity only. A supplied seed is useful for deterministic fixtures. */
export function createHunterAppearanceIdentityV3(seed?: string): HunterAppearanceIdentityV3 {
  return identityForToken(seed === undefined ? newToken() : `seed-${digest(seed)}`);
}

function validId(value: unknown, prefix: string): value is string {
  return typeof value === "string" && value.startsWith(prefix) && value.length > prefix.length &&
    value.length <= 192 && ID_TOKEN.test(value);
}

/**
 * Legacy imports with the same campaign owner retain the same actor. This
 * path deliberately uses neither randomness nor the read/updated timestamp.
 * An imported V3 identity is retained, including when a campaign is copied.
 */
export function normalizeHunterAppearanceIdentityV3(source: unknown, ownerCreatedAt: string): HunterAppearanceIdentityV3 {
  if (source && typeof source === "object" && !Array.isArray(source)) {
    const raw = source as Record<string, unknown>;
    if (raw.version === 1 && validId(raw.actorInstanceId, ACTOR_PREFIX) && validId(raw.appearanceProfileId, PROFILE_PREFIX)) {
      return { version: 1, actorInstanceId: raw.actorInstanceId, appearanceProfileId: raw.appearanceProfileId };
    }
  }
  return identityForToken(`legacy-${digest(ownerCreatedAt)}`);
}

/** Explicit classification makes newly added appearance fields a typecheck decision. */
const VISUAL_FIELDS = {
  presetId: true,
  bodyMorphId: true,
  headStyleId: true,
  skinId: true,
  biomaskId: true,
  biomaskFitsV1: true,
  dreadStyleId: true,
  dreadTintId: true,
  armorStyleId: true,
  // V181.dos selects the installed Feral backpack; rear inspection also reads
  // these selectors. V177 selects distinct produced body-study image sources.
  // Their historical "reference" names do not make them nonvisual metadata.
  officialSelectionsV181: true,
  phgBodyReferenceIdV177: true,
  producedArsenalSelections: true,
  weaponSkinsV5: true,
  userVariant: true,
  morphologyProfileIdV185: true,
  bodyBuildIdV180: true,
  dreadAdornmentIdV180: true,
  faceMandiblesIdV180: true,
  faceEyesIdV180: true,
  backpackIdV180: true,
  backArmorIdV180: true,
  cyberneticsV180: true,
  assembliesV188: true,
  armorPlateStyles: true,
  armorTintId: true,
  trophyAdornmentId: true,
  laserColorId: true,
  chromaticsV113: true,
  piecesV146: true,
  lightsV146: true,
  effectsV267: true,
  marksV146: true,
  skinPatternIdV146: true,
  // Main's later body pieces (knee guards, clan-leader tentacle mounts and
  // tusks) are drawn on the hunter, so they belong to the shared identity.
  kneeGuardsV259: true,
  clanLeaderTentacleMountV264: true,
  clanLeaderTentacleMountV265: true,
  faceTusksIdV264: true,
} as const satisfies Record<keyof HunterAppearance, boolean>;

export interface HunterAppearanceVisualOptionsV3 {
  readonly gauntletVariantId?: string | null;
  readonly heavyWearV146?: CustomizationV146["heavyWear"];
}

export interface HunterAppearanceLoadoutV3 {
  readonly armorId?: string;
  readonly weaponIds?: readonly string[];
  readonly gearIds?: readonly string[];
}

/**
 * Complete canonical key for the visual choices, not a hash. Object insertion
 * order is irrelevant; array order and explicit null overrides are retained.
 * Callers append their view/pose/source revision when caching a rendered image.
 */
export function hunterAppearanceVisualKeyV3(
  appearance: Partial<HunterAppearance>,
  loadout?: HunterAppearanceLoadoutV3,
  options: HunterAppearanceVisualOptionsV3 = {},
): string {
  const visual = Object.fromEntries((Object.keys(VISUAL_FIELDS) as (keyof HunterAppearance)[])
    .filter(field => VISUAL_FIELDS[field] && appearance[field] !== undefined)
    .map(field => [field, appearance[field]]));
  const payload = {
    v: 3,
    appearance: visual,
    loadout: loadout ? { armorId: loadout.armorId, weaponIds: loadout.weaponIds, gearIds: loadout.gearIds } : undefined,
    gauntletVariantId: options.gauntletVariantId,
    heavyWearV146: options.heavyWearV146,
  };
  return JSON.stringify(payload, (_key, value: unknown) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0));
    }
    return value;
  });
}

/** Diagnostic content revision only. Use visualKey for cache correctness. */
export function hunterAppearanceVisualSignatureV3(
  appearance: Partial<HunterAppearance>,
  loadout?: HunterAppearanceLoadoutV3,
  options: HunterAppearanceVisualOptionsV3 = {},
): string {
  return `visual-v3:${digest(hunterAppearanceVisualKeyV3(appearance, loadout, options))}`;
}

export type HunterPresentationSaveV3 = Pick<SaveGame, "createdAt" | "appearance" | "loadout"> &
  Partial<Pick<SaveGame, "appearanceIdentityV3" | "customizationV146" | "gauntletV134">>;

export interface HunterPresentationV3 extends HunterAppearanceVisualOptionsV3 {
  readonly identity: HunterAppearanceIdentityV3;
  readonly appearance: HunterAppearance;
  readonly loadout: Loadout;
  readonly appearanceSource: ModeAppearanceSourceV147;
  readonly outfitName: string | null;
  /** Existing zero-based outfit slot; null is the editable campaign profile. */
  readonly outfitSlot: number | null;
  readonly visualKey: string;
  readonly visualSignature: string;
}

type AppearanceNormalizerV3 = (raw: unknown) => HunterAppearance;
const normalizedProfiles = new WeakMap<AppearanceNormalizerV3,
  WeakMap<object, { readonly serialized: string; readonly appearance: HunterAppearance }>>();

/**
 * Render lifecycle effects depend on appearance object identity. Reuse an
 * unchanged outfit's normalization without keying it to a whole save (whose
 * clock/progress can change). Include the raw contents to detect in-place
 * fixture/import edits (including V181 equipment and V177 study selectors),
 * and the normalizer itself to keep its rules isolated. Fingerprint the full
 * snapshot, never only its model/preset IDs or a short diagnostic signature.
 */
function normalizedProfile(raw: unknown, normalize: AppearanceNormalizerV3): HunterAppearance {
  if (!raw || typeof raw !== "object") return normalize(raw);
  let serialized: string;
  try { serialized = JSON.stringify(raw); } catch { return normalize(raw); }
  let profiles = normalizedProfiles.get(normalize);
  if (!profiles) { profiles = new WeakMap(); normalizedProfiles.set(normalize, profiles); }
  const cached = profiles.get(raw);
  if (cached && cached.serialized === serialized) return cached.appearance;
  const appearance = normalize(raw);
  profiles.set(raw, { serialized, appearance });
  return appearance;
}

/**
 * All views of the same worn outfit consume this single resolved profile.
 * Existing explicit mode assignments keep their V147 priority. A campaign
 * outfit reused by another mode keeps the same profile ID, independent of mode.
 */
export function resolveHunterPresentationV3(
  save: HunterPresentationSaveV3,
  mode: CustomizationModeV146,
  normalize: (raw: unknown) => HunterAppearance,
): HunterPresentationV3 {
  const worn = appearanceForModeV147(save, mode, raw => normalizedProfile(raw, normalize));
  // Fresh in-memory campaigns may predate their first write. Apply the same
  // defaults for their content key, while returning their original appearance
  // reference so an unrelated parent render cannot restart a live HuntCanvas.
  const visualAppearance = worn.source === "campaign" ? normalizedProfile(worn.appearance, normalize) : worn.appearance;
  const baseIdentity = normalizeHunterAppearanceIdentityV3(save.appearanceIdentityV3, save.createdAt);
  const outfitSlot = worn.source === "campaign" ? null
    : save.customizationV146?.modeOutfits[worn.source === "campaign-outfit" ? "campaign" : mode] ?? null;
  const identity = outfitSlot === null ? baseIdentity : {
    ...baseIdentity,
    appearanceProfileId: `${baseIdentity.appearanceProfileId}:outfit-${outfitSlot}`,
  };
  const options = {
    gauntletVariantId: save.gauntletV134?.equippedId ?? null,
    heavyWearV146: save.customizationV146?.heavyWear,
  };
  const visualKey = hunterAppearanceVisualKeyV3(visualAppearance, save.loadout, options);
  return {
    identity,
    appearance: worn.appearance,
    loadout: save.loadout,
    appearanceSource: worn.source,
    outfitName: worn.outfitName,
    outfitSlot,
    ...options,
    visualKey,
    visualSignature: `visual-v3:${digest(visualKey)}`,
  };
}

/** Data captured once for departure, then reused by arrival, hunt and resume. */
export type HunterAppearanceDepartureV3 = Pick<HunterPresentationV3,
  "identity" | "appearance" | "loadout" | "gauntletVariantId" | "heavyWearV146" | "visualKey" | "visualSignature">;

/**
 * Freeze the selection in time without freezing or writing the live campaign.
 * The owning run persists this detached JSON-compatible snapshot in its existing
 * configuration. Arrival and hunt must read it rather than resolving a new outfit.
 */
export function captureHunterAppearanceForDepartureV3(
  save: HunterPresentationSaveV3,
  mode: CustomizationModeV146,
  normalize: AppearanceNormalizerV3,
): HunterAppearanceDepartureV3 {
  const presentation = resolveHunterPresentationV3(save, mode, normalize);
  return structuredClone({
    identity: presentation.identity,
    appearance: presentation.appearance,
    loadout: presentation.loadout,
    ...(presentation.gauntletVariantId === undefined ? {} : { gauntletVariantId: presentation.gauntletVariantId }),
    ...(presentation.heavyWearV146 === undefined ? {} : { heavyWearV146: presentation.heavyWearV146 }),
    visualKey: presentation.visualKey,
    visualSignature: presentation.visualSignature,
  });
}
