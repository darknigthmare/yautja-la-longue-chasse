import * as T from 'three';
import {bayInfo,type SpaceLog} from './space';
import {bayLimits,GATES} from './bayPilot';
import {BAY_CLEARANCE} from './launch';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {CLASSIC_HULL} from './hull';

// Brackets stay outside the hull envelope. Only corners and short ticks are
// lit so the pilot can still see the sill and the moving skids through them.
function gate(z:number,{dimensions}:FlagshipHullSpec){
  const limit=bayLimits(z),w=dimensions.beam/2+.84+limit.x,h=dimensions.height/2+.92+limit.y;
  const vertices:number[]=[];
  const thickness=Math.max(.052,w*.009);
  for(const a of [-1,1])for(const b of [-1,1]){
    function stroke(x:number,y:number,u:number,v:number,t=thickness){
      const size=Math.hypot(u-x,v-y);
      const dx=t*(v-y)/size,dy=t*(x-u)/size;
      vertices.push(a*(x+dx),b*(y+dy),0,a*(u+dx),b*(v+dy),0,a*(u-dx),b*(v-dy),0,
        a*(x+dx),b*(y+dy),0,a*(u-dx),b*(v-dy),0,a*(x-dx),b*(y-dy),0);
    }
    const cut=h*.32;
    stroke(w*.58,h,w-cut,h);
    stroke(w-cut,h,w,h-cut);
    stroke(w,h-cut,w,h*.34);
    stroke(w*.08,h,w*.14,h,thickness*.64);
    stroke(w,h*.07,w,h*.18,thickness*.64);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x84ffde,transparent:true,
    toneMapped:false,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
  mesh.name='bay-gate-'+Math.abs(z);
  mesh.position.set(0,BAY_CLEARANCE+dimensions.height/2,z);
  return mesh;
}
export class BayCorridor {
  readonly root=new T.Group();
  private gates:ReturnType<typeof gate>[];
  constructor(spec:FlagshipHullSpec=CLASSIC_HULL){
    this.gates=GATES.map(z=>gate(z,spec));
    this.root.name='manual-docking-corridor';
    this.root.visible=false;
    this.root.add(...this.gates);
  }
  update(log:SpaceLog,time:number){
    const b=log.berth?bayInfo(log):null;
    this.root.visible=!!b;
    if(!b)return;
    const retreat=log.berth==='exit'||log.berth==='guide';
    const next=this.gates.find(g=>g.position.z>b.z);
    for(const g of this.gates){
      const ahead=g.position.z-b.z;
      g.visible=ahead>=-3;
      if(!g.visible)continue;
      const active=g===next;
      const pulse=.5+.5*Math.sin(4*time-.04*ahead);
      g.material.color.setHex(retreat?0x78b7ff:active&&!b.safe?0xffab61:0x70ffda);
      g.material.opacity=(active?.74+.22*pulse:.32+.12*pulse)*Math.min(1,(ahead+3)/5);
    }
  }
  dispose(){
    for(const g of this.gates){g.geometry.dispose();g.material.dispose();}
    this.root.clear();this.root.removeFromParent();
  }
}
