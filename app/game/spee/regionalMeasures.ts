import shapes from './data/regionalShapes.json' with {type:'json'};
import {regionalFiles,type RegionalKind} from './earthModels.ts';

const young:Partial<Record<RegionalKind,string>>={
  'cerf-de-virginie':'cerf-jeune',bouquetin:'bouquetin-jeune',renne:'renne-jeune',
  gazelle:'gazelle-jeune',sanglier:'sanglier-jeune',
};
export function herdSkin(kind:RegionalKind,juvenile?:boolean){
  return juvenile&&young[kind]||kind;
}

/** All lengths are in model metres, measured after the GLB mirror pass.
 * The origin is at the feet. Rotating a tall neck or dropping the muzzle
 * can put vertices outside the original bind-pose box. */
function measure(kind:RegionalKind){
  const {lo,hi,hip}=shapes[kind];
  const extent=Math.max(hi[2],-lo[2]);
  const span=Math.max(.08,hip[2]-hip[4]);
  const radius=Math.hypot(extent,hi[1],hi[0])*1.34+.1;
  const trunk=(hip[1]+hip[3])*.5;
  const length=span*.87;
  const width=Math.min(hi[0],Math.max(.052,Math.abs(hip[0])*1.61));
  const size=Math.max(.51,Math.min(1.54,Math.sqrt(Math.max(extent*.8,trunk)/.8)));
  return {radius,trunk,span,width,length,hip,levels:[23*size,49*size,93*size]};
}
export const measured=Object.fromEntries(regionalFiles.map(k=>[k,measure(k)])) as Record<RegionalKind,ReturnType<typeof measure>>;
