import * as T from 'three';
import {Panels} from './Panels';
import {clanDeck,fixtures,openHatch} from './clanDeck';
import {weaponModel,wristModel} from './ExoArsenalModels';
import {launcherModel} from './ExoLauncherModels';
import type {ArmSlot,Loadout} from './exoArsenal';
import type {ShipLife} from './shipLife';

const {plant,service:d}=clanDeck;
const steel=0x51616d,iron=0x2d353d,coal=0x13181f,gold=0xbd8050,mint=0x79f6dc,amber=0xffac55;
const {PI}=Math;

// The shell, casings and cladding share two draw calls per wing. Only
// moving leaves, gauge needles, loaded arms and machinery are separate.
function wing(s:number){
  const b=new Panels(),box=b.box.bind(b),L=plant.end-d.end,X=s*(d.end+L/2);
  const mid=(d.front+d.back)/2,depth=d.back-d.front,hue=s<0?mint:amber;
  for(const y of [-.1,d.high+.1])box(iron,X,y,mid,L,.2,depth);
  box(iron,s*plant.end,d.high/2,mid,.26,d.high,depth);
  for(const z of [d.front,d.back]){
    box(coal,X,d.high/2,z,L,d.high,.24);
    const dir=z===d.front?1:-1;
    for(let i=0;i<18;i++){
      const x=s*(d.end+.45+i*.89);
      box(steel,x,2,z+dir*.14,.83,3.98,.14);
      for(let j=0;j<6;j++)box(iron,x,1.12+j*.38,z+dir*.24,.65,.3,.13);
      box(hue,x,3.55,z+dir*.23,.66,.05,.05,true);
      box(steel,x,3.99,mid,.12,.17,depth);
      box(coal,x,.007,mid,.04,.01,depth);
    }
    for(const n of [d.end,plant.divider,...(s===1?[plant.outer]:[])]){
      const edge=d.z-dir*d.half;
      box(iron,n*s,d.high/2,(z+edge)/2,plant.seal*2,d.high,Math.abs(edge-z));
      box(steel,n*s,1.79,edge,.49,3.58,.22);
      box(hue,n*s,1.83,edge+dir*.12,.34,2.9,.04,true);
      box(steel,n*s,3.81,d.z-dir*d.half/2,.5,.58,d.half);
    }
    for(let k=0;k<23;k++)box(hue,s*(d.end+.37+k*.7),.015,d.z+dir*.99,.47,.02,.048,true);
  }
  for(const {room,x,z,w,d:deep} of fixtures){
    if(x*s<0)continue;
    box(coal,x,.42,z,w,.84,deep);box(steel,x,.84,z,w+.02,.14,deep);
    box(hue,x,.66,z+deep/2,w-.3,.041,.045,true);
    if(room==='armory'){
      box(coal,x,1.94,z-.43,w,2.36,.18);
      for(let i=-2;i<=2;i++)box(gold,x+i*1.14,1.97,z-.29,.069,2.35,.17);
      for(let i=0;i<4;i++)box(mint,x+(i-1.5)*1.14,3.08,z-.21,.81,.032,.15,true);
    }else if(room==='archives'){
      for(let i=-1;i<=1;i++){
        const sx=x+i*1.73;
        box(coal,sx,2,z-.18,1.64,1.9,.19);
        for(let j=0;j<7;j++){
          const len=.21+.08*((j*5+i+7)%12);
          box(j===0?amber:mint,sx-.6+len/2,2.72-j*.21,z-.066,len,.043,.025,true);
        }
      }
      for(let j=0;j<3;j++)b.add(new T.TorusGeometry(.24+j*.075,.013,5,36).rotateX(.75*j),mint,x,1.48,z+.63,true);
    }else if(room==='engine'){
      for(const dx of [-1.4,0,1.4]){
        b.add(new T.CylinderGeometry(.42,.42,2.88,16),iron,x+dx,2.32,z);
        for(let j=0;j<14;j++)b.add(new T.TorusGeometry(.46,.064,6,24).rotateX(PI/2),j%3?steel:amber,x+dx,1.11+j*.19,z,j%3===0);
        b.beam(gold,[x+dx,3.48,z],[x+dx,3.72,z+1.12],.19);
      }
    }else{
      b.add(new T.CylinderGeometry(.89,.89,.26,32).rotateX(PI/2),coal,x,1.94,z);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        box(gold,x+.74*Math.sin(a),1.94+.74*Math.cos(a),z+.16,.17,.17,.2);
      }
    }
  }
  return b.build(s<0?'archives':'machines');
}
function door(){
  const b=new Panels();
  b.box(steel,0,1.78,0,.26,3.56,d.half);
  for(let i=0;i<9;i++)b.box(coal,0,.3+i*.37,0,.28,.24,1.23);
  b.box(amber,0,1.72,0,.29,.06,1.06,true);
  return b.build('sas');
}

