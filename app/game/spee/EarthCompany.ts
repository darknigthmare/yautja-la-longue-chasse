import * as T from 'three';
import {localDepth,type Marsh} from './earthShallows';
import {EarthHerd} from './EarthHerd';
import {makeFigure} from './FieldFigures';
import {fieldWardrobe,type FieldMember} from './earthCast';
import {distance,towards,type Contact} from './fieldActors';
import type {FieldXY} from './fieldAtlas';
import type {PlanetFrame} from './planetFrame';
import type {LatLon} from './planetGeodesy';
import type {Chart} from './planetGrid';

const {cos,sin,atan2}=Math;
const {clamp,damp}=T.MathUtils;
type Motion={at:T.Vector3;last:T.Vector3;distance:number;turn:number;hp:number;hit:number;down:number};
type Body=NonNullable<ReturnType<EarthHerd['takeNamed']>>;
type Actor=ReturnType<typeof makeFigure>;

const normalHeat=new T.Color(1,.4,.06),coldHeat=new T.Color(.17,.089,.29);

export type StageFrame={
  origin:Chart;
  project:(at:LatLon)=>T.Vector3;
  pilot:FieldXY;
  view:PlanetFrame;
  flood?:{sheet:Marsh;level:number};
};

/** The tip of the muzzle rests on the point used to resolve melee. An
 * adult saltwater crocodile would be halfway through the hunter if it were
 * centred at the cue. Long tails trail behind, independently of weapon reach. */
export function preyPivot(at:FieldXY,turn:number,b:Body,size:number){
  const reach=(b.neck.long*cos(b.neck.rise)+b.bones.get('neck')!.position.z+b.nose.long*cos(b.nose.rise))*size;
  return {x:at.x-sin(turn)*reach,z:at.z+cos(turn)*reach};
}

export class EarthCompany{
  readonly root=new T.Group();
  readonly herd=new EarthHerd();
  private motions=new Map<string,Motion>();
  private figures=new Map<string,Actor>();
  private medallions=new Map<string,T.Mesh>();
  private tooth=new T.ConeGeometry(.045,.164,7);
  private ivory=new T.MeshStandardMaterial({color:0xffe6be,roughness:.55});
  private model=new T.Object3D();
  constructor(){
    this.root.name='Compagnie de terrain';
    this.root.add(this.herd.root);
  }

  update(members:FieldMember[],stage:StageFrame){
    const {view:f,project,pilot}=stage,dt=Math.min(.12,f.dt);
    this.herd.begin();
    const seen=new Set<string>();
    for(const m of members){
      const target=project(m.at),q=m.clash,hp=q?.h.targetHealth??0;
      const d=distance(target,pilot);
      if(d>160){if(d<320&&m.skin)this.herd.preload(m.skin);continue;}
      let w=this.motions.get(m.id);
      if(!w){
        const turn=m.face??atan2(pilot.x-target.x,target.z-pilot.z);
        w={at:target.clone(),last:target.clone(),distance:0,turn,hp,hit:0,down:Number(!!m.hurt)};
        this.motions.set(m.id,w);
      }
      seen.add(m.id);
      w.last.copy(w.at);
      const change=target.distanceTo(w.at);
      // The target of a duel moves on its native clock, followers move
      // between their actual stations without jumping five metres per order.
      if(m.clash||change<.004)w.at.copy(target);
      else w.at.lerp(target,Math.min(1,dt*(m.role==='companion'?6.9:4.7)/change));
      const stride=distance(w.at,w.last);
      const heading=stride>.009&&!m.clash?atan2(w.at.x-w.last.x,w.last.z-w.at.z):
        m.face??atan2(pilot.x-w.at.x,w.at.z-pilot.z);
      if(!m.hurt){
        const delta=atan2(sin(heading-w.turn),cos(heading-w.turn));
        w.turn+=delta*(1-Math.exp(-dt*13));
      }
      w.distance+=stride;
      w.hit=w.hp>hp?.34:Math.max(0,w.hit-dt);w.hp=hp;
      w.down=damp(w.down,Number(!!m.hurt),8,dt);
      if(m.skin){
        const b=this.herd.takeNamed(m.id,m.skin);
        if(b)this.beast(b,m,w,stage,d,stride);
      }else this.person(m,w,stage,stride);
    }
    this.herd.end();
    for(const [id,body] of this.figures)if(!seen.has(id))body.root.visible=false;
    for(const [id,medal] of this.medallions)if(!seen.has(id))medal.visible=false;
    for(const id of this.motions.keys())if(!seen.has(id))this.motions.delete(id);
  }

  private person(m:FieldMember,w:Motion,stage:StageFrame,stride:number){
    const {pilot,view:f,origin}=stage;
    const q=m.clash,warning=q?.warning,wind=q?.attack??0;
    let actor=this.figures.get(m.id);
    const ranged=!m.look&&!m.unarmed;
    if(!actor){
      const {attire,height}=fieldWardrobe(m);
      actor=makeFigure(this.root,{id:m.id,name:m.name,height,width:.62,ranged,speed:2.4,
        kind:m.look?'common--bad-blood-scout':'common--colonial-patrol'},attire);
      this.figures.set(m.id,actor);
    }
    const {x,z}=w.at;
    const face=m.face!==undefined||stride>.005&&!q?w.turn-Math.PI/2:towards(w.at,pilot);
    const a:Contact={x,z,hp:Number(!m.hurt),target:pilot,face,scanned:null,hit:Math.round(w.hit*61),
      state:m.hurt?'down':warning?wind>.44?'recover':'warn':q?.h.opening?'recover':'patrol',
      timer:warning?wind>.44?(ranged?95:72)-(wind-.44)*21:(ranged?49:37)*(1-q.t):0};
    actor.show(a,pilot,true,(x,z)=>origin.project(x,z).y,f.time,Math.min(.1,f.dt),m);
    if(m.role==='companion'){
      let medal=this.medallions.get(m.id);
      if(!medal){medal=new T.Mesh(this.tooth,this.ivory);this.root.add(medal);this.medallions.set(m.id,medal);}
      medal.visible=!!m.bringing&&actor.root.visible;
      medal.position.set(x+sin(w.turn)*.186,actor.root.position.y+(m.size??2)*.646,z-cos(w.turn)*.186);
      medal.rotation.set(.16,-w.turn,Math.PI+.09*sin(f.time*3));
    }
  }

