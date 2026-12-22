import type { FpsArsenalVisualV1 } from "./fpsArsenalV1";
import type { FpsHandsItemV1, FpsHandsPointV1 as Point, FpsHandsQuadV1 as Quad } from "./fpsHandsV1";

type Camera = {width:number;height:number;focal:number};
type MapPoint = FpsHandsItemV1["sourcePoint"];
type Texture = (ctx:CanvasRenderingContext2D,img:HTMLImageElement,crop:readonly[number,number,number,number],q:Quad,c:Camera)=>void;
type Rect = {x:number;y:number;width:number;height:number};
const corners = (p:MapPoint,{x,y,width:w,height:h}:Rect):Quad => [p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)];
const mix = (a:Point,b:Point,t:number):Point => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const hinge = (source:MapPoint,x:number,y:number,angle:number):MapPoint => {
  const c=Math.cos(angle),s=Math.sin(angle);
  return (u,v)=>source(x+c*(u-x)-s*(v-y),y+s*(u-x)+c*(v-y));
};

export interface FpsBowPoseV1 {
  style:"phg"|"dek";
  tips:readonly [Point,Point];
  nock:Point; arrowTip:Point; stringHand:Point;
  upper:MapPoint; lower:MapPoint;
  loaded:boolean;
}

/** Joint coordinates in the two native 1024 × 1536 masters. The near hand
 * leaves the string after release. Never move an endpoint with the fingers. */
export function poseFpsBowV1(v:FpsArsenalVisualV1,c:Camera,charge:number,release:number) {
  const dek=v.id==="dek-bow-badlands";
  if(!dek&&v.id!=="yautja-bow-phg")return null;
  const span=Math.min(c.height,c.width*.75);
  const anchor=(x:number,y:number,z:number):Point=>({x:x*span*z/c.focal,y:(y*span-.47*c.height)*z/c.focal,z});
  const loaded=charge>=.10,follow=charge>0||release<=0?0:1-release*release*(3-2*release);
  const lift=charge*(2-charge)+.78*follow;
  const origin=anchor(-.245+.13*lift,.218+.065*lift,.89+.055*lift);
  const unit=span*origin.z/c.focal*(1.12-.065*lift)/v.bounds.height;
  const sourcePoint:MapPoint=(x,y)=>{
    const u=(x-v.pivot.x)*unit,d=(y-v.pivot.y)*unit;
    // Cant the upper limb towards the open sight line, at a constant aspect
    // ratio in portrait and landscape. The string sits nearer than the riser.
    return {x:origin.x-u*(dek?.57:.76)-d*(.125-.09*lift),y:origin.y-d+.08*u,z:origin.z+.35*u-.115*d};
  };
  const bend=dek?.078*charge:0;
  const upper=hinge(sourcePoint,640,522,-bend),lower=hinge(sourcePoint,632,964,bend);
  const top=dek?upper(235,126):sourcePoint(340,123);
  const bottom=dek?lower(235,1405):sourcePoint(392,1398);
  const rest=mix(top,bottom,dek?610/1279:652/1275);
  const nock=mix(rest,anchor(.195,.174,.655),Math.max(0,(charge-.10)/.90));
  const reach=Math.min(1,charge*10);
  const stringHand=loaded?nock:mix(anchor(.20+.115*follow,.139+.045*follow,.69),nock,reach*reach*(3-2*reach));
  // Keep the shaft clear of the index and thumb, including on tall screens.
  const shelf=anchor(-.245+.13*lift,.218+.065*lift+.141,origin.z);
  const arrowTip=mix(nock,shelf,1.42);
  const bow:FpsBowPoseV1={style:dek?"dek":"phg",tips:[top,bottom],nock,stringHand,arrowTip,upper,lower,loaded};
  return {origin,sourcePoint,quad:corners(sourcePoint,v.bounds),bow};
}

/** Constant-width strip joining two 3D anchors, independent of their depths. */
function strip(a:Point,b:Point,half:number,vertical=false):Quad {
  const x=b.x/b.z-a.x/a.z,y=b.y/b.z-a.y/a.z;
  const scale=half/Math.max(.00001,Math.hypot(x,y));
  const edge=(p:Point,s:number)=>({x:p.x-y*scale*s*p.z,y:p.y+x*scale*s*p.z,z:p.z});
  return vertical?[edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)]:[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];
}

export function paintFpsBowV1(ctx:CanvasRenderingContext2D,model:FpsHandsItemV1,b:FpsBowPoseV1,c:Camera,
  imageFor:(path:string)=>HTMLImageElement|null,texture:Texture,arrowSrc:string):boolean {
  const v=model.visual,p=model.sourcePoint;
  const ready=(im:HTMLImageElement|null):im is HTMLImageElement=>!!im?.complete&&im.naturalWidth>0;
  const [top,bottom]=b.tips;
  if(b.style==="dek"){
    const parts=v.kit?.parts.map(part=>({part,image:imageFor(part.src)}));
    if(!parts||parts.some(({image})=>!ready(image)))return false;
    for(const {part,image} of parts){
      if(!image)continue;
      const r=part.sourceRect,crop=[0,0,r.width,r.height] as const;
      if(part.id==="string"){
        texture(ctx,image,[0,0,30,610],strip(top,b.nock,.009,true),c);
        texture(ctx,image,[0,610,30,669],strip(b.nock,bottom,.009,true),c);
      }else if(part.role==="projectile"){
        if(!b.loaded)continue;
        const split=mix(b.nock,b.arrowTip,1/1.42);
        texture(ctx,image,crop,part.id==="bolt-rear"?strip(b.nock,split,.009):strip(split,b.arrowTip,.016),c);
      }else{
        const map=part.id==="upper-limb"?b.upper:part.id==="lower-limb"?b.lower:p;
        texture(ctx,image,crop,corners(map,r),c);
      }
    }
    return true;
  }
  const master=imageFor(v.src);
  if(!ready(master))return false;
  const xy=(a:Point)=>[c.width*.5+c.focal*a.x/a.z,c.height*.53-c.focal*a.y/a.z] as const;
  // PHG only has a single painted master. Remove its slanted cable in source
  // coordinates before drawing the moving one. Keep both metal attachments.
  ctx.save();ctx.beginPath();ctx.rect(0,0,c.width,c.height);
  ctx.moveTo(...xy(p(329,129)));ctx.lineTo(...xy(p(353,129)));
  ctx.lineTo(...xy(p(403,1397)));ctx.lineTo(...xy(p(380,1397)));ctx.closePath();ctx.clip("evenodd");
  const r=v.bounds;
  texture(ctx,master,[r.x,r.y,r.width,r.height],model.quad,c);ctx.restore();
  ctx.save();ctx.beginPath();ctx.moveTo(...xy(top));ctx.lineTo(...xy(b.nock));ctx.lineTo(...xy(bottom));
  ctx.strokeStyle="#251e1a";ctx.lineWidth=Math.max(1.6,c.focal*.004);ctx.stroke();
  ctx.strokeStyle="#c7b9a2";ctx.lineWidth=Math.max(.65,c.focal*.0017);ctx.stroke();ctx.restore();
  const arrow=b.loaded?imageFor(arrowSrc):null;
  if(ready(arrow))texture(ctx,arrow,[121,219,125,20],strip(b.nock,b.arrowTip,.016),c);
  return true;
}
