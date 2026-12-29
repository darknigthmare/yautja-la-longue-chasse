import * as T from 'three';
import type {HerdPose} from './EarthHerd.ts';
import type {RegionalKind} from './earthModels.ts';
import silhouettes from './data/regionalShapes.json' with {type:'json'};

const capacity=24;
const {sin,cos}=Math;

/** The light pose uses the same axes and leg order as the skinned mesh.
 * Four stride offsets and four contacts feed a whole instance without
 * touching its vertex buffer, including while its GLB is still in flight. */
const gait=`
attribute float part;
attribute vec4 stride;
attribute vec4 ground;
attribute vec4 posture;
vec3 articulated(){
  vec3 p=position;
  float y=p.y;
  p.y=y*posture.x + p.z*posture.y + posture.z;
  p.z=p.z*posture.x - y*posture.y;
  if(part>=3.&&part<11.){
    int i=int(mod(part-3.,4.));
    float flex=part<7.?.23:.85;
    p.z+=stride[i]*flex;
    p.y+=ground[i]*flex;
  }
  if(part==1.||part==2.){
    p.y+=posture.w*(part==2.?1.:.34);
  }
  return p;
}
`;

function articulated<TMaterial extends T.Material>(mat:TMaterial){
  mat.onBeforeCompile=program=>{
    program.vertexShader=gait+program.vertexShader.replace('#include <begin_vertex>','vec3 transformed=articulated();');
  };
  mat.customProgramCacheKey=()=> 'fauna-regional-'+mat.type;
  return mat;
}

function silhouette(kind:RegionalKind){
  const {mesh,lo,hi,n}=silhouettes[kind];
  const bytes=Uint8Array.from(atob(mesh),c=>c.charCodeAt(0));
  const position=new Float32Array(3*n),tint=new Float32Array(3*n),parts=new Uint8Array(n);
  const c=new T.Color();
  for(let i=0;i<n;i++){
    const j=i*7;
    for(let k=0;k<3;k++)position[i*3+k]=lo[k]+(hi[k]-lo[k])*bytes[j+k]/255;
    c.setRGB(bytes[j+3]/255,bytes[j+4]/255,bytes[j+5]/255,T.SRGBColorSpace).toArray(tint,i*3);
    parts[i]=bytes[j+6];
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(position,3));
  geo.setAttribute('color',new T.BufferAttribute(tint,3));
  geo.setAttribute('part',new T.BufferAttribute(parts,1));
  geo.setIndex(new T.Uint16BufferAttribute(bytes.subarray(7*n),1));
  geo.computeVertexNormals();
  for(const name of ['stride','ground','posture']){
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage));
  }
  return geo;
}

type Batch=T.InstancedMesh<T.BufferGeometry,T.Material>;

export class WildlifeLod{
  readonly root=new T.Group();
  private readonly models=new Map<RegionalKind,Batch>();
  private readonly summer=articulated(new T.MeshLambertMaterial({vertexColors:true}));
  private readonly depth=articulated(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
  private readonly thermal:T.ShaderMaterial;
  private readonly rotation=new T.Matrix4().makeRotationY(Math.PI);
  private readonly matrix=new T.Matrix4();
  private readonly coat=new T.Color();
  constructor(thermal:T.ShaderMaterial){
    this.thermal=thermal.clone();
    this.thermal.vertexShader=gait+thermal.vertexShader.replace('vec4(position,1.)','vec4(articulated(),1.)');
    this.root.name='Faune régionale · silhouettes';
    this.root.visible=false;
  }
  begin(){
    for(const mesh of this.models.values())mesh.count=0;
    this.root.visible=false;
  }
  draw(kind:RegionalKind,p:HerdPose){
    let mesh=this.models.get(kind);
    if(!mesh){
      mesh=new T.InstancedMesh<T.BufferGeometry,T.Material>(silhouette(kind),this.summer,capacity);
      mesh.name='fauna-'+kind;
      mesh.customDepthMaterial=this.depth;
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.count=0;
      // The planet visibility pass already checked the complete pose envelope.
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.root.add(mesh);
    }
    const index=mesh.count;
    if(index>=capacity)return;
    if(!index){
      this.models.delete(kind);
      this.models.set(kind,mesh);
    }
    const {stride,ground,posture}=mesh.geometry.attributes;
    for(let i=0;i<4;i++){
      stride.setComponent(index,i,p.steps[i].ahead);
      ground.setComponent(index,i,p.steps[i].height-p.rise);
    }
    const hip=silhouettes[kind].hip[1];
    posture.setXYZW(index,cos(p.tilt),sin(p.tilt),p.rise,hip*(p.head*.23-p.graze*.81));
    mesh.setMatrixAt(index,this.matrix.multiplyMatrices(p.matrix,this.rotation));
    mesh.setColorAt(index,p.heat??this.coat.setScalar(p.tone));
    mesh.material=p.heat?this.thermal:this.summer;
    mesh.count++;
    this.root.visible=true;
  }
  end(){
    for(const [kind,m] of this.models){
      m.visible=m.count>0;
      if(!m.visible){
        if(this.models.size>12){
          this.release(m);
          this.models.delete(kind);
        }
        continue;
      }
      const {stride,ground,posture}=m.geometry.attributes as Record<string,T.InstancedBufferAttribute>;
      for(const field of [stride,ground,posture,m.instanceMatrix,m.instanceColor!]){
        field.clearUpdateRanges();
        field.addUpdateRange(0,m.count*field.itemSize);
        field.needsUpdate=true;
      }
    }
  }
  private release(m:Batch){
    m.removeFromParent();
    m.geometry.dispose();
    m.dispose();
  }
  dispose(){
    for(const mesh of this.models.values())this.release(mesh);
    this.models.clear();
    this.summer.dispose();this.depth.dispose();
    this.thermal.dispose();
    this.root.removeFromParent();
  }
}
