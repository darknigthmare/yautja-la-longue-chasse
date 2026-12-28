import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import bodies from '../data/humanBodiesV1.json' with {type:'json'};
import looks from '../data/islesLivingLookV1.json' with {type:'json'};
import {humanDetailV1,humanRigV1,humanUrlV1,poseHumanV1,tintHumanV1,humanMotionV1,type HumanMotionV1,type HumanRigV1} from '../isles/islesHumanBodyV1.ts';
import {islesPersonLookV1,type IslesLivingLookRulesV1} from '../isles/islesLivingLookV1.ts';
import {platformHeight,side,tracks,type CitySurvey,type RoadPiece} from './planetObstacles.ts';
import {PlatformCrowd} from './platformCrowd.ts';
import {solid,streetPieces} from './streetLayout.ts';
import type {GroundPoint} from './osm.ts';
import type {Chart} from './planetGrid.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {Passer} from './planetCrossings.ts';

/** Streets nobody walks along, the pace in m/s, and how far from the eye people are kept. */
const noWalk=new Set(['motorway','trunk','motorway_link','trunk_link']);
export const strolling={pace:1.32,hurry:3.6,reach:78,startle:13} as const;
/** One person on the pavement: always on the same side of the street, so they go round the block. */
export type Stroller={seed:number;x:number;z:number;heading:number;pace:number;piece:RoadPiece;back:boolean;hand:1|-1;s:number;hurry:number};
const node=(p:GroundPoint)=>Math.round(p.x*20)+','+Math.round(p.z*20);
const random=(i:number)=>((Math.imul(i^0x51f3,2654435761)>>>0)/4294967296);

/** Ways of the street by the point they start or end at. */
export function footways(roads:Iterable<RoadPiece>){
  const ends=new Map<string,RoadPiece[]>(),all=new Set<RoadPiece>();
  for(const r of roads){
    if(all.has(r)||r.deck||noWalk.has(r.kind)||tracks.has(r.kind)||r.length<.25)continue;all.add(r);
    for(const p of [r.a,r.b]){const k=node(p),l=ends.get(k);if(l)l.push(r);else ends.set(k,[r]);}
  }
  return {ends,all:[...all]};
}
type Ways=ReturnType<typeof footways>;
const along=(w:Pick<Stroller,'piece'|'back'>)=>{const {a,b,length}=w.piece,k=w.back?-1:1;return {dx:(b.x-a.x)/length*k,dz:(b.z-a.z)/length*k};};
/** The point of the pavement a walker makes for: as far from the carriageway as the houses allow. */
export function footing(w:Stroller,data:Pick<CitySurvey,'roof'>):GroundPoint{
  const {piece,back,s,hand}=w,{a,b,length,left,right,radius,width}=piece,t=Math.max(0,Math.min(1,(back?length-s:s)/length));
  const nx=(left.x+(right.x-left.x)*t)*(back?-1:1)*hand,nz=(left.z+(right.z-left.z)*t)*(back?-1:1)*hand;
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,path=width<4.5||piece.kind==='pedestrian',own=random(w.seed*3+1);
  if(path){const off=radius*(.15+.6*own);return {x:x+nx*off,z:z+nz*off};}
  for(const off of [radius+.75+.9*own,radius+.55]){const p={x:x+nx*off,z:z+nz*off};if(data.roof(p.x,p.z,.32)===null)return p;}
  return {x:x+nx*(radius-.3),z:z+nz*(radius-.3)};
}
/** At a corner the walker keeps the houses on the same side, so no street is crossed; at a dead end they come back. */
export function corner(w:Stroller,ways:Ways){
  const {dx,dz}=along(w),end=w.back?w.piece.a:w.piece.b,k=node(end);let best:{piece:RoadPiece;back:boolean}|undefined,rank=-9;
  for(const piece of ways.ends.get(k)??[]){
    if(piece===w.piece)continue;const back=node(piece.a)!==k,o=along({piece,back});
    // Turn toward the side the walker keeps to (the right normal is +hand), from -pi to pi.
    const turn=Math.atan2(dx*o.dz-dz*o.dx,dx*o.dx+dz*o.dz)*w.hand;
    if(turn>rank){rank=turn;best={piece,back};}
  }
  w.s=0;
  if(best){w.piece=best.piece;w.back=best.back;}else w.back=!w.back;
}

type Body={name:string;group:T.Group;rig:HumanRigV1;mats:T.MeshStandardMaterial[];motion:HumanMotionV1;stride:number;owner:number;used:boolean};

