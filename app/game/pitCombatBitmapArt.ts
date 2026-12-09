import { getPitCampaignRival } from './systems/pitCampaignRivals';
import { pitCampaignRivalMotionFrame } from './pitCampaignRivalMotion';
import { resolvePitDlcAssetUrl } from './systems/pitDlcRuntime';
import { PIT_WORKBOOK_NORMAL_AND_LEGACY_REGISTRY_V104 } from './pitWorkbookNormalRegistryV104';
import { PIT_WORKBOOK_AND_LEGACY_REGISTRY_V105 } from './pitWorkbookRegistryV105';
import { PIT_WORKBOOK_AND_LEGACY_REGISTRY_V106 } from './pitWorkbookRegistryV106';
import {PIT_WORKBOOK_AND_LEGACY_REGISTRY_V107} from './pitWorkbookRegistryV107';
import {PIT_WORKBOOK_AND_LEGACY_REGISTRY_V109} from './pitWorkbookRegistryV109';
import {PIT_WORKBOOK_AND_LEGACY_REGISTRY_V112} from './pitWorkbookRegistryV112';
import { getPitUserVariant, normalizePitUserVariant } from './systems/pitUserRoster';
import originalArtV56 from './data/pitOriginalFighterArtV56.json';
import { isPitOriginalFighterIdV56 } from './systems/pitOriginalFightersV56';
import { getPitCombatFighterDefinition, type PitFighterId, type PitFighterState } from "./systems/pitCombat";
import { PIT_SPRITE_SHEET_REGISTRY } from "./pitSpriteSheetRegistry";
import {
  drawPitSpriteSheetAnimation, drawPitSpriteSheetHold, drawPitSpriteSheetPresentation, resolvePitSpriteSheetPresentation, loadPitSpriteSheetAnimations, resolvePitSpriteSheetAnimation, resolvePitSpriteSheetHold, getPitSpriteSheetAnimationVisualBounds,
  type PitSpriteSheetAnimationBank, type PitSpriteSheetAnimationDefinition, type PitSpriteSheetAnimationOptions,
} from "./pitSpriteSheetAnimation";

import { getPitFighterPresentationCue, getPitFighterPresentationTreatment } from "./pitFighterPresentation";
import { getSpriteContact } from "./spriteContact";

/** Exact-ID PIT fighters, including the separate V34 duel extension. Fixed poses only. */
export const PIT_COMBAT_BITMAP_FIGHTER_IDS = [
  "jungle-hunter", "city-hunter", "scar", "celtic", "wolf", "feral-hunter",
  "berserker", "falconer", "kok-warlord",
  "scarface", "stone-heart", "valkyrie", "witch", "enforcer", "tracker", "greyback",
] as const satisfies readonly PitFighterId[];

export const PIT_V31_BITMAP_FIGHTER_IDS: readonly PitFighterId[] = [
  "city-hunter", "scarface", "stone-heart", "valkyrie", "witch", "enforcer",
];

export interface PitCombatBitmapArtDefinition {
  readonly fighterId: PitFighterId;
  readonly src: string;
  readonly variantId?: string;
  readonly width: number;
  readonly height: number;
  /** Constant midpoint of the illustrated feet, followed by the lowest support. */
  readonly pivot: readonly [number, number];
  /** Head/crown reference; weapon tips do not determine the body's scale. */
  readonly bodyTopY: number;
  readonly nativeFacing: "left" | "right" | "neutral";
  readonly kind: "static-bitmap";
}

