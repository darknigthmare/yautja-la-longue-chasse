import { HUNTER_RIG_BIND_POINTS } from './hunterRig.ts';

export type BiomaskLimbClipRectV1 = readonly [number, number, number, number];
type Clip = readonly BiomaskLimbClipRectV1[];
const POINTS = {
  'upper-arm-front': HUNTER_RIG_BIND_POINTS.armFrontUpper,
  'lower-arm-front': HUNTER_RIG_BIND_POINTS.armFrontLower,
  'hand-front': HUNTER_RIG_BIND_POINTS.handFront,
  'upper-arm-back': HUNTER_RIG_BIND_POINTS.armBackUpper,
  'lower-arm-back': HUNTER_RIG_BIND_POINTS.armBackLower,
  'hand-back': HUNTER_RIG_BIND_POINTS.handBack,
} as const;
interface Component { pixels: number[]; distance: number; left: number; top: number; right: number; bottom: number }
const W = 256, H = 384;
const supported = (partId: string): partId is keyof typeof POINTS => Object.hasOwn(POINTS, partId);

/** Old native limb atlases include disjoint fragments of other anatomy. They
 * overlap the body in the standing pose, then separate during articulation.
 * Retain the component at the authored joint, adjacent small digits/claws and
 * the original antialias fringe. This changes neither pixels nor registration.
 * An unfamiliar or ambiguous source retains its original clipping. */
export function buildBiomaskLimbClipV1(
  rgba: ArrayLike<number>, width: number, height: number, partId: string, baseClip?: Clip,
): Clip | undefined {
  if (!supported(partId) || width !== W || height !== H || rgba.length !== W * H * 4) return baseClip;
  const point = POINTS[partId], visited = new Uint8Array(W * H), components: Component[] = [];
  for (let seed = 0; seed < visited.length; seed++) {
    if (visited[seed] || rgba[seed * 4 + 3] <= 64) continue;
    const component: Component = { pixels: [], distance: Infinity, left: W, top: H, right: 0, bottom: 0 };
    const queue = [seed]; visited[seed] = 1;
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const index = queue[cursor], x = index % W, y = Math.floor(index / W);
      component.pixels.push(index); component.distance = Math.min(component.distance, Math.hypot(x - point.x, y - point.y));
      component.left = Math.min(component.left, x); component.top = Math.min(component.top, y);
      component.right = Math.max(component.right, x + 1); component.bottom = Math.max(component.bottom, y + 1);
      for (const next of [x > 0 ? index - 1 : -1, x < W - 1 ? index + 1 : -1, y > 0 ? index - W : -1, y < H - 1 ? index + W : -1]) {
        if (next < 0 || visited[next] || rgba[next * 4 + 3] <= 64) continue;
        visited[next] = 1; queue.push(next);
      }
    }
    components.push(component);
  }
  if (components.length < 2) return baseClip;
  const candidates = components.filter(component => component.pixels.length >= 100).sort((a, b) => a.distance - b.distance);
  const main = candidates[0];
  if (!main || main.distance > 12 || candidates[1] && candidates[1].distance <= main.distance + 3) return baseClip;
  const total = components.reduce((sum, component) => sum + component.pixels.length, 0);
  if (main.pixels.length < total * .2) return baseClip;
  const hand = partId.startsWith('hand-'), retained = components.filter(component => {
    if (component === main) return true;
    if (!hand || component.pixels.length > Math.max(80, main.pixels.length * .22)) return false;
    // Disconnected fingertips are small and close to the same palm. Long leg
    // islands and remote fragments do not satisfy these measured bounds.
    const gap = Math.hypot(Math.max(0, main.left - component.right, component.left - main.right),
      Math.max(0, main.top - component.bottom, component.top - main.bottom));
    return gap <= 12 && component.top >= point.y - 20 && component.bottom <= point.y + 40;
  });
  if (retained.length === components.length) return baseClip;
  const keep = new Uint8Array(W * H);
  for (const component of retained) for (const index of component.pixels) {
    const x = index % W, y = Math.floor(index / W);
    for (let yy = Math.max(0, y - 2); yy <= Math.min(H - 1, y + 2); yy++)
      for (let xx = Math.max(0, x - 2); xx <= Math.min(W - 1, x + 2); xx++) keep[yy * W + xx] = 1;
  }
  const rectangles: [number, number, number, number][] = [];
  let prior = new Map<string, number>();
  for (let y = 0; y < H; y++) {
    const current = new Map<string, number>();
    for (let x = 0; x < W;) {
      if (!keep[y * W + x]) { x++; continue; }
      const start = x; while (x < W && keep[y * W + x]) x++;
      const key = `${start}:${x - start}`, index = prior.get(key);
      if (index !== undefined) { rectangles[index][3]++; current.set(key, index); }
      else { current.set(key, rectangles.length); rectangles.push([start, y, x - start, 1]); }
    }
    prior = current;
  }
  if (!baseClip) return rectangles;
  // Both masks must apply: concatenating rectangles would form their union.
  return rectangles.flatMap(([x, y, w, h]) => baseClip.flatMap(([bx, by, bw, bh]) => {
    const left = Math.max(x, bx), top = Math.max(y, by), right = Math.min(x + w, bx + bw), bottom = Math.min(y + h, by + bh);
    return right > left && bottom > top ? [[left, top, right - left, bottom - top] as const] : [];
  }));
}

const cache = new WeakMap<HTMLImageElement, Map<string, Clip | undefined>>();
export function biomaskLimbClipV1(image: HTMLImageElement | null, partId: string, baseClip?: Clip): Clip | undefined {
  if (!image || !supported(partId) || image.naturalWidth !== W || image.naturalHeight !== H) return baseClip;
  const path = new URL(image.currentSrc || image.src, document.baseURI).pathname;
  if (!/^\/game\/assets\/v3\/actors\/yautja\/hunter\/body\/(classic|elder|super|feral|huntress|young)\/parts\//.test(path)) return baseClip;
  let entry = cache.get(image); if (!entry) { entry = new Map(); cache.set(image, entry); }
  const key = partId + ':' + JSON.stringify(baseClip ?? null);
  if (entry.has(key)) return entry.get(key);
  let result = baseClip;
  try {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context) { context.drawImage(image, 0, 0); result = buildBiomaskLimbClipV1(context.getImageData(0, 0, W, H).data, W, H, partId, baseClip); }
    canvas.width = canvas.height = 1;
  } catch { /* An unreadable optional source keeps the original atlas. */ }
  entry.set(key, result); return result;
}
