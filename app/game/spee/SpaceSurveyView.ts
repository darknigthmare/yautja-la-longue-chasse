import * as T from 'three';
import {geoToENU} from './geo';
import {Panels} from './models';
import {surveyInfo,type SpaceSurvey,type SurveyTarget} from './spaceSurvey';
import type {SpaceLog} from './space';

const mint=0x75fff1,amber=0xff9956;
const up=new T.Vector3(0,1,0);

// Each source vertex receives the same displacement on adjoining faces.
// Bright ore bands run through the body rather than floating over its surface.
function asteroid(id:number){
  const geometry=new T.IcosahedronGeometry(1,5);
  const position=geometry.getAttribute('position');
  const colors=new Float32Array(position.count*3);
  const rock=new T.Color(0x887569),vein=new T.Color([0xbcf9ef,0xfcaa53,0x88ccff][id]);
  const c=new T.Color();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const grain=Math.sin(x*11+y*7-z*5)*Math.cos(y*18+x*4+id)*Math.sin(z*16-y);
    const ridge=Math.sin(x*4+y*3+id)*Math.cos(z*4+y*7);
    const height=1+.14*ridge+.115*grain+.073*Math.cos(x*23-z*18);
    position.setXYZ(i,x*height,y*height*(.84+.07*id),z*height*.89);
    const band=Math.abs(Math.sin((x*.55+y*.68+z*.37+.09*ridge)*7+id));
    c.copy(rock).multiplyScalar(.77+grain*.36+ridge*.25);
    c.lerp(vein,.94*(1-T.MathUtils.smoothstep(band,.055,.27)));
    c.toArray(colors,3*i);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,flatShading:true}));
  mesh.name='Minerai orbital '+(id+1);
  return mesh;
}

function sentry(){
  const shell=new Panels();
  shell.shell(0x354956,[[-.38,0,0,.2,.2],[-.12,0,0,.49,.42],[.25,0,0,.39,.33],[.4,0,0,.24,.21]]);
  for(const s of [-1,1]){
    shell.beam(0x864529,[.22*s,.1,0],[.7*s,.42,-.22],.19);
    shell.beam(0x476479,[.7*s,.42,-.22],[.97*s,-.22,.19],.24);
    shell.beam(0xead298,[.69*s,.48,-.18],[.86*s,.19,.15],.083,true);
    shell.beam(0x263e55,[.22*s,-.14,.11],[.37*s,-.72,.42],.18);
  }
  const body=shell.build('Drone de défense');
  const lamp=new T.Mesh(new T.IcosahedronGeometry(.2,2),new T.MeshBasicMaterial({color:mint}));
  lamp.position.z=.42;body.add(lamp);
  return {body,lamp};
}

function arc(){
  const geometry=new T.RingGeometry(.977,1,28,1,.28,Math.PI*2/3-.56);
  const material=new T.MeshBasicMaterial({color:mint,transparent:true,side:T.DoubleSide,depthWrite:false});
  const group=new T.Group();
  for(let i=0;i<3;i++){
    const segment=new T.Mesh(geometry,material);
    segment.rotation.z=i*Math.PI*2/3;group.add(segment);
  }
  return {group,material};
}

