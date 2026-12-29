import * as T from 'three';
import {cityIndexes,deckHeight,trackLevel,side,type CitySurvey,type RoadPiece} from './planetObstacles.ts';
import type {Fitting} from './osmStyles.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {tangent,type Chart} from './planetGrid.ts';
import {planetDemRevision} from './planetDEM.ts';
import {waterRevision} from './streamedRegions.ts';
import {streetPieces} from './streetLayout.ts';
import {wiresOf,type Wiring} from './overheadLines.ts';
import {boothColour,postColour,streetMaterial,streetModel} from './streetModels.ts';
import {localSun} from './physics.ts';
import type {Visibility} from './Visibility.ts';

type Kind=Fitting|Wiring;
type Stood={kind:Kind;at:T.Matrix4;x:number;z:number;tint:T.Color;pool?:T.Matrix4;/** Metres from the middle to an end, for the long ones. */half?:number};
type Pool={body:T.InstancedMesh;panes?:T.InstancedMesh};
/** Metres of street furnished around the eye, by setting; `near` ends the full shapes. */
export const furnished={eco:90,auto:200,high:320,near:38} as const;
/** Small things vanish long before the lamps do. */
const small=new Set<Fitting>(['bollard','bin','post','fountain','picnic','guidepost','staggered']);
const vehicles=[0x2c3f63,0xa32a22,0xd8d8d2,0x222629,0x2f6b58,0xd2912c,0x7f8b92];

/** 0 by day, 1 once the street lamps are needed. */
export const darkness=(f:PlanetFrame)=>1-T.MathUtils.smoothstep(localSun(f.jd,f.lat,f.lon).y,-.12,.06);

