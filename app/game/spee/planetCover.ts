import * as T from 'three';
import { cityPaving } from './planetObstacles.ts';
import type { Chart } from './planetGrid.ts';

function blades() {
  const pos:number[]=[],colors:number[]=[],index:number[]=[];
  for(let i=0;i<6;i++) {
    const angle=i*2.4,s=Math.sin(angle),c=Math.cos(angle);
    const reach=.22+i*.079,height=1-i*.065,k=i*5;
    const add=(l:number,w:number,y:number,t:number)=>{
      pos.push(c*l-s*w,y,s*l+c*w);
      colors.push(t,t,t*.92);
    };
    add(.033,-.087,0,.26);add(.033,.087,0,.26);
    add(reach*.36,-.061,height*.57,.75);add(reach*.36,.061,height*.57,.75);
    add(reach,0,height,1.3);
    index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function coverMaterial(grass:boolean) {
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:grass});
  const time={value:0};
  material.customProgramCacheKey=()=>grass?'low-cover':'small-stones';
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 foot=(modelMatrix*instanceMatrix[3]).xyz;
      float factor=1.-smoothstep(11.,19.,distance(foot,cameraPosition));
      ${grass?`
      float gust=sin(dot(instanceMatrix[3].xz,vec2(.51,.28))+windTime*2.3);
      transformed.x+=(.13+.14*gust)*position.y*position.y;
      `:''}
      transformed*=factor;`);
  };
  return {material,time};
}

const colors={grass:0xb6b46a,forest:0x7eaa4b,wetland:0x9ca554,mountain:0x948f63,ice:0,desert:0xb19558,ocean:0};
const chance={grass:.82,forest:.77,wetland:.81,mountain:.17,ice:0,desert:.034,ocean:0};
const stones={grass:0x80776c,forest:0x696759,wetland:0x6a695d,mountain:0x747c89,ice:0xb3d6ec,desert:0xad7951,ocean:0};

// Low decoration stays below knee height and shrinks before each spatial
// refresh. Both instance buffers live for the entire descent.
export class GroundCover {
  readonly root=new T.Group();
  readonly center=new T.Vector2();
  private pixels=new Uint8Array(256*256);
  readonly contacts=new T.DataTexture(this.pixels,256,256,T.RedFormat);
  private foliage=coverMaterial(true);
  private rock=coverMaterial(false);
  private grass=new T.InstancedMesh(blades(),this.foliage.material,2704);
  private pebbles=new T.InstancedMesh(new T.DodecahedronGeometry(1),this.rock.material,600);
  private chart?:Chart;
  private x=NaN;
  private z=NaN;

  constructor() {
    this.contacts.minFilter=this.contacts.magFilter=T.LinearFilter;
    this.root.add(this.grass,this.pebbles);
    this.root.name='Sous-bois · galets';
    this.grass.frustumCulled=this.pebbles.frustumCulled=false;
  }

  update(chart:Chart,east:number,south:number,agl:number,time:number,thermal:boolean) {
    this.root.visible=agl<20;
    if(!this.root.visible) return;
    this.foliage.time.value=time;
    this.foliage.material.emissive.setHex(thermal?0x052a46:0);
    this.rock.material.emissive.copy(this.foliage.material.emissive);
    const cx=Math.round(east/6)*6,cz=Math.round(south/6)*6;
    if(this.chart===chart && this.x===cx && this.z===cz) return;
    this.x=cx;this.z=cz;this.chart=chart;
    this.center.set(cx,cz);
    this.pixels.fill(0);
    const color=new T.Color(),matrix=new T.Matrix4(),scale=new T.Vector3();
    const seed0=Math.floor(chart.matrix.elements[12])^Math.floor(chart.matrix.elements[14]);
    this.grass.count=this.pebbles.count=0;
    for(let j=cz-24;j<cz+24;j++) for(let i=cx-24;i<cx+24;i++) {
      if((j-cz)**2+(i-cx)**2>24*24) continue;
      let seed=Math.imul(i,0x6c078965)^Math.imul(j,0x5f356495)^Math.imul(seed0,0x27d4eb2d);
      const random=()=>{
        seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
        return (seed>>>0)/4294967296;
      };
      const x=i+random(),z=j+random();
      const p=chart.project(x,z);
      // Entire tufts and pebbles must clear the bank, even on high lakes.
      if(p.wet || p.shore<.65 || cityPaving(p.lat,p.lon)) continue;
      const style=p.biome,ice=style==='ice';
      const rocky=style==='mountain'||style==='desert'||ice;
      const rock=random()<(rocky?.19:.06);
      const clump=.7+.23*Math.sin(x*1.1+Math.sin(z*1.19))+.17*Math.sin(z*.7);
      if(!rock&&random()>chance[style]*clump) continue;
      const mesh=rock?this.pebbles:this.grass;
      if(mesh.count>=mesh.instanceMatrix.count) continue;
      const height=rock?.035+random()**3*(rocky?.18:.105):.13+.28*random();
      const r=height*(rock?1.32:1.04);
      const tint=rock?stones[style]:colors[style];
      color.setHex(tint).multiplyScalar(.62+random()*.66);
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
    for(const mesh of [this.pebbles,this.grass]) {
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    }
  }

  dispose() {
    this.contacts.dispose();
    for(const mesh of [this.pebbles,this.grass]) {
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
