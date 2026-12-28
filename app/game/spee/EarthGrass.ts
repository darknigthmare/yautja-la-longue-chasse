import * as T from 'three';
import {bladeGeometry,cellSize} from './grassBlades.ts';
import {greenAt,townAt} from './streamedRegions.ts';
import {growthOf,parcelAt} from './farmland.ts';
import type {Growth} from './farmland.ts';
import {cityPaving,citySurveys} from './planetObstacles.ts';
import type {Chart} from './planetGrid.ts';

type Corner={x:number;y:number;z:number;biome:string;free:boolean;crop?:Growth|null};
type Patch={matrix:T.Matrix4;x:number;y:number;z:number;thick:number;tint:T.Color;tall:number};
const capacity=1300,near=15;
/** Height in metres, share of blades kept, and colour of the low growth of each land. */
export const meadows:Record<string,{tall:number;full:number;tint:number}>={
  grass:{tall:.46,full:.82,tint:0x8f8a45},forest:{tall:.34,full:.92,tint:0x56702f},wetland:{tall:.62,full:.9,tint:0x747a38},mountain:{tall:.2,full:.42,tint:0x7d7c4e},
};

/** Grass around the hunter on Earth: cells fixed in the ground, blades bent by the wind and parted by the feet. */
export class EarthGrass{
  readonly root=new T.Group();
  /** Metres of grass around the eye; zero on the light setting. */
  reach=0;
  private readonly corners=new Map<string,Corner>();
  private patches:Patch[]=[];
  private chart?:Chart;
  private at='';
  /** Date of the fields. */
  day=2461120;
  private readonly own={reach:{value:1},breeze:{value:0},feet:{value:new T.Vector4()}};
  private readonly close:T.InstancedMesh;
  private readonly far:T.InstancedMesh;