// Measured on all delivered alpha PNGs; V31 identities and orientations visually reviewed.
// Feral and the Warlord face the viewer: do not invent a side or mirror them.
// Other plates have a rightward three-quarter presentation; mirroring is a
// provisional display convention, never a separately authored/canon side view.
const MEASUREMENTS: readonly [PitFighterId, number, number, number, number, number, "right" | "neutral"][] = [
  ["tracker", 751, 997, 381, 944, 53, "right"],
  ["greyback", 946, 1551, 422, 1468, 83, "right"],
  ["jungle-hunter", 775, 1514, 390, 1433, 81, "right"],
  ["city-hunter", 987, 1568, 560, 1484, 84, "right"],
  ["scar", 1139, 1356, 510, 1283, 142, "right"],
  ["celtic", 951, 1160, 382, 1098, 153, "right"],
  ["wolf", 804, 983, 396, 930, 68, "right"],
  ["feral-hunter", 1086, 1479, 587, 1400, 79, "neutral"],
  ["berserker", 1055, 1401, 531, 1326, 75, "right"],
  ["falconer", 974, 1009, 577, 955, 54, "right"],
  ["kok-warlord", 1102, 1219, 520, 1154, 65, "neutral"],
  ["scarface", 1083, 1568, 490, 1484, 84, "right"],
  ["stone-heart", 1038, 1568, 478, 1484, 84, "right"],
  ["valkyrie", 1047, 1568, 567, 1484, 84, "right"],
  ["witch", 1014, 1568, 399, 1484, 84, "right"],
  ["enforcer", 1095, 1568, 513, 1484, 84, "right"],
];
const DEFINITIONS: readonly PitCombatBitmapArtDefinition[] = MEASUREMENTS.map(([fighterId, width, height, px, py, bodyTopY, nativeFacing]) => Object.freeze({
  fighterId, src: "/game/sprites/" + (PIT_V31_BITMAP_FIGHTER_IDS.includes(fighterId) ? "v31" : "v5") + "/film-plates/" + fighterId + ".png",
  width, height, pivot: Object.freeze([px, py] as const), bodyTopY, nativeFacing,
  kind: "static-bitmap",
}));

export function getPitCombatBitmapArtDefinition(id: PitFighterId, variantId?: string | null): PitCombatBitmapArtDefinition | null {
  const rival = getPitCampaignRival(id);
  if (rival) return variantId ? null : { fighterId: rival.id, src: rival.art.src, width: rival.art.width,
    height: rival.art.height, pivot: rival.art.pivot, bodyTopY: rival.art.bodyTopY, nativeFacing: rival.art.nativeFacing, kind: 'static-bitmap' };
  if (isPitOriginalFighterIdV56(id)) {
    const art = originalArtV56.fighters.find(entry => entry.fighterId === id);
    // Exactly one reviewed drawing; a foreign costume must never select a different identity.
    if (!art || variantId) return null;
    return { fighterId: id, src: art.src, width: art.width, height: art.height,
      pivot: [art.pivot[0], art.pivot[1]], bodyTopY: art.bodyTopY, nativeFacing: 'right', kind: 'static-bitmap' };
  }
  const selected = normalizePitUserVariant(id, variantId);
  const variant = getPitUserVariant(id, selected);
  if (variant) return { ...variant, fighterId: id, variantId: variant.id, kind: 'static-bitmap' };
  const art = DEFINITIONS.find(definition => definition.fighterId === id);
  if (!art) return null;
  const src = resolvePitDlcAssetUrl(id, art.src);
  return src === art.src ? art : { ...art, src };
}
/** Full source rectangle after the same pivot, body scale and facing as draw.
 * Transparent padding is intentionally retained: framing must never cut a plate.
 * Available before image loading, so a late bitmap cannot change the camera.
 */
