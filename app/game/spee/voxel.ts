/** A saved gallery keeps the original entrance and a compact replay of
 * drill strokes. The heading and height are local to the end of the arch.
 * A column is 32 independent air bits, so crossing bores can have rock
 * between their floors. Distances are in metres, relative to local terrain. */
export type Volume={seed:number;strokes:number[];fall?:number};
export const PITCH=.8,RISE=.25,BOTTOM=-9.2,LEVEL=16,MAX_STROKES=64;
const FORWARD=80,SIDE=40,CLEAR=10;
const inside=(d:number,t:number)=>d>=0&&d<FORWARD&&t>=-SIDE&&t<SIDE;
export const cellKey=(d:number,t:number)=>d*128+t+64;
export const cellCoords=(key:number)=>({d:key>>7,t:(key&127)-64});
export const levelY=(h:number)=>BOTTOM+h*RISE;
const levelAt=(y:number)=>Math.round((y-BOTTOM)/RISE);
export const occupied=(bits:number,h:number)=>h>=0&&h<32&&!!(bits&(1<<h));
const slab=(low:number,high:number)=>(-1<<low)&(-1>>>(32-high));
type Grid={air:Map<number,number>;caverns:number;reach:number;left:number;right:number};
type Stroke={d:number;t:number;h:number;angle:number;slope:number};
const cache=new WeakMap<Volume,Grid>();
const pack=(s:Stroke)=>s.d+4+128*(s.t+64+128*(s.h+32*(s.angle+32*(s.slope+1))));
const unpack=(code:number):Stroke=>({d:(code&127)-4,t:((code>>7)&127)-64,
  h:(code>>14)&31,angle:(code>>19)&31,slope:(code>>24)-1});
const direction=(angle:number)=>({u:Math.cos(angle*Math.PI/16),v:Math.sin(angle*Math.PI/16)});

export function span(bits:number,y:number){
  let h=levelAt(y);
  if(!occupied(bits,h)){
    // Small upward steps, including the edge of the original floor.
    if(!occupied(bits,h+1))return;
    h++;
  }
  let bottom=h,top=h+1;
  while(occupied(bits,bottom-1))bottom--;
  while(occupied(bits,top))top++;
  if(top-bottom<CLEAR)return;
  return {floor:levelY(bottom),ceiling:levelY(top)};
}
function noise(d:number,t:number,seed:number){
  let n=Math.imul(d,73856093)^Math.imul(t,19349663)^seed;
  n=Math.imul(n^(n>>>16),0x7feb352d);
  return ((n^(n>>>15))>>>0)/4294967296;
}

function add(grid:Grid,d:number,t:number,low:number,high:number){
  if(!inside(d,t))return false;
  // Match the flat mouth of the arch. A lower branch reaching it from
  // behind must keep a full end wall, not punch a hole under the ramp.
  if(d===0&&t>=-3&&t<3&&low!==LEVEL)return false;
  const key=cellKey(d,t),bits=grid.air.get(key)??0;
  // Never undermine an existing floor. Nearby cuts can raise the roof,
  // while a second passage needs at least one full voxel of separation.
  const current=bits&slab(Math.max(0,low-1),Math.min(32,high+1));
  if(current){
    const first=31-Math.clz32(current&-current);
    low=Math.max(low,first);
    for(let i=low+1;i<=high&&i<32;i++)
      if(occupied(bits,i)&&!occupied(bits,i-1)){high=i-1;break;}
  }
  if(low>=high)return false;
  const mask=bits|slab(low,high);
  if(mask===bits)return false;
  grid.air.set(key,mask);
  grid.left=Math.min(grid.left,t);
  grid.right=Math.max(grid.right,t+1);
  grid.reach=Math.max(grid.reach,d+1);
  return true;
}

/** Natural pockets are seeded per portal. Only expose a chamber after a
 * bore actually breaks through its shell. Unvisited rock costs no memory. */
