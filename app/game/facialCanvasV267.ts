import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import { deformYautjaFacePointV267, type YautjaFaceSampleV267 } from "./facialPerformanceV267.ts";

const RIG_W = 256, RIG_H = 384, GRID = 20;
interface Scratch { original: HTMLCanvasElement; output: HTMLCanvasElement; base: CanvasRenderingContext2D; context: CanvasRenderingContext2D }
const scratchBySource = new WeakMap<object, Map<number,Scratch>>();
function scratch(source: CanvasImageSource, scale: number): Scratch | null {
  const key = source as object;let cache = scratchBySource.get(key);const cached = cache?.get(scale);
  if (cached) return cached;
  if (typeof document === "undefined") return null;
  const original = document.createElement("canvas"), output = document.createElement("canvas");
  original.width = output.width = RIG_W * scale; original.height = output.height = RIG_H * scale;
  const base = original.getContext("2d", { willReadFrequently: true }), context = output.getContext("2d", { willReadFrequently: true });
  if (!base || !context) return null;
  base.setTransform(scale,0,0,scale,0,0);context.setTransform(scale,0,0,scale,0,0);
  const value = { original, output, base, context };if(!cache){cache=new Map();scratchBySource.set(key,cache);}cache.set(scale,value); return value;
}
interface P { x: number; y: number }
/** Edge-normal expansion keeps neighbouring affine triangles joined at any display scale. */
function expandedTriangle(points: readonly P[], padding: number): P[] {
  const area = (points[1].x - points[0].x) * (points[2].y - points[0].y) - (points[1].y - points[0].y) * (points[2].x - points[0].x);
  const sign = area < 0 ? -1 : 1;
  const edges = points.map((p, i) => { const q = points[(i + 1) % 3], dx = q.x - p.x, dy = q.y - p.y, n = Math.hypot(dx, dy) || 1; return { p: { x: p.x + sign * dy / n * padding, y: p.y - sign * dx / n * padding }, d: { x: dx, y: dy } }; });
  return edges.map((e, i) => { const before = edges[(i + 2) % 3], cross = e.d.x * before.d.y - e.d.y * before.d.x;
    if (Math.abs(cross) < 1e-8) return e.p;
    const t = ((before.p.x - e.p.x) * before.d.y - (before.p.y - e.p.y) * before.d.x) / cross;
    return { x: e.p.x + t * e.d.x, y: e.p.y + t * e.d.y }; });
}
function triangle(ctx: CanvasRenderingContext2D, image: CanvasImageSource, src: readonly P[], dst: readonly P[]) {
  const [a,b,c] = src, [p,q,r] = dst;
  const den = a.x * (b.y-c.y) + b.x * (c.y-a.y) + c.x * (a.y-b.y);
  if (Math.abs(den) < 1e-6) return;
  const aa = (p.x*(b.y-c.y)+q.x*(c.y-a.y)+r.x*(a.y-b.y))/den;
  const bb = (p.y*(b.y-c.y)+q.y*(c.y-a.y)+r.y*(a.y-b.y))/den;
  const cc = (p.x*(c.x-b.x)+q.x*(a.x-c.x)+r.x*(b.x-a.x))/den;
  const dd = (p.y*(c.x-b.x)+q.y*(a.x-c.x)+r.y*(b.x-a.x))/den;
  const ee = (p.x*(b.x*c.y-c.x*b.y)+q.x*(c.x*a.y-a.x*c.y)+r.x*(a.x*b.y-b.x*a.y))/den;
  const ff = (p.y*(b.x*c.y-c.x*b.y)+q.y*(c.x*a.y-a.x*c.y)+r.y*(a.x*b.y-b.x*a.y))/den;
  const clip = expandedTriangle(dst, .9);
  ctx.save();ctx.beginPath();ctx.moveTo(clip[0].x,clip[0].y);ctx.lineTo(clip[1].x,clip[1].y);ctx.lineTo(clip[2].x,clip[2].y);ctx.closePath();ctx.clip();
  ctx.transform(aa,bb,cc,dd,ee,ff);ctx.drawImage(image,0,0,RIG_W,RIG_H);ctx.restore();
}
/**
 * Two reused canvases per source/resolution. Default 1 preserves the in-game actor budget.
 * Close-up review may request 2 or 3; draw the returned bitmap into a logical 256×384 rig.
 * Pigments/marks already baked into a rig-sized source move with the skin.
 */
export function composeYautjaFacialRasterV267(source: CanvasImageSource, placement: HunterLayerPlacement, sample: YautjaFaceSampleV267, sourceIsRigSized = false, rasterScale: 1 | 2 | 3 = 1): HTMLCanvasElement | null {
  const shaped = sample.anatomy?.mandibles === "asymmetric" || sample.anatomy?.mandibles === "broken-tusk"
    || !!sample.anatomy?.tusks && sample.anatomy.tusks !== "natural";
  if (!shaped && sample.jawOpen < .001 && sample.throatCompression < .001 && sample.upperFaceTension < .001 && Math.max(sample.leftBlink,sample.rightBlink) < .001 && Math.abs(sample.browLift) < .001 && Math.max(Math.abs(sample.gazeX),Math.abs(sample.gazeY)) < .001 && Object.values(sample.mandibles).every(value=>Math.abs(value)<.001)) return null;
  const scale=rasterScale===2||rasterScale===3?rasterScale:1;
  const s = scratch(source,scale); if (!s) return null;
  const { base, context, original, output } = s;
  base.clearRect(0,0,RIG_W,RIG_H);context.clearRect(0,0,RIG_W,RIG_H);
  if (sourceIsRigSized) base.drawImage(source,0,0,RIG_W,RIG_H);
  else base.drawImage(source,placement.x,placement.y,placement.width,placement.height);
  // Preserve any other rig content without erasing independently cut facial pieces.
  context.save();context.beginPath();context.rect(0,0,RIG_W,RIG_H);context.rect(placement.x,placement.y,placement.width,placement.height);context.clip("evenodd");context.drawImage(original,0,0,RIG_W,RIG_H);context.restore();
  const sourcePoints: P[] = [], destPoints: P[] = [];
  for (let row=0;row<=GRID;row++) for(let col=0;col<=GRID;col++) {
    const x=col/GRID,y=row/GRID,p=deformYautjaFacePointV267(x,y,sample);
    sourcePoints.push({x:placement.x+x*placement.width,y:placement.y+y*placement.height});
    destPoints.push({x:placement.x+p.x*placement.width,y:placement.y+p.y*placement.height});
  }
  for(let row=0;row<GRID;row++)for(let col=0;col<GRID;col++){
    const a=row*(GRID+1)+col,b=a+1,c=a+GRID+1,d=c+1;
    triangle(context,original,[sourcePoints[a],sourcePoints[b],sourcePoints[d]],[destPoints[a],destPoints[b],destPoints[d]]);
    triangle(context,original,[sourcePoints[a],sourcePoints[d],sourcePoints[c]],[destPoints[a],destPoints[d],destPoints[c]]);
  }
  return output;
}
