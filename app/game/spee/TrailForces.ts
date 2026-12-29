import * as T from 'three';
import type {FloraUniforms} from './exoFlora';
import type {ExoVision} from './exoVision';
import {livingTone,readsBodies} from './exoVision';
import {LivingPools} from './ExoLife';
import {campaignBeasts,type Lineage} from './exoLineages';
import {figures} from './FigureStream';
import {makeFigure} from './FieldFigures';
import type {HumanSkin} from './humanSkin';
import {distance,type Contact} from './fieldActors';
import type {FieldXY} from './fieldAtlas';
import type {TrailPlan,Patrol} from './trailPlan';
import {deployed,type Trail,type Leader,type Picket} from './trailState';
import {timing} from './trailFight';
import {breach} from './trailBreach';
import {epithet,soldierSkin,trailLineage,unbloodedSuit} from './trailSpecies';
import type {Act,BeastRig} from './TrailAnatomy';
import {distinctForm,hasForm} from './TrailPatterns';

const {damp,clamp}=T.MathUtils;
type Rule=Pick<Patrol,'id'|'name'|'species'|'width'|'height'|'kind'|'speed'|'ranged'|'max'|'y'>;
type Body=Picket|Leader;
const main=(p:TrailPlan):Rule=>{
  const id=p.mission.id,human=id==='jungle-vey',foe=id==='volcano-bad-blood';
  return {...p.boss,y:0,id:'target',name:p.mission.targetName,ranged:human||foe,
    kind:human?'human':foe?'yautja':'beast'};
};
function create(root:T.Group,p:TrailPlan,q:Patrol|undefined){
  const c=q??main(p),id=q?epithet(c.species):p.mission.id;
  const rig=distinctForm(id,{name:c.name,w:c.width,h:c.height,detail:q?.65:1,outline:true});
  let model:ReturnType<typeof makeFigure>|undefined,l:Lineage|undefined;
  const g=new T.Group();
  g.name=c.name;
  if(rig)g.add(rig.mesh);
  else if(c.kind==='beast'){
    l=q?trailLineage(q,p.w.biome):campaignBeasts.find(v=>v.kin==='cryostalker-alpha');
  }else{
    const foe=c.kind==='yautja',look=foe?unbloodedSuit(c.species):undefined;
    model=makeFigure(g,{...c,kind:foe?'common--bad-blood-scout':'common--colonial-patrol'},
      {look,who:foe?undefined:soldierSkin(c.species,p.w.biome)});
  }
  root.add(g);
  return new PlayerForm(g,c,q?timing(q):null,rig,model,l);
}
const temp=new T.Object3D(),tint=new T.Color();
const heat=(vision:ExoVision,body:Body)=>{
  if(vision==='current')return 0x68dcff;
  if(vision==='living')return livingTone('brain' in body?body.brain.mode:'engage',false);
  return 0xffb141;
};