/** Surveyed street furniture and the lamps of the towns, standing on the measured ground. */
export class StreetFurniture{
  readonly root=new T.Group();
  readonly stats={pieces:0,drawn:0,squares:0,waiting:0};
  reach:number=furnished.eco;
  private readonly night={value:0};
  private readonly cold={value:0};
  private readonly material=streetMaterial(this.night,this.cold);
  private readonly panes=streetMaterial(this.night,this.cold,{shininess:120,specular:0xb9c6cc,transparent:true,opacity:.26,depthWrite:false});
  private readonly glow=new T.MeshBasicMaterial({color:0xffc983,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  private readonly pools=new Map<string,Pool>();
  private light?:T.InstancedMesh;
  private readonly squares=new Map<CitySurvey,Map<number,Stood[]>>();
  private chart?:Chart;
  private ground='';
  private readonly stale=new Set<Stood[]>();

  constructor(){
    this.root.name='Mobilier de rue';this.root.matrixAutoUpdate=false;
    this.glow.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 disc;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n disc=position.xz;');
      shader.fragmentShader='varying vec2 disc;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float far=dot(disc,disc);diffuseColor.a*=max(0.,1.-far)/(1.+5.*far);');
    };
  }
  private pool(kind:Kind,far:boolean,need:number):Pool{
    const key=kind+(far?'-loin':''),old=this.pools.get(key);
    if(old&&old.body.instanceMatrix.count>=need)return old;
    const room=Math.max(16,Math.ceil(need*1.5)),model=old?{body:old.body.geometry,panes:old.panes?.geometry}:streetModel(kind,far);
    const make=(g:T.BufferGeometry,material:T.Material,glass:boolean)=>{
      const mesh=new T.InstancedMesh(g,material,room);mesh.name='Rue · '+key;mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(room*3),3).setUsage(T.DynamicDrawUsage);mesh.castShadow=!far&&!glass;mesh.receiveShadow=!glass;if(glass)mesh.renderOrder=2;
      this.root.add(mesh);return mesh;
    };
    const next={body:make(model.body,this.material,false),panes:model.panes&&make(model.panes,this.panes,true)};
    for(const mesh of [old?.body,old?.panes])if(mesh){mesh.removeFromParent();mesh.dispose();}
    this.pools.set(key,next);return next;
  }

  /** One square of a survey, set on the ground of the moment. */
  private stand(data:CitySurvey,i:number,j:number):Stood[]{
    const own=tangent(data.lat,data.lon),to=new T.Matrix4().multiplyMatrices(this.chart!.inverse,own.matrix),out:Stood[]=[];
    const turn=new T.Matrix4(),mail=new T.Color(postColour(data.lat,data.lon)),booth=new T.Color(boothColour(data.lat,data.lon));
    for(const {kind,x,z,yaw,draw} of streetPieces(data,i,j)){
      const p=own.project(x,z);if(p.wet)continue;
      const at=turn.makeRotationY(yaw).setPosition(p.x,p.y+.05,p.z).clone().premultiply(to),lamp=kind==='lamp'||kind==='lantern';
      const piece:Stood={kind,at,x:at.elements[12],z:at.elements[14],tint:kind==='post'?mail:kind==='phone'?booth:new T.Color(vehicles[Math.floor(draw*vehicles.length)])};
      if(lamp){
        // The pool of light lies along the street, on its own slope.
        const out=kind==='lamp'?1.7:0,r=kind==='lamp'?9:5,sx=Math.sin(yaw),sz=Math.cos(yaw),q=own.project(x+sx*out,z+sz*out),e=own.project(x+sx*out+3,z+sz*out),s=own.project(x+sx*out,z+sz*out+3);
        const ex=new T.Vector3(e.x-q.x,e.y-q.y,e.z-q.z).normalize(),ez=new T.Vector3(s.x-q.x,s.y-q.y,s.z-q.z).normalize(),up=new T.Vector3().crossVectors(ez,ex).normalize();
        piece.pool=new T.Matrix4().makeBasis(ex.multiplyScalar(r),up,ez.multiplyScalar(r)).setPosition(q.x,q.y+.16,q.z).premultiply(to);
      }
      out.push(piece);
    }
    // The support and contact wire share the wheels' physical datum.
    const spot=(q:{x:number;z:number;h:number;piece?:RoadPiece;at?:number})=>{
      const deck=q.piece?.deck,lift=q.piece?trackLevel(q.piece):.205;
      if(!deck){const p=own.project(q.x,q.z);return new T.Vector3(p.x,p.y+lift+q.h,p.z);}
      data.refreshDeck(deck);
      const foot=own.foot(q.x,q.z),h=deckHeight(deck,q.piece!.offset+q.at!)+lift+q.h,ell=h+foot.offset;
      return new T.Vector3(q.x*(1+ell/foot.length),foot.y+h*foot.up,q.z+ell*foot.south);
    };
    for(const w of wiresOf(data,i,j)){
      const a=spot(w),at=new T.Matrix4();let half=0;
      if(w.to){
        const b=spot(w.to),z=new T.Vector3().subVectors(b,a),x=new T.Vector3().crossVectors(new T.Vector3(0,1,0),z).normalize();half=z.length()/2;
        at.makeBasis(x,new T.Vector3(0,1,0),z).setPosition(a.add(b).multiplyScalar(.5));
      }else at.makeRotationY(w.yaw).setPosition(a);
      at.premultiply(to);out.push({kind:w.kind,at,x:at.elements[12],z:at.elements[14],tint:new T.Color(0xffffff),half});
    }
    return out;
  }

  update(frame:PlanetFrame,visibility?:Visibility){
    const {stats}=this,here=tangent(frame.lat,frame.lon),surveys=frame.agl<this.reach?cityIndexes(frame.lat,frame.lon,this.reach):[];
    stats.pieces=stats.drawn=stats.squares=stats.waiting=0;
    this.root.visible=surveys.length>0;
    if(!surveys.length){if(this.squares.size)this.squares.clear();return;}
    const eye=new T.Vector3().setFromMatrixPosition(here.matrix);if(this.chart)eye.applyMatrix4(this.chart.inverse);
    if(!this.chart||eye.lengthSq()>6000**2){this.chart=here;this.squares.clear();this.stale.clear();eye.set(0,0,0);}
    this.root.matrix.multiplyMatrices(here.inverse,this.chart.matrix);this.root.updateMatrixWorld(true);
    const ground=planetDemRevision()+':'+waterRevision();
    // Finer relief came in: the squares are set again one by one, at the same places.
    if(ground!==this.ground){this.ground=ground;for(const list of this.squares.values())for(const s of list.values())this.stale.add(s);}
    for(const data of this.squares.keys())if(!surveys.includes(data))this.squares.delete(data);
    const wanted:Stood[][]=[],missing:{away:number;data:CitySurvey;i:number;j:number}[]=[];
    for(const data of surveys){
      if(!data.ready||!data.streamed)continue;
      let list=this.squares.get(data);if(!list)this.squares.set(data,list=new Map());
      const {x,z}=data.locate(frame.lat,frame.lon),n=this.reach;
      for(let i=Math.floor((x-n)/side);i<=Math.floor((x+n)/side);i++)for(let j=Math.floor((z-n)/side);j<=Math.floor((z+n)/side);j++){
        const away=Math.hypot(Math.max(0,i*side-x,x-(i+1)*side),Math.max(0,j*side-z,z-(j+1)*side));if(away>n)continue;
        const square=list.get(i+j*65536);if(square)wanted.push(square);
        if(!square||this.stale.has(square))missing.push({away:away+(square?1e4:0),data,i,j});
      }
    }
    missing.sort((a,b)=>a.away-b.away);stats.waiting=missing.length;
    if(missing.length){
      const {data,i,j}=missing[0],list=this.squares.get(data)!,key=i+j*65536,old=list.get(key),next=this.stand(data,i,j);
      if(old){this.stale.delete(old);wanted[wanted.indexOf(old)]=next;}else wanted.push(next);
      list.set(key,next);if(list.size>80)for(const [k,s] of list)if(!wanted.includes(s)){list.delete(k);this.stale.delete(s);}
    }
    stats.squares=wanted.length;
    const lens=visibility?.camera,lookout=eye.clone(),frustum=new T.Frustum(),ball=new T.Sphere(new T.Vector3(),5),camera=lens&&frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse).multiply(this.root.matrixWorld));
    if(lens)lookout.setFromMatrixPosition(lens.matrixWorld).applyMatrix4(this.root.matrixWorld.clone().invert());
    const groups=new Map<string,{kind:Kind;far:boolean;list:Stood[]}>(),lights:Stood[]=[];
    for(const square of wanted)for(const piece of square){
      stats.pieces++;
      const d=Math.hypot(piece.x-lookout.x,piece.at.elements[13]-lookout.y,piece.z-lookout.z);
      if(d>(small.has(piece.kind as Fitting)?this.reach*.4:this.reach))continue;
      // Under the ship, and right in front of the eye, nothing may stand.
      if(frame.ship===null&&!frame.onFoot&&frame.agl<14&&Math.hypot(piece.x-eye.x,piece.z-eye.z)<9||d<.5)continue;
      if(camera&&d>24&&!frustum.intersectsSphere(ball.set(ball.center.set(piece.x,piece.at.elements[13]+2.5,piece.z),6+(piece.half??0))))continue;
      const far=d>furnished.near,key=piece.kind+far;let group=groups.get(key);if(!group)groups.set(key,group={kind:piece.kind,far,list:[]});
      group.list.push(piece);stats.drawn++;if(piece.pool)lights.push(piece);
    }
    for(const p of this.pools.values()){p.body.visible=false;if(p.panes)p.panes.visible=false;}
    for(const {kind,far,list} of groups.values()){
      const {body,panes}=this.pool(kind,far,list.length);
      for(const mesh of panes&&!far?[body,panes]:[body]){
        list.forEach((p,i)=>{mesh.setMatrixAt(i,p.at);mesh.setColorAt(i,p.tint);});mesh.count=list.length;mesh.visible=true;
        for(const a of [mesh.instanceMatrix,mesh.instanceColor!]){a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true;}
      }
    }
    this.night.value=darkness(frame);this.cold.value=Number(frame.thermal);
    this.material.color.setHex(frame.thermal?0x33505f:0xffffff);this.material.emissive.setHex(frame.thermal?0x052a46:0);
    const lit=this.night.value>.02&&!frame.thermal&&lights.length>0;
    if(lit&&(!this.light||this.light.instanceMatrix.count<lights.length)){
      const g=this.light?.geometry??new T.CircleGeometry(1,28).rotateX(-Math.PI/2);this.light?.removeFromParent();this.light?.dispose();
      this.light=new T.InstancedMesh(g,this.glow,Math.ceil(lights.length*1.5));this.light.frustumCulled=false;this.light.renderOrder=1;this.light.name='Rue · nappes des lampes';this.light.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(this.light);
    }
    if(this.light){
      this.light.visible=lit;this.glow.opacity=.5*this.night.value;
      if(lit){lights.forEach((p,i)=>this.light!.setMatrixAt(i,p.pool!));this.light.count=lights.length;this.light.instanceMatrix.needsUpdate=true;}
    }
  }
  dispose(){
    for(const {body,panes} of this.pools.values())for(const mesh of [body,panes])if(mesh){mesh.geometry.dispose();mesh.dispose();}
    this.light?.geometry.dispose();this.light?.dispose();this.pools.clear();this.squares.clear();this.root.clear();this.light=undefined;
    this.material.dispose();this.panes.dispose();this.glow.dispose();
  }
}
