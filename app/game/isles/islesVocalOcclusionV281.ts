import {isShrubKindV1, isTreeKindV1, type IslesMapV1} from "./islesMapV1";

export interface IslesVocalOcclusionV281 {gain:number;lowpassHz:number|null}
type Point={x:number;y:number;z:number};

/** Local mix conventions for the existing column world, not film acoustics or
 * a replacement for AI perception. Obstruction never silences a live voice. */
export const ISLES_VOCAL_OCCLUSION_V281=Object.freeze({
  headHeight:1.6,maximumColumns:256,
  clear:Object.freeze({gain:1,lowpassHz:null}),
  foliage:Object.freeze({gain:.78,lowpassHz:4800}),
  solid:Object.freeze({gain:.32,lowpassHz:1100}),
});

/** Trace every crossed tile at head height, including short diagonal crossings.
 * Streamed maps are sampled through their existing tile provider. The 3D ray
 * can pass over a low wall; a raised patch of ground remains a solid obstacle.
 * The strongest crossed material owns one filter on this peer's channel.
 * No collider, network packet, actor state or map tile is changed. */
export function sampleIslesVocalOcclusionV281(map:IslesMapV1,from:Point,to:Point):IslesVocalOcclusionV281 {
  const rules=ISLES_VOCAL_OCCLUSION_V281,size=map.tileMeters;
  if(![size,map.width,map.depth,from.x,from.y,from.z,to.x,to.y,to.z].every(Number.isFinite)||size<=0)
    return rules.solid;
  const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y;
  let tx=Math.floor(from.x/size),tz=Math.floor(from.z/size),at=0;
  const stepX=Math.sign(dx),stepZ=Math.sign(dz);
  const deltaX=dx===0?Infinity:size/Math.abs(dx),deltaZ=dz===0?Infinity:size/Math.abs(dz);
  let nextX=dx===0?Infinity:((tx+(stepX>0?1:0))*size-from.x)/dx;
  let nextZ=dz===0?Infinity:((tz+(stepZ>0?1:0))*size-from.z)/dz;
  let foliage=false;
  for(let n=0;n<rules.maximumColumns;n++){
    const end=Math.min(1,nextX,nextZ);
    if(end>at&&tx>=0&&tz>=0&&tx<map.width&&tz<map.depth){
      const index=tz*map.width+tx,entry=map.sample?.(tx,tz);
      const kind=entry?.kind??map.kinds[index],height=entry?.height??map.heights[index];
      const lower=Math.min(from.y+dy*at,from.y+dy*end)+rules.headHeight;
      if(!Number.isFinite(height))return rules.solid;
      if(isTreeKindV1(kind)||isShrubKindV1(kind)){
        const base=entry?.base??map.bases?.[index]??(isTreeKindV1(kind)?0:height);
        if(lower<base)return rules.solid;
        // Low foliage uses its actual drawn column. A zero-height bush is
        // ground-level cover, not an imaginary wall across a standing head.
        if(lower<height)foliage=true;
      }else if(lower<height)return rules.solid;
    }
    if(end>=1)return foliage?rules.foliage:rules.clear;
    // At an exact corner both coordinates advance. A zero-length contact does
    // not turn a neighbouring wall into an acoustic barrier.
    if(nextX===end){tx+=stepX;nextX+=deltaX;}
    if(nextZ===end){tz+=stepZ;nextZ+=deltaZ;}
    at=end;
  }
  // Pathological tile sizes remain bounded; an unexamined remainder must not
  // be asserted clear. Existing voices continue through the restrained mix.
  return rules.solid;
}
