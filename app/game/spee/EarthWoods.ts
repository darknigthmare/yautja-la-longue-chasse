import * as T from 'three';
import {cellOf,cellSide as side,cleared,treesIn,type Yard} from './earthForest.ts';
import {groundECEF} from './earthDatum.ts';
import type {LatLon} from './planetGeodesy.ts';
import type {Chart} from './planetGrid.ts';
import {treeGeometry,treeKinds} from './treeShapes.ts';

export type Rooted={x:number;y:number;z:number;kind:number;twist:number;size:number;tint:T.Color};
type Chunk={x:number;y:number;z:number;radius:number;trees:Rooted[]};
// Conservative geometric envelopes in metres, including movement at the tip.
// Shared by all three LODs. A high crown may still be visible above a ridge.
const crowns={
  oak:[13,9],pine:[17,6],jungle:[29,14],acacia:[9,7],palm:[11,6],eucalypt:[21,10],
  birch:[15,7],mangrove:[9,6],baobab:[17,8],saguaro:[11,3],redwood:[61,14],cypress:[18,7],
} as const;
const foliage=treeKinds.map(k=>crowns[k]);
export function treeBounds(t:Pick<Rooted,'kind'|'size'|'twist'>,ball:T.Sphere){
  const [cap,reach]=foliage[t.kind];
  const y=cap*t.size*(.92+.16*t.twist),foot=1.13*t.size;
  const h=(y+foot)*.5;
  ball.center.set(0,h-foot,0);ball.radius=Math.hypot(reach*t.size+.55,h);
  return ball;
}
const twins=2,most=[60,320,4200] as const;
/** Metres of forest around the eye, by setting, and where each level of detail ends. */
export const woods={eco:110,auto:260,high:340,near:24,middle:66,perFrame:3} as const;

/** Woods of the Earth: each tree has its fixed place in the ground, and its detail follows the distance. */
export class EarthWoods{
  readonly root=new T.Group();
  reach=0;
  /** Places built by the player: no tree there. Changing them asks for `uproot`. */
  yards:readonly Yard[]=[];
  private readonly chunks=new Map<string,Chunk|null>();
  private chart?:Chart;
  private readonly own={time:{value:0},reach:{value:1},clear:{value:new T.Vector4(0,0,0,0)}};
  private readonly material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  /** By kind and twin, one mesh per level of detail, grown when the first tree of its kind shows. */
  private readonly pools=new Map<number,T.InstancedMesh>();
  private open=0;

