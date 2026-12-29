import * as T from 'three';
import {contactDisc} from './contactShade.ts';
import {groundECEF,groundFrame} from './earthDatum.ts';
import {inverseGeo,type LatLon} from './planetGeodesy.ts';
import {planetDemRevision} from './planetDEM.ts';
import {streamedRegions,type Survey} from './planetObstacles.ts';
import {surfaceHeight} from './planetSurface.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {tangent,type Chart} from './planetGrid.ts';
import {assembleHabitat} from './fieldArchitecture.ts';
import {bedrock,ores} from './fieldStone.ts';
import {fieldDeposits,fieldKit,limits,type Kit} from './fieldKit.ts';

const tints={iron:0xf29848,quartz:0x69edfa,carbon:0xc899fe};
const core={iron:0x7d5644,quartz:0x9a948a,carbon:0x4a4744};
// True colours of the minerals; the bright tints above belong to the mask.
const ore={iron:0x7c3a26,quartz:0xe9e4da,carbon:0x25252a};
const metal=0x485258,edge=0xd4a468,plate=0x8e603d;
const up=new T.Vector3(0,1,0);

function batch(name:string,geometry:T.BufferGeometry,material:T.Material,count:number){
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}

// All transforms live in the same WGS84 tangent chart as the nearby terrain.
// The graph is rebuilt only on movement, terrain changes or an equipment edit.
export class FieldObjects {
  readonly root=new T.Group();
  private stone=new T.MeshLambertMaterial({vertexColors:true});
  private gem=new T.MeshPhongMaterial({vertexColors:true,shininess:86,specular:0x8d8a84});
  private alloy=new T.MeshPhongMaterial({shininess:54,specular:0x625e56});
  private light=new T.MeshBasicMaterial({toneMapped:false});
  private contact=new T.MeshBasicMaterial({color:0x141412,vertexColors:true,transparent:true,opacity:.6,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
  private rocks=batch('Affleurements',bedrock(),this.stone,320);
  private veins={iron:batch('Filons · iron',ores.iron(),this.gem,320),quartz:batch('Filons · quartz',ores.quartz(),this.gem,320),
    carbon:batch('Filons · carbon',ores.carbon(),this.gem,320)};
  // A fully equipped, shut shelter uses 734 boxes, 153 strips and 47
  // rods. Allocate once for the 16-site limit, including nearby clusters.
  private rods=batch('Trépieds',new T.CylinderGeometry(.76,1,1,8),this.alloy,limits.sites*56);
  private panels=batch('Plaques',new T.BoxGeometry(1,1,1),this.alloy,limits.sites*800);
  private strips=batch('Conduites',new T.BoxGeometry(1,1,1),this.light,limits.sites*176);
  private lamps=batch('Signaux',new T.OctahedronGeometry(1),this.light,196);
  private rings=batch('Repères',new T.TorusGeometry(1,.044,5,24).rotateX(-Math.PI/2),this.light,128);
  private shadows=batch('Contacts',contactDisc(),this.contact,96);
  private batches=[this.rocks,...Object.values(this.veins),this.rods,this.panels,this.lamps,this.rings,this.shadows,this.strips];
  private anchor?:LatLon;
  private chart?:Chart;
  private stored?:Kit;
  private foot=false;
  private mask=false;
  private dem=-1;
  private maps:Survey[]=[];
  private centre=new T.Vector3();
  private position=new T.Vector3();
  private rotation=new T.Quaternion();
  private scale=new T.Vector3();
  private matrix=new T.Matrix4();
  private color=new T.Color();
  private angle=new T.Euler();

  constructor(){
    this.root.name='Équipement · sites de terrain';
    this.root.matrixAutoUpdate=false;
    this.root.add(...this.batches);
  }
  private draw(mesh:T.InstancedMesh,hex:number,x:number,y:number,z:number,
    sx:number,sy:number,sz:number,rx=0,ry=0,rz=0){
    this.position.set(x,y,z).add(this.centre);
    this.rotation.setFromEuler(this.angle.set(rx,ry,rz,'YXZ'));
    this.add(mesh,hex,sx,sy,sz);
  }
  private add(mesh:T.InstancedMesh,hex:number,sx:number,sy:number,sz:number){
    const i=mesh.count;
    if(i>=mesh.instanceMatrix.count)return;
    this.matrix.compose(this.position,this.rotation,this.scale.set(sx,sy,sz));
    mesh.setMatrixAt(i,this.matrix);
    mesh.setColorAt(i,this.color.setHex(hex));
    mesh.count++;
  }
  private station(post:boolean){
    const h=post?2.36:1.55,base=post?.97:.41;
    const glow=post?0xf9bf6a:0x6dffe4;
    this.draw(this.shadows,0xffffff,0,.028,0,base,1,base);
    this.draw(this.rods,metal,0,h*.47,0,.124,h*1.04,.124);
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
      const x=base*s,z=base*c;
      this.position.set(x*.5,.37,z*.5).add(this.centre);
      this.scale.set(-x,1.05,-z);
      const length=this.scale.length();
      this.rotation.setFromUnitVectors(up,this.scale.normalize());
      this.add(this.rods,plate,.078,length,.078);
      this.draw(this.panels,metal,x,.08,z,.19,.28,.26,0,a);
      this.draw(this.panels,edge,x,.22,z,.13,.027,.19,0,a);
      if(post){
        // Three open storage bays with raised fins and status lamps.
        this.draw(this.panels,metal,x*.74,.43,z*.74,.72,.47,.38,0,a);
        this.draw(this.panels,plate,x*.74,.68,z*.74,.81,.07,.45,0,a);
        this.draw(this.panels,edge,x*.41,1.34,z*.41,.24,1.4,.11,.34,a);
        this.draw(this.lamps,glow,x*.95,.5,z*.95,.13,.035,.038,0,a);
      }
    }
    for(const dy of [-.42,-.33,0])this.draw(this.rods,edge,0,h+dy,0,.175,.064,.175);
    this.draw(this.lamps,glow,0,h-.16,0,.17,.23,.17);
    this.draw(this.rings,glow,0,h+.075,0,.27,.25,.27);
    this.draw(this.rings,glow,0,.14,0,.25,.25,.25);
  }
  private rebuild(frame:PlanetFrame,state:Kit,mask:boolean,chart:Chart){
    this.chart=chart;
    this.anchor={lat:frame.lat,lon:frame.lon};
    this.stored=state;this.foot=frame.onFoot;this.mask=mask;
    this.dem=planetDemRevision();
    this.maps=Array.from(streamedRegions.values());
    const space=groundFrame({...this.anchor,altitude:0});
    const place=(point:LatLon,altitude:number)=>{
      const p=space.toENU(groundECEF({lat:point.lat,lon:point.lon,altitude}));
      this.centre.set(p.east,p.up,-p.north);
    };
    for(const mesh of this.batches)mesh.count=0;
    for(const site of state.sites){
      const dist=inverseGeo(frame,site).metres;
      // A new terrain tile may prevent access. Keep the physical obstacle
      // visible even while its storage and building rights are unavailable.
      if(dist>850)continue;
      place(site,surfaceHeight(site.lat,site.lon));
      if(site.base)assembleHabitat(site.base,dist<155,this.draw.bind(this,this.panels),
        this.draw.bind(this,this.strips),this.draw.bind(this,this.rods));
      else this.station(site.outpost);
    }
    if(frame.onFoot&&!this.onPursuit)for(const d of fieldDeposits(frame,state,37)){
      place(d,d.height);
      const seed=Number(d.id.split('.')[1])%73,light=tints[d.material];
      this.draw(this.shadows,0xffffff,0,.019,0,.62,1,.48);
      for(let i=0;i<5;i++){
        const a=i*2.39+seed,c=Math.cos(a),s=Math.sin(a),r=.085*i;
        const h=.14+.032*((seed+i)%5);
        this.draw(this.rocks,i%2?0x6d665e:core[d.material],s*r,.035,c*r,.29,h*.63,.21,.08,a,.14);
        // Prisms stand up; nodules and slabs lie in the rock.
        const tall=d.material==='quartz',w=tall?.1:.125;
        this.draw(this.veins[d.material],ore[d.material],s*r*.84,h*(tall?.8:.62),c*r*.84,w,tall?h*1.18:.085,w*.94,tall?.16+i*.106:.12*i,a,.085);
      }
      if(mask){
        this.draw(this.lamps,light,0,.53,0,.046,.09,.046);
        this.draw(this.rings,light,0,.42,0,.16,.16,.16);
      }
    }
    for(const mesh of this.batches){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }

  private onPursuit=false;
  update(frame:PlanetFrame&{pursuit?:unknown}){
    const state=fieldKit().snapshot();
    this.root.visible=frame.onFoot||frame.agl<650&&state.sites.length>0;
    if(!this.root.visible){this.anchor=undefined;this.maps.length=0;return;}
    const mask=!!frame.mask&&(frame.charge??0)>0;
    let index=0,mapChanged=streamedRegions.size!==this.maps.length;
    for(const survey of streamedRegions.values())if(survey!==this.maps[index++])mapChanged=true;
    const here=tangent(frame.lat,frame.lon);
    if(!this.anchor||this.onPursuit!==!!frame.pursuit||this.stored!==state||this.foot!==frame.onFoot||mask!==this.mask||
       this.dem!==planetDemRevision()||mapChanged||inverseGeo(this.anchor,frame).metres>(frame.onFoot?3:80)){
      this.onPursuit=!!frame.pursuit;
      this.rebuild(frame,state,mask,here);
    }
    this.root.matrix.multiplyMatrices(here.inverse,this.chart!.matrix);
    this.root.matrixWorldNeedsUpdate=true;
    this.light.color.setScalar(.85+.15*Math.sin(frame.time*3.1));
    this.stone.emissive.setHex(frame.thermal?0x052a46:0);
    this.alloy.emissive.setHex(frame.thermal?0x183048:0);
    this.gem.emissive.setHex(frame.thermal?0x183048:0);
  }
  dispose(){
    this.root.removeFromParent();
    for(const mesh of this.batches){mesh.geometry.dispose();mesh.dispose();}
    for(const mat of [this.stone,this.gem,this.alloy,this.contact,this.light])mat.dispose();
    this.root.clear();this.maps=[];this.stored=undefined;
  }
}