function cavern(grid:Grid,seed:number,d:number,t:number,h:number){
  const n=Math.floor(d/14);
  if(n<0||n>5||grid.caverns&(1<<n))return;
  const x=11+n*14,z=Math.floor((noise(n,73,seed)-.5)*(n?36:4));
  const a=4+noise(n,19,seed)*2,b=4+noise(n,77,seed)*4;
  if(((d-x)/a)**2+((t-z)/b)**2>=1)return;
  grid.caverns|=1<<n;
  for(let i=-6;i<=6;i++)for(let j=-8;j<=8;j++){
    const r=1-(i/a)**2-(j/b)**2;
    if(r<=0)continue;
    const irregular=noise(i+x,j+z,seed);
    if(r<.24*irregular)continue;
    const roof=Math.min(32,h+10+Math.round(9*r+irregular*2));
    add(grid,x+i,z+j,h,roof);
  }
}

function carve(grid:Grid,seed:number,s:Stroke){
  const {u,v}=direction(s.angle);
  let changed=false,connected=s.d>=0;
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    const along=i*u+j*v,side=j*u-i*v;
    const r=side**2+Math.max(0,-along,along-5)**2;
    const d=s.d+i,t=s.t+j;
    if(r>4.35||!inside(d,t))continue;
    // Each shot from the arch must pass through its own opening. An
    // earlier hole elsewhere in the mouth cannot validate a detached cut.
    if(d===0&&t>=-3&&t<3)connected=true;
    const low=Math.max(0,Math.min(20,s.h+s.slope*Math.floor(Math.max(0,along)/2.5)));
    const high=low+CLEAR+Math.round(1.7-.41*r+noise(d,t,seed)*.6);
    if(add(grid,d,t,low,Math.min(32,high))){
      changed=true;
      cavern(grid,seed,d,t,low);
    }
  }
  return changed&&connected;
}

function validStart(grid:Grid,s:Stroke){
  if(s.slope< -1||s.slope>1||s.h>20)return false;
  if(s.d<0)return s.slope===0&&s.h===LEVEL&&Math.abs(s.t+.5)<3&&direction(s.angle).u>.38;
  const at=span(grid.air.get(cellKey(s.d,s.t))??0,levelY(s.h));
  return inside(s.d,s.t)&&at?.floor===levelY(s.h);
}

function replay(volume:Volume){
  const grid:Grid={air:new Map(),caverns:0,reach:0,left:0,right:0};
  for(const code of volume.strokes){
    if(!Number.isSafeInteger(code)||code<0||code>=3*2**24)return;
    const s=unpack(code);
    if(!validStart(grid,s)||!carve(grid,volume.seed,s))return;
  }
  if(volume.fall!==undefined){
    const code=volume.fall;
    if(!Number.isSafeInteger(code)||code<0||code>=3*2**24)return;
    const s=unpack(code);
    if(s.slope!==0||s.angle!==0||s.d<2||!validStart(grid,s))return;
    // Slide debris into the actual air cells on this level only.
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const key=cellKey(s.d+i,s.t+j),bits=grid.air.get(key)??0;
      const at=span(bits,levelY(s.h));
      if(at)grid.air.set(key,bits&~slab(levelAt(at.floor),levelAt(at.ceiling)));
    }
  }
  cache.set(volume,grid);
  return grid;
}