  constructor(){
    this.root.name='Forêts';
    const sway=`{
      vec3 stem=instanceMatrix[3].xyz;float turn=instanceMatrix[0].x*6.+stem.x*.11+stem.z*.07;
      float gust=.55+.45*sin(time*.5+dot(stem.xz,vec2(.021,.013)));
      transformed.xz+=life.y*life.y*gust*(vec2(.16,.06)*sin(time*1.15+turn)+vec2(.1,.03));
      transformed+=life.x*gust*.028*vec3(sin(time*4.1+position.x*3.+turn),sin(time*5.3+position.z*3.),cos(time*3.7+position.y*3.));
      // Where the hull stands or comes down, no tree does; at the edge of sight they rise out of the ground.
      float stand=smoothstep(clear.z*.7,clear.z,distance(stem.xz,clear.xy)+(1.-clear.w)*clear.z)*(1.-smoothstep(reach*.84,reach,distance((modelMatrix*vec4(stem,1.)).xz,cameraPosition.xz)));
      transformed*=stand;
    }`;
    this.material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.own);
      shader.vertexShader='uniform float time,reach;uniform vec4 clear;attribute vec2 life;attribute vec3 card;varying vec2 alive;varying vec3 grain,twig;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nalive=life;grain=position;twig=card;\n'+sway);
      shader.fragmentShader='varying vec2 alive;varying vec3 grain,twig;\n'+shader.fragmentShader
        // A leaf has no back: both faces take the light of the crown.
        .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          if(alive.x>.5&&length(vViewPosition)<2.4)discard;
          if(twig.z>.5){
            // Leaves on both sides of a stem, slanted to its tip. Too far to be told apart, the card stays whole.
            float edge=min(twig.x/.45,(1.-twig.x)/.55),across=abs(twig.y)/max(.02,edge),row=twig.x*twig.z-across*.55*edge*twig.z*.35+(twig.y<0.?.5:0.),fine=fwidth(row);
            float leafy=.47*pow(max(0.,sin(3.1416*clamp(across*.96+.03,0.,1.))),.6)-abs(fract(row)-.5);
            if(across>.07&&leafy<0.&&fine<.55)discard;
            diffuseColor.rgb*=.86+.3*smoothstep(0.,.3,leafy);
          }
          if(alive.x<.5){float turn=atan(grain.x,grain.z)*9.,ridge=sin(turn+.8*sin(grain.y*5.)+.5*sin(grain.y*13.+turn)),fade=1.-smoothstep(.3,1.6,fwidth(turn));diffuseColor.rgb*=1.+.3*ridge*fade;}`)
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          // Leaves let a yellower light through, strongest against the sun.
          reflectedLight.directDiffuse+=alive.x*directLight.color*diffuseColor.rgb*vec3(1.05,1.,.4)*(.22*max(0.,dot(-normal,directLight.direction))+.5*pow(max(0.,dot(-geometryViewDir,directLight.direction)),5.));
          #endif`);
    };
    this.material.customProgramCacheKey=()=>'earth-woods';
    this.depth.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.own);
      shader.vertexShader='uniform float time,reach;uniform vec4 clear;attribute vec2 life;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+sway.replace('cameraPosition.xz','stem.xz'));
    };
  }
  private readonly depth=new T.MeshDepthMaterial({side:T.DoubleSide});

  private pool(kind:number,twin:number,level:0|1|2){
    const key=(kind*twins+twin)*3+level;let mesh=this.pools.get(key);
    if(!mesh){
      mesh=new T.InstancedMesh(treeGeometry(treeKinds[kind],twin+1,level),this.material,most[level]);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(most[level]*3),3).setUsage(T.DynamicDrawUsage);
      mesh.name=treeKinds[kind]+' · '+level;mesh.frustumCulled=false;mesh.count=0;mesh.castShadow=level<2;mesh.receiveShadow=level<2;mesh.customDepthMaterial=this.depth;
      this.pools.set(key,mesh);this.root.add(mesh);
    }
    return mesh;
  }

  private plant(chart:Chart,row:number,col:number):Chunk|null{
    const put=(p:LatLon,altitude:number)=>new T.Vector3().copy(groundECEF({lat:p.lat,lon:p.lon,altitude}) as T.Vector3).applyMatrix4(chart.inverse);
    const trees=treesIn(row,col).filter(t=>!cleared(t,this.yards)).map((t):Rooted=>{const p=put(t,t.height-.05);return {x:p.x,y:p.y,z:p.z,kind:treeKinds.indexOf(t.kind),twist:t.twist,size:t.size,tint:new T.Color(...t.tone)};});
    if(!trees.length)return null;
    const bound=new T.Sphere(),tree=new T.Sphere();
    for(const t of trees){
      treeBounds(t,tree);tree.center.x=t.x;tree.center.y+=t.y;tree.center.z=t.z;
      bound.union(tree);
    }
    const {x,y,z}=bound.center;
    return {x,y,z,radius:bound.radius,trees};
  }

  /** Heights under the trees changed: they are set again little by little, at the same places. */
  uproot(){for(const key of this.chunks.keys())this.stale.add(key);}
  private readonly stale=new Set<string>();
  private readonly seen=new Set<string>();

  /** `east`, `south`: the eye in the chart. `hull`: where the ship stands or hovers, there. */
  update(chart:Chart,east:number,south:number,agl:number,time:number,dt:number,thermal:boolean,hull:{x:number;z:number}|null,camera?:T.Camera,guests:readonly Rooted[]=[]){
    this.root.visible=this.reach>0&&agl<900;
    if(!this.root.visible)return;
    if(this.chart!==chart){this.chart=chart;this.chunks.clear();this.stale.clear();}
    this.own.time.value=time%4096;this.own.reach.value=this.reach;
    if(hull)this.own.clear.value.set(hull.x,hull.z,15,0);
    this.open+=(Number(!!hull)-this.open)*(1-Math.exp(-dt*3));this.own.clear.value.w=this.open;
    this.material.emissive.setHex(thermal?0x052a46:0);this.material.color.setHex(thermal?0x33404a:0xffffff);
    const home=chart.foot(east,south),row0=cellOf(home.lat,home.lon).row,n=Math.ceil(this.reach/side);
    if(this.chunks.size>1400)for(const key of this.chunks.keys())if(!this.seen.has(key)){this.chunks.delete(key);this.stale.delete(key);}
    this.seen.clear();
    for(const m of this.pools.values())m.count=0;
    const eye=new T.Vector3(east,0,south),frustum=new T.Frustum(),ball=new T.Sphere(new T.Vector3(),42);
    this.root.updateWorldMatrix(true,false);
    if(camera){
      frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.root.matrixWorld));
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.root.matrixWorld.clone().invert());
    }
    const missing:[number,number,number][]=[],m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),up=new T.Vector3(0,1,0);
    for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){
      const line=cellOf(home.lat,home.lon,row0+dj),away=Math.hypot(di+.5-line.u,.5-line.v)*side;
      if(away>this.reach+side)continue;
      const i=line.row,j=((line.col+di)%line.across+line.across)%line.across,key=i+':'+j,chunk=this.chunks.get(key);this.seen.add(key);if(this.stale.has(key))missing.push([away+1e3,i,j]);
      if(chunk===undefined){missing.push([away,i,j]);continue;}
      // Near the hunter, trees behind the eye still throw their shadow into the picture.
      if(!chunk||away>80&&camera&&!frustum.intersectsSphere(ball.set(ball.center.set(chunk.x,chunk.y,chunk.z),chunk.radius)))continue;
      this.raise(chunk.trees,eye,!!camera,m,q,s,p,up,camera?frustum:undefined,ball);
    }
    this.raise(guests,eye,!!camera,m,q,s,p,up,camera?frustum:undefined,ball);
    missing.sort((a,b)=>a[0]-b[0]);
    for(const [,i,j] of missing.slice(0,woods.perFrame*(missing.length>120?4:1))){const key=i+':'+j;this.stale.delete(key);this.chunks.set(key,this.plant(chart,i,j));}
    for(const mesh of this.pools.values()){
      mesh.visible=mesh.count>0;if(!mesh.count)continue;
      for(const a of [mesh.instanceMatrix,mesh.instanceColor!]){a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true;}
    }
  }

  private raise(trees:readonly Rooted[],eye:T.Vector3,seen:boolean,m:T.Matrix4,q:T.Quaternion,s:T.Vector3,p:T.Vector3,up:T.Vector3,frustum?:T.Frustum,ball?:T.Sphere){
    for(const t of trees){
      const d=Math.hypot(t.x-eye.x,seen?t.y-eye.y:0,t.z-eye.z);if(d>this.reach+4)continue;
      if(frustum&&ball&&d>80){
        treeBounds(t,ball);ball.center.x=t.x;ball.center.y+=t.y;ball.center.z=t.z;
        if(!frustum.intersectsSphere(ball))continue;
      }
      let level:0|1|2=d<woods.near&&this.reach>woods.eco?0:d<woods.middle?1:2,mesh=this.pool(t.kind,Number(t.twist>.5),level);
      while(mesh.count>=most[level]&&level<2){level=level?2:1;mesh=this.pool(t.kind,Number(t.twist>.5),level);}
      if(mesh.count>=most[level])continue;
      m.compose(p.set(t.x,t.y,t.z),q.setFromAxisAngle(up,t.twist*12.57),s.set(t.size,t.size*(.92+.16*t.twist),t.size));
      mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,t.tint);
    }
  }

  /** Trees standing around the eye, and those of the last picture. */
  get stats(){let trees=0,drawn=0;if(this.root.visible){for(const c of this.chunks.values())trees+=c?.trees.length??0;for(const m of this.pools.values())drawn+=m.count;}return {trees,drawn};}

  dispose(){for(const m of this.pools.values()){m.dispose();m.geometry.dispose();}this.pools.clear();this.material.dispose();this.depth.dispose();}
}
