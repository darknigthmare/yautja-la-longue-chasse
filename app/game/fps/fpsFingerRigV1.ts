import type { FpsHandArtV1, FpsHandFamilyV1 } from "./fpsHandAssetsV1";
import type { FpsFingerPoseV1 } from "./fpsFingerPoseV1";

// Sections of the supplied drawings, in source pixels from the left-hand
// edge. A section cuts across a joint. The right hands retain their own
// pixels, including the asymmetric cuts between claws and at the thumb.
type Section = readonly [station: number, low: number, high: number];
type Strip = readonly Section[];
interface Digit { index: number; alongX: boolean; strip: Strip }
interface Rig { palmX: number; palmY: number; digits: Digit[] }
type Cross = [number, number, number, number, number, number];
const open: Record<FpsHandFamilyV1, Cross[]> = {
  classic: [[464,200,245,279,312,353],[441,200,244,281,318,370],[419,200,247,286,328,385],[383,200,247,294,341,390]],
  avp: [[464,190,237,274,309,353],[441,190,236,277,317,370],[419,190,241,284,329,386],[383,190,243,294,340,395]],
  feral: [[476,173,218,254,293,335],[451,173,216,259,304,365],[423,173,224,269,320,380],[384,173,224,277,335,390]],
};

function measure(family: FpsHandFamilyV1, right: boolean, relaxed: boolean): Rig {
  const offset = right ? 3 : 0;
  if (relaxed) {
    // At rest the two small fingers are behind the proximal knuckles.
    // Only the visible index, middle and thumb are safe to articulate.
    const x = right ? 366 : 362;
    const seam = family === "feral" ? 1221 : 1224;
    return { palmX: x, palmY: 1152, digits: [
      { index: 1, alongX: true, strip: [[x,1152,seam],[390,1152,1230],[415,1152,1245],[455,1152,1254]] },
      { index: 2, alongX: true, strip: [[x,seam,1274],[390,1230,1287],[415,1245,1298],[437,1254,1305]] },
      { index: 0, alongX: true, strip: [[x,1274,1345],[390,1287,1345],[415,1298,1345]] },
    ] };
  }
  const rows = open[family];
  const palmX = rows[0][5] + offset, palmY = rows[0][0];
  const digits: Digit[] = [4,3,2,1].map((index, i) => ({
    index, alongX: false,
    strip: rows.map(row => [row[0], row[i + 1] + offset, row[i + 2] + offset] as const),
  }));
  const y = family === "feral" ? 505 : 489;
  digits.push({ index: 0, alongX: true, strip: [[palmX,y,588],[palmX+32,y,588],[445,y,588]] });
  return { palmX, palmY, digits };
}

const rigs = new Map<string,Rig>();
function rigFor(art: FpsHandArtV1) {
  const relaxed = art.src === "/game/assets/fps/grips-v2/" + art.family + "-d.png" && art.crop[1] === 1152;
  if (art.pose !== "open" || (!relaxed && art.src !== "/game/assets/fps/hands-v1/" + art.family + "-arms.png")) return null;
  const key = art.src + art.side;
  if (!rigs.has(key)) rigs.set(key, measure(art.family, art.side === "right", relaxed));
  return rigs.get(key)!;
}

const mid = (s: Section) => (s[1] + s[2]) / 2;

/** Forward kinematics in a local frame, depth positive away from the eye.
 * The opposition of the thumb is independent of the four long fingers.
 * Length is conserved in 3D. Screen length decreases as a joint flexes. */
export function fpsFingerBonesV1(digit: Digit, curl: number, relaxed: boolean) {
  const [base] = digit.strip;
  let u = base[0], v = mid(base), depth = 0;
  const points = [{ u, v, depth }];
  for (let i = 1; i < digit.strip.length; i++) {
    const next = digit.strip[i], before = digit.strip[i-1];
    const du = next[0] - before[0], dv = mid(next) - mid(before);
    const bend = curl * (digit.index === 0 ? .43 + .26*i : .29 + .34*i);
    const spread = curl * (relaxed ? (digit.index === 0 ? -.44 : .22)
      : digit.index === 0 ? -.58 : (2.5 - digit.index) * .17);
    const c = Math.cos(spread), s = Math.sin(spread), m = Math.cos(bend);
    u += (c * du - s * dv) * m;
    v += (s * du + c * dv) * m;
    depth += Math.hypot(du,dv) * Math.sin(bend);
    points.push({ u, v, depth });
  }
  return points;
}

const patterns = new WeakMap<HTMLImageElement,CanvasPattern>();

/** Called in source pixel space. The opaque palm is drawn once, then each
 * phalanx samples the same atlas in its projected local basis. The painter
 * leaves the sleeve edge and the entire wrist registration intact. */
export function paintFpsFingersV1(ctx: CanvasRenderingContext2D, art: FpsHandArtV1, image: HTMLImageElement,
  pose: FpsFingerPoseV1, focalInSourcePixels: number) {
  const rig = rigFor(art);
  if (!rig || !ctx.createPattern) return false;
  const pattern = patterns.get(image) ?? ctx.createPattern(image,"no-repeat");
  if (!pattern) return false;
  patterns.set(image,pattern);
  const x = art.side === "left" ? (n: number) => n : (n: number) => art.width - n;
  const [,y,,height] = art.crop;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x(0),rig.palmY-1);
  ctx.lineTo(x(rig.palmX+1),rig.palmY-1);
  ctx.lineTo(x(rig.palmX+1),y+height);
  ctx.lineTo(x(0),y+height);
  ctx.closePath();ctx.clip();
  ctx.drawImage(image,...art.crop,...art.crop);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = pattern;
  const sign = art.side === "left" ? 1 : -1;
  for (const digit of rig.digits) {
    const strip = digit.strip, base = strip[0];
    const points = fpsFingerBonesV1(digit,pose[digit.index],rig.palmY === y);
    const projected = points.map(p => {
      const w = focalInSourcePixels / (focalInSourcePixels + p.depth);
      return { u:base[0]+(p.u-base[0])*w, v:mid(base)+(p.v-mid(base))*w };
    });
    for (let i = strip.length-1; i > 0; i--) {
      const a=strip[i-1], b=strip[i], p=projected[i-1], q=projected[i];
      const stretch=(q.u-p.u)/(b[0]-a[0]);
      const lateral=(q.v-p.v-mid(b)+mid(a))/(b[0]-a[0]);
      ctx.save();
      if (digit.alongX) {
        ctx.transform(stretch,sign*lateral,0,1,x(p.u)-stretch*x(a[0]),p.v-mid(a)-sign*lateral*x(a[0]));
      } else {
        ctx.transform(1,0,sign*lateral,stretch,sign*(p.v-mid(a)-lateral*a[0]),p.u-stretch*a[0]);
      }
      // A subpixel lip hides the antialias seam at each joint. Do not sample
      // the adjacent atlas row at the tips.
      const ua = a[0] - Math.sign(b[0]-a[0])*1.8;
      ctx.beginPath();
      if (digit.alongX) {
        ctx.moveTo(x(ua),a[1]);ctx.lineTo(x(b[0]),b[1]);
        ctx.lineTo(x(b[0]),b[2]);ctx.lineTo(x(ua),a[2]);
      } else {
        ctx.moveTo(x(a[1]),ua);ctx.lineTo(x(b[1]),b[0]);
        ctx.lineTo(x(b[2]),b[0]);ctx.lineTo(x(a[2]),ua);
      }
      ctx.closePath();ctx.fill();ctx.restore();
    }
  }
  ctx.restore();
  return true;
}