function shaft(color:number){
  return new T.Mesh(new T.CylinderGeometry(1,1,1,8,1,true),
    new T.MeshBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
}

type Beam=ReturnType<typeof shaft>;
function connect(beam:Beam,a:T.Vector3,b:T.Vector3,width:number,alpha:number){
  beam.position.lerpVectors(a,b,.5);
  const length=beam.position.distanceTo(b)*2;
  beam.scale.set(width,length,width);
  beam.quaternion.setFromUnitVectors(up,direction.subVectors(b,a).normalize());
  beam.material.opacity=alpha;
}
const direction=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3();
const rotation=new T.Euler();
const scratch=new T.Object3D();
const dustCount=64;

class Field {
  scene=new T.Scene();
  rocks=[0,1,2].map(asteroid);
  drones=[sentry(),sentry()];
  brackets=Array.from({length:5},arc);
  beam=shaft(0xedfffc);
  halo=shaft(0x2bffdf);
  tracer=shaft(0xff6340);
  glow=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshBasicMaterial({color:mint}));
  wave=new T.Mesh(new T.IcosahedronGeometry(1,3),
    new T.MeshBasicMaterial({wireframe:true,color:mint,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  chips=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xb49980,flatShading:true}),dustCount);

  constructor(){
    const warm=new T.DirectionalLight(0xffedd7,3.8);
    const rim=new T.DirectionalLight(0x72d8ff,3);
    warm.position.set(1,1,.73);rim.position.set(-1,-.3,-1);
    this.scene.add(warm,rim,new T.HemisphereLight(0xd0f4ff,0x457289,.88),...this.rocks,
      ...this.drones.map(d=>d.body),...this.brackets.map(r=>r.group),this.beam,this.halo,this.tracer,
      this.glow,this.wave,this.chips);
    this.chips.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.chips.frustumCulled=false;
  }

  private fragments(s:SpaceSurvey,objects:SurveyTarget[]){
    let count=0;
    for(let i=0;i<dustCount;i++){
      const t=objects[i%3];
      const blast=s.beam===t.id&&s.cooldown>.07;
      if(t.gone&&!blast)continue;
      const spin=i*2.39996+s.time*(.018+.004*(i%4));
      const radius=t.radius*((blast?1.09+3*(.6-s.cooldown):1.55)+.23*(i%7));
      scratch.position.set(t.x+Math.cos(spin)*radius,t.y+Math.cos(i*13.2)*radius*.56,t.z+Math.sin(spin)*radius);
      scratch.rotation.set(spin,i+s.time*.2,.2*i);
      scratch.scale.setScalar(t.radius*(.013+.011*(i%6))*(blast?1.2:.81));
      scratch.updateMatrix();
      this.chips.setMatrixAt(count++,scratch.matrix);
    }
    this.chips.count=count;
    this.chips.instanceMatrix.needsUpdate=true;
  }

  update(log:SpaceLog,s:SpaceSurvey,camera:T.PerspectiveCamera){
    const info=surveyInfo(log)!;
    const h=log.skiff??log.carrier;
    const done=info.phase==='complete';
    for(const t of info.objects){
      const rock=t.id<3,hot=s.sentry===t.id&&info.warning;
      const model=rock?this.rocks[t.id]:this.drones[t.id-3].body;
      model.visible=!t.gone&&(rock||!done);
      model.position.set(t.x,t.y,t.z);
      model.scale.setScalar(t.radius);
      if(rock){
        model.rotation.set(s.time*.032+t.id,.56*t.id+s.time*.058,t.id*.72);
      }else{
        const lamp=this.drones[t.id-3].lamp;
        model.lookAt(0,0,0);
        model.rotateZ(.18*Math.sin(t.id+s.time*1.41));
        lamp.material.color.setHex(hot?0xff5634:s.active?amber:mint);
        lamp.scale.setScalar(hot?1.5+.45*Math.sin(24*s.time):1);
      }
      const bracket=this.brackets[t.id];
      const focus=info.aim?.id===t.id;
      const ring=bracket.group;
      ring.visible=model.visible&&!done&&(s.time>1.35||t.range<info.pulseRange*info.reveal);
      if(!ring.visible)continue;
      ring.position.copy(model.position);
      ring.quaternion.copy(camera.quaternion);
      ring.rotateZ((focus?.42:.16)*s.time);
      ring.scale.setScalar(t.radius*(rock?1.38:1.75));
      bracket.material.color.setHex(hot?0xff6047:focus&&t.ready?mint:rock?0xffcf84:0xff9a5c);
      bracket.material.opacity=focus||hot?.98:.56;
    }
    this.fragments(s,info.objects);
    this.beam.visible=this.halo.visible=this.glow.visible=s.beam>=0&&s.cooldown>.24;
    if(this.beam.visible){
      const t=info.objects[s.beam];
      rotation.set(h.pitch,-h.heading,-(h.roll??0),'YXZ');
      start.set(s.skiff?2:114,s.skiff?1.2:29,s.skiff?-6:-42).applyEuler(rotation);
      end.set(t.x,t.y,t.z).multiplyScalar(Math.max(.1,1-.84*t.radius/Math.max(1,t.range)));
      const power=Math.min(1,(s.cooldown-.24)*6);
      connect(this.beam,start,end,s.skiff?.14:2,power);
      connect(this.halo,start,end,s.skiff?.5:7,power*.3);
      this.glow.position.copy(end);
      this.glow.scale.setScalar(power*t.radius*.29);
    }
    this.tracer.visible=!!s.lock;
    if(s.lock){
      const t=info.objects[s.sentry],fix=geoToENU(s.lock,h);
      start.set(t.x,t.y,t.z);
      end.set(fix.east,fix.up,-fix.north);
      const fire=s.attack<.23;
      connect(this.tracer,start,end,(s.skiff?1:2.5)*(fire?5:.85),fire?.97:.32+.16*Math.cos(s.time*20));
    }
    const shield=s.impact>0||s.recovering>0;
    this.wave.visible=shield||s.pulse>0;
    if(this.wave.visible){
      this.wave.scale.setScalar(shield?(s.skiff?17:422):Math.max(3,info.pulseRange*info.reveal));
      this.wave.material.color.setHex(s.impact>0?0xff7649:mint);
      this.wave.material.opacity=shield?.14+Math.max(0,s.impact)*.44:.22*(1-info.reveal);
    }
  }

  dispose(){
    const parts=new Set<T.BufferGeometry|T.Material>();
    this.scene.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh))return;
      parts.add(mesh.geometry);
      for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])parts.add(m);
    });
    this.chips.dispose();
    for(const part of parts)part.dispose();
    this.scene.clear();
  }
}

/** A local pass with a metre-scale depth range, behind the hull and cockpit. */
export class SpaceSurveyView {
  private field?:Field;
  render(log:SpaceLog,renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    if(!log.survey||log.body||log.voyage)return;
    const field=this.field??=new Field();
    field.update(log,log.survey,camera);
    const {near,far}=camera;
    try{
      camera.near=.35;camera.far=18000;
      camera.updateProjectionMatrix();
      renderer.clearDepth();
      renderer.render(field.scene,camera);
    }finally{
      camera.near=near;camera.far=far;
      camera.updateProjectionMatrix();
    }
  }
  dispose(){
    this.field?.dispose();this.field=undefined;
  }
}
