import * as T from 'three';
import {MOBILITY_YARD,mobilityCourseLayout,type MobilityRoute} from '../systems/mobility/course';
import type {MobilityRun} from '../systems/mobility/garageLedger';
import {TOW_RIG_V24} from '../systems/mobility/towRigV24';
import {M,circuit,trafficLane,priorityReady,type CoursePoint} from './convoyPad';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {convoyFrame} from './ConvoyFrames';
import {TROPHY_CARRIER_MODEL} from '../systems/mobility/catalogue';
import {clad} from './matter';
import {Panels,block} from './Panels';

const {sin,cos,PI}=Math;
const bone=0xb99c74,copper=0x9a6b45,dark=0x302b2b,carapace=0x61554b,
  recess=0x191c1e,glow=0xffac60,light=0x8febd4,steel=0x414646;
const sides=[-1,1] as const;
export function yardAt(p:CoursePoint,height=0){
  return new T.Vector3((p.x-MOBILITY_YARD.width*.5)*M,height,(p.y-MOBILITY_YARD.height*.5)*M);
}
const plate=(w:number,h:number,d:number)=>new T.BoxGeometry(w,h,d);
/** The solid footprint uses the same dimensions and origin as the
 * physical collision rectangles. Rail markings are flush and walkable. */
function works(p:Panels,route?:MobilityRoute){
  const area=mobilityCourseLayout(route);
  for(const [i,o] of area.obstacles.entries()){
    const {x,z}=yardAt({x:o.x+o.w/2,y:o.y+o.h/2});
    const w=o.w*M,d=o.h*M,h=i?2.36:4.04;
    p.box(dark,x,.38,z,w,.73,d);
    p.box(steel,x,h*.49,z,w-.46,h-.15,d-.29);
    p.box(copper,x,h-.18,z,w,.33,d);
    p.box(carapace,x,h+.19,z,w-.58,.54,d-.43);
    for(const s of sides){
      p.box(recess,x,h*.63,z+s*(d/2-.134),w-.6,h*.27,.138);
      const n=Math.floor(w/2.5);
      for(let j=0;j<n;j++){
        const a=x+w*((j+.5)/n-.5),b=z+s*(d/2-.38);
        p.add(block(.391,h,.769).rotateX(-s*.076),carapace,a,h*.51,b);
        p.box(copper,a,h*.473,b+s*.396,.248,.456,.063);
        p.box(j%5===0?light:glow,a,h*.52,b+s*.431,.081,.217,.024,true);
        p.add(plate(1.829,.053,.17),glow,a,h*.745,b+s*.187,true);
        p.box(steel,a,h+.37,z+s*(d*.5-1.933),1.989,.221,2.88);
      }
      const a=x+s*(w/2-.143);
      p.box(recess,a,h*.639,z,.192,h*.32,d-.26);
      for(let j=0;j<8;j++){
        const b=z+d*(j-3.5)/8;
        p.box(copper,a,h*.593,b,.264,h*.782,.459);
        p.add(plate(.038,.157,.157),j%2?glow:light,a+s*.142,h*.536,b,true);
      }
      // Radiator drums and vertical vents on top of each enclosed workshop.
      const fan=x+s*w*.251,r=Math.min(w*.17,d*.33);
      if(!i&&s===1)continue;
      p.add(new T.CylinderGeometry(r*.812,r,1.3,18),recess,fan,h+.957,z);
      p.add(new T.CylinderGeometry(r*.746,r*.87,.354,18),ironColor(i),fan,h+1.714,z);
      p.add(new T.TorusGeometry(r*.654,.089,5,20).rotateX(-PI/2),glow,fan,h+1.913,z,true);
      for(let j=0;j<13;j++){
        const a=j*PI*2/13;
        p.add(plate(.077,.127,r*.44).rotateY(a),steel,fan+sin(a)*r*.398,h+1.961,z+cos(a)*r*.398);
      }
    }
    if(!i){
      p.box(carapace,x+2,h+2,z,w*.32,3.8,d*.5);
      p.box(dark,x+2,h+3.46,z,w*.334,.72,d*.543);
      p.box(copper,x+2,h+4.087,z,w*.341,.559,d*.549);
      for(const s of sides){
        for(let j=0;j<11;j++)p.box(light,x+2+(j-5)*1.624,h+3.582,z+s*d*.272,1.361,.215,.041,true);
        const u=x+2+s*w*.089;
        p.add(new T.CylinderGeometry(.151,.831,5.62,8),steel,u,h+6.85,z);
        p.add(new T.CylinderGeometry(.205,.236,.842,9),glow,u,h+9.396,z,true);
        p.add(new T.ConeGeometry(.197,1.63,9),copper,u,h+10.528,z);
      }
    }
  }
}
const ironColor=(i:number)=>i?carapace:steel;
/** A single local-space material for the graded strip, track seams,
 * lane edges and the exact soft-ground rectangle. No world texture atlas. */