class PlayerForm{
  private stride=0;
  private gait=0;
  private release=0;
  private last='';
  private was?:FieldXY;
  private fallen=0;
  private yaw=0;
  constructor(readonly node:T.Group,private c:Rule,private tempo:ReturnType<typeof timing>|null,
    private rig?:BeastRig,private figure?:ReturnType<typeof makeFigure>,private kind?:Lineage){}
  display(a:Body,now:number,dt:number,vision:ExoVision,pilot:FieldXY,ground:(x:number,z:number)=>number,
    p:TrailPlan,life:LivingPools,canSee:boolean){
    const d=distance(pilot,a),c=this.c,live=a.hp>0;
    const exposed=canSee&&d<(live?106:57)&&!('buried' in a&&a.buried);
    this.node.visible=exposed;
    if(!exposed){this.was=undefined;return;}
    const v=this.was?Math.min(.46,distance(this.was,a)):0;
    this.stride=damp(this.stride,Number(v>.001&&live),15,dt);
    this.gait+=v*6.4/c.height;
    const turn=-a.face-this.yaw;
    this.yaw=this.was?this.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-17*dt)):-a.face;
    this.fallen=this.was?damp(this.fallen,Number(!live),8,dt):Number(!live);
    this.was={x:a.x,z:a.z};
    const high='lift' in a?a.lift:c.y*(1-this.fallen);
    const y=ground(a.x,a.z)+high;
    const key='attack' in a?a.attack.pendingAttackId:a.move;
    const warn=key?clamp('attack' in a?1-a.attack.telegraphSeconds/this.tempo!.telegraphSeconds:
      1-a.warn/(.06*(p.mission.boss.attacks.find(k=>k.id===key)?.telegraphMs??300)),0,1):0;
    if(key){
      this.last=key;this.release=0;
    }else if(this.last){
      this.release=live&&!a.hit?1:0;this.last='';
    }
    const strike=this.release,down=this.fallen;
    this.release=Math.max(0,strike-dt*4.25);
    const hurt=live?a.hit/('move' in a?14:23):0;
    const thermal=vision==='heat'&&'thermal' in a?a.thermal:1;
    const tinting=readsBodies(vision)&&live,angle=this.yaw;
    if(this.rig){
      // A closer camera spends more geometry. The two thresholds
      // retain the back skin for a fast turn at the edge of a cell.
      const star=!this.tempo,range=star?43:23;
      const far=range+Math.max(9,c.height*4);
      const near=d<(this.rig.detailed?far:range);
      const fine=this.rig.waiting&&d<far+9?figures.statue({
        cast:star?p.mission.id:epithet(c.species),style:'beast',detail:star?1:.65
      },d*d):undefined;
      this.rig.dress(near,fine?.[0]);
      this.node.position.set(a.x,y,a.z);this.node.rotation.y=angle;
      const act:Act={clock:now,gait:this.gait,stride:this.stride,warn,strike,hurt,down,
        phase:a.hp/c.max<=.25?3:a.hp/c.max<=.6?2:1,heads:'heads' in a?a.heads??undefined:undefined,
        attack:key,lift:high,breach:'memory' in a?breach(a):undefined};
      this.rig.run(act);
      const mat=this.rig.mesh.material;
      if(tinting)mat.emissive.setHex(heat(vision,a)).multiplyScalar(thermal*.73);
      else mat.emissive.setRGB(hurt*.62+warn*.087,hurt*.07,.008);
    }else if(this.figure){
      const actor:Contact={x:a.x,z:a.z,face:a.face,hp:a.hp,scanned:null,target:a.aim,hit:hurt*23,
        state:!live?'down':key?'warn':strike?'recover':this.stride?'stalk':'patrol',
        timer:key?(c.ranged?49:37)*(1-warn):(c.ranged?95:72)-(1-strike)*14};
      this.figure.show(actor,pilot,true,ground,now,dt);
      const worn:HumanSkin|undefined=this.figure.body?.userData.skin;
      if(worn)for(const m of worn.mats){
        if(tinting)m.emissive.setHex(heat(vision,a)).multiplyScalar(.69*thermal);
        else m.emissive.setRGB(.62*hurt,.063*hurt,0);
      }
    }else if(this.kind){
      const l=this.kind,lod=d<26?0:d<59?1:2;
      temp.position.set(a.x,y+.109*down,a.z);
      temp.rotation.set(-1.43*down,angle-Math.PI/2,0,'YXZ');
      temp.scale.setScalar(1);temp.updateMatrix();
      tint.setRGB(1+1.23*hurt,1+.31*hurt,1+.14*hurt);
      life.add(l,lod,temp.matrix,tint,{walk:this.stride,stride:this.gait,warn,
        pitch:-.27*warn+.26*strike,stir:Math.min(1,this.stride+warn),gape:warn*.53+strike*.16,
        seed:(l.seed%8191)/8191},.74,c.height,tinting?heat(vision,a):undefined,
        livingTone('brain' in a?a.brain.mode:'engage',false),l.id,c);
    }
  }
  dispose(){
    this.rig?.dispose();this.figure?.dispose();this.node.removeFromParent();
  }
}

/** The lead and at most two other sculpted species. Other local
 * appearances enter the same worker queue at walking distance. */
export function primeTrail(p:TrailPlan){
  const m=p.mission.id;
  if(hasForm(m))figures.prepareBeast(m,1,1);
  if(m==='volcano-bad-blood')figures.request({look:unbloodedSuit(p.boss.species)},1);
  const known=new Set<string>();
  for(const c of p.force){
    const id=epithet(c.species);
    if(known.has(id)||!hasForm(id))continue;
    figures.prepareBeast(id,.65,160**2);
    known.add(id);
    if(known.size===2)break;
  }
}

/** Bodies are resident in all directions. Prime the next encounter on
 * approach and keep its rig through the retreat and the taking. */
export class TrailForces{
  readonly root=new T.Group();
  private cast=new Map<number,PlayerForm>();
  private life:LivingPools;
  constructor(flora:FloraUniforms){
    this.life=new LivingPools(flora);
    this.root.add(this.life.root);
  }
  update(p:TrailPlan,t:Trail,pilot:FieldXY,now:number,dt:number,vision:ExoVision){
    const life=this.life;
    life.begin();life.film=readsBodies(vision)?vision as 'heat'|'living'|'current':null;
    const floor=(x:number,z:number)=>p.site.height(x,z)-p.site.origin.level;
    const list=[...t.party,t.boss].map((a,i)=>({a,i,r:distance(a,pilot)})).sort((x,y)=>x.r-y.r);
    let made=false;
    for(const {a,i,r} of list){
      const q=p.force[i],released=q?deployed(p,t,q):t.entry!==null;
      let body=this.cast.get(i);
      if(!body&&r<127&&(released||r<64)&&(!made||r<13)){
        body=create(this.root,p,q);made=true;
        this.cast.set(i,body);
      }
      body?.display(a,now,dt,vision,pilot,floor,p,life,released);
    }
    life.finish();
  }
  dispose(){
    for(const v of this.cast.values())v.dispose();
    this.cast.clear();this.life.dispose();this.root.removeFromParent();
  }
}
