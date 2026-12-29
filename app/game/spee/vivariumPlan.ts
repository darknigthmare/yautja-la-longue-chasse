/** Plan of the starboard vivarium, in the same metres as the hold and hall.
 * The supply corridor passes abaft the plant, outside the pressure lock. */
export const vivarium={
  left:40,right:94,front:44,back:96,height:11.5,
  mouth:17.65,half:1.45,entry:65.7,mid:67.64,
  track:{x:67,z:70,r:9.75},
  care:{x:44.75,z:75.5,w:6.4,d:2.6},
  nest:{x:90.8,z:70,w:3.4,d:13},
} as const;
const {left,right,front,back,mouth,half,entry,mid,track,care,nest}=vivarium;
export const paddocks=Array.from({length:6},(_,i)=>({
  x:left+9+18*(i%3),z:i<3?front+6.6:back-6.6,w:16.68,d:12.08,
}));
export const wingStop={x:48.5,z:71.5};
export function inVivarium(x:number,z:number,r=0){
  if(x>=left+r&&x<=right-r&&z>=front+r&&z<=back-r)return true;
  if(Math.abs(x-mouth)<=half-r&&z>=entry-r&&z<=mid+half-r)return true;
  return x>=mouth-half+r&&x<=left+r&&Math.abs(z-mid)<=half-r;
}
const boxes=[care,nest,...paddocks];
export function vivariumObstacle(x:number,z:number,r:number){
  return Math.hypot(x-track.x,z-track.z)<track.r+r ||
    boxes.some(p=>Math.abs(p.x-x)<p.w/2+r&&Math.abs(p.z-z)<p.d/2+r);
}
