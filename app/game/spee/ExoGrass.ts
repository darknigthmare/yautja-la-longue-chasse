import * as T from 'three';
import tuning from './data/exoSky.json';
import type {ExoChart} from './ExoGround';
import type {FloraUniforms} from './exoFlora';
import {TURF_GLSL} from './exoSoil';
import {clearingKey,spatialHash,surfaceFrame,type ExoClearing,type ExoPoint} from './exoTerrain';

type Lawn={height:number;width:number};
type Cell={p:ExoPoint;h:number[];seed:number;bare:boolean};
type Patch={matrix:T.Matrix4;x:number;y:number;z:number;thick:number};
const cellSize=2.4,capacity=1500,near=17;
const hash=(n:number)=>{const s=Math.sin(n*91.7+13.1)*24634.6345;return s-Math.floor(s);};

/** Blades of one patch: root and rank, then side, height, bearing and seed. Low ranks survive the longest. */
function bladeGeometry(blades:number,rows:number){
  const g=new T.InstancedBufferGeometry(),root:number[]=[],shape:number[]=[],index:number[]=[];
  for(let i=0;i<blades;i++){
    const x=(hash(i)-.5)*cellSize*1.06,z=(hash(i+.31)-.5)*cellSize*1.06,seed=hash(i+.62),turn=hash(i+.87)*6.2832,first=root.length/3;
    for(let r=0;r<=rows;r++)for(const side of r===rows?[0]:[-1,1]){root.push(x,z,(i+.5)/170);shape.push(side,r/rows,turn,seed);}
    for(let r=0;r<rows;r++){
      const a=first+2*r;
      index.push(a,a+1,a+2);
      if(r<rows-1)index.push(a+1,a+3,a+2);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(root,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(root.map((_,i)=>i%3===1?1:0),3));
  g.setAttribute('shape',new T.Float32BufferAttribute(shape,4));
  g.setIndex(index);
  return g;
}

/** Low growth around the hunter. Patches belong to fixed cells of the world, blades stand only
 * where the soil shader paints turf, lean with the wind of the hunt and part under the feet. */
export class ExoGrass{
  readonly root=new T.Group();
  private readonly close:T.InstancedMesh;
  private readonly far:T.InstancedMesh;
  private readonly own={reach:{value:40},lawn:{value:new T.Vector2(.5,.03)},feet:{value:new T.Vector4()},craft:{value:new T.Vector4()},
    bloom:{value:new T.Color()}};
  private readonly cells=new Map<string,Cell>();
  private patches:Patch[]=[];
  private chart?:ExoChart;
  private span=0;
  private readonly frustum=new T.Frustum();
  private readonly view=new T.Matrix4();
  private readonly ball=new T.Sphere(new T.Vector3(),2.3);

  constructor(uniforms:FloraUniforms){
    const material=new T.MeshLambertMaterial({side:T.DoubleSide});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms,this.own);
      shader.vertexShader=`
        uniform vec3 exoOrigin,exoDrift;uniform mat3 exoBasis;uniform sampler2D grainMap;
        uniform float exoClock,exoGust,turfAmount,reach;uniform vec2 lawn,exoWindTo;uniform vec4 feet,craft;
        attribute vec4 shape;attribute float thick;varying vec3 blade;
        ${TURF_GLSL}
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=vec3(position.x,0.,position.y);
        {
          vec3 foot=(instanceMatrix*vec4(transformed,1.)).xyz,anchorAt=exoOrigin+exoBasis*foot;
          float range=distance(foot,cameraPosition),t=shape.y,seed=shape.w;
          // Between the lawns a short stubble still covers a living soil.
          float rich=exoTurf(grainMap,anchorAt);
          float grown=min(1.,turfAmount*1.15)*max(rich,.6*turfAmount)*thick*smoothstep(5.,8.,distance(foot,craft.xyz)+craft.w);
          // Fewer, wider blades with distance: the lawn keeps its cover and its cost falls.
          float kept=grown*mix(1.,.36,smoothstep(8.,14.,range))*(1.-(1.-rich)*smoothstep(12.,26.,range))*(1.-smoothstep(reach*.5,reach,range));
          float life=smoothstep(0.,.12,kept-position.z);
          float tall=lawn.x*life*mix(.42,1.,rich)*(.5+.75*seed)*(.55+.8*exoSmooth(grainMap,anchorAt/3.));
          float wide=lawn.y*(.7+.6*fract(seed*7.3))*(1.+range*.055)*mix(.36,1.,rich);
          // Gusts run over the field as one wave, then each blade trembles.
          float gust=exoSmooth(grainMap,anchorAt/8.-exoDrift);
          vec2 lean=exoWindTo*(min(.95,.05*exoGust)*(.25+1.1*gust*gust)+.05*sin(exoClock*5.+seed*40.)*min(1.,exoGust*.2));
          lean+=vec2(cos(shape.z*3.),sin(shape.z*3.))*(.14+.3*fract(seed*3.7));
          vec2 away=foot.xz-feet.xz;float close_=length(away);
          float step_=feet.w*(1.-smoothstep(.25,1.05,close_));
          lean=mix(lean,away/max(.05,close_)*1.15,step_);
          float bend=min(1.25,length(lean));
          vec3 offset=vec3(lean.x,0.,lean.y)*tall*t*t*.85;
          offset.y=tall*t*(1.-.36*bend*t);
          offset+=vec3(cos(shape.z),0.,sin(shape.z))*shape.x*wide*(1.-t*t)*step(.001,life);
          transformed+=transpose(mat3(instanceMatrix))*offset;
          blade=vec3(t,seed,exoSmooth(grainMap,anchorAt/5.+3.));
        }`);
      shader.fragmentShader=`
        uniform vec3 turf,looseTint,bloom;uniform float wet,loose;varying vec3 blade;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 tone=turf*mix(vec3(.3),vec3(1.12,1.08,.86),blade.x)*(.62+.42*blade.y+.4*blade.z);
        tone=mix(tone,bloom,step(.972,blade.y)*smoothstep(.62,.8,blade.x));
        tone=mix(tone,looseTint,.65*loose*blade.x);
        diffuseColor.rgb=tone*(1.-.3*wet);`)
      .replace('#include <normal_fragment_maps>','normal=normalize(vNormal);')
      .replace('#include <opaque_fragment>',`
        outgoingLight*=1.+.9*blade.x*pow(max(0.,dot(normalize(exoFrom),exoKey)),3.)*exoSunShade;
        #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=>'exo-grass';
    const pool=(blades:number,rows:number)=>{
      const geometry=bladeGeometry(blades,rows);
      geometry.setAttribute('thick',new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage));
      const mesh=new T.InstancedMesh(geometry,material,capacity);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;mesh.count=0;mesh.userData.lawn=true;
      this.root.add(mesh);
      return mesh;
    };
    this.close=pool(170,3);this.far=pool(62,1);
  }

  /** Cells of 2.4 m on parallels of the world. Terrain is sampled once per cell, not per frame. */
  private cleared='';
  private load(chart:ExoChart,e:ExoPoint,reach:number,clearings:readonly ExoClearing[]){
    const {terrain}=chart,{radius}=terrain,rad=Math.PI/180;
    if(this.chart?.terrain!==terrain||this.cells.size>9000)this.cells.clear();
    this.chart=chart;this.span=reach;this.patches=[];
    const n=Math.ceil((reach+7)/cellSize),row0=Math.floor(e.lat*rad*radius/cellSize);
    const bare=clearings.map(p=>({...chart.position(p),r:p.clear??16}));
    const a=new T.Vector3(),b=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3();
    for(let i=row0-n;i<=row0+n;i++){
      const lat=(i+.5)*cellSize/radius;
      if(Math.abs(lat)>Math.PI/2)continue;
      const columns=Math.max(1,Math.round(2*Math.PI*radius*Math.cos(lat)/cellSize)),col0=Math.floor(e.lon/360*columns);
      const half=Math.min(n,Math.floor((columns-1)/2));
      for(let j=col0-half;j<=col0+half;j++){
        if(((i-row0)**2+(j-col0)**2)*cellSize**2>(reach+7)**2)continue;
        const column=((j%columns)+columns)%columns,key=i+':'+column;
        let cell=this.cells.get(key);
        if(!cell){
          const p={lat:lat/rad,lon:(column+.5)*360/columns},f=surfaceFrame(p),k=1.2/radius;
          const at=(u:number,v:number)=>({x:(f.up.x+f.east.x*u*k+f.north.x*v*k)*radius,y:(f.up.y+f.east.y*u*k+f.north.y*v*k)*radius,
            z:(f.up.z+f.east.z*u*k+f.north.z*v*k)*radius});
          const [c,d,g]=[at(0,0),at(1,0),at(0,1)];
          cell={p,h:[c,d,g].map(q=>terrain.base(q.x,q.y,q.z)),seed:spatialHash(i,column,7,terrain.seed),
            bare:[c,d,g].some(q=>terrain.cut(q.x,q.y,q.z)>0||!!terrain.opening?.(q.x,q.y,q.z))||Math.abs(terrain.stream(c.x,c.y,c.z))<1};
          this.cells.set(key,cell);
        }
        if(cell.bare||this.patches.length>=capacity)continue;
        const f=surfaceFrame(cell.p),k=1.2/radius,at=(u:number,v:number,h:number)=>chart.project({x:(f.up.x+f.east.x*u*k+f.north.x*v*k)*radius,
          y:(f.up.y+f.east.y*u*k+f.north.y*v*k)*radius,z:(f.up.z+f.east.z*u*k+f.north.z*v*k)*radius},h);
        const c=at(0,0,cell.h[0]);
        if(bare.some(q=>(q.x-c.x)**2+(q.z-c.z)**2<q.r**2))continue;
        x.copy(a.copy(at(1,0,cell.h[1])).sub(c)).normalize();b.copy(at(0,1,cell.h[2])).sub(c);
        y.crossVectors(x,b).normalize();z.crossVectors(x,y);
        const thick=T.MathUtils.smoothstep(y.y,.78,.93);
        if(thick<=0)continue;
        const quarter=Math.floor(cell.seed*4),s=[0,1,0,-1][quarter],o=[1,0,-1,0][quarter];
        const u=x.clone().multiplyScalar(o).addScaledVector(z,s),w=z.clone().multiplyScalar(o).addScaledVector(x,-s);
        this.patches.push({matrix:new T.Matrix4().makeBasis(u,y,w).setPosition(c),x:c.x,y:c.y,z:c.z,thick});
      }
    }
  }

  update(o:{chart:ExoChart;at:ExoPoint;biome:string;bloom:number;camera:T.PerspectiveCamera;feet?:T.Vector3;craft?:T.Vector3;
    reach:number;height:number;clearings:readonly ExoClearing[]}){
    const lawn=(tuning.grass as Record<string,Lawn>)[o.biome]??tuning.grass.ruins,{own}=this;
    this.root.visible=o.reach>0&&o.height<70;
    if(!this.root.visible)return;
    const cleared=clearingKey(o.clearings);
    if(this.chart!==o.chart||this.span!==o.reach||this.cleared!==cleared){this.cleared=cleared;this.load(o.chart,o.at,o.reach,o.clearings);}
    own.reach.value=o.reach;own.lawn.value.set(lawn.height,lawn.width);own.bloom.value.setHex(o.bloom);
    own.feet.value.set(o.feet?.x??0,o.feet?.y??0,o.feet?.z??0,o.feet?1:0);
    own.craft.value.set(o.craft?.x??0,o.craft?.y??0,o.craft?.z??0,o.craft?0:99);
    this.view.multiplyMatrices(o.camera.projectionMatrix,o.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.view,o.camera.coordinateSystem);
    const eye=o.camera.position,sets=[this.close,this.far];
    for(const m of sets)m.count=0;
    for(const p of this.patches){
      const d=(p.x-eye.x)**2+(p.y-eye.y)**2+(p.z-eye.z)**2;
      if(d>(o.reach+2)**2)continue;
      this.ball.center.set(p.x,p.y,p.z);
      if(!this.frustum.intersectsSphere(this.ball))continue;
      const m=d<near*near?this.close:this.far;
      m.setMatrixAt(m.count,p.matrix);
      (m.geometry.getAttribute('thick') as T.InstancedBufferAttribute).setX(m.count++,p.thick);
    }
    for(const m of sets){
      m.visible=m.count>0;
      const thick=m.geometry.getAttribute('thick') as T.InstancedBufferAttribute;
      m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;
      thick.clearUpdateRanges();thick.addUpdateRange(0,m.count);thick.needsUpdate=true;
    }
  }
}
