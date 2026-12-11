/**
 * THE PIT personal slot wears the selected campaign anatomy, replaceable parts
 * and cosmetic equipment. The Jungle Hunter definition remains its combat
 * profile only; it is never substituted for a successfully loaded appearance.
 *
 * Only the personal slot is drawn here; every roster fighter keeps its
 * published combat art. Presentation only: no combat state is written.
 */
import { chromaticCanvasSourceV113, prepareChromaticMaterialV113 } from "./hunterChromaticCanvasV113";
import { biomaskZoneColorsV148, pieceCanvasSourceV148, pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import { maskChromaticsForAppearanceV131, type ChromaticChannelV113 } from "./hunterChromaticsV113";
import { chromaticsForPieceV146, lightColorV146, normalizePieceColorsV146, pieceForArmorSlotV146,
  type HunterLightIdV146, type HunterPieceIdV146 } from "./hunterPiecesV146";
import type { PitFighterRenderOptions } from "./pitFighterRendering";
import { PIT_PERSONAL_FIGHTER_BASE_V147 } from "./systems/pitPersonalFighterV147";
import { PIT_FIGHTERS, type PitFighterState } from "./systems/pitCombat";
import { getPitPersonalFighterArtPlan, pitPersonalAppearance, pitPersonalFighterArtKey,
  PIT_PERSONAL_DEFAULT_LOADOUT, type PitPersonalAppearanceV147, type PitPersonalArtLayer,
  type PitPersonalArtPlan, type PitPersonalVisualLoadout } from "./pitPersonalFighterArt";
import { HUNTER_RIG_CANVAS, multiplyAffine, relativeBoneMatrix, solveHunterRig, transformPoint,
  type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { retargetUserHunterRigFrame, userHunterVariantLayers } from "./userHunterVariants";
import { userHunterColorCanvasSource, userHunterColorDescriptor } from "./userHunterColors";
import { nativeHunterColorCanvasSource, prepareNativeHunterColorMaterial } from "./hunterNativeColorCanvas";
import { hunterNativeAccessoryTransform } from "./hunterNativeAccessories";
import { producedArsenalCasterRegistration, producedArsenalCasterShoulderBone, producedArsenalRigPlacement,
  producedArsenalWristCannonRegistration } from "./producedArsenal";
import { producedArsenalZoneColors } from "./hunterEquipmentColors";
import { casterZoneColorsV188 } from "./hunterCasterColorsV188";
import { resolvePitFighterAnimation } from "./pitFighterAnimation";
import { solveHunterDreadsV63, solveHunterSideDreadsV145 } from "./hunterDreadsV63";
import { hunterDreadAdornmentLayersV264 } from "./hunterDreadAdornmentsV264";
import { pitPersonalDecoratedSource, pitPersonalRigSource } from "./pitPersonalFighterDecorations";
import type { HunterAppearance } from "./types";
import { hunterLaserEmitter, hunterLaserHex } from "./hunterLaserOptics";
import { weaponSkinZoneColorsV5 } from "./hunterWeaponSkinsV5";

export { getPitPersonalFighterArtPlan, pitPersonalFighterArtKey } from "./pitPersonalFighterArt";
export type { PitPersonalAppearanceV147, PitPersonalVisualLoadout } from "./pitPersonalFighterArt";

export interface PitPersonalLayerTintV147 {
  readonly channel: ChromaticChannelV113;
  readonly piece: HunterPieceIdV146;
}

/**
 * Rig layer id (see `getPitFighterArtLayers`) to the customisable piece and
 * its V113 channel. The personal fighter also wears its blade/caster pigments.
 */
export function pitPersonalLayerTintV147(layerId: string): PitPersonalLayerTintV147 | null {
  if (layerId.startsWith("body-")) return { channel: "skin", piece: "skin" };
  if (layerId.startsWith("net-")) return { channel: "outfit", piece: "fishnet" };
  if (layerId.startsWith("dread-") || layerId.startsWith("dside-")) return { channel: "dreads", piece: "dreads" };
  if (layerId === "mask") return { channel: "biomask", piece: "biomask" };
  if (layerId.startsWith("caster-")) return { channel: "armor", piece: "caster" };
  if (layerId === "blade-housing" || layerId === "blades") return { channel: "armor", piece: "wristblades" };
  if (layerId.startsWith("gauntlet-")) return { channel: "armor", piece: "gauntlet" };
  if (layerId.startsWith("gear-")) return { channel: "armor", piece: "gear" };
  if (layerId.startsWith("armor-")) {
    const slot = layerId.slice("armor-".length).replace(/-back$/, "");
    const piece = pieceForArmorSlotV146(slot);
    return piece ? { channel: "armor", piece } : null;
  }
  return null;
}

/** Chromatics used for one layer: piece colour over channel colour, mask rules kept. */
export function pitPersonalLayerChromaticsV147(appearance: PitPersonalAppearanceV147, tint: PitPersonalLayerTintV147) {
  if (tint.channel === "biomask") {
    return chromaticsForPieceV146({ ...appearance, chromaticsV113: maskChromaticsForAppearanceV131(appearance) }, tint.piece);
  }
  return chromaticsForPieceV146(appearance, tint.piece);
}

/** Effects retain their own light controls; an armor pigment never dyes plasma. */
export function pitPersonalLightColor(appearance: PitPersonalAppearanceV147, light: HunterLightIdV146, authored: string): string {
  const piece = light === "plasma" ? "caster" : light === "display" ? "gauntlet" : null;
  return (piece ? normalizePieceColorsV146(appearance.piecesV146)[piece]?.light : null)
    ?? lightColorV146(appearance, light, authored);
}

/** The conclusion already supplies its pose and rigid fall. Its render-only
 * actor must not also replay the terminal KO or a guard held in the last tick.
 * This disposable clone never goes back to combat, replay or saved state. */
export function pitPersonalFinisherActorV147(fighter: PitFighterState): PitFighterState {
  return fighter.health > 0 && fighter.guard === null ? fighter
    : { ...fighter, health: Math.max(1, fighter.health), guard: null };
}

const BIND = solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const FRAME = { x: 0, y: 0, width: 256, height: 384 };
const imageCache = new Map<string, HTMLImageElement>();
let cachedPixels = 0;
const MAX_SOURCE_PIXELS = 24 * 1024 * 1024;
const sourceSupports = new WeakMap<HTMLImageElement, Map<string, readonly RigPoint[]>>();
const bindLayouts = new WeakMap<PitPersonalFighterArtBank, { height: number; bottom: number; center: number }>();

export interface PitPersonalFighterArtBank {
  readonly plan: PitPersonalArtPlan;
  readonly images: ReadonlyMap<string, HTMLImageElement>;
  readonly missingSources: readonly string[];
  /** Convex support of the authored alpha, in source rig coordinates. */
  readonly supports: ReadonlyMap<string, readonly RigPoint[]>;
  readonly ready: boolean;
}

function corners(p: { x: number; y: number; width: number; height: number }): RigPoint[] {
  return [{ x: p.x, y: p.y }, { x: p.x + p.width, y: p.y },
    { x: p.x, y: p.y + p.height }, { x: p.x + p.width, y: p.y + p.height }];
}
function convexHull(points: RigPoint[]): RigPoint[] {
  const sorted = points.sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  const cross = (a: RigPoint, b: RigPoint, c: RigPoint) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const half = (values: RigPoint[]) => {
    const result: RigPoint[] = [];
    for (const point of values) {
      while (result.length > 1 && cross(result[result.length - 2], result[result.length - 1], point) <= 0) result.pop();
      result.push(point);
    }
    return result.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}
function sourceSupport(image: HTMLImageElement, layer: PitPersonalArtLayer): readonly RigPoint[] {
  const placement = layer.placement ?? FRAME;
  if (typeof document === "undefined") return corners(placement);
  const key = JSON.stringify([placement, layer.clip]), cached = sourceSupports.get(image)?.get(key);
  if (cached) return cached;
  const width = image.naturalWidth, height = image.naturalHeight;
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return corners(placement);
  try {
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, width, height).data;
    const points: RigPoint[] = [], point = (x: number, y: number) => ({
      x: placement.x + x / width * placement.width, y: placement.y + y / height * placement.height,
    });
    for (let y = 0; y < height; y++) {
      let left = width, right = -1;
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3] < 16) continue;
        const rig = point(x + .5, y + .5);
        if (layer.clip && !layer.clip.some(([cx, cy, w, h]) => rig.x >= cx && rig.x <= cx + w && rig.y >= cy && rig.y <= cy + h)) continue;
        left = Math.min(left, x); right = x;
      }
      if (right >= left) points.push(point(left, y), point(right + 1, y), point(left, y + 1), point(right + 1, y + 1));
    }
    const hull = points.length ? convexHull(points) : corners(placement);
    let cache = sourceSupports.get(image);
    if (!cache) { cache = new Map(); sourceSupports.set(image, cache); }
    cache.set(key, hull);
    return hull;
  } catch { return corners(placement); }
}
function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached) { imageCache.delete(src); imageCache.set(src, cached); return Promise.resolve(cached); }
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise(resolve => {
    const image = new Image(); let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return; settled = true; clearTimeout(timer); image.onload = null; image.onerror = null;
      if (!ok || !image.naturalWidth || !image.naturalHeight) { resolve(null); return; }
      const pixels = image.naturalWidth * image.naturalHeight;
      while (imageCache.size && (imageCache.size >= 192 || cachedPixels + pixels > MAX_SOURCE_PIXELS)) {
        const key = imageCache.keys().next().value!, old = imageCache.get(key)!;
        imageCache.delete(key); cachedPixels -= old.naturalWidth * old.naturalHeight;
      }
      if (pixels <= MAX_SOURCE_PIXELS && !imageCache.has(src)) { imageCache.set(src, image); cachedPixels += pixels; }
      resolve(image);
    };
    const timer = setTimeout(() => finish(false), 12000);
    image.decoding = "async"; image.onload = () => finish(true); image.onerror = () => finish(false); image.src = src;
  });
}

