import * as T from 'three';
import { cityIndexes, cityPaving } from './planetObstacles.ts';
import { FrustumBatch } from './FrustumBatch.ts';
import {groundAt} from './streamedRegions.ts';
import {paving} from './earthPaving.ts';
import {bedAt,bed,type Bed} from './earthFloor.ts';
import { pebble } from './fieldStone.ts';
import type { Chart } from './planetGrid.ts';

/** Multiple narrow, recurved blades per crown. The broader rosettes use
 * their own geometry. Both stay under knee height at authored scale. */
function blades() {
  const pos:number[]=[],colors:number[]=[],index:number[]=[];
  for(let i=0;i<14;i++){
    const angle=i*2.399963,s=Math.sin(angle),c=Math.cos(angle);
    const reach=.17+.053*i,height=.95-.02*i-.18*Math.sin(i*9.41)**2;
    const k=pos.length/3,khaki=i%5===1;
    const add=(l:number,w:number,y:number,t:number)=>{
      pos.push(c*l-s*w,y,s*l+c*w);
      colors.push(t*(khaki?1.12:.84),t,t*(khaki ? .48 : .73));
    };
    add(.012,-.027,0,.26);add(.012,.027,0,.26);
    add(reach*.23,-.026,height*.59,.68);add(reach*.23,.026,height*.59,.76);
    add(reach*.60,-.015,height*.91,.87);add(reach*.60,.015,height*.91,1.08);
    add(reach,0,height-.25*(i/14)**2,1.31);
    index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4,k+4,k+5,k+6);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Curved, folded leaves share their central rib. The subdued base and
// light tips survive backlighting without a cutout texture or alpha sort.
function rosette() {
  const pos:number[]=[],colors:number[]=[],index:number[]=[];
  for(let i=0;i<8;i++){
    const a=2.4*i,c=Math.cos(a),s=Math.sin(a);
    const reach=.26+.084*i,height=.95-.075*i;
    const k=pos.length/3;
    const leaf=(l:number,w:number,y:number,t:number)=>{
      pos.push(c*l-s*w,y,s*l+c*w);
      colors.push(t*.94,t,t*(i%2?.68:.88));
    };
    leaf(0,0,0,.24);
    for(const f of [.39,.73]){
      const y=height*(1.9*f-f*f);
      const w=f===.39?.125:.09;
      leaf(reach*f,-w,y,.48+.4*f);
      leaf(reach*f,0,y+.045,.73+.56*f);
      leaf(reach*f,w,y,.51+.42*f);
    }
    leaf(reach,0,height-.018*i,1.35);
    for(const n of [0,1,2,0,2,3,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6])index.push(k+n);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function coverMaterial(grass:boolean) {
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const time={value:0};
  material.customProgramCacheKey=()=>grass?'low-cover':'small-stones';
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 foot=(modelMatrix*instanceMatrix[3]).xyz;
      float factor=1.-smoothstep(11.,19.,distance(foot,cameraPosition));
      ${grass?`
      vec2 patchPosition=instanceMatrix[3].xz;
      float gust=sin(dot(patchPosition,vec2(.51,.28))+windTime*2.3);
      float sway=sin(dot(patchPosition,vec2(.16,-.19))+windTime*1.35);
      // The breeze crosses the patch in chart space. Convert it back to
      // the local axes so differently rotated plants lean together.
      vec2 drift=vec2(.12+.1*gust+.06*sway,.05*sway);
      vec2 axis=normalize(instanceMatrix[0].xz);
      transformed.xz+=vec2(dot(axis,drift),dot(vec2(-axis.y,axis.x),drift))*position.y*position.y;
      `:''}
      transformed*=factor;`);
    // A blade against the sun lets a yellower light through.
    if(grass)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.05,1.,.45)*.42*max(0.,dot(-normal,directionalLights[0].direction));
      #endif`);
  };
  return {material,time};
}

const colors={grass:0xb6b46a,forest:0x7eaa4b,wetland:0x9ca554,mountain:0x948f63,ice:0,desert:0xb19558,ocean:0};
const leaves={grass:.105,forest:.41,wetland:.34,mountain:.12,ice:0,desert:0,ocean:0};
const chance={grass:.82,forest:.77,wetland:.81,mountain:.17,ice:0,desert:.034,ocean:0};
const stones={grass:0x80776c,forest:0x696759,wetland:0x6a695d,mountain:0x747c89,ice:0xb3d6ec,desert:0xad7951,ocean:0};

// Low decoration stays below knee height and shrinks before each spatial
// refresh. The instance buffers live for the entire descent.
export class GroundCover {
  readonly root=new T.Group();
  readonly center=new T.Vector2();
  private pixels=new Uint8Array(256*256);
  readonly contacts=new T.DataTexture(this.pixels,256,256,T.RedFormat);
  private foliage=coverMaterial(true);
  private rock=coverMaterial(false);
  private grass=new T.InstancedMesh(blades(),this.foliage.material,2704);
  private herbs=new T.InstancedMesh(rosette(),this.foliage.material,640);
  private pebbles=new T.InstancedMesh(pebble(),this.rock.material,600);
  private readonly batch=new FrustumBatch();
  // Originals stay resident in every direction. Only the compacted prefix
  // of each instanced geometry is uploaded when the visibility mask changes.
  private readonly layers=[this.grass,this.herbs,this.pebbles].map(mesh=>({
    mesh,count:0,matrices:new Float32Array(mesh.instanceMatrix.array.length),
    colors:new Float32Array(mesh.instanceMatrix.count*3),
  }));
  private readonly mask=new Uint8Array(this.layers.reduce((n,l)=>n+l.mesh.instanceMatrix.count,0));
  private readonly spheres=new Float32Array(this.mask.length*4);
  private readonly origin=new T.Matrix4();
  private readonly world=new T.Matrix4();
  private readonly eye=new T.Vector3();
  private revision=0;
  private resident=0;
  // Reuse the overlapping part of the 48 m window, including rejected
  // positions. A 6 m eastward step replaces just the exposed crescent.
  private samples=new Array<{i:number;j:number;p:ReturnType<Chart['project']>;paved:boolean;soil:Bed}>(48*48);
  private districts:ReturnType<typeof cityIndexes>=[];
  readonly sampling={fresh:0,reused:0};
  private submitted=0;
  private chart?:Chart;
  private x=NaN;
  private z=NaN;

  constructor() {
    for(const {mesh} of this.layers){
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage);
    }
    this.contacts.minFilter=this.contacts.magFilter=T.LinearFilter;
    this.grass.name='Graminées';
    this.herbs.name='Feuilles en rosette';
    this.pebbles.name='Galets';
    this.root.add(this.grass,this.herbs,this.pebbles);
    this.root.name='Sous-bois · galets';
    this.grass.frustumCulled=this.pebbles.frustumCulled=this.herbs.frustumCulled=false;
  }

  get stats(){
    const stats=this.batch.stats;
    return {...stats,resident:this.resident,submitted:this.root.visible?this.submitted:0,
      tested:this.root.visible?stats.tested:0,visible:this.root.visible?stats.visible:0};
  }

  private capture(){
    this.resident=0;
    this.revision++;
    // Relative coordinates keep the GPU plane margin tight even on a
    // mountain, or after travelling kilometres from the tangent origin.
    let height=0;
    for(const layer of this.layers){
      const {mesh,matrices,colors}=layer;
      layer.count=mesh.count;
      matrices.set(mesh.instanceMatrix.array.subarray(0,16*mesh.count));
      colors.set(mesh.instanceColor!.array.subarray(0,3*mesh.count));
      for(let i=0;i<mesh.count;i++){
        const m=i*16,k=this.resident++*4;
        if(!k)height=matrices[m+13];
        this.spheres[k]=matrices[m+12]-this.x;
        this.spheres[k+1]=matrices[m+13]-height;
        this.spheres[k+2]=matrices[m+14]-this.z;
        // Conservative envelope including tip movement in coverMaterial.
        this.spheres[k+3]=2*Math.max(matrices[m+5],Math.hypot(matrices[m],matrices[m+2]),
          Math.hypot(matrices[m+8],matrices[m+10]))+.02;
      }
    }
    this.origin.makeTranslation(this.x,height,this.z);
    this.mask.fill(2);
  }

  private compact(camera?:T.Camera){
    this.root.updateWorldMatrix(true,false);
    this.world.multiplyMatrices(this.root.matrixWorld,this.origin);
    const flags=camera?this.batch.mask(camera,this.world,this.spheres,this.resident,this.revision):null;
    if(camera)this.eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.world.invert());
    else this.batch.stats.tested=this.batch.stats.visible=this.resident;
    this.submitted=0;
    let base=0;
    for(const {mesh,count,matrices,colors} of this.layers){
      let changed=false;
      for(let i=base;i<base+count;i++){
        const k=i*4,dx=this.spheres[k]-this.eye.x,dy=this.spheres[k+1]-this.eye.y,dz=this.spheres[k+2]-this.eye.z;
        // The shader fades the entire instance to zero at 19 m.
        const show=flags?Number(flags[i]&&dx*dx+dy*dy+dz*dz<19.02**2):1;
        if(show!==this.mask[i]){changed=true;this.mask[i]=show;}
      }
      if(changed){
        const matrix=mesh.instanceMatrix,color=mesh.instanceColor!;
        let n=0;
        for(let i=0;i<count;i++)if(this.mask[base+i]){
          for(let j=0;j<16;j++)matrix.array[n*16+j]=matrices[i*16+j];
          for(let j=0;j<3;j++)color.array[n*3+j]=colors[i*3+j];
          n++;
        }
        mesh.count=n;
        if(n)for(const attr of [matrix,color]){
          attr.clearUpdateRanges();
          attr.addUpdateRange(0,n*attr.itemSize);
          attr.needsUpdate=true;
        }
      }
      this.submitted+=mesh.count;
      mesh.visible=mesh.count>0;
      base+=count;
    }
  }

  invalidate(){this.chart=undefined;}

  update(chart:Chart,east:number,south:number,agl:number,time:number,thermal:boolean,camera?:T.Camera) {
    this.root.visible=agl<20;
    if(!this.root.visible) return;
    this.foliage.time.value=time;
    this.foliage.material.emissive.setHex(thermal?0x052a46:0);
    this.rock.material.emissive.copy(this.foliage.material.emissive);
    const cx=Math.round(east/6)*6,cz=Math.round(south/6)*6;
    this.sampling.fresh=this.sampling.reused=0;
    const center=chart.foot(cx,cz);
    const surveys=cityIndexes(center.lat,center.lon,48);
    const same=this.chart===chart&&surveys.length===this.districts.length&&surveys.every((s,i)=>s===this.districts[i]);
    if(same&&this.x===cx&&this.z===cz)return this.compact(camera);
    // PlanetCity finishes these indexes in bounded steps. Do not force
    // thousands of road segments into the touchdown frame.
    for(const survey of surveys)if(!survey.ready){
      survey.advance();
      if(!survey.ready){
        if(this.chart===chart&&cx===this.x&&cz===this.z)return this.compact(camera);
        this.root.visible=false;return;
      }
    }
    if(!same){this.samples.length=0;this.samples.length=48*48;}
    this.districts=surveys;
    this.x=cx;this.z=cz;this.chart=chart;
    this.center.set(cx,cz);
    this.pixels.fill(0);
    const color=new T.Color(),matrix=new T.Matrix4(),scale=new T.Vector3();
    const seed0=Math.floor(chart.matrix.elements[12])^Math.floor(chart.matrix.elements[14]);
    this.grass.count=this.pebbles.count=this.herbs.count=0;
    // The full 24 m patch fits inside this window, including shoulders.
    for(let j=cz-24;j<cz+24;j++) for(let i=cx-24;i<cx+24;i++) {
      if((j-cz)**2+(i-cx)**2>24*24) continue;
      let seed=Math.imul(i,0x6c078965)^Math.imul(j,0x5f356495)^Math.imul(seed0,0x27d4eb2d);
      const random=()=>{
        seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
        return (seed>>>0)/4294967296;
      };
      const x=i+random(),z=j+random();
      const slot=(i%48+48)%48+48*((j%48+48)%48);
      let sample=this.samples[slot];
      if(!sample||sample.i!==i||sample.j!==j){
        const p=chart.project(x,z);
        const land=p.wet?'':groundAt(p.lat,p.lon)?.kind??'';
        const soil=bedAt(p,land,p.wet?1:paving(p.lat,p.lon,land));
        this.samples[slot]=sample={i,j,p,soil,paved:soil===bed.bare||soil===bed.loam||cityPaving(p.lat,p.lon,surveys)};
        this.sampling.fresh++;
      }else this.sampling.reused++;
      const {p}=sample;
      // Entire tufts and pebbles must clear the bank, even on high lakes.
      if((p.polar??0)>1 || p.wet || p.shore<.65 || (p.harbour&&p.harbour>.45&&p.height<13&&p.shore<13) || sample.paved) continue;
      const soil=sample.soil;
      const style=soil===bed.moss||soil===bed.litter?'forest':
        soil===bed.stone||soil===bed.scree?'mountain':
        soil===bed.frost?'ice':soil===bed.marsh?'wetland':
        soil===bed.pasture||soil===bed.steppe||soil===bed.straw?'grass':p.biome;
      const ice=style==='ice';
      const rocky=style==='mountain'||style==='desert'||ice;
      const rock=random()<(rocky?.19:.06);
      const clump=.7+.23*Math.sin(x*1.1+Math.sin(z*1.19))+.17*Math.sin(z*.7);
      if(!rock&&random()>chance[style]*clump) continue;
      // The sea runs up its sand: nothing grows or lies there, then the dune grass starts in patches.
      if(!p.inland&&p.shore<(rock?1.9:2.4+2.3*clump)) continue;
      const broad=!rock&&random()<leaves[style];
      const mesh=rock?this.pebbles:broad?this.herbs:this.grass;
      if(mesh.count>=mesh.instanceMatrix.count) continue;
      const height=rock?.035+random()**3*(rocky?.18:.105):.13+.28*random();
      const r=height*(rock?1.32:broad?1.11:1.04);
      const dry=soil===bed.straw||soil===bed.laterite||soil===bed.crust;
      const tint=rock?stones[style]:dry?0xbe9a51:colors[style];
      color.setHex(tint).multiplyScalar(.62+random()*.66);
      if(broad){color.r*=.67;color.b*=.8;}
      matrix.makeRotationY(random()*Math.PI*2);
      matrix.scale(scale.set(r,height,r*(.5+random()*.57)));
      matrix.setPosition(p.x,p.y-.014,p.z);
      mesh.setMatrixAt(mesh.count,matrix);
      mesh.setColorAt(mesh.count++,color);
      // Short contact shadow anchored in the same tangent chart.
      const u=(p.x-cx)*5+127.5,v=(p.z-cz)*5+127.5;
      const diameter=1+r*(rock?10:4);
      for(let y=Math.ceil(v-diameter);y<=v+diameter;y++) for(let x=Math.ceil(u-diameter);x<=u+diameter;x++){
        if(x<0||y<0||x>=256||y>=256) continue;
        const weight=1-((x-u)**2+(y-v)**2)/(diameter*diameter);
        if(weight>0) this.pixels[y*256+x]=Math.max(this.pixels[y*256+x],weight*weight*(rock?224:140));
      }
    }
    this.contacts.needsUpdate=true;
    this.capture();
    this.compact(camera);
  }

  dispose() {
    this.districts=[];this.samples.length=0;
    this.batch.dispose();
    this.contacts.dispose();
    for(const mesh of [this.pebbles,this.grass,this.herbs]) {
      mesh.dispose();
      mesh.geometry.dispose();
    }
    this.foliage.material.dispose();
    this.rock.material.dispose();
  }
}