export function getPitCombatBitmapVisualBounds(
  fighter: PitFighterState,
  groundY: number,
  registry: readonly PitSpriteSheetAnimationDefinition[] = PIT_SPRITE_SHEET_REGISTRY,
): { x: number; y: number; width: number; height: number } | null {
  if (![fighter.x, fighter.y, groundY].every(Number.isFinite) ||
    (fighter.facing !== 1 && fighter.facing !== -1)) return null;
  if (registry === PIT_SPRITE_SHEET_REGISTRY) {
    if (fighter.normalMovesRecipe === 'workbook-v112') registry = PIT_WORKBOOK_AND_LEGACY_REGISTRY_V112;
    else if (fighter.normalMovesRecipe === 'workbook-v109') registry = PIT_WORKBOOK_AND_LEGACY_REGISTRY_V109;
    else if (fighter.normalMovesRecipe === 'workbook-v107') registry = PIT_WORKBOOK_AND_LEGACY_REGISTRY_V107;
    else if (fighter.normalMovesRecipe === 'workbook-v106') registry = PIT_WORKBOOK_AND_LEGACY_REGISTRY_V106;
    else if (fighter.normalMovesRecipe === 'workbook-v105') registry = PIT_WORKBOOK_AND_LEGACY_REGISTRY_V105;
    else if (fighter.normalMovesRecipe === 'workbook-v104') registry = PIT_WORKBOOK_NORMAL_AND_LEGACY_REGISTRY_V104;
  }
  const art = getPitCombatBitmapArtDefinition(fighter.definitionId, fighter.variantId);
  // Atlas-only duelists still need their full authored silhouette in the camera envelope.
  if (!art) return getPitSpriteSheetAnimationVisualBounds(fighter, groundY, registry);
  const scale = getPitCombatFighterDefinition(fighter).bodyHeight / (art.pivot[1] - art.bodyTopY);
  const direction = art.nativeFacing === "neutral" ? 1 : art.nativeFacing === "right" ? fighter.facing : -fighter.facing;
  const bounds = {
    x: fighter.x - (direction === 1 ? art.pivot[0] : art.width - art.pivot[0]) * scale,
    y: groundY - fighter.y - art.pivot[1] * scale,
    width: art.width * scale,
    height: art.height * scale,
  };
  const animated = getPitSpriteSheetAnimationVisualBounds(fighter, groundY, registry);
  if (!animated) return bounds;
  const x = Math.min(bounds.x, animated.x), y = Math.min(bounds.y, animated.y);
  return { x, y, width: Math.max(bounds.x + bounds.width, animated.x + animated.width) - x,
    height: Math.max(bounds.y + bounds.height, animated.y + animated.height) - y };
}

export interface PitCombatBitmapArtBank {
  /** Legacy identity summaries; appearance-specific data owns mirror matches. */
  readonly variants?: ReadonlyMap<PitFighterId, string | null>;
  readonly selectionKeys?: ReadonlySet<string>;
  readonly appearanceImages?: ReadonlyMap<string, HTMLImageElement>;
  readonly spriteSheets?: PitSpriteSheetAnimationBank;
  readonly campaignMotion?: ReadonlyMap<PitFighterId, HTMLImageElement>;
  readonly images: ReadonlyMap<PitFighterId, HTMLImageElement>;
  readonly requestedIds: ReadonlySet<PitFighterId>;
  readonly readyIds: ReadonlySet<PitFighterId>;
  readonly failedIds: ReadonlySet<PitFighterId>;
  readonly cancelled: boolean;
}
export type PitCombatBitmapArtStatus = "static-bitmap" | "loading" | "missing";

export type PitFighterPresentationVisualStatus = "dedicated-animation" | "reused-idle-animation" | "staged-bitmap" | "staged-held-pose" | "none";

/** Truthful UI/QA evidence; stage movement does not create authored clip coverage. */
export function getPitFighterPresentationVisualStatus(
  bank: PitCombatBitmapArtBank | null,
  fighter: PitFighterState,
  options: PitSpriteSheetAnimationOptions = {},
): PitFighterPresentationVisualStatus {
  if (!getPitFighterPresentationCue(fighter.slot, options.presentation, options.reducedMotion) || bank?.cancelled) return "none";
  const frame = resolvePitSpriteSheetPresentation(bank?.spriteSheets, fighter, options);
  if (frame) return frame.status;
  return getPitCombatBitmapArtStatus(bank, fighter.definitionId, fighter.variantId) === "static-bitmap" ? "staged-bitmap" : "none";
}

