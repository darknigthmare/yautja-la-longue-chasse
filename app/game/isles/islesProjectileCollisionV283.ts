import {heightAtV1, isShrubKindV1, type IslesMapV1} from "./islesMapV1";

type Point = Readonly<{x:number;y:number;z:number}>;
export const ISLES_PROJECTILE_COLLISION_V283 = Object.freeze({maximumColumns:256});

/** Physical columns at projectile height. Low foliage remains permeable above
 * its actual ground; water contributes its native bed, never a wall at sea level.
 * This callback does not change the separate AI sight or vocal occlusion rules.
 *
 * Like the native vocal tracer, visit each crossed column exactly, including
 * short diagonal intervals. No fixed-distance sampling or head-height offset.
 * Contact with a corner alone has no thickness; penetration below a column top
 * blocks the segment. The caller still owns projectile impact and recovery. */
export function islesProjectileSegmentClearV283(map:IslesMapV1,from:Point,to:Point):boolean {
  const size=map.tileMeters;
  if(![size,map.width,map.depth,from.x,from.y,from.z,to.x,to.y,to.z].every(Number.isFinite)||
    size<=0||map.width<=0||map.depth<=0)return false;
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
  if(![dx,dy,dz].every(Number.isFinite))return false;
  let tx=Math.floor(from.x/size),tz=Math.floor(from.z/size),at=0;
  if(!Number.isSafeInteger(tx)||!Number.isSafeInteger(tz))return false;
  const stepX=Math.sign(dx),stepZ=Math.sign(dz);
  const deltaX=dx===0?Infinity:size/Math.abs(dx),deltaZ=dz===0?Infinity:size/Math.abs(dz);
  let nextX=dx===0?Infinity:((tx+(stepX>0?1:0))*size-from.x)/dx;
  let nextZ=dz===0?Infinity:((tz+(stepZ>0?1:0))*size-from.z)/dz;
  for(let n=0;n<ISLES_PROJECTILE_COLLISION_V283.maximumColumns;n++){
    const end=Math.min(1,nextX,nextZ);
    if(end>at){
      let top:number;
      if(tx<0||tz<0||tx>=map.width||tz>=map.depth){
        // IslesMapV1 defines the area outside a map as the same open sea.
        top=heightAtV1(map,tx,tz);
      }else{
        const index=tz*map.width+tx,entry=map.sample?.(tx,tz);
        const kind=entry?.kind??map.kinds[index],height=entry?.height??map.heights[index];
        // Same underlying ground as the native scene's shrub tiles. Their
        // visual foliage and the AI's bush cover are not physical columns.
        top=isShrubKindV1(kind)?entry?.base??map.bases?.[index]??0:height;
      }
      if(!Number.isFinite(top)||Math.min(from.y+dy*at,from.y+dy*end)<top)return false;
    }
    if(end>=1)return true;
    // Both axes advance at a corner; adjacent zero-length contacts stay clear.
    if(nextX===end){tx+=stepX;nextX+=deltaX;}
    if(nextZ===end){tz+=stepZ;nextZ+=deltaZ;}
    at=end;
  }
  // An unexamined remainder, including malformed microscopic tiles, is not clear.
  return false;
}
