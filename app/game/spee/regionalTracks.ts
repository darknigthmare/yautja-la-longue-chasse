import type {PrintKind} from './regionalSpecies.ts';

/** Contact stamps in units of one adult footprint. Forward is local -Z.
 * Seven independently oriented marks is the maximum for a single contact. */
export type Stamp=readonly [x:number,z:number,rx:number,rz:number];
const toes=(count:number,radius:number,reach:number,spread:number):Stamp[]=>{
  const out:Stamp[]=[];
  for(let i=0;i<count;i++){
    const u=i-(count-1)*.5;
    out.push([u*spread,-reach+.048*u*u,radius,radius*1.36]);
  }
  return out;
};
export const footprints:Record<PrintKind,readonly Stamp[]>={
  cloven:[[-.159,0,.136,.47],[.159,.022,.136,.47]],
  pad:[[0,.217,.279,.205],...toes(4,.108,.18,.229),[-.122,-.416,.032,.066],[.122,-.419,.032,.072]],
  feline:[[0,.209,.312,.227],...toes(4,.114,.231,.251)],
  hand:[[.04,.214,.247,.25],...toes(4,.062,.243,.132),[-.288,.018,.076,.122]],
  round:[[0,.034,.477,.454],...toes(4,.072,.414,.166)],
  single:[[0,.051,.435,.445],[0,-.309,.284,.141],[-.302,.168,.104,.265],[.302,.168,.104,.265]],
  triple:[[0,.171,.35,.307],...toes(3,.148,.213,.296)],
  four:[[0,.186,.35,.225],...toes(4,.119,.201,.244)],
  bound:[[0,.145,.116,.331],[.019,-.264,.081,.224],[-.109,-.143,.042,.148]],
  hare:[[0,.09,.181,.394],...toes(4,.046,.33,.095)],
  sole:[[-.151,.053,.161,.397],[.151,.053,.161,.397],[-.106,-.356,.079,.12],[.106,-.356,.079,.12]],
};
