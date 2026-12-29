import * as T from 'three';
import {cellSize} from './grassBlades.ts';
import {bed,type Bed} from './earthFloor.ts';

type Meadow={tall:number;full:number;tint:number;straw:number;flowers:number;wide:number};
const tuft=(tall:number,full:number,tint:number,straw:number,flowers:number,wide=1):Meadow=>
  ({tall,full,tint,straw,flowers,wide});

export const meadows:Partial<Record<Bed,Meadow>>={
  [bed.pasture]:tuft(.39,.90,0x829342,.12,.87),
  [bed.moss]:tuft(.30,.87,0x527035,.05,.22,1.3),
  [bed.litter]:tuft(.32,.68,0x797936,.43,.22,1.13),
  [bed.marsh]:tuft(.68,.92,0x708435,.13,.14,1.28),
  [bed.straw]:tuft(.62,.85,0xaa914c,.64,.14,.94),
  [bed.steppe]:tuft(.28,.71,0x9a8b51,.38,.48,.87),
  [bed.crust]:tuft(.39,.66,0xa78b4b,.72,.03,.87),
  [bed.laterite]:tuft(.48,.65,0xac8944,.74,.03,.91),
  [bed.scree]:tuft(.19,.36,0x7d7c4e,.32,.27,.87),
};

const tau=2*Math.PI;
const frac=(s:number)=>s-Math.floor(s);
const hash=(n:number)=>frac(Math.sin(n*91.7+13.1)*24634.6345);
/** The two hemispheres ripen half a year apart. Use evergreen cover
 * near the equator and a shorter growing period in the north/south. */
export function grassSeason(lat:number,jd:number){
  const shift=Math.sign(lat)*Math.sin(tau*(jd-2451545-79)/365.2422);
  const amplitude=T.MathUtils.smoothstep(Math.abs(lat),14,64);
  return {growth:1-.63*amplitude*(1-T.MathUtils.smoothstep(shift,-.79,.38)),
    faded:amplitude*(1-T.MathUtils.smoothstep(shift,-.68,.22)),
    blossom:1-amplitude*(1-T.MathUtils.smoothstep(shift,-.27,.49))};
}

/** Three nested populations. Shared blades retain identical roots, rank,
 * curl and bearing on either side of the LOD boundary. The outer patch
 * carries just the strongest roots. The innermost bears seeds and flowers. */
export function tuftGeometry(lod:0|1|2){
  const g=new T.InstancedBufferGeometry();
  const root:number[]=[],shape:number[]=[],detail:number[]=[],index:number[]=[];
  const strands=[768,256,64][lod],rows=3-lod;
  for(let i=0;i<strands;i++){
    const clump=i%128,seed=hash(i+.617),a=tau*hash(clump+.187)+(i>>7)*2.399963;
    const spread=(i<128?0:.012+.053*hash(i+.39))/cellSize;
    const x=frac(hash(clump)+Math.cos(a)*spread),z=frac(hash(clump+.313)+Math.sin(a)*spread);
    const rank=(i+.5)/768;
    const put=(side:number,t:number,part=0,dx=0,dz=0)=>{
      root.push(x,z,rank);
      shape.push(side,t,a,seed);
      detail.push(part,dx,dz);
      return root.length/3-1;
    };
    for(let r=0;r<=rows;r++){
      const v=put(r===rows?0:-1,r/rows);
      if(r===rows)continue;
      put(1,r/rows);
      index.push(v,v+1,v+2);
      if(r<rows-1)index.push(v+1,v+3,v+2);
    }
    if(lod||i>=40)continue;
    const flower=i%3===0;
    // Slender stem with a closed base and the tip shared by the petals.
    const type=flower?5:1;
    const stem=put(-1,0,type);
    put(1,0,type);put(-1,1,type);put(1,1,type);
    index.push(stem,stem+1,stem+2,stem+1,stem+3,stem+2);
    if(flower){
      const heart=put(0,1,3);
      for(let j=0;j<6;j++){
        const angle=j*tau/6,dx=Math.cos(angle),dz=Math.sin(angle);
        const v=put(-1,1,4,dx*.66-dz*.31,dz*.66+dx*.31);
        put(0,1,4,dx,dz);put(1,1,4,dx*.66+dz*.31,dz*.66-dx*.31);
        index.push(heart,v,v+1,heart,v+1,v+2);
      }
    }else{
      // Staggered pairs of short, angled spikelets.
      for(let j=0;j<9;j++){
        const t=.79+.022*j,side=j%2===0?1:-1;
        const v=put(0,t,2);
        put(side,t+.033,2,side*.54,0);put(side,t+.068,2,side*.67,.21);
        index.push(v,v+1,v+2);
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(root,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(root.map((_,i)=>i%3===1?1:0),3));
  g.setAttribute('shape',new T.Float32BufferAttribute(shape,4));
  g.setAttribute('detail',new T.Float32BufferAttribute(detail,3));
  g.setIndex(index);
  return g;
}

/** The six most recent footfalls, at a constant stride even if the
 * update rate varies. Only a temporary lean is left on the living ground. */
export class Tread{
  readonly marks=Array.from({length:6},()=>new T.Vector4());
  private x=NaN;
  private z=NaN;
  private cursor=0;
  private time=0;
  clear(){
    this.x=this.z=NaN;this.cursor=0;
    for(const mark of this.marks)mark.w=0;
  }
  step(x:number,z:number,time:number,onFoot:boolean){
    const dx=x-this.x,dz=z-this.z,d=Math.hypot(dx,dz);
    if(!onFoot||!Number.isFinite(d)||d>4.5||time<this.time){
      this.clear();this.time=time;
      if(onFoot){this.x=x;this.z=z;}
      return;
    }
    for(const mark of this.marks)mark.w=Math.max(0,mark.w-(time-this.time)/3.2);
    this.time=time;
    const stride=.66;
    if(d<stride)return;
    const u=dx/d,v=dz/d;
    for(let i=stride;i<=d;i+=stride){
      this.x+=u*stride;this.z+=v*stride;
      const side=this.cursor%2 ? .13 : -.13;
      this.marks[this.cursor].set(this.x-v*side,u,this.z+u*side,1);
      this.cursor=(this.cursor+1)%this.marks.length;
    }
  }
}
