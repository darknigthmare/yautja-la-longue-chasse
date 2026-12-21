import * as T from 'three';
import catalogue from '../../../public/game/spee/earth/stars.json' with {type:'json'};
import type { Site } from './geo';
import type { Geology } from './geology';
import { BODY, J2000, position, rotation } from './solar';
import { eclipticToBody } from './worlds';
import { SolarMaterials } from './solarMaterials';
import { hash, noise, type TerrainModel } from './terrainModel';

const rad=Math.PI/180;

export function strata(world:Geology,seed:number) {
  const {kind,ground}=world.material;
  const base=new T.Color(ground);
  const mineral=new T.Color(kind==='ice'?0x82bed2:kind==='volcanic'?0xe35121:
    kind==='dust' && !world.material.vacuum?0xffbc75:ground);
  return (color:T.Color,x:number,z:number,y:number) => {
    const grain=noise(x/18,z/18,seed);
    const layer=noise(x/96,z/123,seed+7);
    const ejecta=Math.max(0,1-Math.abs(Math.hypot(x-85,z-119)-56)/14);
    const bed=Math.sin(y*.42+layer*7);
    color.copy(base).lerp(mineral,layer*layer*.8);
    color.multiplyScalar(.47+grain*.59+layer*.36+.13*bed+ejecta*.68);
  };
}