/** Current state coverage is separate from the presence of a static selection plate. */
export function getPitCombatBitmapFighterArtStatus(
  bank: PitCombatBitmapArtBank | null,
  fighter: PitFighterState,
  options: PitSpriteSheetAnimationOptions = {},
): PitCombatBitmapArtStatus | "sprite-sheet-animation" | "sprite-sheet-hold" {
  if (getPitFighterPresentationCue(fighter.slot, options.presentation, options.reducedMotion)) {
    const presentation = !bank?.cancelled && resolvePitSpriteSheetPresentation(bank?.spriteSheets, fighter, options);
    if (presentation) return presentation.status === "staged-held-pose" ? "sprite-sheet-hold" : "sprite-sheet-animation";
    return getPitCombatBitmapArtStatus(bank, fighter.definitionId, fighter.variantId);
  }
  if (bank && !bank.cancelled && bank.campaignMotion?.has(fighter.definitionId) && !fighter.variantId) return "sprite-sheet-animation";
  if (!bank?.cancelled && resolvePitSpriteSheetAnimation(bank?.spriteSheets, fighter, options)) return "sprite-sheet-animation";
  if (!bank?.cancelled && resolvePitSpriteSheetHold(bank?.spriteSheets, fighter, options)) return "sprite-sheet-hold";
  return getPitCombatBitmapArtStatus(bank, fighter.definitionId, fighter.variantId);
}

const bitmapSelectionKey = (id: PitFighterId, variantId?: string | null): string =>
  JSON.stringify([id, normalizePitUserVariant(id, variantId) ?? null]);

function selectedBitmap(bank: PitCombatBitmapArtBank, id: PitFighterId, variantId?: string | null): HTMLImageElement | undefined {
  return bank.appearanceImages
    ? bank.appearanceImages.get(bitmapSelectionKey(id, variantId))
    : bank.images.get(id);
}

/** A completed bank for the same identity but another costume is still stale. */
export function isPitCombatBitmapSelectionRequested(bank: PitCombatBitmapArtBank | null, id: PitFighterId, variantId?: string | null): boolean {
  if (!bank || bank.cancelled || !bank.requestedIds.has(id)) return false;
  return bank.selectionKeys
    ? bank.selectionKeys.has(bitmapSelectionKey(id, variantId))
    : (bank.variants?.get(id) ?? null) === (normalizePitUserVariant(id, variantId) ?? null);
}
export function getPitCombatBitmapArtStatus(bank: PitCombatBitmapArtBank | null, id: PitFighterId, variantId?: string | null): PitCombatBitmapArtStatus {
  const definition = getPitCombatBitmapArtDefinition(id, variantId);
  if (!definition) {
    const atlasOnly = PIT_SPRITE_SHEET_REGISTRY.some(entry => entry.fighterId === id && entry.atlas.status === "validated");
    return atlasOnly && (!bank || !bank.requestedIds.has(id)) ? "loading" : "missing";
  }
  if (bank?.cancelled && bank.requestedIds.has(id)) return "missing";
  if (!isPitCombatBitmapSelectionRequested(bank, id, variantId)) return "loading";
  if (!bank) return "loading";
  const image = selectedBitmap(bank, id, variantId);
  return !bank.cancelled && bank.readyIds.has(id) && image?.complete &&
    image.naturalWidth === definition.width && image.naturalHeight === definition.height
    ? "static-bitmap" : "missing";
}

function hasExpectedAlpha(image: HTMLImageElement, definition: PitCombatBitmapArtDefinition): boolean {
  if (!image.complete || image.naturalWidth !== definition.width || image.naturalHeight !== definition.height) return false;
  // Inspect once at load time. No color key, crop, deformation or source edit.
  const canvas = document.createElement("canvas");
  canvas.width = definition.width; canvas.height = definition.height;
  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return false;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    if (pixels.length !== canvas.width * canvas.height * 4) return false;
    let visible = false, transparent = false;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const alpha = pixels[(y * canvas.width + x) * 4 + 3];
      if (alpha > 16) visible = true;
      if (alpha === 0) transparent = true;
      if (!definition.variantId && (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) && alpha > 8) return false;
    }
    return visible && transparent;
  } finally {
    canvas.width = 0; canvas.height = 0;
  }
}