function floor(route?:MobilityRoute){
  const {mud}=mobilityCourseLayout(route);
  const mid=yardAt({x:mud.x+mud.w*.5,y:mud.y+mud.h*.5});
  const material=new T.MeshStandardMaterial({roughness:.846,metalness:.142,color:0x918373});
  material.onBeforeCompile=shader=>{
    shader.uniforms.soft={value:new T.Vector4(mid.x,mid.z,mud.w*M*.5,mud.h*M*.5)};
    shader.uniforms.dimensions={value:new T.Vector2(circuit.halfX,circuit.halfZ)};
    shader.uniforms.sand={value:Number(route==='dunes-crossing')};
    shader.vertexShader='varying vec2 tile;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n tile=position.xz;');
    shader.fragmentShader=`varying vec2 tile;
      uniform vec4 soft;
      uniform vec2 dimensions;
      uniform float sand;
      float grain(vec2 a){vec3 n=fract(a.xyx*vec3(.1031,.0793,.0973));
        n+=dot(n,n.yzx+33.33);return fract((n.x+n.y)*n.z);}
      float edge(float x,float w){return 1.-smoothstep(w,w+fwidth(x),abs(x));}
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 m=abs(tile-soft.xy)-soft.zw;
      float wet=1.-smoothstep(-.07,.07,max(m.x,m.y));
      vec2 joint=abs(fract(tile/vec2(4.,2.8)+.5)-.5);
      float grit=grain(floor(tile*13.))*.148+grain(floor(tile*84.))*.247;
      float chip=grain(floor(tile/vec2(4.,2.8)))*.123;
      vec2 q=dimensions-abs(tile);
      float margin=min(q.x,q.y);
      float d=min(q.x,q.y*1.03);
      float rail=edge(d-17.,.108)+edge(d-32.,.094)+edge(margin-2.95,.069);
      float seam=edge(min(joint.x,joint.y),.004);
      vec3 stone=diffuseColor.rgb*(.512+grit+chip-.371*seam);
      float groove=(.5+.5*sin(tile.y*7.+sin(tile.x*1.143)+tile.x*1.7))*.147;
      vec3 silt=mix(vec3(.103,.057,.032),vec3(.61,.314,.144),sand)*(.66+grit+groove);
      diffuseColor.rgb=mix(mix(stone,silt,wet),vec3(.654,.35,.117),min(1.,rail)*.76);
    `);
  };
  material.customProgramCacheKey=()=> 'convoy-floor-v1';
  const geometry=new T.PlaneGeometry(2*circuit.halfX,2*circuit.halfZ).rotateX(-PI/2);
  const plate=new T.Mesh(geometry,material);plate.receiveShadow=true;
  return plate;
}
/** Distant silhouette, retaining the exact slab and closed façades.
 * Only two draw calls outside the pedestrian detail radius. */