export class ClanPlant{
  readonly root=new T.Group();
  private left=wing(-1);
  private right=wing(1);
  private leaves=[door(),door(),door(),door()];
  private gauge=new T.Mesh(new T.BoxGeometry(.61,.15,1),new T.MeshBasicMaterial({color:mint}));
  private seal=new T.Mesh(new T.TorusGeometry(.52,.087,8,32),new T.MeshBasicMaterial({color:mint}));
  private rotor=new T.Mesh(new T.TorusGeometry(.58,.066,6,32,1.67*PI),new T.MeshBasicMaterial({color:mint}));
  private rack=new Map<ArmSlot,{id:string;model:T.Group}>();
  constructor(){
    this.root.add(this.left,this.right);
    this.right.add(...this.leaves,this.gauge,this.rotor,this.seal);
    this.seal.position.set(34.2,1.94,59.01);
    this.rotor.position.set(23.9,1.04,59);this.rotor.rotation.x=PI/2;
  }
  private fit(arms:Loadout){
    const slots:ArmSlot[]=['main','wrist','caster','ranged'];
    for(const [i,slot] of slots.entries()){
      const id=arms[slot],old=this.rack.get(slot);
      if(old?.id===id)continue;
      if(old){
        old.model.removeFromParent();
        old.model.traverse(o=>{
          if(o instanceof T.InstancedMesh)o.dispose();
          if(o instanceof T.Mesh||o instanceof T.Line){o.geometry.dispose();for(const m of [o.material].flat())m.dispose();}
        });
      }
      const model=slot==='main'?weaponModel(id):slot==='wrist'?wristModel(id):launcherModel(id);
      model.rotation.set(0,-PI/2,0);model.rotateX(PI/2);
      const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
      const k=Math.min(1.95/size.y,.99/size.x,1.24/size.z);
      model.scale.multiplyScalar(k);
      model.position.sub(bounds.getCenter(new T.Vector3()).multiplyScalar(k)).add(new T.Vector3(-23.9+(i-1.5)*1.14,1.97,58.98));
      this.left.add(model);this.rack.set(slot,{id,model});
    }
  }
  update(x:number,t:number,life?:ShipLife,arms?:Loadout){
    this.left.visible=x<6;this.right.visible=x>-6;
    if(x<-15&&arms)this.fit(arms);
    if(!this.right.visible)return;
    for(const [i,leaf] of this.leaves.entries()){
      const outer=i>1,open=openHatch(life,outer);
      leaf.position.set(outer?plant.outer:plant.divider,0,d.z+(i%2?1:-1)*d.half*(open?1.5:.5));
    }
    const pressure=life?.pressure??1;
    this.gauge.scale.z=.02+2.7*pressure;
    this.gauge.position.set(plant.divider,3.8,d.z-1.35+pressure*1.35);
    this.gauge.material.color.setHex(life?.cycle?amber:mint);
    this.rotor.rotation.z=t*3;
    this.rotor.position.y=life?.job!=null?2.16+1.06*Math.sin((t-life.job)*2):1.04;
    this.seal.visible=!!life?.seal;
  }
}