function loadCheckedImage(url: string, accept: (image: HTMLImageElement) => boolean, timeoutMs: number, signal?: AbortSignal) {
  return new Promise<HTMLImageElement | null>(resolve => {
    let candidate: HTMLImageElement;
    try { candidate = new Image(); } catch { resolve(null); return; }
    let settled = false;
    const finish = (success: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      candidate.onload = null; candidate.onerror = null;
      if (!success) { try { candidate.src = ""; } catch { /* Best-effort request cancellation. */ } }
      resolve(success && !signal?.aborted ? candidate : null);
    };
    const abort = () => finish(false);
    const timer = setTimeout(() => finish(false), timeoutMs);
    candidate.onload = () => {
      if (settled) return;
      try { finish(!signal?.aborted && accept(candidate)); }
      catch { finish(false); }
    };
    candidate.onerror = () => finish(false);
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) { finish(false); return; }
    try { candidate.src = url; } catch { finish(false); }
  });
}

/** Load only the selected IDs; an abandoned selection cannot publish late images. */
export async function loadPitCombatBitmapArt(
  ids: readonly PitFighterId[],
  options: { signal?: AbortSignal; timeoutMs?: number; spriteSheetRegistry?: readonly PitSpriteSheetAnimationDefinition[]; normalMoves?: 'workbook-v104' | 'workbook-v105' | 'workbook-v106' | 'workbook-v107' | 'workbook-v109' | 'workbook-v112'; variants?: readonly (string | null)[] } = {},
): Promise<PitCombatBitmapArtBank> {
  const requestedIds = new Set(ids);
  const selectedVariants = ids.map((id, index) => normalizePitUserVariant(id, options.variants?.[index]) ?? null);
  const selections = new Map(ids.map((id, index) => [bitmapSelectionKey(id, selectedVariants[index]),
    { id, variantId: selectedVariants[index] }] as const));
  const selectionKeys = new Set(selections.keys());
  const variants = new Map<PitFighterId, string | null>();
  for (const { id, variantId } of selections.values()) if (!variants.has(id)) variants.set(id, variantId);
  const appearanceImages = new Map<string, HTMLImageElement>();
  const readyIds = new Set<PitFighterId>();
  const failedIds = new Set<PitFighterId>();
  const images = new Map<PitFighterId, HTMLImageElement>();
  const campaignMotion = new Map<PitFighterId, HTMLImageElement>();
  let spriteSheets: PitSpriteSheetAnimationBank | undefined = undefined;
  const { signal } = options;
  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? Math.max(1, Math.min(30_000, Math.floor(options.timeoutMs!))) : 12_000;
  const bank = (): PitCombatBitmapArtBank => ({ images, variants, selectionKeys, appearanceImages,
    requestedIds, readyIds, failedIds, spriteSheets, campaignMotion, cancelled: Boolean(signal?.aborted) });
  if (signal?.aborted || typeof Image === "undefined" || typeof document === "undefined") {
    requestedIds.forEach(id => failedIds.add(id));
    return bank();
  }
  const animationLoad = loadPitSpriteSheetAnimations(ids, options.spriteSheetRegistry ?? (options.normalMoves === 'workbook-v112' ? PIT_WORKBOOK_AND_LEGACY_REGISTRY_V112 : options.normalMoves === 'workbook-v109' ? PIT_WORKBOOK_AND_LEGACY_REGISTRY_V109 : options.normalMoves === 'workbook-v107' ? PIT_WORKBOOK_AND_LEGACY_REGISTRY_V107 : options.normalMoves === 'workbook-v106' ? PIT_WORKBOOK_AND_LEGACY_REGISTRY_V106 : options.normalMoves === 'workbook-v105'
    ? PIT_WORKBOOK_AND_LEGACY_REGISTRY_V105 : options.normalMoves === 'workbook-v104' ? PIT_WORKBOOK_NORMAL_AND_LEGACY_REGISTRY_V104 : PIT_SPRITE_SHEET_REGISTRY),
    { signal, timeoutMs, variants: selectedVariants });
  await Promise.all([...selections.entries()].map(async ([selection, { id, variantId }]) => {
    const definition = getPitCombatBitmapArtDefinition(id, variantId);
    if (!definition) { failedIds.add(id); return; }
    const rival = getPitCampaignRival(id);
    const [image, motion] = await Promise.all([
      loadCheckedImage(definition.src, candidate => hasExpectedAlpha(candidate, definition), timeoutMs, signal),
      rival && !variantId ? loadCheckedImage(rival.art.motion, candidate => candidate.complete &&
        candidate.naturalWidth === definition.width * 6 && candidate.naturalHeight === definition.height * 4, timeoutMs, signal) : null,
    ]);
    if (rival && !motion) { failedIds.add(id); return; }
    if (motion && !signal?.aborted) campaignMotion.set(id, motion);
    if (image && !signal?.aborted) {
      appearanceImages.set(selection, image);
      // Keep the first selected appearance deterministic even if decoding races.
      if (variantId === variants.get(id)) images.set(id, image);
      readyIds.add(id);
    }
    else failedIds.add(id);
  }));
  spriteSheets = await animationLoad;
  if (signal?.aborted) {
    images.clear(); appearanceImages.clear(); campaignMotion.clear(); readyIds.clear();
    requestedIds.forEach(id => failedIds.add(id));
  }
  return bank();
}