export function outerYard(route?:MobilityRoute,slab=true){
  const area=mobilityCourseLayout(route),p=new Panels();
  for(const [i,o] of area.obstacles.entries()){
    const {x,z}=yardAt({x:o.x+o.w/2,y:o.y+o.h/2});
    const w=o.w*M,d=o.h*M,h=i?2.36:4.04;
    p.add(plate(w,h+.46,d),steel,x,h*.5+.23,z);
    for(const s of sides){
      const fan=x+s*w*.251,r=Math.min(w*.17,d*.33);
      if(!i&&s===1)continue;
      p.add(new T.CylinderGeometry(r*.746,r,1.56,8),dark,fan,h+1.14,z);
    }
    if(!i){
      p.add(plate(w*.341,4.24,d*.549),carapace,x+2,h+2.18,z);
      for(const s of sides)p.add(new T.CylinderGeometry(.151,.831,7.1,5),steel,x+2+s*w*.089,h+7.82,z);
    }
  }
  const root=p.build('Dépôt à distance');
  if(slab)root.add(floor(route));
  return {root,route};
}
function apronLights(p:Panels){
  for(const s of sides){
    for(let i=-16;i<=16;i++){
      const x=i*4.75,z=s*(circuit.halfZ-2.974);
      p.add(plate(1.89,.025,.18),i%4?glow:light,x,.027,z,true);
      p.add(plate(3.887,.042,.618),steel,x,.019,z+s*.687);
    }
    for(let i=-9;i<=9;i++){
      const x=s*(circuit.halfX-2.974),z=i*5;
      p.add(plate(.18,.025,1.89),i%4?glow:light,x,.027,z,true);
      p.add(plate(.618,.042,4.611),steel,x+s*.687,.019,z);
    }
  }
}
/** Directional chevrons, batched into a single draw. Breaks at the
 * painted corners remain visible from a rider's eye. */
function strip(p:Panels,route?:MobilityRoute){
  const lane=trafficLane(route),axis=new T.Vector3(0,1,0);
  for(let i=1;i<lane.length;i++){
    const a=yardAt(lane[i-1]),b=yardAt(lane[i]),n=Math.max(1,Math.floor(a.distanceTo(b)/3.18));
    const dx=b.x-a.x,dz=b.z-a.z,yaw=Math.atan2(-dx,-dz);
    for(let j=0;j<n;j++){
      const u=(j+.5)/n;
      for(const s of sides){
        const off=new T.Vector3(s*.183,.049,0).applyAxisAngle(axis,yaw);
        p.add(plate(.094,.012,.834).rotateY(yaw+s*.548),light,
          a.x+dx*u+off.x,.05,a.z+dz*u+off.z,true);
      }
    }
  }
}
/** Shared by the sculpture worker and synchronous fallback. Windows,
 * strips and ribs collapse to one solid and one emissive buffer. */