  private beast(b:Body,m:FieldMember,w:Motion,stage:StageFrame,d:number,stride:number){
    const {view:f,origin}=stage,skin=m.skin!;
    const reptile=skin==='vieux-fitzroy'||skin==='caiman'||skin==='alligator';
    const serpent=skin==='python'||skin==='anaconda';
    const q=m.clash,dt=f.dt,v=f.time,down=w.down;
    const brace=q?.warning&&q.cue==='guard'?sin(q.t*Math.PI):0;
    const lunge=q?.attack??0,wave=lunge*(1-lunge)*4;
    const size=m.size??1;
    const hip=b.legs[0]?.hip.position.y??.27;
    const strideLength=Math.max(.31,hip*2.08);
    const pace=w.distance*Math.PI*2/strideLength;
    const speed=clamp(stride/(Math.max(.002,dt)*2.1),0,1)*(1-down);
    const offset=m.head?preyPivot(w.at,w.turn,b,size):w.at;
    const heading=w.turn,c=cos(heading),s=sin(heading);
    const ground=(ahead:number,side:number)=>origin.project(offset.x+(s*ahead+c*side)*size,offset.z+(-c*ahead+s*side)*size).y;
    const y=ground(0,0),slope=d<45?Math.atan2(ground(.54,0)-ground(-.54,0),1.08*size):0;
    const wet=stage.flood;
    const depth=wet&&serpent?localDepth(wet.sheet,m.at,wet.level)/size:0;
    const tilt=clamp(slope,-.42,.42)*(1-clamp(depth*6,0,1))+
      (serpent||reptile?0:.15*wave-.13*brace);
    const roll=reptile&&q?.cue==='danger'&&q.warning?T.MathUtils.smootherstep(q.t,.34,.99)*Math.PI*2:0;
    this.model.position.set(offset.x,y,offset.z);
    this.model.rotation.set(0,-heading,0);
    this.model.scale.setScalar(size);
    this.model.updateMatrix();
    b.group.name=m.name;
    const weight=hip*(.012*sin(v*2)+.025*speed*sin(2*pace)-.22*brace-.052*w.hit);
    const rise=serpent?Math.max(0,depth-b.neck.y*.97)+.007*sin(4*v):weight-hip*.55*down;
    const steps=b.legs.map((leg,i)=>{
      const phase=pace+(i===0||i===3?0:Math.PI);
      const ahead=Math.sin(phase)*speed*hip*.35;
      const floor=d<29?(ground(leg.z+ahead,leg.hip.position.x)-y)/size:0;
      return {ahead,height:floor+Math.max(0,cos(phase))*speed*hip*.24};
    });
    this.herd.pose(b,{matrix:this.model.matrix,level:d<22?0:d<64?1:2,steps,tilt,rise,
      neck:(.033*sin(v*2.4)-.21*brace-.17*wave-w.hit*.3)*(1-down),head:.047*sin(v*1.72)+.32*lunge,
      yaw:.135*sin(1.7*v)*(1-lunge),graze:0,run:speed*.48,wave:v*2.86,youth:0,tone:1,frost:0,
      heat:f.thermal?skin==='nuit-ronde'||reptile||serpent?coldHeat:normalHeat:null});
    const root=b.bones.get('root')!;
    root.rotation.z=down*1.33+roll;
    // Rotate about the shoulder, not the soles of the feet.
    root.position.y+=hip*(1-cos(root.rotation.z));
    if(reptile){
      b.bones.get('jaw')!.rotation.x=.071+.062*sin(v*1.43)+.57*wave;
      for(let i=0;i<4;i++){
        const tail=b.bones.get(i?'tail'+i:'tail')!;
        tail.rotation.set(0,(.072+speed*.11)*sin(2.31*v-i*.85),0);
      }
    }
    if(serpent){
      // These two rigs use independent vertebrae under root. Raise just
      // the front third, keeping the tail and belly on the surface.
      const rear=(.129+.16*brace+.144*wave+.024*sin(v*1.42))*(1-down);
      const neck=b.bones.get('neck')!;
      neck.position.y=b.neck.y+rear;
      neck.rotation.x=-.14-.35*wave;
      for(let i=0;i<7;i++){
        const joint=b.bones.get('s'+i)!;
        joint.position.y=b.neck.y*1.64+rear*(i===6?.49:i===5?.12:0);
        joint.rotation.y=(.105+.14*speed)*sin(i*.94-3.7*v);
      }
    }
  }
  dispose(){
    this.herd.dispose();
    for(const actor of this.figures.values())actor.dispose();
    this.tooth.dispose();this.ivory.dispose();
    this.medallions.clear();this.figures.clear();this.motions.clear();this.root.clear();this.root.removeFromParent();
  }
}