  constructor(){
    this.root.name='Prairie';
    const material=new T.MeshLambertMaterial({side:T.DoubleSide});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.own);
      shader.vertexShader=`uniform float reach,breeze;uniform vec4 feet;attribute vec4 shape;attribute vec2 thick;varying vec3 blade;
        float lump(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.,0.),vec2(12.99,78.23)),dot(i+vec2(0.,1.),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*43758.55);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=vec3(position.x,0.,position.y);
        {
          vec3 foot=(instanceMatrix*vec4(transformed,1.)).xyz,seen=(modelMatrix*vec4(foot,1.)).xyz;
          vec2 land=mod(foot.xz,4096.);
          float range=distance(seen,cameraPosition),t=shape.y,seed=shape.w,sown=step(1.5,thick.x),rich=max(sown,smoothstep(.12,.62,lump(land*.23)*.62+lump(land*.9)*.38));
          float kept=(thick.x-2.*sown)*mix(.5,1.,rich)*mix(1.,.4,smoothstep(8.,14.,range))*(1.-smoothstep(reach*.55,reach,range));
          float life=smoothstep(0.,.12,kept-position.z);
          float tall=thick.y*life*mix(.45,1.,rich)*mix(.5+.75*seed,.86+.2*seed,sown),wide=.017*(.7+.6*fract(seed*7.3))*(1.+range*.06);
          float gust=lump(land*.12-vec2(breeze*.55,breeze*.2));
          vec2 lean=vec2(.94,.34)*(.12+.75*gust*gust+.05*sin(breeze*5.+seed*40.))+vec2(cos(shape.z*3.),sin(shape.z*3.))*(.14+.3*fract(seed*3.7));
          vec2 away=foot.xz-feet.xz;float apart=length(away);
          lean=mix(lean,away/max(.05,apart)*1.15,feet.w*(1.-smoothstep(.25,1.05,apart)));
          float bend=min(1.25,length(lean));
          vec3 offset=vec3(lean.x,0.,lean.y)*tall*t*t*.85;offset.y=tall*t*(1.-.36*bend*t);
          offset+=vec3(cos(shape.z),0.,sin(shape.z))*shape.x*wide*(1.-t*t)*step(.001,life);
          transformed+=transpose(mat3(instanceMatrix))*offset;blade=vec3(t,seed,lump(land*.4+7.));
        }`);
      shader.fragmentShader='varying vec3 blade;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // Dark at the root, some blades already straw.
        diffuseColor.rgb*=mix(.34,1.22,blade.x)*(.66+.36*blade.y+.4*blade.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.13)*(.4+.8*blade.x),.6*step(.78,fract(blade.y*17.)));`)
      .replace('#include <normal_fragment_maps>','normal=normalize(vNormal);')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.05,1.,.45)*.5*blade.x*pow(max(0.,dot(-geometryViewDir,directLight.direction)),3.);
        #endif`);
    };
    material.customProgramCacheKey=()=>'earth-grass';
    const pool=(blades:number,rows:number)=>{
      const geometry=bladeGeometry(blades,rows);
      geometry.setAttribute('thick',new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage));
      const mesh=new T.InstancedMesh(geometry,material,capacity);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;mesh.count=0;mesh.receiveShadow=true;
      this.root.add(mesh);
      return mesh;
    };
    this.close=pool(170,3);this.far=pool(62,1);
  }

  private load(chart:Chart,x:number,z:number){
    if(this.chart!==chart||this.corners.size>9000)this.corners.clear();
    this.chart=chart;this.patches=[];
    const n=Math.ceil((this.reach+3)/cellSize),i0=Math.round(x/cellSize),j0=Math.round(z/cellSize),middle=chart.foot(x,z);
    const surveys=citySurveys(middle.lat,middle.lon,this.reach+8);
    const corner=(i:number,j:number)=>{
      const key=i+':'+j,known=this.corners.get(key);if(known)return known;
      const p=chart.project(i*cellSize,j*cellSize);
      const parcel=p.wet?undefined:parcelAt(p.lat,p.lon);
      const c={x:p.x,y:p.y,z:p.z,biome:p.biome,crop:parcel&&growthOf(parcel,p.lat,this.day),free:!p.wet&&!((townAt(p.lat,p.lon)?.weight??0)>.5&&!greenAt(p.lat,p.lon))&&p.shore>4&&!(p.harbour&&p.harbour>.45&&p.height<13&&p.shore<13)&&!cityPaving(p.lat,p.lon,surveys)};
      this.corners.set(key,c);return c;
    };
    const u=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3();
    for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++){
      if((i-i0)**2+(j-j0)**2>n*n||this.patches.length>=capacity)continue;
      const a=corner(i,j),b=corner(i+1,j),c=corner(i,j+1),d=corner(i+1,j+1),crop=a.crop;
      // A field bears what was sown there: corn stands as blades, the plants set in rows are drawn apart.
      const kind=crop?crop.form==='blade'&&crop.tall>.05?{tall:crop.tall*1.12,full:crop.cover,sown:2,tint:crop.tint}:undefined:meadows[a.biome];
      if(!kind||!a.free||!b.free||!c.free||!d.free)continue;
      u.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();v.set(c.x-a.x,c.y-a.y,c.z-a.z);up.crossVectors(v,u).normalize();v.crossVectors(u,up);
      const steep=T.MathUtils.smoothstep(up.y,.76,.92);if(steep<=0)continue;
      const seed=Math.abs(Math.sin(i*127.1+j*311.7)*43758.55)%1,mx=(a.x+d.x)/2,my=(a.y+b.y+c.y+d.y)/4,mz=(a.z+d.z)/2;
      this.patches.push({matrix:new T.Matrix4().makeBasis(u.clone(),up.clone(),v.clone()).setPosition(mx,my-.02,mz),x:mx,y:my,z:mz,
        thick:kind.full*steep+('sown' in kind?kind.sown:0),tall:kind.tall*(.8+.4*seed),tint:new T.Color(kind.tint).multiplyScalar(.85+.3*seed)});
    }
  }

  /** Heights under the cells changed: they are read again. */
  uproot(){this.corners.clear();this.at='';}

  /** `east`, `south`: the eye in the chart; `feet`: the hunter there, when on the ground. */
  update(chart:Chart,east:number,south:number,agl:number,time:number,thermal:boolean,onFoot:boolean,camera?:T.Camera){
    this.root.visible=this.reach>0&&agl<30&&!thermal;
    if(!this.root.visible)return;
    const at=Math.round(east/cellSize)+':'+Math.round(south/cellSize)+':'+this.reach;
    if(this.chart!==chart||this.at!==at){this.at=at;this.load(chart,east,south);}
    this.own.reach.value=this.reach;this.own.breeze.value=time%4096;this.own.feet.value.set(east,0,south,onFoot?1:0);
    const eye=new T.Vector3(east,0,south),frustum=new T.Frustum(),ball=new T.Sphere(new T.Vector3(),2.3);
    this.root.updateWorldMatrix(true,false);
    if(camera){
      frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.root.matrixWorld));
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.root.matrixWorld.clone().invert());
    }
    for(const m of [this.close,this.far])m.count=0;
    for(const p of this.patches){
      const d=(p.x-eye.x)**2+(p.z-eye.z)**2;
      if(d>(this.reach+2)**2||camera&&!frustum.intersectsSphere(ball.set(ball.center.set(p.x,p.y,p.z),2.3)))continue;
      const m=d<near*near?this.close:this.far,k=m.count++;
      m.setMatrixAt(k,p.matrix);m.setColorAt(k,p.tint);(m.geometry.getAttribute('thick') as T.BufferAttribute).setXY(k,p.thick,p.tall);
    }
    for(const m of [this.close,this.far]){
      m.visible=m.count>0;
      for(const a of [m.instanceMatrix,m.instanceColor!,m.geometry.getAttribute('thick') as T.BufferAttribute]){a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;}
    }
  }

  dispose(){for(const m of [this.close,this.far]){m.dispose();m.geometry.dispose();}(this.close.material as T.Material).dispose();}
}
