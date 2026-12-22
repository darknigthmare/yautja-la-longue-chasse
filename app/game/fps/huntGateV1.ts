import type {HuntCustomLevelV1,HuntTerrainPrimitiveV1} from "../systems/huntCustomLevelV1";
import {huntTerrainOpenProgressV1,type HuntTerrainStateV1} from "../systems/huntCustomRuntimeV1";
import type {HuntFpsActorV1,HuntFpsCameraV1,HuntFpsPointV1} from "./huntFirstPersonV1";
import {fpsSheetImageV1,type FpsEnemyImagesV1} from "./fpsEnemyFacingV1";

export const HUNT_GATE_SHEET_V1={src:"/game/assets/fps/passage-v1/amengi-gate.webp",width:1536,height:1024};
type Door=Extract<HuntTerrainPrimitiveV1,{kind:"sealed-door"}>;
type Plate=Extract<HuntTerrainPrimitiveV1,{kind:"pressure-plate"}>;

/** Only the paired mechanisms of authored Amengi missions are mapped.
 * Mixed terrain, other campaigns and missing links keep their own renderer. */
export function mappedHuntGatesV1(level?:HuntCustomLevelV1|null){
  const parts=level?.terrain?.primitives;
  if(!parts?.length||!level?.authoredScene?.missionKey?.startsWith("AME-"))return false;
  return parts.every(p=>p.kind==="sealed-door"
    ?parts.some(other=>other.kind==="pressure-plate"&&other.id===p.plateId)
    :p.kind==="pressure-plate"&&parts.some(other=>other.kind==="sealed-door"&&other.plateId===p.id));
}

export function huntGateLayersV1(level:HuntCustomLevelV1|null|undefined,terrain:HuntTerrainStateV1|undefined,
  camera:HuntFpsCameraV1,floor:number,time:number,still:boolean,bank:FpsEnemyImagesV1,
  load:(src:string)=>Promise<HTMLImageElement|null>){
  if(!mappedHuntGatesV1(level))return null;
  const actors:HuntFpsActorV1[]=[];
  const obstacles:{x:number;top:number}[]=[];
  for(const item of level!.terrain!.primitives!){
    const x=item.x+item.width/2,depth=(x-camera.x)*camera.facing;
    if(depth<camera.near||depth>camera.far)continue;
    if(item.kind==="sealed-door"){
      const progress=terrain?huntTerrainOpenProgressV1(terrain,item,time):0;
      const open=still&&terrain?.openedAt[item.id]!==undefined?1:progress;
      if(open<1)obstacles.push({x,top:floor-item.height*(1-open)});
      const image=fpsSheetImageV1(HUNT_GATE_SHEET_V1,bank,load);
      actors.push({id:"door:"+item.id,x:x-145,y:floor-item.height,width:290,height:item.height,alive:false,hostile:false,
        paint(ctx){drawPortal(ctx,x,floor,item,open,image);}});
    }else if(item.kind==="pressure-plate"){
      const down=terrain?.pressedPlateIds.includes(item.id)??false;
      actors.push({id:"plate:"+item.id,x:x-90,y:floor-9,width:180,height:9,alive:false,hostile:false,
        paint(ctx){drawPlate(ctx,camera,x,floor,item,depth,down);}});
    }
  }
  return {actors,blocks(point:HuntFpsPointV1){
    const span=point.x-camera.x;
    return span!==0&&obstacles.some(({x,top})=>{
      const t=(x-camera.x)/span,y=camera.eyeY+(point.y-camera.eyeY)*t;
      return t>0&&t<1&&y>=top&&y<=floor;
    });
  }};
}

// On the sheet, the bevel of the arch overlaps the leaf by a few pixels.
// Its moving edge sinks into the floor at the native opening rate.
function drawPortal(ctx:CanvasRenderingContext2D,x:number,floor:number,door:Door,open:number,image:HTMLImageElement|null){
  const h=door.height,span=h*.58,outer=span*1.63;
  ctx.save();
  try{
    ctx.translate(x,floor);
    if(open<1){
      const offset=h*(1-open);
      ctx.fillStyle="#332922";ctx.fillRect(-span/2,-offset,span,offset);
      if(image)ctx.drawImage(image,958,12,554,998*(1-open),-span/2,-offset,span,offset);
    }
    if(image)ctx.drawImage(image,22,10,820,1001,-outer/2,-h*1.159,outer,h*1.159);
    else{
      ctx.fillStyle="#554b42";
      for(const side of [-1,1])ctx.fillRect(side*span*.55-12,-h,24,h);
      ctx.fillRect(-outer/2,-h-32,outer,32);
    }
    ctx.fillStyle=open>0?"#81cdb4":"#e6a14e";
    ctx.fillRect(-span/2,-2,span,2);
  }finally{ctx.restore();}
}

// The command plate lies along the longitudinal axis. Bring the near edge
// forward in projection, keeping it on the floor when seen from either side.
function drawPlate(ctx:CanvasRenderingContext2D,c:HuntFpsCameraV1,x:number,floor:number,plate:Plate,depth:number,down:boolean){
  const ratio=(offset:number)=>depth/Math.max(c.near,depth+offset);
  const a=ratio(-plate.width/2),b=ratio(plate.width/2);
  const point=(side:number,scale:number,rise:number)=>[x+side*scale,c.eyeY+(floor-rise-c.eyeY)*scale] as const;
  const strip=(left:number,right:number,rise:number,tint:string,start=a,end=b)=>{
    ctx.fillStyle=tint;ctx.beginPath();
    ctx.moveTo(...point(left,start,rise));ctx.lineTo(...point(right,start,rise));
    ctx.lineTo(...point(right,end,rise));ctx.lineTo(...point(left,end,rise));ctx.closePath();ctx.fill();
  };
  ctx.save();
  try{
    const h=down?2:7,lamp=down?"#81cdb4":"#e6a14e";
    strip(-95,95,0,"#171616");strip(-90,90,h,"#9f7852");strip(-86,86,h,"#382f29");
    for(let i=0;i<6;i++){
      const left=-81+i*27;
      strip(left,left+24,h,"#695441");
      strip(left+1,left+22,h,"#4c4035",a+(b-a)*.06,a+(b-a)*.94);
      strip(left+3,left+18,h,"#b28b60",a+(b-a)*.12,a+(b-a)*.16);
    }
    strip(-16,16,h,"#251e18");strip(-5,5,h,lamp,a+(b-a)*.16,a+(b-a)*.84);
    for(const side of [-1,1])strip(side*66-4,side*66+4,h,lamp,a+(b-a)*.36,a+(b-a)*.64);
  }finally{ctx.restore();}
}
