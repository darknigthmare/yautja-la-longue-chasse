import * as T from 'three';
import { pebble as stone } from './fieldStone';
import type { Site } from './geo';
import { hash, ledge, noise, shelter, type TerrainModel } from './terrainModel';
import { trail } from './tracking';
import type { Weather } from './weather';
import type { Animal } from './wildlife';

// Shared material and one draw per geometry. For wide forests rewrite just
// the instance buffers when the eye crosses a 24 m cell.
function batch(root:T.Group,geometry:T.BufferGeometry,material:T.Material,capacity:number,name:string) {
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name=name;
  mesh.count=0;
  const transform=new T.Object3D();
  root.add(mesh);
  function put(x:number,y:number,z:number,w:number,h:number,d:number,color:T.Color,angle=0,tilt=0) {
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(0,angle,tilt,'YXZ');
    transform.updateMatrix();
    mesh.setMatrixAt(mesh.count,transform.matrix);
    mesh.setColorAt(mesh.count++,color);
  }
  return {mesh,put};
}

// A folded, drooping leaf has two lit faces and a lighter distal tip.
function leaves(blades:number,grass=false) {
  const positions:number[]=[],colors:number[]=[];
  for(let i=0;i<blades;i++) {
    const a=2.4*i, c=Math.cos(a), s=Math.sin(a);
    const extent=.98-.62*i/blades;
    const span=grass?.44*extent:extent;
    const tip=grass?.65+.32*Math.sin(i*2):.28+.58*i/blades;
    const width=grass?.058:.105;
    function point(t:number,side:number) {
      const curve=Math.sin(t*Math.PI);
      const h=t*tip+curve*(grass?.06:.32)-Math.abs(side)*curve*width*.64;
      const r=span*(grass?.68+.32*t:t);
      positions.push(r*c+side*s*width*curve,h,r*s-side*c*width*curve);
      colors.push(.23+t*.92,.28+t*.82,.24+t*.44);
    }
    for(const k of [-1,1]) {
      point(0,0);point(.45,k);point(.5,0);
      point(.5,0);point(.45,k);point(1,0);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

function tinted(geo:T.BufferGeometry) {
  const p=geo.attributes.position;
  const colors:number[]=[];
  for(let i=0;i<p.count;i++) {
    const h=p.getY(i);
    const v=.77+.37*h+.08*Math.sin(p.getX(i)*8+p.getZ(i)*13);
    colors.push(v,v,v);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geo;
}

export function forest(root:T.Group,model:TerrainModel,site:Site,palette:number[]) {
  const [, ,dark,light]=palette;
  const pine=site.biome==='mountain';
  const tropical=site.biome==='forest'||site.biome==='wetland';
  const bare=site.biome==='desert'||site.biome==='ice';
  const leaf=new T.Color(light), shade=new T.Color(dark), tint=new T.Color();
  const rock=new T.Color(site.biome==='ice'?0x86abc4:site.biome==='desert'?0xad663d:0x727769);
  const solid=new T.MeshLambertMaterial({vertexColors:true});
  const wood=new T.MeshLambertMaterial({vertexColors:true});
  wood.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 bark;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bark=position;
    `);
    shader.fragmentShader='varying vec3 bark;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float ridge=atan(bark.x,bark.z)*25.+.72*sin(bark.y*19.+bark.z*6.);
      float grooves=sin(ridge)+.49*sin(3.*ridge+13.*bark.y);
      float attenuation=1.-smoothstep(.17,1.3,fwidth(ridge));
      diffuseColor.rgb*=1.+.21*grooves*attenuation;
    `);
  };
  const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const wind={value:new T.Vector3()};
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind;
    shader.vertexShader='uniform vec3 wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 p=instanceMatrix[3].xz;
      float t=wind.z+dot(p,vec2(.45,.23));
      float size=length(instanceMatrix[1].xyz);
      float bend=(.48*sin(t*1.7)+.21*sin(t*2.9+position.x*2.)+.5);
      transformed.xz+=wind.xy*bend*smoothstep(-.4,.85,position.y)/max(1.,size);
    `);
  };
  const n=Math.max(1,model.features.length);
  const trunks=batch(root,tinted(new T.CylinderGeometry(.56,1,1,6)),wood,n*2,'trunks');
  const crowns=batch(root,tinted(pine?new T.ConeGeometry(1,2,7):new T.IcosahedronGeometry(1)),foliage,n*4,'canopy');
  const sprays=tropical&&!model.osm?batch(root,leaves(8),foliage,520,'leaf-sprays'):null;
  const stones=batch(root,tinted(stone(3)),solid,n,'boulders');
  const bark=new T.Color(0x5b412f);
  const canopy=sprays?[trunks,crowns,stones,sprays]:[trunks,crowns,stones];
  const detail=new T.Group();
  detail.name='understory';
  root.add(detail);
  if (!model.osm) {
    const clues=trail(model);
    const grass=!bare?batch(detail,leaves(6,true),foliage,4900,'meadow'):null;
    const fern=tropical?batch(detail,leaves(11),foliage,720,'ferns'):null;
    const pebble=batch(detail,tinted(stone(1)),solid,1750,'scree');
    const flowers=!bare?batch(detail,tinted(new T.IcosahedronGeometry(1)),solid,700,'blooms'):null;
    const gold=new T.Color(0xfdd36b),red=new T.Color(0xff7844);
    for(let i=0;i<3200;i++) {
      const x=hash(i,1,model.seed)*76-38, z=hash(i,2,model.seed)*94-22;
      const y=model.height(x,z);
      if (y<model.seaLevel+.06 || model.waterAt?.(x,z) || Math.abs(x-8)<3.6 && Math.abs(z-31)<3.6) continue;
      if (clues.some(p=>(p.x-x)**2+(p.z-z)**2<1.25**2)) continue;
      const u=hash(i,3,model.seed),v=hash(i,4,model.seed);
      const clearing=Math.abs(x)<1.9 && z>0 && z<48 || x*x+z*z<65;
      if (i<1750) {
        const r=(.034+.18*u**3)*(clearing?.44:1);
        pebble.put(x,y,z,r,r*.44,r*.75,tint.copy(rock).multiplyScalar(.49+v),i);
      }
      if (clearing||!grass) continue;
      const patch=noise(x/7,z/7,model.seed);
      const size=(.07+.42*u)*(.58+patch);
      const brush=tint.copy(shade).lerp(leaf,.17+.72*v).multiplyScalar(.84+.51*patch);
      if (fern && i<720 && Math.abs(x)>3.2) {
        const scale=.53+size*2.9;
        fern.put(x,y-.04,z,scale,scale*.76,scale,brush,i);
      } else {
        grass.put(x,y-.03,z,size*1.25,size,size,brush,i);
        if(Math.abs(x)<12 && Math.abs(z-29)<30 && grass.mesh.count+3200-i+2<4900) {
          for(let k=0;k<2;k++) {
            const dx=x+(k?-.23:.18),dz=z+Math.sin(i+k)*.28;
            grass.put(dx,model.height(dx,dz)-.02,dz,size*.95,size*.72,size*.81,brush,i+k);
          }
        }
        if (flowers && patch>.57 && i%4===0) {
          const r=.038+u*.036;
          flowers.put(x,y+size*.8,z,r,r*.53,r,patch>.78?red:gold,i);
        }
      }
    }
  }
  let cellX=Infinity,cellZ=Infinity,extent=-1;
  return (time:number,camera:T.PerspectiveCamera,weather:Weather)=>{
    const {x,y,z}=camera.position;
    detail.visible=Math.hypot(x,y,z-24)<125;
    wind.value.set(weather.windX*.012,weather.windZ*.012,time);
    const cx=Math.round(x/24)*24,cz=Math.round(z/24)*24;
    const range=y>110?Infinity:model.osm?490:228;
    if(cellX===cx && cellZ===cz && range===extent) return;
    cellX=cx;cellZ=cz;extent=range;
    for(const item of canopy) item.mesh.count=0;
    for(const f of model.features) {
      const {x,y,z,radius:r,height:h}=f;
      const d=(x-cx)**2+(z-cz)**2;
      if(d>range**2) continue;
      const yaw=hash(Math.floor(x),Math.floor(z),model.seed+13)*Math.PI*2;
      if(f.kind==='stone') {
        stones.put(x,y+h*.32,z,r,h*.76,r,tint.copy(rock).multiplyScalar(1+.26*Math.cos(yaw)),yaw,.15);
        continue;
      }
      const w=(2+r*3.2)*(pine?.77:1.04);
      trunks.put(x,y+h*.37-1,z,r,h*.74+2,r,bark);
      crowns.put(x,y+h*.78,z,w,pine?h*.32:w*.65,w,tint.copy(shade).lerp(leaf,.35+.23*Math.cos(yaw)),yaw);
      if (d>=130**2) continue;
      const dx=Math.cos(yaw), dz=-Math.sin(yaw);
      trunks.put(x+dx*w*.29,y+h*.57,z+dz*w*.29,r*.48,w*1.04,r*.48,bark,yaw,-.66);
      for(let k=0;k<(d<75**2?3:1);k++){
        const angle=yaw+k*2.4;
        const span=w*(.62+.13*Math.cos(angle));
        crowns.put(x+Math.cos(angle)*span,y+h*(.62+k*.062),z-Math.sin(angle)*span,
          span,pine?h*.19:span*.68,span,tint.copy(shade).lerp(leaf,.13+.18*k),angle);
        if(sprays && d<62**2 && sprays.mesh.count<520) {
          sprays.put(x+Math.cos(angle)*span*1.42,y+h*(.62+k*.062)-span*.22,
            z-Math.sin(angle)*span*1.42,.85*w,.47*w,.74*w,tint,angle,Math.PI);
        }
      }
    }
    for (const {mesh} of canopy) {
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      mesh.boundingSphere=null;
    }
  };
}

// Instanced cladding, folded roof, window frame and safety stripes.
export function blind(root:T.Group) {
  const box=batch(root,new T.BoxGeometry(),new T.MeshLambertMaterial(),180,'timber-blind');
  const wood=new T.Color(0x98633e), trim=new T.Color(0x453425);
  const roof=new T.Color(0x426563),steel=new T.Color(0x6a807c),hazard=new T.Color(0xf8b94f);
  const tint=new T.Color();
  function plank(x:number,y:number,z:number,w:number,h:number,d:number,color:T.Color) {
    box.put(x,y+h*.5,z,w,h,d,color);
  }
  for(const {x,y,z,width,height,depth} of shelter) {
    plank(x,y,z,width,height,depth,y>3?roof:trim);
    if(y>3) continue;
    const n=Math.ceil(height/.27);
    for(let i=0;i<n;i++) {
      plank(x,y+height*i/n,z,width+.012,height/n-.014,depth+.012,
        tint.copy(wood).multiplyScalar(.64+.46*hash(x*11,i,19)));
    }
  }
  for(const s of [-1,1]) {
    for(const z of [28,34]) plank(8+s*3,0,z,.3,3.2,.3,trim);
    plank(8+s,0,28,.16,3.2,.3,trim);
    plank(8+s*3,0,31,.27,.25,6,steel);
  }
  for(let i=-9;i<=9;i++) plank(8+i*.36,3.38,31,.05,.024,6.8,steel);
  plank(8,.85,34,6,.1,.42,trim);
  plank(8,.002,31,6,.018,6,trim);
  plank(8,3,28,6,.2,.3,trim);
  plank(0,0,21,6,ledge.height,ledge.depth,trim);
  for(let i=0;i<3;i++) plank(0,.035+i*.222,21,6,.205,ledge.depth+.018,wood);
  plank(0,.69,21,6,.04,ledge.depth+.07,steel);
  for (const s of [-1,1]) {
    for(let i=1;i<=3;i++) plank(s*(2.88-.18*i),.691,21,.11,.041,ledge.depth+.072,hazard);
    plank(s*2.89,0,21,.14,.715,ledge.depth+.05,steel);
  }
}

// A tapir-like field animal. Ears, snout and jaw share a pivot with the
// skull. Opposite diagonal legs move together, with a separate knee and hoof.
export function grazer(root:T.Group,model:TerrainModel,striped=false) {
  const body=new T.Group();
  body.name=striped?'striped-grazer':'field-grazer';
  if(striped) body.scale.setScalar(.9);
  root.add(body);
  const skin=new T.MeshLambertMaterial();
  const parts=batch(body,new T.IcosahedronGeometry(1,1),skin,48,'articulated-hide');
  parts.mesh.frustumCulled=false;
  const hide=new T.Color(striped?0x834c2e:0x443335),light=new T.Color(striped?0xb07645:0x624b44);
  const ivory=new T.Color(0xe4cfad);
  const black=new T.Color(0x140f13),nose=new T.Color(0x34292d),pink=new T.Color(0x9b6551);
  const white=new T.Color(0xfff8dd);
  const feet=new T.Mesh(new T.PlaneGeometry(3.4,1.74),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){gl_FragColor=vec4(.02,.015,.02,.57*(1.-smoothstep(.03,.24,dot(p,p))));}`,
  }));
  feet.rotation.x=-Math.PI*.5;
  feet.position.y=.019;
  body.add(feet);
  return (time:number,thermal:boolean,animal?:Animal)=>{
    body.visible=!striped||!!animal;
    if(!body.visible) return;
    if(animal) {
      body.position.copy(animal);
      body.rotation.y=Math.PI/2-animal.yaw;
    } else {
      const target=model.animal(time), next=model.animal(time+.05);
      body.position.copy(target);
      body.rotation.y=Math.atan2(target.z-next.z,next.x-target.x);
    }
    const pace=animal?animal.travel*3.8:time*5.7;
    const bounce=(animal?.flee ? .056 : .026)*Math.sin(pace*2);
    const lift=.93+bounce;
    const grazing=animal?.flee?-.22:.46*Math.max(0,Math.sin(.84*time))**4;
    const angle=-.2+.08*Math.sin(pace)-grazing;
    const c=Math.cos(angle),s=Math.sin(angle);
    const {mesh,put}=parts;
    mesh.count=0;
    put(.34,lift,0,.53,.54,.42,hide);
    put(-.52,lift,0,.49,.5,.395,hide);
    put(-.12,lift+.026,0,.57,.544,.444,striped?light:ivory);
    if(striped) {
      for(const x of [-.47,-.15,.18]) put(x,lift+.12,0,.055,.47,.45,ivory,0,-.17);
    }
    put(-.98,lift-.06,.06*Math.sin(time*5),.055,.15,.06,nose,0,.28);
    function head(x:number,y:number,z:number,w:number,h:number,d:number,color:T.Color,tilt=0) {
      put(.51+x*c-y*s,lift+.14+y*c+x*s,z,w,h,d,color,0,angle+tilt);
    }
    head(.04,0,0,.32,.44,.33,hide,.11);
    head(.39,-.02,0,.39,.33,.31,light);
    head(.65,-.08,0,.28,.21,.23,hide,-.25);
    head(.84,-.23,0,.135,.215,.155,nose,.18);
    head(.83,-.4,0,.105,.094,.135,nose);
    head(.61,-.23,0,.18,.066,.15,pink);
    for(const side of [-1,1]) {
      const swivel=.14*Math.sin(2.4*time+side);
      head(.16,.3,side*.206,.086,.16,.085,hide,.55+swivel);
      head(.126,.393,side*.206,.071,.074,.076,ivory,.55+swivel);
      head(.52,.03,side*.279,.052,.049,.041,black);
      head(.54,.048,side*.312,.014,.014,.014,white);
      head(.903,-.424,side*.08,.029,.026,.032,black);
      for(const front of [-1,1]) {
        const phase=pace+(side===front?0:Math.PI);
        const swing=Math.sin(phase), up=.095*Math.max(0,Math.cos(phase));
        const x=front*.535,z=side*.236;
        put(x+swing*.065,lift-.26,z,.18,.36,.158,hide,0,swing*.2);
        put(x+swing*.14,.29+up,z,.112,.235,.104,light,0,swing*.19);
        put(x+.03+swing*.18,.074+up,z,.143,.087,.11,black);
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    skin.emissive.setHex(thermal?0xff8025:0);
  };
}