/** Prepare approved materials without making a failed texture an endless load. */
export async function preparePitPersonalFighterColors(appearance: PitPersonalAppearanceV147,
  plan = getPitPersonalFighterArtPlan(appearance)): Promise<void> {
  const a = pitPersonalAppearance(appearance), jobs: Promise<void>[] = [];
  const prepared = new Set<string>();
  for (const layer of plan.layers) {
    if (layer.dreadAdornment) continue;
    const descriptor = layer.part ? userHunterColorDescriptor(a, layer.part) : null;
    const channel = descriptor?.channel ?? layer.channel;
    const chromatics = descriptor ? descriptor.chromatics : pitPersonalLayerChromaticsV147(a, layer);
    const key = JSON.stringify([channel, chromatics, !!layer.part || !!layer.produced]);
    if (prepared.has(key)) continue; prepared.add(key);
    jobs.push(layer.part || layer.produced ? prepareNativeHunterColorMaterial(chromatics, channel)
      : prepareChromaticMaterialV113(chromatics, channel));
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { await Promise.race([Promise.all(jobs), new Promise<void>(resolve => { timer = setTimeout(resolve, 12000); })]); }
  finally { if (timer !== undefined) clearTimeout(timer); }
}

/** Publish a complete selected look atomically. Failed sources can be retried explicitly. */
export async function loadPitPersonalFighterArtV147(appearance: PitPersonalAppearanceV147 = {},
  loadout = PIT_PERSONAL_DEFAULT_LOADOUT): Promise<PitPersonalFighterArtBank> {
  const plan = getPitPersonalFighterArtPlan(appearance, loadout), images = new Map<string, HTMLImageElement>();
  await Promise.all([preparePitPersonalFighterColors(appearance, plan), ...plan.requiredSources.map(async src => {
    const image = await loadImage(src); if (image) images.set(src, image);
  })]);
  const missingSources = plan.requiredSources.filter(src => !images.has(src));
  const supports = new Map<string, readonly RigPoint[]>();
  for (const layer of plan.layers) {
    const image = images.get(layer.src);
    if (image) supports.set(layer.id, sourceSupport(image, layer));
  }
  return { plan, images, missingSources, supports, ready: missingSources.length === 0 };
}

export function isPitPersonalFighterArtReadyV147(bank: PitPersonalFighterArtBank | null,
  appearance?: PitPersonalAppearanceV147, loadout = PIT_PERSONAL_DEFAULT_LOADOUT): bank is PitPersonalFighterArtBank {
  return Boolean(bank?.ready && (!appearance || bank.plan.key === pitPersonalFighterArtKey(appearance, loadout))
    && bank.plan.requiredSources.every(src => {
      const image = bank.images.get(src); return image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
    }));
}

function layerMatrices(plan: PitPersonalArtPlan, appearance: HunterAppearance, originalFrame: HunterRigFrame, bladeExtension: number) {
  const frame = plan.variantId ? retargetUserHunterRigFrame(appearance, originalFrame) : originalFrame;
  const bone = (id: PitPersonalArtLayer["bone"]) => relativeBoneMatrix(frame, BIND, id);
  const parts = new Map(plan.variantId ? userHunterVariantLayers(appearance, frame, true,
    plan.renderedWeaponEntryIds).map(layer => [layer.part.id, layer.matrix] as const) : []);
  const dreads = plan.variantId ? [] : solveHunterDreadsV63(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId);
  const sideDreads = plan.variantId ? [] : solveHunterSideDreadsV145(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId);
  const adornments = new Map(hunterDreadAdornmentLayersV264(appearance, frame).map(layer => [layer.id, layer.matrix] as const));
  return new Map(plan.layers.map(layer => {
    let matrix = layer.dreadAdornment ? adornments.get(layer.dreadAdornment) ?? bone(layer.bone) : layer.part ? parts.get(layer.part.id)! : layer.dread
      ? (layer.dread.side ? sideDreads : dreads)[layer.dread.index]?.matrix ?? bone(layer.bone) : bone(layer.bone);
    if (layer.fit) matrix = multiplyAffine(matrix, layer.fit);
    if (layer.blade) matrix = multiplyAffine(matrix, { a: 1, b: 0, c: 0, d: 1, e: -46 * (1 - bladeExtension), f: 0 });
    if (layer.produced) {
      if (layer.caster) matrix = multiplyAffine(matrix, producedArsenalCasterRegistration(layer.produced, matrix,
        bone(producedArsenalCasterShoulderBone(layer.produced))));
      if (layer.wristCannon) matrix = multiplyAffine(matrix, producedArsenalWristCannonRegistration(layer.produced, matrix,
        plan.variantId ? "classic" : appearance.bodyMorphId));
      matrix = multiplyAffine(matrix, producedArsenalRigPlacement(layer.produced).registration);
    }
    if (layer.accessory) matrix = hunterNativeAccessoryTransform(layer.accessory, matrix);
    return [layer.id, matrix] as const;
  }));
}

export interface PitPersonalFighterPose {
  readonly frame: HunterRigFrame;
  readonly matrices: ReadonlyMap<string, AffineMatrix>;
  readonly scale: number;
  readonly originX: number;
  readonly originY: number;
  readonly bladeExtension: number;
  readonly motion: string;
}

/** Alpha support belongs to the selected anatomy. Crowns, tails and weapons do
 * not shrink the body or move its feet; air poses keep their actual jump tuck. */
export function resolvePitPersonalFighterPose(bank: PitPersonalFighterArtBank, fighter: PitFighterState,
  simulationFrame: number, appearance: PitPersonalAppearanceV147): PitPersonalFighterPose {
  const a = pitPersonalAppearance(appearance), animation = resolvePitFighterAnimation(fighter, simulationFrame);
  const matrices = layerMatrices(bank.plan, a, animation.frame, animation.bladeExtension);
  const support = (feet: boolean, source: ReadonlyMap<string, AffineMatrix>) => bank.plan.layers
    .filter(layer => feet ? layer.foot : layer.body)
    .flatMap(layer => (bank.supports.get(layer.id) ?? corners(layer.placement ?? FRAME))
      .map(point => transformPoint(source.get(layer.id)!, point)));
  let bind = bindLayouts.get(bank);
  if (!bind) {
    const bindMatrices = layerMatrices(bank.plan, a, BIND, 0);
    const bindBody = support(false, bindMatrices), bindFeet = support(true, bindMatrices);
    const bottom = Math.max(...bindFeet.map(point => point.y)), top = Math.min(...bindBody.map(point => point.y));
    bind = { height: Number.isFinite(bottom - top) && bottom > top ? bottom - top : 326,
      bottom: Number.isFinite(bottom) ? bottom : HUNTER_RIG_CANVAS.groundY,
      center: bindFeet.length ? (Math.min(...bindFeet.map(point => point.x)) + Math.max(...bindFeet.map(point => point.x))) / 2 : 128 };
    bindLayouts.set(bank, bind);
  }
  const scale = PIT_FIGHTERS[fighter.definitionId].bodyHeight / bind.height;
  const planted = support(animation.motion !== "ko" && animation.motion !== "knockdown", matrices);
  return { frame: animation.frame, matrices, scale, originX: 128 + fighter.facing * (bind.center - 128),
    originY: fighter.grounded && planted.length ? Math.max(...planted.map(point => point.y)) : bind.bottom,
    bladeExtension: animation.bladeExtension, motion: animation.motion };
}

export function getPitPersonalFighterBounds(bank: PitPersonalFighterArtBank | null, fighter: PitFighterState,
  simulationFrame: number, groundY: number, appearance: PitPersonalAppearanceV147, loadout = PIT_PERSONAL_DEFAULT_LOADOUT) {
  if (!isPitPersonalFighterArtReadyV147(bank, appearance, loadout)) return null;
  const pose = resolvePitPersonalFighterPose(bank, fighter, simulationFrame, appearance);
  const points = bank.plan.layers.filter(layer => !layer.blade || pose.bladeExtension > 0).flatMap(layer =>
    (bank.supports.get(layer.id) ?? corners(layer.placement ?? FRAME)).map(point => transformPoint(pose.matrices.get(layer.id)!, point)));
  const left = Math.min(...points.map(point => point.x)), right = Math.max(...points.map(point => point.x));
  const top = Math.min(...points.map(point => point.y)), bottom = Math.max(...points.map(point => point.y));
  return { x: fighter.x + (left - pose.originX) * pose.scale, y: groundY - fighter.y + (top - pose.originY) * pose.scale,
    width: (right - left) * pose.scale, height: (bottom - top) * pose.scale };
}

/**
 * Draws the personal slot. Returns false (nothing drawn) when the rig art is
 * not complete, so the caller falls back to the base fighter's published art.
 */
export function drawPitPersonalFighterV147(
  context: CanvasRenderingContext2D,
  bank: PitPersonalFighterArtBank | null,
  fighter: PitFighterState,
  simulationFrame: number,
  groundY: number,
  appearance: PitPersonalAppearanceV147,
  options: PitFighterRenderOptions & { readonly loadout?: PitPersonalVisualLoadout } = {},
): boolean {
  if (fighter.definitionId !== PIT_PERSONAL_FIGHTER_BASE_V147 || fighter.slot !== 0
    || !isPitPersonalFighterArtReadyV147(bank, appearance, options.loadout)) return false;
  const a = pitPersonalAppearance(appearance), pose = resolvePitPersonalFighterPose(bank, fighter, simulationFrame, a);
  context.save();
  try {
    context.translate(fighter.x, groundY - fighter.y); context.scale(pose.scale, pose.scale); context.translate(-pose.originX, -pose.originY);
    context.imageSmoothingEnabled = false;
    if (fighter.cloakPhase !== "inactive") context.globalAlpha *= fighter.cloakPhase === "active" ? .38 : .65;
    if (options.highContrast) { context.shadowColor = options.accent ?? "#eaffed"; context.shadowBlur = 4; }
    for (const layer of bank.plan.layers) {
      if (layer.blade && pose.bladeExtension <= 0) continue;
      const image = bank.images.get(layer.src)!, matrix = pose.matrices.get(layer.id)!;
      let source: CanvasImageSource | null = null, nativeSize = false;
      if (layer.dreadAdornment) { source = image; nativeSize = true; }
      else if (layer.part) { source = userHunterColorCanvasSource(image, a, layer.part); nativeSize = true; }
      else if (layer.produced) {
        source = nativeHunterColorCanvasSource(image, { channel: layer.channel, chromatics: a.chromaticsV113,
          colors: producedArsenalZoneColors(a, layer.produced) }); nativeSize = true;
      } else {
        const chromatics = pitPersonalLayerChromaticsV147(a, layer);
        const zones = layer.channel === "biomask" ? biomaskZoneColorsV148(a, chromatics.maskHex)
          : layer.piece === "caster" ? casterZoneColorsV188(a, layer.bone)
            : weaponSkinZoneColorsV5(a, layer.equipmentId, pieceZoneColorsV148(a, layer.piece));
        const base = chromaticCanvasSourceV113(image, chromatics, layer.channel, layer.placement, layer.filter,
          layer.channel === "dreads" ? null : zones);
        source = layer.channel === "dreads" && zones
          ? pieceCanvasSourceV148(image, zones, layer.placement, layer.filter, { dreadBase: base }) ?? base : base;
        source ??= pitPersonalRigSource(image, layer);
        source = pitPersonalDecoratedSource((source ?? image) as HTMLCanvasElement | HTMLImageElement, image, layer, a, bank.images) ?? source;
      }
      context.save();
      try {
        context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
        context.globalAlpha *= (layer.opacity ?? 1) * (layer.blade && layer.produced ? pose.bladeExtension : 1);
        if (!source && layer.filter) context.filter = layer.filter;
        if (layer.clip) { context.beginPath(); for (const rect of layer.clip) context.rect(...rect); context.clip(); }
        if (source && !nativeSize) context.drawImage(source, 0, 0, 256, 384);
        else { const p = layer.placement ?? FRAME; context.drawImage(source ?? image, p.x, p.y, p.width, p.height); }
      } finally { context.restore(); }
    }
    // Only the native masks have measured optic sockets. Modular references
    // retain their actual illustrated lights until they supply their own rig.
    if (!bank.plan.variantId && a.biomaskId) {
      const ports = hunterLaserEmitter(pose.frame, a.biomaskId, a.bodyMorphId, a.headStyleId, a.biomaskFitsV1);
      if (ports) {
        context.save(); context.fillStyle = hunterLaserHex(a); context.globalAlpha *= .65;
        for (const point of ports) { context.beginPath(); context.arc(point.x, point.y, 1.1, 0, Math.PI * 2); context.fill(); }
        context.restore();
      }
    }
    return true;
  } finally { context.restore(); }
}
