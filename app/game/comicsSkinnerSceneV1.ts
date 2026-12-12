import artManifest from './data/comicsSkinnerSceneArtV1.json';

export const COMICS_SKINNER_LEVEL_ID_V1 = 'earth-field-t-ny-skinner';

interface SceneArt {
  id: string; src: string; width: number; height: number;
  bounds: { x: number; y: number; width: number; height: number };
}
const art = new Map<string, SceneArt>(artManifest.assets.map(asset => [asset.id, asset]));
const images = new Map<string, HTMLImageElement>();

export interface ComicsSkinnerSceneOptionsV1 {
  levelId: string; worldWidth: number; floorY: number; elapsed: number;
  cameraX: number; cameraY: number; viewWidth: number; viewHeight: number;
  layer: 'back' | 'front'; reducedGore: boolean; reducedMotion: boolean;
  poweredAt: (x: number) => boolean;
}
export interface ComicsSkinnerScenePlacementV1 {
  assetId: string; x: number; y: number; width: number; height: number;
  layer: 'back' | 'front'; opacity: number; humanRemains?: boolean;
}

/** Fixed world placements, independent of image loading and frame rate. The
 * city is the playable host level; these decorations do not replace its solids,
 * electrical graph, objectives, or authoritative corpse entities. */
export function comicsSkinnerScenePlanV1(options: ComicsSkinnerSceneOptionsV1): ComicsSkinnerScenePlacementV1[] {
  if (options.levelId !== COMICS_SKINNER_LEVEL_ID_V1 || !Number.isFinite(options.worldWidth) ||
      options.worldWidth < 1600 || !Number.isFinite(options.floorY)) return [];
  const floor = options.floorY, roomWidth = Math.min(1400, options.worldWidth * .4);
  const roomX = options.worldWidth - roomWidth;
  const scale = roomWidth / 1400;
  const room = (assetId: string, x: number, y: number, width: number, height: number,
    extra: Partial<ComicsSkinnerScenePlacementV1> = {}): ComicsSkinnerScenePlacementV1 => ({
    assetId, x: roomX + x * scale, y: floor + y * scale,
    width: width * scale, height: height * scale, layer: 'back', opacity: 1, ...extra,
  });
  // The ship has its own power supply. A city outage never disables its cloak.
  const time = Number.isFinite(options.elapsed) ? Math.max(0, options.elapsed) : 0;
  const cloakOpacity = options.reducedMotion ? .32 : .28 + Math.sin(time * .42) * .045;
  const placements: ComicsSkinnerScenePlacementV1[] = [
    { assetId: 'ship-cloaked', x: options.worldWidth * .43 - 400, y: Math.max(0, floor - 630),
      width: 800, height: 360, layer: 'back', opacity: cloakOpacity },
    room('lair-background', 0, -670, 1400, 700),
    room('bone-wall', 800, -620, 480, 300, { opacity: .8 }),
    room('hide-canopy', 790, -370, 460, 260),
    room('bone-throne', 925, -242, 170, 242),
    room('trophy-rack', 150, -520, 450, 480),
    room('bone-props', 510, -82, 260, 82, { layer: 'front', opacity: .9 }),
  ];
  return placements.filter(item => item.layer === options.layer &&
    !(options.reducedGore && item.humanRemains) &&
    item.x + item.width >= options.cameraX - 40 && item.x <= options.cameraX + options.viewWidth + 40 &&
    item.y + item.height >= options.cameraY - 40 && item.y <= options.cameraY + options.viewHeight + 40);
}

function readyImage(id: string): { image: HTMLImageElement; asset: SceneArt } | null {
  const asset = art.get(id);
  if (!asset || typeof Image === 'undefined') return null;
  let image = images.get(id);
  if (!image) {
    image = new Image(); image.decoding = 'async';
    images.set(id, image); image.src = asset.src;
  }
  // Failed requests stay cached; rendering never creates a per-frame retry loop.
  return image.complete && image.naturalWidth === asset.width && image.naturalHeight === asset.height
    ? { image, asset } : null;
}

/** The caller already translated the context into world coordinates. */
export function drawComicsSkinnerSceneV1(ctx: CanvasRenderingContext2D, options: ComicsSkinnerSceneOptionsV1): void {
  for (const item of comicsSkinnerScenePlanV1(options)) {
    const loaded = readyImage(item.assetId);
    if (!loaded) continue;
    const b = loaded.asset.bounds;
    const scale = Math.min(item.width / b.width, item.height / b.height);
    const width = b.width * scale, height = b.height * scale;
    ctx.save();
    ctx.globalAlpha *= item.opacity;
    ctx.drawImage(loaded.image, b.x, b.y, b.width, b.height,
      item.x + (item.width - width) / 2, item.y + item.height - height, width, height);
    ctx.restore();
  }
}

/** A single complete sprite, with restrained idle breathing. Attacks, impacts,
 * hit boxes and readable telegraphs stay owned by the native encounter. This
 * is deliberately not labelled as a frame-by-frame animation set. */
export function drawComicsSkinnerBossV1(ctx: CanvasRenderingContext2D,
  boss: { x: number; y: number; width: number; height: number; facing: number;
    alive?: boolean; telegraph?: unknown; hitFlash?: number },
  options: { elapsed: number; alpha?: number; reducedMotion: boolean }): boolean {
  if (boss.alive === false || !Number.isFinite(boss.height) || boss.height <= 0) return false;
  const loaded = readyImage('skinner-full-v3');
  if (!loaded) return false;
  const b = loaded.asset.bounds;
  const time = Number.isFinite(options.elapsed) ? Math.max(0, options.elapsed) : 0;
  const breath = options.reducedMotion ? 1 : 1 + Math.sin(time * 2.2) * .006;
  const height = boss.height * breath, width = height * b.width / b.height;
  const alpha = Number.isFinite(options.alpha) ? Math.max(0, Math.min(1, options.alpha!)) : 1;
  ctx.save();
  ctx.translate(boss.x + boss.width / 2, boss.y + boss.height);
  ctx.scale(boss.facing < 0 ? -1 : 1, 1);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(loaded.image, b.x, b.y, b.width, b.height, -width / 2, -height, width, height);
  ctx.restore();
  return true;
}