/** Same selected drawing and scale as the renderer; no collision or fighter writes. */
export function getPitCombatGroundFootprint(bank: PitCombatBitmapArtBank | null, fighter: PitFighterState,
  options: PitSpriteSheetAnimationOptions = {}): { x: number; halfWidth: number } {
  const definition = getPitCombatFighterDefinition(fighter);
  const fallback = { x: fighter.x, halfWidth: definition.bodyWidth * .72 };
  if (!bank || bank.cancelled) return fallback;
  const presentation = resolvePitSpriteSheetPresentation(bank.spriteSheets, fighter, options);
  const animation = presentation ? null : resolvePitSpriteSheetAnimation(bank.spriteSheets, fighter, options);
  const hold = presentation || animation ? null : resolvePitSpriteSheetHold(bank.spriteSheets, fighter, options);
  const selected = presentation ?? animation ?? hold;
  const frame = presentation?.frame ?? animation?.resolved.frame ?? hold?.frame;
  let contact, pivotX: number, scale: number, direction = 1;
  if (selected && frame) {
    contact = getSpriteContact(selected.source, frame.frame.rect, frame.frame.pivot[1]);
    pivotX = frame.frame.pivot[0];
    scale = definition.bodyHeight / (selected.definition.pageBodyHeightPx?.[frame.page.id] ?? selected.definition.bodyHeightPx);
    if (presentation) scale *= getPitFighterPresentationTreatment(presentation.cue, presentation.status === "dedicated-animation").scale;
  } else {
    if (getPitCombatBitmapArtStatus(bank, fighter.definitionId, fighter.variantId) !== "static-bitmap") return fallback;
    const art = getPitCombatBitmapArtDefinition(fighter.definitionId, fighter.variantId)!;
    const source = selectedBitmap(bank, fighter.definitionId, fighter.variantId)!;
    contact = getSpriteContact(source, [0, 0, art.width, art.height], art.pivot[1]);
    pivotX = art.pivot[0]; scale = definition.bodyHeight / (art.pivot[1] - art.bodyTopY);
    const cue = getPitFighterPresentationCue(fighter.slot, options.presentation, options.reducedMotion);
    if (cue) scale *= getPitFighterPresentationTreatment(cue).scale;
    direction = art.nativeFacing === "neutral" ? 1 : art.nativeFacing === "right" ? fighter.facing : -fighter.facing;
  }
  return contact ? { x: fighter.x + ((contact.left + contact.right) / 2 - pivotX) * scale * direction,
    halfWidth: Math.max(10, (contact.right - contact.left + 1) * scale / 2) } : fallback;
}

