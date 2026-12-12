import source from "../data/fpsGripHandArtV1.json";
import type { FpsGripHandArtV1, FpsHandFamilyV1, FpsHandPoseV1, FpsHandSideV1, FpsHandUvV1 } from "./fpsHandAssetsV1";
import type { FpsGripRoleV1 } from "./fpsGripProfilesV1";

type Point=readonly[number,number];
interface MeasuredCell {
  readonly sourceCellId:string;readonly family:FpsHandFamilyV1;readonly side:FpsHandSideV1;
  readonly profileIds?:readonly string[];
  readonly src:string;readonly sourceSha256:string;readonly width:number;readonly height:number;
  readonly roles:readonly FpsGripRoleV1[];readonly pose:FpsHandPoseV1;
  readonly crop:readonly[number,number,number,number];readonly grip:Point;readonly wrist:Point;
  readonly exit:readonly[Point,Point];readonly foreground:readonly(readonly Point[])[];
  readonly cutCorners?:readonly Point[];
  readonly interactionTip?:Point;
  readonly gripChannel?:{readonly axis:readonly[Point,Point];readonly widthPx:number;readonly uncertaintyPx:number};
}
const uv=(point:Point,crop:MeasuredCell["crop"]):FpsHandUvV1=>Object.freeze([(point[0]-crop[0])/crop[2],(point[1]-crop[1])/crop[3]]);

/** One measured source cell may serve anatomically compatible roles. Its stable
 * sourceCellId counts it ONCE; aliases do not create new art or canonical proof.
 * New cells are added only after source/alpha/crop/contact review, never as URLs
 * supplied by a loadout or a cosmetic name.
 */
export const FPS_GRIP_HAND_ART_V1:readonly FpsGripHandArtV1[]=Object.freeze((source.cells as unknown as readonly MeasuredCell[]).flatMap(cell=>cell.roles.map(role=>Object.freeze({
  sourceCellId:cell.sourceCellId,sourceSha256:cell.sourceSha256,family:cell.family,side:cell.side,role,
  ...(cell.profileIds?.length?{profileIds:Object.freeze([...cell.profileIds])}:{}),
  pose:cell.pose,src:cell.src,width:cell.width,height:cell.height,crop:Object.freeze([...cell.crop]) as MeasuredCell["crop"],
  grip:uv(cell.grip,cell.crop),wrist:uv(cell.wrist,cell.crop),
  exit:Object.freeze([uv(cell.exit[0],cell.crop),uv(cell.exit[1],cell.crop)]) as readonly[FpsHandUvV1,FpsHandUvV1],
  ...(cell.cutCorners?.length?{cutCorners:Object.freeze(cell.cutCorners.map(p=>uv(p,cell.crop)))}:{}),
  ...(cell.foreground.length?{foregroundPolygons:Object.freeze(cell.foreground.map(poly=>Object.freeze(poly.map(p=>uv(p,cell.crop)))))}:{}),
  ...(cell.interactionTip?{interactionTip:uv(cell.interactionTip,cell.crop)}:{}),
  ...(cell.gripChannel?{gripChannel:Object.freeze({axis:Object.freeze([uv(cell.gripChannel.axis[0],cell.crop),uv(cell.gripChannel.axis[1],cell.crop)]) as readonly[FpsHandUvV1,FpsHandUvV1],widthPx:cell.gripChannel.widthPx,uncertaintyPx:cell.gripChannel.uncertaintyPx})}:{}),
  status:"generated-unvalidated" as const,depiction:"original-study-not-certified-1to1" as const,
}))));
