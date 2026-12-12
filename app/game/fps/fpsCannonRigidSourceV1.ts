import type { FpsArsenalVisualV1 } from "./fpsArsenalV1";
import { fpsBoreCalibrationV1 } from "./fpsBoreCalibrationV1";

export interface FpsCannonSourcePointV1 { readonly x: number; readonly y: number }
interface SourceStudy {
  readonly crop: readonly [number, number, number, number];
  readonly rearEntryX: number;
  readonly clip?: readonly FpsCannonSourcePointV1[];
}
const studies: Readonly<Record<string, SourceStudy>> = Object.freeze({
  "legacy-caster": { crop: [108, 70, 147, 112], rearEntryX: 108,
    // Existing front-housing pixels only. The support below this contour is
    // excluded at draw time; the original image file is never modified.
    clip: [{x:108,y:76},{x:255,y:99},{x:255,y:182},{x:158,y:163},{x:108,y:145}] },
  "jungle-plasmacaster-barrel": { crop: [118, 280, 882, 370], rearEntryX: 1000 },
  "city-plasma-caster": { crop: [180, 270, 1320, 480], rearEntryX: 180 },
});
export interface FpsCannonRigidSourceInputV1 {
  readonly width: number;
  readonly height: number;
  readonly aimNormalized: FpsCannonSourcePointV1;
}
export interface FpsCannonRigidSourceLayoutV1 {
  readonly sourceVisualId: string;
  readonly src: string;
  readonly crop: readonly [number, number, number, number];
  readonly clipSource: readonly FpsCannonSourcePointV1[];
  readonly sourceAnchor: FpsCannonSourcePointV1;
  readonly anchorPixels: FpsCannonSourcePointV1;
  readonly rearPixels: FpsCannonSourcePointV1;
  readonly visibleAxisStart: FpsCannonSourcePointV1;
  readonly visibleAxisStartPixels: FpsCannonSourcePointV1;
  readonly muzzlePixels: FpsCannonSourcePointV1;
  readonly aimPixels: FpsCannonSourcePointV1;
  readonly sourcePoint: (x: number, y: number) => FpsCannonSourcePointV1;
  readonly matrix: Readonly<{a:number;b:number;c:number;d:number;e:number;f:number}>;
  readonly scale: number;
  readonly rotationRadians: number;
  /** Explicit reflection keeps an opposite-facing source upright. It does not
   * establish the correctness of asymmetrical surfaces from the player's eye. */
  readonly mirrored: boolean;
  readonly drawable: boolean;
  readonly presentation: "rigid-native-source-study";
  readonly requiresNewPovArt: true;
  readonly povArtId: null;
}
const finitePoint=(p:FpsCannonSourcePointV1)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);

/** Bounded, uniform screen fit of inspected native pixels. Perspective is NOT
 * manufactured from a lateral image. No new sprite, rear face or art identity is
 * claimed. The source's apparent bore line shares the actual host firing point.
 */
export function resolveFpsCannonRigidSourceV1(visual: FpsArsenalVisualV1,
  input: Readonly<FpsCannonRigidSourceInputV1>): FpsCannonRigidSourceLayoutV1 | null {
  if(!visual||visual.registration.anchor!=="shoulder-cannon"||!Object.hasOwn(studies,visual.id)||
    !Number.isFinite(input.width)||!Number.isFinite(input.height)||input.width<=0||input.height<=0||!finitePoint(input.aimNormalized))return null;
  const calibration=fpsBoreCalibrationV1(visual.id);if(!calibration)return null;
  const study=studies[visual.id],r=calibration.rear,m=calibration.muzzle,dx=m.x-r.x,dy=m.y-r.y;
  if(Math.abs(dx)<1e-6)return null;
  const sourceAnchor={x:study.rearEntryX,y:r.y+(study.rearEntryX-r.x)*dy/dx};
  const side=visual.registration.shoulderBone==="armBackUpper"?1:-1;
  const vmin=Math.min(input.height,input.width*.75),scale=vmin*.34/Math.max(study.crop[2],study.crop[3]);
  const anchorPixels={x:side===-1?-vmin*.075:input.width+vmin*.075,y:input.height*.60};
  const aimPixels={x:input.aimNormalized.x*input.width,y:input.aimNormalized.y*input.height};
  const mirror=(dx>0?1:-1)*(side===-1?1:-1);
  const sourceAngle=Math.atan2(dy,dx*mirror),angle=Math.atan2(aimPixels.y-anchorPixels.y,aimPixels.x-anchorPixels.x)-sourceAngle;
  const rotationRadians=Math.atan2(Math.sin(angle),Math.cos(angle)),c=Math.cos(rotationRadians),s=Math.sin(rotationRadians);
  const a=scale*c*mirror,b=scale*s*mirror,cc=-scale*s,d=scale*c;
  const matrix={a,b,c:cc,d,e:anchorPixels.x-a*sourceAnchor.x-cc*sourceAnchor.y,f:anchorPixels.y-b*sourceAnchor.x-d*sourceAnchor.y};
  const sourcePoint=(x:number,y:number)=>({x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f});
  const rearPixels=sourcePoint(r.x,r.y),muzzlePixels=sourcePoint(m.x,m.y);
  const visibleAxisStart={x:sourceAnchor.x+(m.x-sourceAnchor.x)*.55,y:sourceAnchor.y+(m.y-sourceAnchor.y)*.55};
  const visibleAxisStartPixels=sourcePoint(visibleAxisStart.x,visibleAxisStart.y);
  const forward=(aimPixels.x-muzzlePixels.x)*(muzzlePixels.x-rearPixels.x)+(aimPixels.y-muzzlePixels.y)*(muzzlePixels.y-rearPixels.y);
  const [x,y,w,h]=study.crop;
  return {sourceVisualId:visual.id,src:visual.src,crop:study.crop,clipSource:study.clip??[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}],
    sourceAnchor,anchorPixels,rearPixels,visibleAxisStart,visibleAxisStartPixels,muzzlePixels,aimPixels,sourcePoint,matrix,scale,rotationRadians,
    mirrored:mirror===-1,drawable:forward>0,presentation:"rigid-native-source-study",requiresNewPovArt:true,povArtId:null};
}
