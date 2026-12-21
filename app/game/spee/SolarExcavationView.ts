import * as T from 'three';
import {buildGallery,galleryOpenings,releaseGallery} from './GalleryMesh';
import {PIT_LIMIT,PIT_RADIUS} from './solarExcavation';
import type {TerrainModel} from './terrainModel';

// Keep the coarse ground buffers resident. Discard only the footprint of
// the detailed replacement geometry. Both materials use local X/Z metres.
function apertures(material:T.Material){
  const passages=galleryOpenings(material);
  const pits=Array.from({length:PIT_LIMIT},()=>new T.Vector2()),count={value:0};
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  const entry=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.pitCenters={value:pits};
    shader.uniforms.pitCount=count;
    shader.vertexShader='varying vec2 pitXZ;\n'+shader.vertexShader.replace(entry,'$&\n pitXZ=position.xz;\n');
    shader.fragmentShader=`
      varying vec2 pitXZ;
      uniform vec2 pitCenters[${PIT_LIMIT}];
      uniform int pitCount;
    `+shader.fragmentShader.replace(entry,`$&
      for(int i=0;i<${PIT_LIMIT};i++){
        if(i>=pitCount)break;
        vec2 delta=pitXZ-pitCenters[i];
        if(dot(delta,delta)<${PIT_RADIUS**2})discard;
      }`);
  };
  material.customProgramCacheKey=()=>key+'-pits-v1';
  return (field?:TerrainModel['excavation'])=>{
    passages(field?.galleries??[]);
    count.value=field?.pits.length??0;
    field?.pits.forEach((p,i)=>pits[i].set(p.x,p.z));
  };
}

// A single indexed mesh for all local pits. The thin outer lip overlaps
// the cut by 5 cm, preventing slivers between circular and polygonal rims.
function bowls(m:TerrainModel){
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
  const base=new T.Color(m.offworld!.material.ground),color=new T.Color();
  const rings=18,edges=48;
  for(const pit of m.excavation!.pits){
    const first=vertices.length/3;
    const index=(ring:number,j:number)=>ring===0?first:first+1+(ring-1)*edges+j%edges;
    for(let i=0;i<=rings;i++){
      const radius=i*(PIT_RADIUS+.05)/rings;
      for(let j=0;j<(i?edges:1);j++){
        const angle=2*Math.PI*j/edges;
        const x=pit.x+Math.sin(angle)*radius,z=pit.z+Math.cos(angle)*radius;
        const y=m.height(x,z);
        vertices.push(x,y+(i===rings?.025:0),z);
        const rock=.62+.37*i/rings+.13*Math.cos(y*13)+.08*Math.sin(37*x-21*z);
        color.copy(base).multiplyScalar(rock).toArray(colors,colors.length);
        if(!i)continue;
        const a=index(i-1,j),b=index(i,j),c=index(i,j+1),d=index(i-1,j+1);
        indices.push(a,b,c);
        if(i>1)indices.push(a,c,d);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 pitPosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n pitPosition=position;');
    shader.fragmentShader=`
      varying vec3 pitPosition;
      float grain(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=pitPosition;
      vec2 uv=p.xz+vec2(.31,-.27)*p.y;
      float coarse=grain(floor(uv*16.));
      float fine=grain(floor(uv*68.));
      float seam=sin(21.*p.y+2.*sin(.75*p.x-.43*p.z)+coarse*.52);
      float lod=1.-smoothstep(.018,.075,length(fwidth(uv)));
      diffuseColor.rgb*=.91+.13*seam+lod*(.56*coarse+.45*fine-.47);
    `);
  };
  const mesh=new T.Mesh(geo,material);
  mesh.name='fosses-solaires';
  return mesh;
}

export class SolarExcavationView {
  readonly root=new T.Group();
  private revision=-1;
  private active?:TerrainModel;
  private chips?:T.InstancedMesh<T.IcosahedronGeometry,T.MeshLambertMaterial>;
  private transform=new T.Object3D();
  private clip?:ReturnType<typeof apertures>;
  private material:T.Material;
  constructor(material:T.Material){
    this.material=material;
    this.root.name='chantiers-solaires';
  }
  // A transient burst accompanies live work only. Reloading a saved
  // gallery restores its geometry without replaying the initial blast.
  private debris(model:TerrainModel|undefined,time:number){
    const hit=model?.excavation?.impact;
    const dt=time-(hit?.time??0);
    if(!hit||!model?.offworld||dt<0||dt>1.3){
      if(this.chips)this.chips.visible=false;
      return;
    }
    const {body,material}=model.offworld;
    if(!this.chips){
      this.chips=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),34);
      this.chips.frustumCulled=false;
    }
    const chips=this.chips;
    if(!chips.parent)this.root.parent?.add(chips);
    chips.visible=true;
    chips.material.color.set(material.ground);
    for(let i=0;i<chips.count;i++){
      const a=i*2.39996,u=(i*17%29)/29,k=(i*7%23)/23;
      const r=hit.fall?u*1.35:dt*(.7+u*3.4);
      const y=hit.y+dt*(hit.fall?-1.5-k:1.6+2.6*k)-.5*body.gravity*dt*dt;
      this.transform.position.set(hit.x+r*Math.cos(a),y,hit.z+r*Math.sin(a));
      this.transform.rotation.set(a+dt*6,dt*(u+.3)*10,i);
      this.transform.scale.setScalar((.032+.13*k)*(1-T.MathUtils.smoothstep(dt,.7,1.3)));
      this.transform.updateMatrix();
      chips.setMatrixAt(i,this.transform.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;
  }
  update(model?:TerrainModel,time=0){
    this.debris(model,time);
    const field=model?.excavation;
    if(this.active===model&&this.revision===(field?.revision??0))return;
    this.active=model;
    this.revision=field?.revision??0;
    if(this.root.children.length)releaseGallery(this.root);
    if(!model||!field||!field.pits.length&&!field.galleries.length){
      this.clip?.();
      return;
    }
    this.clip??=apertures(this.material);
    this.clip(field);
    if(field.pits.length)this.root.add(bowls(model));
    const kind=model.offworld!.material.kind;
    const stone=kind==='ice'?'ice':kind==='volcanic'?'volcano':'rock';
    for(const g of field.galleries)this.root.add(buildGallery(g,model.nativeHeight,stone));
  }
  detach(){
    this.chips?.removeFromParent();
    this.root.removeFromParent();
  }
  dispose(){
    this.detach();
    this.chips?.dispose();
    this.chips?.material.dispose();
    this.chips?.geometry.dispose();
    releaseGallery(this.root);
    this.clip?.();
    this.active=undefined;
  }
}