/** Reviewed animation for the actual state, otherwise the explicitly static plate. */
export function drawPitCombatBitmapFighter(
  context: CanvasRenderingContext2D,
  bank: PitCombatBitmapArtBank | null,
  fighter: PitFighterState,
  groundY: number,
  options: PitSpriteSheetAnimationOptions & { highContrast?: boolean; accent?: string } = {},
): boolean {
  const cue = getPitFighterPresentationCue(fighter.slot, options.presentation, options.reducedMotion);
  if (cue) {
    if (bank && !bank.cancelled && drawPitSpriteSheetPresentation(context, bank.spriteSheets, fighter, groundY, options)) return true;
  } else {
    if (bank && !bank.cancelled && drawPitSpriteSheetAnimation(context, bank.spriteSheets, fighter, groundY, options)) return true;
    if (bank && !bank.cancelled && drawPitSpriteSheetHold(context, bank.spriteSheets, fighter, groundY, options)) return true;
  }
  if (!bank || getPitCombatBitmapArtStatus(bank, fighter.definitionId, fighter.variantId) !== "static-bitmap" ||
    !Number.isFinite(fighter.x) || !Number.isFinite(fighter.y) || !Number.isFinite(groundY) ||
    (fighter.facing !== -1 && fighter.facing !== 1)) return false;
  const art = getPitCombatBitmapArtDefinition(fighter.definitionId, fighter.variantId)!;
  const definition = getPitCombatFighterDefinition(fighter);
  const treatment = cue ? getPitFighterPresentationTreatment(cue) : null;
  const scale = definition.bodyHeight / (art.pivot[1] - art.bodyTopY) * (treatment?.scale ?? 1);
  const direction = art.nativeFacing === "neutral" ? 1 : art.nativeFacing === "right" ? fighter.facing : -fighter.facing;
  context.save();
  try {
    context.translate(fighter.x, groundY - (cue ? 0 : fighter.y));
    context.scale(scale * direction, scale);
    context.imageSmoothingEnabled = false;
    context.filter = treatment?.filter ?? "none";
    if (treatment) {
      context.globalAlpha *= treatment.alpha;
      context.shadowColor = treatment.glow ?? "transparent";
      context.shadowBlur = treatment.glowBlur / scale;
    }
    if (!cue && fighter.cloakPhase !== "inactive") context.globalAlpha *= fighter.cloakPhase === "active" ? .38 : .65;
    if (options.highContrast) {
      context.shadowColor = options.accent ?? "#eaffed";
      context.shadowBlur = 4 / scale;
    }
    const motion = !cue && !fighter.variantId && bank.campaignMotion?.get(fighter.definitionId);
    if (motion) {
      const frame = pitCampaignRivalMotionFrame(fighter, options.simulationFrame ?? options.combat?.frame ?? 0);
      context.drawImage(motion, (frame % 6) * art.width, Math.floor(frame / 6) * art.height, art.width, art.height,
        -art.pivot[0], -art.pivot[1], art.width, art.height);
      return true;
    }
    const source = selectedBitmap(bank, fighter.definitionId, fighter.variantId)!;
    const contact = getSpriteContact(source, [0, 0, art.width, art.height], art.pivot[1]);
    context.drawImage(source, -art.pivot[0], -art.pivot[1] + (contact?.offsetY ?? 0), art.width, art.height);
    return true;
  } finally { context.restore(); }
}