export function validVolume(v:Volume){
  return !!v&&typeof v==='object'&&!Array.isArray(v)&&
    Object.keys(v).length===(v.fall===undefined?2:3)&&
    Number.isInteger(v.seed)&&v.seed>=0&&v.seed<=0xffffffff&&
    Array.isArray(v.strokes)&&v.strokes.length>0&&v.strokes.length<=MAX_STROKES&&!!replay(v);
}
export function volumeGrid(v:Volume){
  const grid=cache.get(v)??replay(v);
  if(!grid)throw RangeError('Volume souterrain invalide');
  return grid;
}
export function voxelSample(v:Volume,d:number,t:number,y:number){
  const i=Math.floor(d/PITCH),j=Math.floor(t/PITCH);
  if(!inside(i,j))return;
  return span(volumeGrid(v).air.get(cellKey(i,j))??0,y);
}
export function volumeBounds(v:Volume){
  const grid=volumeGrid(v);
  return {length:grid.reach*PITCH,left:grid.left*PITCH,right:grid.right*PITCH};
}
export function fallAt(v:Volume){
  if(v.fall===undefined)return;
  const s=unpack(v.fall);
  return {d:(s.d+.5)*PITCH,t:(s.t+.5)*PITCH,y:levelY(s.h)};
}
type Aim={d:number;t:number;floor:number;yaw:number;pitch:number};
export function aimSlope(pitch:number){return pitch>.28?1:pitch<-.38?-1:0;}

/** Trace along the open passage rather than targeting a pocket behind
 * a pillar or above the current level. Follow one stair at a time. */
export function fallTarget(v:Volume,d:number,t:number,y:number,yaw:number){
  if(v.fall!==undefined)return;
  const u=Math.cos(yaw),w=Math.sin(yaw);
  for(let i=1;i<=16;i++){
    const x=d+u*i*.2,z=t+w*i*.2;
    if(x<0){
      if(Math.abs(z)>=3*PITCH||Math.abs(y-levelY(LEVEL))>.26)return;
      continue;
    }
    const hit=voxelSample(v,x,z,y);
    if(!hit||Math.abs(hit.floor-y)>.26)return;
    y=hit.floor;
    if(i===16&&x>=2*PITCH)
      return pack({d:Math.floor(x/PITCH),t:Math.floor(z/PITCH),angle:0,h:levelAt(y),slope:0});
  }
}

/** Edit by replacement so models, validation and render caches never
 * observe half an edit. Return a refusal without spending charge. */
export function editVolume(previous:Volume|undefined,p:Aim,seed:number,action:'carve'|'collapse'|'clear'):Volume|string{
  const {d,t,floor,yaw,pitch}=p;
  if(![d,t,floor,yaw,pitch].every(Number.isFinite))return 'Visée invalide';
  if(d>=FORWARD*PITCH||Math.abs(t)>=SIDE*PITCH||levelAt(floor)<0||levelAt(floor)>20)return 'Hors du volume de forage';
  if(previous?.fall!==undefined){
    if(action!=='clear')return 'Déblaye le passage avant de reprendre';
    const rock=fallAt(previous)!;
    if(Math.hypot(d-rock.d,t-rock.t,floor-rock.y)>4.8)return 'Approche des gravats à moins de 4,8 m';
    return {seed:previous.seed,strokes:previous.strokes};
  }
  if(action==='clear')return 'Le passage est dégagé';
  if(action==='collapse'){
    if(!previous)return 'Ouvre une cavité avant de détacher la roche';
    const fall=fallTarget(previous,d,t,floor,yaw);
    if(fall===undefined)return 'Vise un plafond dégagé à 3,2 m dans la cavité';
    return {...previous,fall};
  }
  if(d< -3)return 'Approche du front à moins de 3 m';
  if(d<0&&Math.cos(yaw)<.5)return 'Vise le fond de la galerie';
  const strokes=previous?.strokes??[];
  if(strokes.length>=MAX_STROKES)return 'Limite de 64 forages atteinte';
  const s={d:Math.floor(d/PITCH),t:Math.floor(t/PITCH),h:levelAt(floor),
    angle:Math.round(yaw*16/Math.PI)&31,slope:d<0?0:aimSlope(pitch)};
  const result={seed:previous?.seed??seed>>>0,strokes:[...strokes,pack(s)]};
  if(!validVolume(result))return 'Roche hors de portée ou passage déjà dégagé';
  return result;
}
