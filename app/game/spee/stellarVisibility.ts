import type {Vec3} from './solar';

export type OrbitalBounds={
  // Offset and distance in body radii. Extent also encloses any rings.
  offset:Vec3;d:number;extent:number;b:{radius:number};
};

/** Test full angular containment and depth separation. A partial eclipse
 * always draws both bodies. The foreground sphere is shrunk enough to sit
 * inside even the least tessellated globe. Transparent rings never occlude. */
export function hiddenGlobe(front:OrbitalBounds,back:OrbitalBounds){
  if(front===back||front.d<=1||back.d<=back.extent||
    (front.d+1)*front.b.radius>=(back.d-back.extent)*back.b.radius)return false;
  const a=.97/front.d,b=back.extent/back.d;
  if(a<=b)return false;
  const p=front.offset,q=back.offset;
  const cosine=(p.x*q.x+p.y*q.y+p.z*q.z)/(front.d*back.d);
  // cos(asin(a) - asin(b))
  return cosine>Math.sqrt((1-a*a)*(1-b*b))+a*b;
}

/** Diameter in drawing-buffer pixels, with hysteresis at each transition. */
export function globeDetail(previous:number,pixels:number){
  if(pixels>(previous===2?280:340))return 2;
  if(pixels>(previous>=1?50:64))return 1;
  return 0;
}