/** The people of the towns: those of the pavements, and those the crossings send. */
export class StreetPeople{
  readonly walkers:Stroller[]=[];
  /** Those who wait for a train. */
  readonly crowd=new PlatformCrowd();
  readonly stats={people:0,drawn:0};
  /** Bodies at once. */
  most=8;
  private readonly files=new Map<string,T.Group|null>();
  private readonly pool:Body[]=[];
  private ways:Ways=footways([]);
  private data?:CitySurvey;
  private at='';
  private seed=0;
  private gone=false;
  private failed=false;
  /** The crossings keep their plain figures until bodies are there. */
  get ready(){return [...this.files.values()].some(Boolean);}

  clear(){this.walkers.length=0;this.crowd.clear();this.data=undefined;this.at='';for(const b of this.pool){b.group.removeFromParent();b.owner=-1;}}
  /** Moves everyone. Kept apart from the drawing so that it can be played without a page. */
  walk(f:Pick<PlanetFrame,'onFoot'|'cloak'>,data:CitySurvey,eye:GroundPoint,ship:GroundPoint|null,dt:number,night=0){
    const i=Math.floor(eye.x/side),j=Math.floor(eye.z/side),at=i+','+j;
    if(this.data!==data||this.at!==at){
      if(this.data!==data)this.walkers.length=0;
      this.data=data;this.at=at;const roads:RoadPiece[]=[];
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)roads.push(...data.square(i+a,j+b)?.roads??[]);
      this.ways=footways(roads);
    }
    const {walkers,ways}=this,far=(p:GroundPoint)=>Math.hypot(p.x-eye.x,p.z-eye.z),all=Math.round(this.most*(1-.6*night));
    this.crowd.wait(data,eye,ship,f.onFoot&&!f.cloak,Math.ceil(all*.6),dt);
    const want=all-this.crowd.people.length,first=!walkers.length;
    for(let k=walkers.length;k--;)if(far(walkers[k])>strolling.reach+12||walkers.length>want)walkers.splice(k,1);
    for(let tries=0;tries<10&&walkers.length<want&&ways.all.length;tries++){
      const seed=++this.seed,piece=ways.all[Math.floor(random(seed)*ways.all.length)],mid={x:(piece.a.x+piece.b.x)/2,z:(piece.a.z+piece.b.z)/2};
      if(far(mid)>strolling.reach||!first&&far(mid)<30)continue;
      const w:Stroller={seed,piece,back:random(seed+91)<.5,hand:random(seed+57)<.5?1:-1,s:piece.length*random(seed+23),x:0,z:0,heading:0,pace:0,hurry:0};
      const p=footing(w,data);if(far(p)<4||ship&&Math.hypot(p.x-ship.x,p.z-ship.z)<12||data.roof(p.x,p.z,.3)!==null||walkers.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<1.4))continue;
      const {dx,dz}=along(w);w.x=p.x;w.z=p.z;w.heading=Math.atan2(dx,dz);walkers.push(w);
    }
    if(dt>0)for(const w of walkers){
      const near=far(w);
      // An unveiled hunter in the street: they turn their back and run.
      if(f.onFoot&&!f.cloak&&near<strolling.startle){
        const {dx,dz}=along(w);if(!w.hurry&&(eye.x-w.x)*dx+(eye.z-w.z)*dz>0){w.back=!w.back;w.hand=-w.hand as 1|-1;w.s=w.piece.length-w.s;}
        w.hurry=7;
      }
      w.hurry=Math.max(0,w.hurry-dt);
      const pace=w.hurry?strolling.hurry:strolling.pace*(.85+.3*random(w.seed+11));
      let to=footing(w,data);
      for(let k=0;k<6&&Math.hypot(to.x-w.x,to.z-w.z)<1.1;k++){w.s+=1.2;if(w.s>=w.piece.length)corner(w,ways);to=footing(w,data);}
      const gap=Math.hypot(to.x-w.x,to.z-w.z)||1;let dx=(to.x-w.x)/gap,dz=(to.z-w.z)/gap,slow=1;
      if(gap>14){w.x=to.x;w.z=to.z;}
      for(const o of walkers)if(o!==w){
        const ox=o.x-w.x,oz=o.z-w.z,d=Math.hypot(ox,oz);if(d>1.3||d<.01||ox*dx+oz*dz<0)continue;
        // Each keeps to the right of the one they meet.
        dx-=dz*.55;dz+=dx*.55;slow=.75;
      }
      const ex=eye.x-w.x,ez=eye.z-w.z;if(f.onFoot&&near<1.1&&ex*dx+ez*dz>0)slow=0;
      w.pace+=(pace*slow-w.pace)*Math.min(1,dt*4);
      let turn=Math.atan2(dx,dz)-w.heading;turn-=Math.round(turn/(2*Math.PI))*2*Math.PI;w.heading+=turn*Math.min(1,dt*6);
      const n=Math.hypot(dx,dz)||1;let x=w.x+dx/n*w.pace*dt,z=w.z+dz/n*w.pace*dt;
      for(const p of streetPieces(data,Math.floor(x/side),Math.floor(z/side))){
        const keep=(solid[p.kind]??0)+.3,d=Math.hypot(x-p.x,z-p.z);if(keep<=.3||d>=keep||d<.001)continue;
        // Round the pole rather than against it.
        const gx=(x-p.x)/d,gz=(z-p.z)/d,s=gx*-dz+gz*dx<0?-1:1;x=p.x+gx*keep-dz*s*w.pace*dt*.8;z=p.z+gz*keep+dx*s*w.pace*dt*.8;
      }
      w.x=x;w.z=z;
    }
  }

  private body(name:string,owner:number):Body|undefined{
    const had=this.pool.find(b=>b.owner===owner&&b.name===name);if(had)return had;
    const source=this.files.get(name);
    if(source===undefined){
      this.files.set(name,null);
      new GLTFLoader().loadAsync(humanUrlV1(name)).then(g=>{if(!this.gone)this.files.set(name,g.scene);},()=>{this.failed=true;});
    }
    if(!source)return;
    let b=this.pool.find(o=>o.name===name&&o.owner<0);
    if(!b){
      const group=clone(source) as T.Group,rig=humanRigV1(group);if(!rig)return;
      b={name,group,rig,mats:[],motion:{},stride:0,owner,used:false};this.pool.push(b);
    }
    // A body changes clothes with the person it is lent to.
    const look=islesPersonLookV1('passant','spee-'+owner,false,looks as unknown as IslesLivingLookRulesV1),fresh=new Map<T.Material,T.MeshStandardMaterial>();
    b.mats.forEach(m=>m.dispose());
    b.group.traverse(o=>{const mesh=o as T.Mesh;if(!mesh.isMesh)return;const was=(mesh.userData.plain??=mesh.material) as T.MeshStandardMaterial;let m=fresh.get(was);if(!m){m=tintHumanV1(was.clone(),look);fresh.set(was,m);}mesh.material=m;});
    b.mats=[...fresh.values()];b.group.scale.set(look.scale*look.build,look.scale,look.scale*look.build);b.motion={};b.stride=random(owner);b.owner=owner;return b;
  }
  /** Shows them, in the frame of the survey. */
  update(f:PlanetFrame,data:CitySurvey,chart:Chart,parent:T.Group,passers:readonly Passer[],dt:number,night:number){
    const eye=data.locate(f.lat,f.lon),ship=f.ship?data.locate(f.ship.lat,f.ship.lon):null;
    this.walk(f,data,eye,ship,dt,night);
    this.stats.people=this.walkers.length+this.crowd.people.length;this.stats.drawn=0;
    if(typeof document==='undefined'||this.failed&&!this.ready)return;
    for(const b of this.pool)b.used=false;
    const show=(id:number,x:number,y:number,z:number,heading:number)=>{
      const away=Math.hypot(x-eye.x,f.agl,z-eye.z);if(away>120||this.stats.drawn>=this.most+8)return;
      const b=this.body(bodies.civil[Math.floor(random(id+5)*bodies.civil.length)],id);if(!b)return;
      b.used=true;this.stats.drawn++;if(b.group.parent!==parent)parent.add(b.group);
      b.group.visible=true;b.group.position.set(x,y,z);b.group.rotation.set(0,heading,0);
      const pose=humanMotionV1(b.motion,{x,z},dt);b.stride=(b.stride+dt*pose.stride)%1024;
      humanDetailV1(b.rig,away);if(dt>0||!b.motion.speed)poseHumanV1(b.rig,pose,b.stride,f.time+id,false);
      for(const m of b.mats){m.emissive.setHex(f.thermal?0xd8701c:0);m.emissiveIntensity=f.thermal?1:0;m.color.setHex(f.thermal?0x604020:0xffffff);}
    };
    for(const w of this.walkers){const p=chart.project(w.x,w.z);if(!p.wet)show(w.seed,p.x,p.y+.06,p.z,w.heading);}
    for(const w of this.crowd.people){const p=chart.project(w.x,w.z);show(300000+w.seed,p.x,p.y+platformHeight,p.z,w.heading);}
    for(const p of passers)show(100000+p.seed,p.x,p.y,p.z,p.heading);
    for(const b of this.pool)if(!b.used){b.group.visible=false;b.owner=-1;}
  }
  dispose(){this.gone=true;this.clear();for(const b of this.pool)b.mats.forEach(m=>m.dispose());this.pool.length=0;
    for(const g of this.files.values())g?.traverse(o=>{const m=o as T.Mesh;if(m.isMesh)m.geometry.dispose();});this.files.clear();}
}
