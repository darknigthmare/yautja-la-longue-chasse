import * as T from 'three';
import {earthFieldDangerAt,earthFieldHuntPending,type EarthFieldPoint} from '../systems/earthFieldContracts';
import {dutyGoal,type DutyRecord} from './earthLedger';
import {dutyPath,facility,isExit} from './earthPath';
import {dutyPoint} from './earthTraverse';
import type {FieldScene} from './earthCast';
import type {StageFrame} from './EarthCompany';
import {equipment,type ObjectSite} from './earthScenery';
import {makeArticle} from './EarthKit';
import {releaseModel} from './modelStream';
import {planetDemRevision} from './planetDEM';
import {waterRevision} from './streamedRegions';
import {coverRevision} from './earthPaving';
import {EarthBank} from './EarthBank';

const {PI,sin,cos}=Math;
const cool=new T.Color(0x51ffd8),gold=new T.Color(0xffc15c),danger=new T.Color(0xff6339);
const limit=48;

class Footmarks{
  private readonly sign=new T.InstancedMesh(new T.RingGeometry(.69,1,25,1,0,PI*1.72).rotateX(-PI*.5),
    new T.MeshBasicMaterial({transparent:true,opacity:.83,toneMapped:false,depthWrite:false}),limit);
  private readonly bar=new T.InstancedMesh(new T.BoxGeometry(.034,1,.034),
    new T.MeshBasicMaterial({transparent:true,opacity:.49,toneMapped:false,depthWrite:false}),limit);
  private readonly pivot=new T.Object3D();
  constructor(parent:T.Group){
    for(const mesh of [this.sign,this.bar]){
      mesh.frustumCulled=false;mesh.name='Lecture de terrain';mesh.count=0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,cool);parent.add(mesh);
    }
  }
  write(p:T.Vector3,colour:T.Color,size:number,height=0,spin=0){
    const o=this.pivot;
    if(this.sign.count>=limit)return;
    const i=this.sign.count++;
    o.position.copy(p);o.position.y+=.104;o.scale.setScalar(size);
    o.rotation.set(0,spin,0);
    o.updateMatrix();this.sign.setMatrixAt(i,o.matrix);this.sign.setColorAt(i,colour);
    if(height>0){
      const j=this.bar.count++;
      o.position.y+=height*.5;
      o.scale.set(1,height,1);
      o.updateMatrix();this.bar.setMatrixAt(j,o.matrix);this.bar.setColorAt(j,colour);
    }
  }
  update(stage:StageFrame,site:FieldScene,r:DutyRecord){
    const {view:f,project}=stage,{g,c,v,op}=site;
    this.sign.count=0;this.bar.count=0;
    if(!f.mask||!f.charge||f.agl>50||r.sealed)return;
    const spin=f.time*1.71;
    if(op){
      if(r.arrived)return;
      this.write(project(facility(g,r,op.room)),cool,.56,.81,spin);
    }else if(v&&!earthFieldHuntPending(v)){
      const mark=(q:EarthFieldPoint,col:T.Color,size:number,h:number)=>this.write(project(dutyPoint(g,q)),col,size,h,spin);
      if(!r.arrived)mark(c.start,gold,.59,1.71);
      else{
        const route=dutyPath(c,v),goal=dutyGoal(c,v);
        const q=route[1];
        if(q)mark(q,earthFieldDangerAt(c,v,q)?danger:cool,.392,.61);
        if(goal)mark(goal.at,gold,.287,.91+.11*sin(spin));
        else if(isExit(c,v))mark(v,cool,.661,1.33);
        else if(route.length>2)mark(route.at(-1)!,cool,.38,1.33);
        for(const a of c.hazards??[]){
          if(a.until&&v.completed.includes(a.until))continue;
          if(!a.active.includes((v.turn+1)%a.period))continue;
          for(const cell of a.cells)if(earthFieldDangerAt(c,v,cell))mark(cell,danger,.753,.13);
        }
      }
    }
    for(const mesh of [this.sign,this.bar]){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }
  dispose(){
    for(const m of [this.sign,this.bar])m.dispose();
  }
}

/** Props and markers have separate lifetimes. Changing an action never
 * regenerates the airframe, control console, river bed or other scenery. */
export class EarthCamp{
  readonly root=new T.Group();
  private items:{site:ObjectSite;model:T.Group;floor:number}[]=[];
  private prints=new Footmarks(this.root);
  private bank?:EarthBank;
  illuminate(day:number){this.bank?.illuminate(day);}
  private revision='';
  constructor(data:FieldScene,r:DutyRecord){
    this.root.name='Matériel de piste';
    for(const site of equipment(data,r)){
      const model=makeArticle(site.kind,site.tag);
      model.rotation.y=-site.heading;
      this.root.add(model);this.items.push({site,model,floor:0});
    }
    if(!data.op){
      this.bank=EarthBank.create(data);
      if(this.bank)this.root.add(this.bank.root);
    }
  }
  update(stage:StageFrame,site:FieldScene,r:DutyRecord){
    const {project,view}=stage;
    const t=view.time,phase=[planetDemRevision(),coverRevision(),waterRevision()].join('|');
    const changed=this.revision!==phase;
    this.revision=phase;
    if(changed)for(const item of this.items){
      item.model.position.copy(project(item.site.at));
      item.floor=item.model.position.y;
    }
    for(const {model,site:{kind,heading,tag},floor} of this.items){
      if(kind==='drone'){
        model.position.y=floor+5.33+.46*sin(t*.71);
        model.rotation.set(.16*cos(t*.81),.34*t,.17*sin(1.37*t));
      }else if(kind==='camera')model.rotation.y=-heading+.94*sin(t*1.124);
      else if(kind==='locker')model.visible=!site.op?.gear.some(id=>id===tag);
      else if(kind==='bars')model.visible=!(site.op?.kind==='escape'?site.op.captives:
        r.field.argos.report?.captives??[]).some(id=>id===tag);
      else if(kind==='straps')model.visible=site.op?.kind==='escape'&&!site.op.freed;
      else if(kind==='hive')model.visible=!site.v?.completed.includes(tag);
      else if(kind==='skiff')model.rotation.set(.012*sin(1.2*t),-heading,.018*sin(t));
      for(const light of model.children)if(light instanceof T.Mesh&&light.material instanceof T.MeshBasicMaterial)
        light.visible=!site.v?.completed.includes(tag);
    }
    this.prints.update(stage,site,r);
    this.bank?.update(stage,site,changed);
  }
  dispose(){
    this.prints.dispose();
    this.bank?.dispose();
    releaseModel(this.root);
    this.root.clear();this.root.removeFromParent();this.items=[];
  }
}
