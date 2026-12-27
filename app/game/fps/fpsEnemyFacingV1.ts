import type {fpsEnemyMotionV1} from "./fpsEnemyMotionV1";
import pivots from "../data/fpsEnemyPivotsV1.json";
import sheets from "../data/fpsEnemyFacingV1.json";

export interface FpsEnemySheetV1 {
  readonly src:string;
  readonly width:number;
  readonly height:number;
  readonly frames:readonly Readonly<{x:number;y:number;width:number;height:number}>[];
}
export type FpsEnemyStepV1=0|1|2|3|4;
export type FpsEnemyImagesV1=Record<string,HTMLImageElement|null>;
const byId=new Map<string,FpsEnemySheetV1>(sheets.map(sheet=>[sheet.id,sheet]));

/** The tactical archetype may be shared by unrelated authored characters.
 * Always use their own roster id, never a partial name or a species match. */
export function fpsEnemySheetV1(id:string):FpsEnemySheetV1|null{
  return byId.get(id)??null;
}

/** Chest centre and lowest supported pixel, in the unmirrored crop. */
export function fpsEnemyPivotV1(id:string,index:number){
  return byId.has(id)?pivots[id as keyof typeof pivots]?.[index]:undefined;
}

/** Rows are front, three-quarter (facing screen right), back. Keep the
 * gesture in column three for actual anticipation, never a looped stride. */
export function fpsEnemyCellV1(towardsCamera:number,movingFrame:FpsEnemyStepV1,mirror:boolean){
  const row=towardsCamera<-.38?2:towardsCamera>.88?0:1;
  const col=movingFrame===3?2:movingFrame===1?1:0;
  return {index:row*3+col,mirror:row===1&&mirror};
}

type Body={x:number;y:number;width:number;height:number;facing:-1|1};
export function huntEnemyViewV1(body:Body,cameraFacing:-1|1,side:number,step:FpsEnemyStepV1){
  const away=body.facing===cameraFacing;
  // The host simulates depth and height. Only followers that are already
  // offset in the perspective pass turn inwards. A retreat keeps its back.
  const turn=Math.min(1,Math.abs(side)/Math.max(1,body.width));
  return fpsEnemyCellV1(away?-1:1-.39*turn,step,side>0);
}

/** Load at first visible encounter, at most once per source per hunt. A
 * missing, incomplete or stale sheet leaves the original body in charge. */
export function fpsSheetImageV1(sheet:Pick<FpsEnemySheetV1,"src"|"width"|"height">,bank:FpsEnemyImagesV1,
  load:(src:string)=>Promise<HTMLImageElement|null>){
  const {src}=sheet;
  if(!Object.hasOwn(bank,src)){
    bank[src]=null;
    void load(src).then(image=>{bank[src]=image;},()=>{bank[src]=null;});
  }
  const image=bank[src];
  if(!image?.complete||image.naturalWidth!==sheet.width||image.naturalHeight!==sheet.height)return null;
  return image;
}

export function paintHuntEnemyFacingV1(ctx:CanvasRenderingContext2D,id:string,body:Body,
  cameraFacing:-1|1,side:number,step:FpsEnemyStepV1|ReturnType<typeof fpsEnemyMotionV1>,alpha:number,bank:FpsEnemyImagesV1,
  load:(src:string)=>Promise<HTMLImageElement|null>):boolean {
  const sheet=fpsEnemySheetV1(id);
  if(!sheet)return false;
  const image=fpsSheetImageV1(sheet,bank,load);
  if(!image)return false;
  const view=typeof step==="number"?huntEnemyViewV1(body,cameraFacing,side,step):step;
  const cell=sheet.frames[view.index];
  const h=body.height;
  const mark=typeof step!=="number"?fpsEnemyPivotV1(id,view.index):undefined;
  const scale=h/(mark?.[1]??cell.height);
  const width=mark?cell.width*scale:h*cell.width/cell.height;
  ctx.save();
  try{
    ctx.translate(body.x+body.width/2,body.y+h);
    ctx.globalAlpha*=alpha;
    // Keep both contacts on the floor while the shoulders lean.
    if(typeof step!=="number"&&step.lean)ctx.transform(1,0,-step.lean,1,0,0);
    if(view.mirror)ctx.scale(-1,1);
    ctx.drawImage(image,cell.x,cell.y,cell.width,cell.height,mark?-mark[0]*scale:-width/2,-h,width,mark?cell.height*scale:h);
  }finally{ctx.restore();}
  return true;
}