// Fine visual grain and frost or sulphur veins remain inside the metre-scale
// collision triangles. The wider fault lines are part of the actual relief.
export function regolith(material:T.MeshLambertMaterial, world:Geology) {
  material.onBeforeCompile=shader=>{
    const {kind}=world.material;
    shader.uniforms.geology={value:kind==='ice'?1:kind==='volcanic'?2:world.material.id==='mars'?3:0};
    shader.fragmentShader='uniform int geology;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uvSurface=vMapUv;
      float grains=texture2D(map,uvSurface*7.7).r;
      float dust=texture2D(map,uvSurface*28.).r;
      float folds=texture2D(map,uvSurface*.18).r;
      float bedding=texture2D(map,uvSurface*.035).r;
      vec2 layers=uvSurface+vec2(bedding,folds*.28);
      float line=dot(layers,vec2(2.4,1.8))+.98*sin(layers.y*2.7)+.33*sin(layers.x*4.);
      float vein=abs(sin(line))+.21*smoothstep(.72,.9,bedding);
      float width=max(.01,fwidth(line));
      float seam=(1.-smoothstep(.028,.062+width,vein))*(1.-smoothstep(.12,.8,width));
      diffuseColor.rgb*=.41+.8*grains;
      diffuseColor.rgb*=.61+.56*dust;
      diffuseColor.rgb*=.52+.48*texture2D(aoMap,vAoMapUv).r;
      if (geology==1) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.12,.17),seam*.82);
      if (geology==2) diffuseColor.rgb*=.32+.68*smoothstep(.04,.5,vein);
      if (geology==3) diffuseColor.rgb*=1.+.08*sin(line*8.)*(1.-smoothstep(.025,.25,width));
      if (geology==0) diffuseColor.rgb*=.78+.48*smoothstep(.57,.84,folds);
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if (geology==2) totalEmissiveRadiance+=vec3(1.,.105,.008)*seam*smoothstep(.53,.81,folds);
      if (geology==1) {
        float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
        diffuseColor.rgb+=vec3(.11,.18,.21)*grazing*(1.-seam);
        diffuseColor.rgb+=vec3(.26,.32,.38)*smoothstep(.907,.94,dust);
      }
    `);
  };
}

export function outcrops(root:T.Group, model:TerrainModel,world:Geology) {
  const {kind,ground}=world.material;
  const tint=new T.Color(), base=new T.Color(ground);
  const face=new T.Color(kind==='ice'?0x95d7ed:kind==='volcanic'?0x42343b:0x69616a);
  const material=new T.MeshLambertMaterial({flatShading:true});
  const transform=new T.Object3D();
  const stone=kind==='ice'?new T.CylinderGeometry(.28,1,1,5):
    kind==='volcanic'?new T.CylinderGeometry(.91,1,1,6):new T.DodecahedronGeometry(1);
  // Keep the basal part inside the slope while the top matches the support.
  const columns=kind==='ice'||kind==='volcanic';
  const rocks=new T.InstancedMesh(stone,material,model.features.length);
  rocks.name='regolith-blocks';
  model.features.forEach(({x,y,z,height:h,radius:r},i)=>{
    transform.position.set(x,y+.35*h,z);
    transform.scale.set(r,h*(columns?1.3:.7),r*.92);
    transform.rotation.set(0,i*2.39,0);
    transform.updateMatrix();
    rocks.setMatrixAt(i,transform.matrix);
    tint.copy(base).lerp(face,hash(i,10,model.seed)*.77).multiplyScalar(.32+hash(i,7,model.seed)*.94);
    rocks.setColorAt(i,tint);
  });
  root.add(rocks);
  const chips=new T.InstancedMesh(new T.IcosahedronGeometry(1),material,2800);
  chips.name='regolith-gravel';
  for (let i=0;i<chips.count;i++) {
    const x=hash(i,11,model.seed)*116-58, z=hash(i,12,model.seed)*118-30;
    const size=model.excavation?.near({x,z},.22,true)?0:.04+.21*hash(i,13,model.seed)**3;
    transform.position.set(x,model.height(x,z),z);
    transform.scale.set(size,size*.56,size*.88);
    transform.rotation.y=i*2.39;
    transform.updateMatrix();
    chips.setMatrixAt(i,transform.matrix);
    chips.setColorAt(i,tint.copy(base).multiplyScalar(.21+hash(i,14,model.seed)));
  }
  root.add(chips);
  return chips;
}

export function deposits(root:T.Group,model:TerrainModel) {
  const geometry=new T.CylinderGeometry(.72,1,1,6,2);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++) {
    if (p.getY(i)>.49) p.setXYZ(i,0,.92,0);
    else if (p.getY(i)===0) p.setY(i,.23);
  }
  geometry.computeVertexNormals();
  const piece=new T.Object3D();
  const tint=new T.Color();
  const clusters=model.samples.map((p,index)=>{
    const mineral=new T.MeshLambertMaterial({color:[0x48dfed,0xe5b562,0xcd95ff][index],flatShading:true});
    const group=new T.InstancedMesh(geometry,mineral,15);
    group.name='sample-'+index;
    group.position.copy(p);
    for (let i=0;i<group.count;i++) {
      const angle=i*2.4,r=Math.sqrt(i)*.19;
      piece.position.set(Math.sin(angle)*r,.08,Math.cos(angle)*r);
      piece.scale.set(.17,.61-.029*i,.16);
      piece.rotation.set(.2*index+r*.24,angle,r*.64,'YXZ');
      piece.updateMatrix();
      group.setMatrixAt(i,piece.matrix);
      group.setColorAt(i,tint.setScalar(.52+.48*hash(i,index,model.seed)));
    }
    root.add(group);
    return {group,mineral};
  });
  const marker=new T.Group();
  marker.name='active-sample';
  const cue=new T.MeshBasicMaterial({color:0x55fcf3,toneMapped:false});
  const ring=new T.Mesh(new T.TorusGeometry(1,.021,6,48),cue);
  ring.rotation.x=Math.PI/2;
  ring.position.y=.4;
  const arrow=new T.Mesh(new T.ConeGeometry(.23,.48,5),cue);
  arrow.rotation.x=Math.PI;
  marker.add(ring,arrow);
  root.add(marker);
  return (time:number,index:number,thermal:boolean)=>{
    marker.visible=!!model.samples[index];
    if(marker.visible) marker.position.copy(model.samples[index]);
    arrow.position.y=1.6+.16*Math.sin(time*3);
    cue.color.setHex(thermal?0xffad5b:0x55fcf3);
    clusters.forEach(({group,mineral},i)=>{
      group.visible=i>=index;
      mineral.emissive.copy(mineral.color).multiplyScalar(i===index?.41+.11*Math.sin(time*3):.08);
    });
  };
}

function stars() {
  const positions:number[]=[], colors:number[]=[];
  for (const [magnitude,ra,dec] of catalogue.data) {
    if (magnitude==null || ra==null || dec==null || magnitude>5.7) continue;
    const radial=Math.cos(dec*rad);
    positions.push(radial*Math.cos(ra*rad),radial*Math.sin(ra*rad),Math.sin(dec*rad));
    const luminosity=Math.max(.052,1.3*Math.pow(.58,magnitude));
    colors.push(luminosity*.83,luminosity*.89,luminosity);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.rotateX(-23.43928*rad);
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const field=new T.Points(geometry,new T.PointsMaterial({vertexColors:true,size:1.55,
    sizeAttenuation:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  field.name='surface-stars';
  field.frustumCulled=false;
  return field;
}

// The same J2000 basis as the globe camera, in local east, up and south.
function skyFrame(site:Site,id:string) {
  const lat=site.lat*rad, lon=site.lon*rad;
  const c=Math.cos(lat), s=Math.sin(lat), a=Math.cos(lon), b=Math.sin(lon);
  const local=new T.Matrix4().set(-b,a,0,0, c*a,c*b,s,0, s*a,s*b,-c,0, 0,0,0,1);
  const matrix=new T.Matrix4(), x=new T.Vector3(), y=new T.Vector3(), z=new T.Vector3();
  const [X,Y,Z]=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)];
  return (jd:number)=>{
    x.copy(eclipticToBody(id,jd,X));
    y.copy(eclipticToBody(id,jd,Y));
    z.copy(eclipticToBody(id,jd,Z));
    return matrix.makeBasis(x,y,z).premultiply(local);
  };
}

// Keep the astronomical angular diameter while rescaling the sky projection
// to fit the local depth range.
function companion(root:T.Group,site:Site,world:Geology) {
  const {body}=world;
  if (body.kind!=='moon' || !body.parent) return;
  const primary=BODY[body.parent];
  const direction=new T.Vector3();
  const materials=new SolarMaterials(()=>{});
  const planet=materials.create(primary);
  const frame=new T.Group();
  frame.name='parent-'+body.parent;
  frame.add(planet.sphere);
  // Align the primary's axis to local north. Open the rings by one degree
  // for legibility when seen nearly edge-on from an equatorial satellite.
  const poleTilt=site.lat*rad-Math.PI+rad;
  root.add(frame);
  return {
    update(time:number,camera:T.PerspectiveCamera,sun:T.Vector3,visible:boolean,
      jd:number,center:T.Vector3,local:T.Matrix4) {
      direction.copy(position(primary.id,jd)).sub(center).applyMatrix4(local).sub(camera.position);
      direction.y-=body.radius;
      const distance=direction.length();
      frame.visible=visible && direction.y+primary.radius>0;
      if (!frame.visible) return;
      const factor=camera.far*.48/distance;
      frame.position.copy(camera.position).addScaledVector(direction,factor);
      frame.scale.setScalar(primary.radius*factor);
      planet.update(sun,rotation(primary.id,jd),time,
        typeof document==='undefined'?0:256,poleTilt);
    },
    dispose() {
      frame.removeFromParent();
      planet.dispose();
      materials.dispose();
    },
  };
}

export function mineralScene(root:T.Group,ground:T.Group,site:Site,model:TerrainModel,world:Geology) {
  const rocks=new T.Group();
  ground.add(rocks);
  let scree=outcrops(rocks,model,world);
  let revision=model.excavation!.revision;
  const sample=deposits(ground,model);
  const field=stars();
  root.add(field);
  const planet=companion(root,site,world);
  const frame=skyFrame(site,world.body.id), center=new T.Vector3();
  const {vacuum,kind,pressure,sky}=world.material;
  const haze=kind==='haze', thin=pressure<10;
  const horizon=new T.Color(sky), blue=new T.Color(0x9ca9ce), warm=new T.Color(0xffc77a);
  return {
    update(time:number,camera:T.PerspectiveCamera,thermal:boolean,index:number,
      sun:T.DirectionalLight,fill:T.HemisphereLight,fog:T.FogExp2,skyMaterial:T.ShaderMaterial,jd=J2000) {
      const local=frame(jd);
      if(revision!==model.excavation!.revision){
        for(const node of rocks.children)if(node instanceof T.InstancedMesh){
          node.geometry.dispose();
          node.dispose();
        }
        scree.material.dispose();
        rocks.clear();
        scree=outcrops(rocks,model,world);
        revision=model.excavation!.revision;
      }
      scree.visible=camera.position.lengthSq()<180**2;
      center.copy(position(world.body.id,jd));
      const day=T.MathUtils.smoothstep(sun.position.y,-.13,.14);
      const density=thermal?0:haze?1:thin?.02:.56;
      const lift=T.MathUtils.smoothstep(camera.position.y,0,18000);
      fog.color.copy(horizon).multiplyScalar(thermal?.02:vacuum?.18:.05+day*(1-.83*lift));
      fog.density=1/Math.min(camera.far*.32,(haze?310:thin?2600:890)+Math.max(0,camera.position.y)*4);
      const uniforms=skyMaterial.uniforms;
      uniforms.apparent.value=BODY.sun.radius/center.length();
      uniforms.horizon.value.copy(fog.color);
      uniforms.zenith.value.copy(fog.color).multiplyScalar(vacuum?.05:.46);
      uniforms.glow.value=thermal?0:(vacuum?.25:.84)*day;
      sun.intensity=(haze?1.12:3.26)*T.MathUtils.smoothstep(sun.position.y,-.025,.18);
      fill.intensity=thermal?2.1:.7+day*(haze?1.42:.31);
      if (!thermal) {
        fill.color.copy(blue).lerp(warm,density);
        fill.groundColor.copy(horizon).lerp(blue,.49);
        sun.color.setHex(0xfff9ed).lerp(warm,density*.7);
      }
      field.position.copy(camera.position);
      field.quaternion.setFromRotationMatrix(local);
      field.scale.setScalar(camera.far*.87);
      field.material.opacity=thermal?0:thin?1:haze?0:(1-day)*.64;
      field.visible=field.material.opacity>0;
      planet?.update(time,camera,sun.position,!thermal && !haze,jd,center,local);
      sample(time,index,thermal);
    },
    dispose() {
      planet?.dispose();
      field.geometry.dispose();
      field.material.dispose();
    },
  };
}