export function depotParts(route?:MobilityRoute){
  const p=new Panels();
  works(p,route);apronLights(p);strip(p,route);
  const batch=p.build('Ateliers, lisière et sens de circulation');
  const shell=batch.children.map(item=>{
    const mesh=item as T.Mesh<T.BufferGeometry,T.Material>;
    mesh.material.dispose();return mesh.geometry;
  });
  // Both service vehicles use the same physical shell and cargo rack.
  // Bake just the immutable two layers once. Their lamps stay independent.
  const carrier=convoyFrame(TROPHY_CARRIER_MODEL,undefined,true);
  const crate=supply('trophy-convoy');crate.position.copy(carrier.hold);
  carrier.root.add(crate);carrier.root.updateMatrixWorld(true);
  const layers:T.BufferGeometry[][]=[[],[]];
  carrier.root.traverse(node=>{
    if(node instanceof T.Mesh){
      layers[Number(node.material instanceof T.MeshBasicMaterial)].push(node.geometry.applyMatrix4(node.matrixWorld));
      node.material.dispose();
    }
  });
  return shell.concat(layers.map(items=>{
    const geometry=mergeGeometries(items);
    for(const g of items)g.dispose();
    return geometry;
  }));
}
function assemble(surfaces:T.BufferGeometry[],i=0){
  const group=new T.Group();
  group.add(new T.Mesh(surfaces[i],clad(new T.MeshStandardMaterial({
    vertexColors:true,metalness:.32,roughness:.48,
  }),'metal',1.25,.24)),new T.Mesh(surfaces[i+1],new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));
  return group;
}
export function serviceVans(parts:T.BufferGeometry[]|null){
  if(!parts){
    const p=new Panels();
    p.add(plate(1.8,.47,3.4),dark,0,.251,0);
    p.add(plate(1.17,.399,1.53),ironColor(1),0,.678,.387);
    p.add(plate(1.62,.12,.061),glow,0,.339,1.691,true);
    parts=[...p.build('Porteur').children].map(node=>{
      const mesh=node as T.Mesh<T.BufferGeometry,T.Material>;
      mesh.material.dispose();return mesh.geometry;
    });
  }
  return sides.map(()=>{
    const root=assemble(parts,parts.length===2?0:2);
    const lamps=(root.children[1] as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material;
    root.name='Porteur de service';
    return {root,lamps};
  });
}
function gate(ordinal:number){
  const radius=(ordinal===0?50:55)*M;
  const root=new T.Group();
  const mat=new T.MeshBasicMaterial({color:light,transparent:true,opacity:.585,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide});
  const halo=new T.Mesh(new T.RingGeometry(radius-.142,radius,60).rotateX(-PI/2),mat);
  root.add(halo);
  const crown=new T.Group();root.add(crown);
  for(const s of sides){
    const arc=new T.Mesh(new T.RingGeometry(1.72,1.896,25,1,s===1?.39:PI+.39,PI-.78),mat);
    crown.add(arc);
  }
  const glyph=new T.Group();
  const bar=new T.BoxGeometry(.152,1.119,.139);
  if(!ordinal){
    const seal=new T.Mesh(new T.RingGeometry(.827,1.005,4).rotateZ(PI/4),mat);
    glyph.add(seal);
  }else for(let j=0;j<ordinal;j++){
    const tick=new T.Mesh(bar,mat);tick.position.x=(j-.5*(ordinal-1))*.39;
    tick.rotation.z=-.194;glyph.add(tick);
  }
  crown.add(glyph);
  const scan=new T.Mesh(new T.CylinderGeometry(.048,.116,3.678,8,1,true),mat);
  scan.position.y=2.345;root.add(scan);
  return {root,crown,scan,mat,ordinal};
}

export function yard(route?:MobilityRoute,parts:T.BufferGeometry[]|null=depotParts(route)){
  const area=mobilityCourseLayout(route),root=new T.Group();
  root.name=area.name;root.add(floor(route));
  let panels=parts?assemble(parts):outerYard(route,false).root;
  root.add(panels);
  let detailed=!!parts;
  const install=(assets:T.BufferGeometry[])=>{
    if(detailed){for(const g of assets)g.dispose();return;}
    root.remove(panels);
    panels.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
    panels=assemble(assets);root.add(panels);detailed=true;
  };
  const marks=[area.depot,...area.checkpoints].map((p,i)=>{
    const g=gate(i);g.root.position.copy(yardAt(p,.063));root.add(g.root);return g;
  });
  const update=(a:MobilityRun|undefined,time:number,yaw:number)=>{
    const v=a?.course,n=v?.checkpoint??0;
    const cargo=v&&n>=2&&!v.cargoDelivered&&!v.cargoKg;
    const target=cargo?2:n===3?0:n+1;
    for(const g of marks){
      const on=g.ordinal===target,done=g.ordinal!==0&&g.ordinal<=n&&!(g.ordinal===2&&cargo);
      const waiting=g.ordinal===2&&a&&a.route==='derelict-haul'&&!v?.cargoKg&&!priorityReady(a);
      g.mat.opacity=done?.184:on?.823+.164*sin(time*4):.382;
      g.mat.color.setHex(waiting?0xff6538:done?0x619c99:on?0xffc079:light);
      g.crown.position.y=(on?5.172:4.198)+.18*sin(time*1.35);
      g.crown.rotation.y=yaw;
      // Keep the painted threshold, fade the arch as the pilot
      // crosses it. A billboard at the rider's head hides the road.
      const centre=g.ordinal===0?area.depot:area.checkpoints[g.ordinal-1];
      const range=v?Math.hypot(v.x-centre.x,v.y-centre.y)*M:Infinity;
      const scale=T.MathUtils.smoothstep(range,7,17);
      g.crown.visible=!done&&scale>0;
      g.crown.scale.setScalar(scale*(on&&Number.isFinite(range)?Math.min(1.72,1+range*.006):1));
      g.scan.visible=on&&scale>0;
    }
  };
  return {root,update,route,install,get detailed(){return detailed;}};
}
export function supply(route?:MobilityRoute){
  const p=new Panels(),kg=mobilityCourseLayout(route).cargo.kg;
  const r=kg===75?.417:.257,d=kg===75?.617:.383,h=kg===75?.544:.327;
  p.box(shadeMetal(kg),0,h*.5,0,2*r,h,2*d);
  p.box(copper,0,h*.846,0,2.067*r,.038,d*2.087);
  for(const s of sides){
    p.box(ironColor(1),0,h*.45,s*d*.69,2.071*r,h*1.097,.052);
    p.box(steel,s*r,h*.51,0,.056,.581*h,.391*d);
    p.box(light,s*(r+.031),h*.539,0,.021,.235*h,.19*d,true);
    p.box(bone,0,h*.39,s*(d+.016),.16,.114,.036);
  }
  if(route==='wreck-recovery'){
    for(let i=0;i<4;i++)p.add(block(.434,.049,.443).rotateY(-i*.212),i%2?copper:steel,0,h+.029+i*.051,0);
  }
  return p.build(kg===75?'Coffre des trophées':'Caisse des Forges');
}
const shadeMetal=(kg:number)=>kg===75?0x5f4b39:0x58463a;

/** The coupling is generated along local +Y in [−½,½]. The pose uses the
 * real pivots on the tractor and tow. Only the shaft axis is stretched. */
export function drawbar(){
  const p=new Panels();
  const sleeve=(r:number,h:number,y:number,tint:number,lit=false)=>
    p.add(new T.CylinderGeometry(r*.93,r,h,10),tint,0,y,0,lit);
  sleeve(.123,1,0,copper);
  for(const s of sides){
    sleeve(.178,.152,s*.379,dark);
    sleeve(.216,.084,s*.456,steel);
    for(let i=0;i<3;i++)sleeve(.191,.024,s*(.291+i*.041),bone);
    sleeve(.169,.024,s*.242,light,true);
  }
  sleeve(.165,.23,0,carapace);
  for(let i=-1;i<=1;i++)sleeve(.188,.026,i*.054,copper);
  return p.build('Barre de traction');
}

/** The footprint of the four corner buffers matches the swept trailer,
 * even at the articulation limit. The salvaged hull occupies the middle. */
export function trailer(signals=new T.Vector4()){
  const p=new Panels(),l=TOW_RIG_V24.halfLength*M,w=TOW_RIG_V24.halfWidth*M;
  const front=-TOW_RIG_V24.hitchToCenter*M;
  p.box(dark,0,.47,0,w*1.08,.308,l*1.748);
  for(let i=0;i<11;i++){
    const z=(i-5)*l*.151;
    p.box(steel,0,.652,z,w*1.079,.077,l*.134);
    for(const s of sides){
      p.add(plate(.124,.014,l*.122),carapace,s*1.571,.694,z);
      if(Math.abs(i-5)<2)continue;
      p.add(plate(1.46,.019,.214).rotateY(-s*Math.sign(z)*.416),
        i%2?copper:bone,s*.688,.697,z);
    }
  }
  p.add(new T.CylinderGeometry(.276,.328,.315,10),dark,0,.693,front);
  p.add(new T.CylinderGeometry(.178,.212,.147,10),bone,0,.872,front);
  for(const s of sides){
    p.beam(copper,[0,.709,front],[s*w*.49,.597,-l*.79],.236);
    p.beam(light,[s*.331,.837,front+1.01],[s*1.782,.756,-l*.861],.072,true);
    p.beam(steel,[s*w*.76,.372,-l*.915],[s*w*.76,.372,l*.915],.256);
    for(let i=0;i<5;i++){
      const z=(i-2)*l*.416;
      p.box(dark,s*w*.61,.414,z,w*.61,.271,.348);
      p.box(copper,s*w*.76,.559,z,.31,.16,.539);
      p.box(glow,s*w*.76,.646,z,.186,.035,.347,true);
      if(i<4){
        p.beam(steel,[s*w*.45,.468,z],[s*w*.757,.383,z+l*.416],.175);
        p.add(plate(.141,.087,2.13),bone,s*w*.519,.768,z+l*.208);
      }
    }
    for(const t of sides){
      const x=s*(w-.717),z=t*(l-.959),tint=t>0?0xff6549:light;
      p.box(dark,x,.399,z,1.434,.623,1.918);
      p.add(new T.CylinderGeometry(.627,.71,.15,9),trimColor(t),x,.755,z);
      p.add(new T.CylinderGeometry(.497,.554,.123,9),recess,x,.871,z);
      p.add(new T.TorusGeometry(.383,.079,4,12).rotateX(-PI/2),tint,x,.937,z,true);
      p.box(tint,x,.539,t*(l-.064),.972,.127,.106,true);
      // Full-width brake bars and separate amber damage signal. Both
      // belong to the same unlit draw as the four corner rings.
      p.add(plate(1.394,.108,.334),0xffb226,s*1.395,.768,t*l*.797,{level:signals,index:1});
      if(t>0)p.add(plate(1.371,.265,.321),0xff3420,x,.772,t*(l-.213),{level:signals,index:0});
      p.beam(copper,[x,.545,z],[s*w*.467,.683,t*4.353],.24);
      p.box(dark,1.37*s,.816,t*2.424,.552,.268,.49);
      p.add(new T.CylinderGeometry(.238,.235,.334,9).rotateZ(PI/2),copper,1.37*s,.999,t*2.424);
      p.beam(bone,[s*1.34,.978,t*2.423],[s*.251,2.02,t*1.297],.094);
      p.beam(copper,[s*1.34,.94,t*2.423],[s*.513,1.166,t*1.796],.069);
    }
    p.beam(bone,[-.251,2.02,s*1.297],[.251,2.02,s*1.297],.094);
  }
  return p.build('Attelage articulé');
}
const trimColor=(t:number)=>t>0?carapace:copper;

/** A lit loading cradle on the ground, at the exact position the
 * derelict will occupy after coupling. Never a solid barge in the lane. */
export function trailerGuide(){
  const l=TOW_RIG_V24.halfLength*M,w=TOW_RIG_V24.halfWidth*M;
  const root=new T.Group();
  const mat=new T.MeshBasicMaterial({color:light,transparent:true,opacity:.76,depthWrite:false,toneMapped:false});
  const bar=(x:number,z:number,width:number,length:number)=>{
    const mesh=new T.Mesh(plate(width,.035,length),mat);
    mesh.position.set(x,0,z);root.add(mesh);
  };
  for(const s of sides){
    bar(s*(w-.094),0,.188,2*l);
    bar(0,s*(l-.094),2*w-.376,.188);
    for(let i=0;i<6;i++)bar(s*(w-.596),l*(i-2.5)*.331,.823,.104);
  }
  bar(0,-(l+TOW_RIG_V24.hitchToCenter*M)*.5,.117,TOW_RIG_V24.hitchToCenter*M-l);
  root.name='Gabarit du treuil';
  return {root,mat};
}
