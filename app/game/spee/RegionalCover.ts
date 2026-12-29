import type {ExoChart} from './ExoGround';
import {cellX,cellZ,cellCode,highlands,pitch,sceneryCell,type Scenery} from './regionalScenery';
import type {ReserveCountry} from './exoReserve';

export type Placed={s:Scenery;h:number;grade?:{x:number;z:number}};
const rings:{i:number;j:number;r:number}[]=[];
for(let i=-11;i<=11;i++)for(let j=-11;j<=11;j++){
  const r=i*i+j*j;
  if(r<=121)rings.push({i,j,r});
}
rings.sort((a,b)=>a.r-b.r);

/** The same cells stay warm when the camera turns through 180°. Store
 * exact ground elevations once per cell. They must come from the physical
 * terrain, not the flat datum of the nearest destination. */
export class RegionalCover{
  private readonly sky=new Map<string,Placed>();
  readonly loaded=new Map<number,Placed[]>();
  private x=Infinity;
  private z=Infinity;
  private pending:number[]=[];
  private head=0;
  private at(s:Scenery,k:ReserveCountry,chart:ExoChart){
    return {s,h:chart.terrain.sample(k.point(s.x,s.z))};
  }
  /** Two neighbouring heights orient low pieces and the contact
   * shadow. Only probe once when entering the detailed radius. */
  private incline(p:Placed,k:ReserveCountry,chart:ExoChart){
    const s=p.s,r=Math.min(1.3,s.width*.31);
    const slope=(x:number,z:number)=>Math.max(-.71,Math.min(.71,(chart.terrain.sample(k.point(x,z))-p.h)/r));
    p.grade={x:slope(s.x+r,s.z),z:slope(s.x,s.z+r)};
  }
  update(k:ReserveCountry,chart:ExoChart,x:number,y:number,z:number,draw:(p:Placed,d2:number)=>void){
    if(y<920){
      for(const {s} of highlands(k)){
        const d=(s.x-x)**2+(s.z-z)**2+y*y;
        if(d>840**2)continue;
        let item=this.sky.get(s.id);
        if(!item){item=this.at(s,k,chart);this.sky.set(s.id,item);}
        draw(item,d);
      }
    }
    const a=cellX(x),b=cellZ(z);
    if(y>145){
      if(this.loaded.size){this.loaded.clear();this.x=Infinity;}
      return;
    }
    if(this.x!==a||this.z!==b){
      const keep=new Set<number>();
      this.pending.length=this.head=0;
      for(const {i,j} of rings){
        const code=cellCode(a+i,b+j);
        keep.add(code);
        if(!this.loaded.has(code))this.pending.push(i,j);
      }
      for(const code of this.loaded.keys())if(!keep.has(code))this.loaded.delete(code);
      this.x=a;this.z=b;
    }
    // A normal walking step adds one strip. A flight or import may
    // require the entire disc. Limit even a cold start to 32 cells.
    const end=Math.min(this.head+64,this.pending.length);
    for(;this.head<end;this.head+=2){
      const i=a+this.pending[this.head],j=b+this.pending[this.head+1],key=cellCode(i,j);
      this.loaded.set(key,sceneryCell(k,i,j).map(s=>this.at(s,k,chart)));
    }
    const range=(pitch*9.5)**2;
    for(const entries of this.loaded.values())for(const p of entries){
      const d=(p.s.x-x)**2+(p.s.z-z)**2+y*y;
      if(d<range){
        if(!p.grade&&d<48**2)this.incline(p,k,chart);
        draw(p,d);
      }
    }
  }
  clear(){
    this.sky.clear();this.loaded.clear();this.x=Infinity;this.pending.length=0;this.head=0;
  }
}
