import * as T from 'three';
import {cellOf,cellSide as side,cleared,type Yard} from './earthForest.ts';
import {growthOf,parcelAt,type CropForm,type Growth,type Parcel} from './farmland.ts';
import {cityPaving,citySurveys} from './planetObstacles.ts';
import type {Chart} from './planetGrid.ts';

type Row=Exclude<CropForm,'blade'>|'furrow';
const rows=['maize','sunflower','rape','bush','tulip','vine','furrow'] as const satisfies readonly Row[];
/** Metres across and along the rows held by one bed of plants. */
export const beds:Record<Row,[number,number]>={maize:[1.5,3],sunflower:[1.5,3],rape:[1.5,3],bush:[1.5,3],tulip:[3,3],vine:[2,5],furrow:[3,3]};
/** Metres of crops around the eye, by setting, and where the plants lose their detail. */
export const farms={eco:0,auto:64,high:110,near:19,perFrame:1} as const;
type Bed={matrix:T.Matrix4;form:number;grow:[number,number,number];leaf:number;petal:number};
type Plot={x:number;y:number;z:number;beds:Bed[]};
const most=[1100,9000] as const,DEGREE=111320,RAD=Math.PI/180;
const chance=(n:number)=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x);};

const Part={wood:0,leaf:1,petal:2,heart:3} as const;
/** Height 1, rows along x: triangles with their part, the point they unfold from and how far the wind moves them. */
class Sprout{
  readonly p:number[]=[];readonly c:number[]=[];readonly part:number[]=[];readonly root:number[]=[];
  tri(a:number[],b:number[],c:number[],colour:number,part:number,root:number[]=[a[0],0,a[2]]){
    for(const v of [a,b,c]){this.p.push(...v);const t=new T.Color(colour);this.c.push(t.r,t.g,t.b);this.part.push(part);this.root.push(...root);}
  }
  quad(a:number[],b:number[],c:number[],d:number[],colour:number,part:number,root?:number[]){this.tri(a,b,c,colour,part,root??[a[0],0,a[2]]);this.tri(a,c,d,colour,part,root??[a[0],0,a[2]]);}
  stem(x:number,z:number,low:number,high:number,wide:number,colour:number,part:number=Part.leaf){
    for(let i=0;i<3;i++){const a=i*2.094,b=a+2.094,at=(t:number,y:number,w:number)=>[x+Math.cos(t)*w,y,z+Math.sin(t)*w];
      this.quad(at(a,low,wide),at(b,low,wide),at(b,high,wide*.7),at(a,high,wide*.7),colour,part,[x,0,z]);}
  }
  /** A leaf that rises then hangs, in two spans. */
  blade(x:number,y:number,z:number,turn:number,long:number,rise:number,wide:number,colour:number){
    const c=Math.cos(turn),s=Math.sin(turn),at=(t:number,h:number,w:number)=>[x+c*long*t-s*w,y+h,z+s*long*t+c*w];
    this.quad(at(0,0,-wide*.4),at(.5,rise,-wide),at(.5,rise,wide),at(0,0,wide*.4),colour,Part.leaf,[x,0,z]);
    this.tri(at(.5,rise,-wide),at(1,rise*.25,0),at(.5,rise,wide),colour,Part.leaf,[x,0,z]);
  }
  /** A leaf cut in a lozenge, folded along its middle. */
  leaf(x:number,y:number,z:number,turn:number,tilt:number,size:number,colour:number,flat=1,part:number=Part.leaf){
    const c=Math.cos(turn),s=Math.sin(turn),out=Math.cos(tilt)*size,up=Math.sin(tilt)*size*flat,at=(t:number,w:number,h:number)=>[x+c*out*t-s*w*size,y+up*t+h*size*flat,z+s*out*t+c*w*size];
    this.tri(at(0,0,0),at(.45,-.42,.1),at(1,0,0),colour,part,[x,y,z]);this.tri(at(0,0,0),at(1,0,0),at(.45,.42,.1),colour,part,[x,y,z]);
  }
  /** A vine leaf: five lobes around its stalk. */
  palm(x:number,y:number,z:number,turn:number,tilt:number,size:number,colour:number,flat:number){
    const c=Math.cos(turn),s=Math.sin(turn),at=(a:number,r:number)=>{const f=Math.cos(a)*r*size,w=Math.sin(a)*r*size,out=f*Math.cos(tilt);return [x+c*out-s*w,y+(f*Math.sin(tilt)-Math.abs(w)*.25)*flat,z+s*out+c*w];};
    const rim=[[-2.5,.42],[-1.55,.6],[-.95,.4],[0,.72],[.95,.4],[1.55,.6],[2.5,.42]].map(([a,r])=>at(a,r));
    for(let i=0;i<6;i++)this.tri([x,y,z],rim[i],rim[i+1],colour,Part.leaf,[x,y,z]);
  }
  build(){
    const g=new T.BufferGeometry(),n=this.part.length;
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    const root=new Float32Array(n*4);for(let i=0;i<n;i++)root.set([this.root[3*i],this.root[3*i+1],this.root[3*i+2],this.part[i]],4*i);
    g.setAttribute('sprout',new T.BufferAttribute(root,4));g.computeVertexNormals();
    // Leaves take the light as a mass, out of the row and up, not each on its own hidden side.
    const normal=g.getAttribute('normal') as T.BufferAttribute,v=new T.Vector3();
    for(let i=0;i<n;i++)if(this.part[i]===Part.leaf||this.part[i]===Part.petal){
      v.fromBufferAttribute(normal,i);if(v.y<0)v.negate();
      v.multiplyScalar(.22).add(new T.Vector3((this.p[3*i]-this.root[3*i])*1.5,.75,(this.p[3*i+2]-this.root[3*i+2])*1.5)).normalize();normal.setXYZ(i,v.x,v.y,v.z);}
    return g;
  }
}
const white=0xffffff;
function plant(form:Row,near:boolean){
  const s=new Sprout(),[across,along]=beds[form];
  if(form==='maize'||form==='sunflower'){
    const each=form==='maize'?.3:.5,n=Math.round(along/each);
    for(const z of [-across/4,across/4])for(let i=0;i<n;i++){
      const k=i+(z>0?50:0),x=(i+.5)/n*along-along/2+(chance(k)-.5)*.09,zz=z+(chance(k+9)-.5)*.07,high=.86+.14*chance(k+3),turn=chance(k+5)*6.28;
      if(form==='maize'){
        if(near){
          s.stem(x,zz,0,high*.95,.014,0xd4dcb4);
          // Two ranks of leaves, one on each side, as on the real plant.
          for(let l=0;l<9;l++)s.blade(x,high*(.1+l*.09),zz,turn+(l%2)*3.14+(chance(k*7+l)-.5)*.6,.34+.2*Math.sin((l+1)/10*3.14),.085,.042,l<2?0xd8d2a8:white);
          for(let l=0;l<6;l++){const t=turn+l*1.05,o=l?.034:0,y=high*(.93+l*.004);s.tri([x-.004,y,zz],[x+.004,y,zz],[x+Math.cos(t)*o,y+(l?.05:.075),zz+Math.sin(t)*o],0x9c8a55,Part.wood);}
          if(k%2)s.leaf(x,high*.46,zz,turn+1.4,1.2,.13,0xe4e7b2,.4);
        }else for(let l=0;l<3;l++){const t=turn+l*2.1,c=Math.cos(t),q=Math.sin(t);
          s.tri([x-c*.02,0,zz-q*.02],[x+c*.34,high*(.62+.1*l),zz+q*.34],[x-c*.02,high,zz-q*.02],l?white:0xdedcae,Part.leaf,[x,0,zz]);}
      }else{
        if(near)s.stem(x,zz,0,high*.95,.016,0xc6d3a0);
        for(let l=0;l<(near?8:4);l++)s.leaf(x,high*(.2+.62*l/(near?8:4)),zz,turn+l*2.4,.15,near?.27:.36,white,.55);
        // The heads of a field all look towards the east.
        const y=high*.97,r=.17,tall=1/1.7;
        const count=near?15:7;
        for(let l=0;l<count;l++){const a=l/count*6.283,at=(t:number,w:number,d:number)=>[x+d,y+Math.cos(t)*w*tall,zz+Math.sin(t)*w],w=.62*6.283/count;
          s.quad([x+.05,y,zz],at(a-w,r*.6,.055),at(a,r*(.94+.12*chance(l+k)),.085),at(a+w,r*.6,.055),l%2?0xf2b81c:0xe39f12,Part.petal,[x+.05,y,zz]);}
        // The green cup behind the head.
        s.leaf(x+.045,y,zz-.1,1.571,0,.2,0xc6d3a0,1);
        for(let l=0;l<(near?8:3);l++){const m=near?8:3,a=l/m*6.283,b=(l+1)/m*6.283;
          s.tri([x+.075,y,zz],[x+.066,y+Math.cos(a)*r*.5*tall,zz+Math.sin(a)*r*.5],[x+.066,y+Math.cos(b)*r*.5*tall,zz+Math.sin(b)*r*.5],0x3f2a17,Part.heart,[x+.05,y,zz]);}
      }
    }
  }else if(form==='rape'){
    const n=near?64:34;
    for(let i=0;i<n;i++){
      const x=(chance(i)-.5)*along,z=((i%4+.5)/4-.5)*across+(chance(i+40)-.5)*.2,y=.8+.17*chance(i+80),turn=chance(i+120)*6.28;
      if(near)s.stem(x,z,0,y,.007,0xd8e4c0);
      s.leaf(x,.22+.2*chance(i+7),z,turn,.3,near?.24:.4,0xc8d8c0,.7);s.leaf(x,.5+.12*chance(i+9),z,turn+2.2,.5,near?.17:.34,white,.7);
      // Spikes of small four-petalled flowers, on several heads to a stem.
      for(let h=0;h<(near?4:2);h++){const t=turn+h*1.9,o=h?.1:0,cx=x+Math.cos(t)*o,cz=z+Math.sin(t)*o,cy=y-(h?.05:0);
        for(let l=0;l<(near?6:3);l++)s.leaf(cx,cy+l*.012,cz,l*2.4+h,.35,near?.055:.13,l%2?0xf0d21a:0xdcb910,.8,Part.petal);}
    }
  }else if(form==='bush'){
    for(const z of [-across/4,across/4])for(let i=0;i<(near?14:7);i++)for(let l=0;l<(near?7:4);l++){
      const k=i*9+l+(z>0?300:0),x=(i+.5)/(near?14:7)*along-along/2+(chance(k)-.5)*.16;
      s.leaf(x,.18+.72*chance(k+2),z+(chance(k+4)-.5)*.3,chance(k+6)*6.28,.35,near?.15:.27,chance(k+8)>.5?white:0xe2ecc8,.8);
    }
  }else if(form==='tulip'){
    const lines=12,n=near?19:12;
    for(let j=0;j<lines;j++)for(let i=0;i<n;i++){
      const k=j*31+i,x=(i+chance(k)*.7)/n*along-along/2,z=(j+.5)/lines*across*.86-across*.43,y=.74+.14*chance(k+3),r=.032;
      for(let l=0;l<(near?2:1);l++)s.tri([x-.014,0,z],[x+.014,0,z],[x+(l?-.07:.06),.62,z+(chance(k+l)-.5)*.1],l?0xdfeedd:white,Part.leaf,[x,0,z]);
      if(near)s.tri([x-.004,.1,z],[x+.004,.1,z],[x,y,z],0xcfe0b4,Part.leaf,[x,0,z]);
      // Far off, one flower stands for two.
      if(!near){for(const [a,b] of [[.055,0],[0,.055]])s.quad([x-a,y+.12,z-b],[x,y,z],[x+a,y+.12,z+b],[x,y+.24,z],white,Part.petal,[x,y,z]);continue;}
      for(let l=0;l<5;l++){const m=5,a=l/m*6.283+chance(k),b=a+6.283/m*1.2,c=(a+b)/2,h=.15;
        s.tri([x,y,z],[x+Math.cos(a)*r,y+h*.55,z+Math.sin(a)*r],[x+Math.cos(b)*r,y+h*.55,z+Math.sin(b)*r],white,Part.petal,[x,y,z]);
        s.tri([x+Math.cos(a)*r,y+h*.55,z+Math.sin(a)*r],[x+Math.cos(c)*r*.75,y+h*1.2,z+Math.sin(c)*r*.75],[x+Math.cos(b)*r,y+h*.55,z+Math.sin(b)*r],0xf4f0ec,Part.petal,[x,y,z]);}
    }
  }else if(form==='vine'){
    const bark=0x4b3a2b,post=0x86745c;
    s.stem(-along/2,0,0,1,.035,post,Part.wood);
    for(const y of [.36,.62,.88])if(near)s.quad([-along/2,y,0],[along/2,y,0],[along/2,y+.003,.003],[-along/2,y+.003,.003],0x9a9c9c,Part.wood);
    for(let i=0;i<5;i++){
      const x=(i+.5)-along/2,bend=(chance(i)-.5)*.12;
      s.stem(x+bend*.5,0,0,.36,.03,bark,Part.wood);
      s.quad([x-.42,.345,0],[x+.42,.345,.012],[x+.42,.372,.012],[x-.42,.372,0],bark,Part.wood);
      if(near)for(let l=0;l<5;l++){const q=x-.38+l*.19;s.tri([q-.005,.36,0],[q+.005,.36,0],[q+(chance(i*5+l)-.5)*.16,.72+.2*chance(i+l*3),(chance(l+i)-.5)*.08],0x6b5138,Part.wood);}
    }
    const n=near?420:130;
    // The heart of the hedge, dark behind the leaves.
    for(const z of [-.07,.07])for(let i=0;i<10;i++)s.quad([i/2-2.5,.42+.06*chance(i),z],[i/2-2,.42+.06*chance(i+1),z],[i/2-2,.86+.1*chance(i+31),z],[i/2-2.5,.86+.1*chance(i+30),z],0x84936a,Part.leaf,[i/2-2.25,.62,0]);
    for(let l=0;l<n;l++){const up=chance(l*3+1),z=(l%2?1:-1)*(.07+.19*chance(l*3+2)*(1.1-.4*up));
      const at=[(chance(l*3)-.5)*along,.36+.66*up,z,(z>0?1.57:-1.57)+(chance(l+77)-.5)*1.5,-.75+.7*chance(l+31)] as const,tone=[white,0xd9e6b8,0xbfcf9c][Math.floor(chance(l+13)*3)];
      if(near)s.palm(...at,.17,tone,.62);else s.leaf(...at,.3,tone,.62);}
  }else for(let j=0;j<4;j++){
    // Clods turned by the plough: a broken ridge every seventy-five centimetres.
    const z=(j+.5)*.75-1.5,n=near?9:3,at=(i:number,w:number,h:number)=>[i/n*along-along/2,h*(i===0||i===n?.8:.55+.6*chance(i*7+j*13)),z+w+(i===0||i===n?0:(chance(i*5+j)-.5)*.09)];
    for(let i=0;i<n;i++){const shade=[0x7a6248,0x86704f,0x6b5540][Math.floor(chance(i+j*11)*3)];
      s.quad(at(i,-.33,-.12),at(i,0,1),at(i+1,0,1),at(i+1,-.33,-.12),shade,Part.heart);s.quad(at(i,0,1),at(i,.33,-.12),at(i+1,.33,-.12),at(i+1,0,1),shade,Part.heart);}
  }
  return s.build();
}

/** Low plants are lost to sight before tall ones: share of the reach at which each height is drawn. */
const seen=(tall:number)=>.76+.24*T.MathUtils.smoothstep(tall,.4,1.4);
/** Crops around the eye: rows set out along the real limits of each parcel, at the height of the day. */
export class EarthCrops{
  readonly root=new T.Group();
  reach=0;
  yards:readonly Yard[]=[];
  readonly stats={beds:0,drawn:0,waiting:0};
  private readonly plots=new Map<string,Plot|null>();
  private readonly pools=new Map<number,T.InstancedMesh>();
  private chart?:Chart;
  private day=0;
  private readonly own={time:{value:0},reach:{value:1},feet:{value:new T.Vector4()},clear:{value:new T.Vector4()}};
  private readonly material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});

  constructor(){
    this.root.name='Cultures';
    this.material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.own);
      shader.vertexShader='uniform float time,reach;uniform vec4 feet,clear;attribute vec4 sprout;attribute vec3 grow,petal;varying float lit;\n'+shader.vertexShader
        .replace('#include <color_vertex>',`#include <color_vertex>
          vColor.rgb=color*(sprout.w>.5&&sprout.w<1.5?instanceColor.rgb:sprout.w>1.5&&sprout.w<2.5?petal:vec3(1.));
          lit=sprout.w>.5&&sprout.w<2.5?1.:0.;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          {
            vec3 stem=(instanceMatrix*vec4(sprout.xyz,1.)).xyz;
            // Leaves and flowers unfold from their own foot.
            if(sprout.w>.5&&sprout.w<1.5)transformed=mix(sprout.xyz,transformed,grow.y);
            else if(sprout.w>1.5)transformed=mix(sprout.xyz,transformed,sprout.w>2.5&&grow.z<0.?1.:max(0.,grow.z));
            float tall=transformed.y,gust=.5+.5*sin(time*.7+dot(stem.xz,vec2(.09,.05)));
            float range=reach*mix(.76,1.,smoothstep(.4,1.4,grow.x)),stand=(1.-smoothstep(range*.82,range,distance((modelMatrix*vec4(stem,1.)).xyz,cameraPosition)))*smoothstep(clear.z*.6,clear.z,distance(stem.xz,clear.xy)+(1.-clear.w)*clear.z);
            transformed.y*=grow.x*stand;
            if(lit>.5||sprout.w>2.5&&grow.z>=0.)transformed.xz+=tall*tall*grow.x*gust*vec2(.05+.03*sin(time*2.3+stem.x),.02*sin(time*2.9+stem.z));
            // The hunter parts the plants, and so does the eye behind the hunter.
            vec2 away=stem.xz-feet.xz,seen=(modelMatrix*vec4(stem,1.)).xz-cameraPosition.xz;
            float part=feet.w*(1.-smoothstep(.35,1.1,length(away))),veil=1.-smoothstep(.7,2.4,length(seen));
            if(lit>.5||sprout.w>2.5&&grow.z>=0.)transformed.y*=1.-.75*max(part,veil*feet.w);
          }`);
      shader.fragmentShader='varying float lit;\n'+shader.fragmentShader
        .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse+=lit*directLight.color*diffuseColor.rgb*vec3(1.05,1.,.5)*(.2*max(0.,dot(-normal,directLight.direction))+.4*pow(max(0.,dot(-geometryViewDir,directLight.direction)),4.));
          #endif`);
    };
    this.material.customProgramCacheKey=()=>'earth-crops';
  }

  private pool(form:number,far:0|1){
    const key=form*2+far;let mesh=this.pools.get(key);if(mesh)return mesh;
    const g=plant(rows[form],!far),n=most[far];
    for(const name of ['grow','petal'])g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
    mesh=new T.InstancedMesh(g,this.material,n);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.count=0;mesh.receiveShadow=true;
    this.pools.set(key,mesh);this.root.add(mesh);return mesh;
  }

  private plot(chart:Chart,row:number,col:number,x0:number,z0:number):Plot|null{
    const found=new Map<string,{parcel:Parcel;growth:Growth}>();
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const at=chart.foot(x0+a*side/4,z0+b*side/4),parcel=parcelAt(at.lat,at.lon);
      if(parcel&&!found.has(parcel.key))found.set(parcel.key,{parcel,growth:growthOf(parcel,at.lat,this.day)});
    }
    if(!found.size)return null;
    const middle=chart.project(x0,z0),surveys=citySurveys(middle.lat,middle.lon,side),plot:Plot={x:middle.x,y:middle.y,z:middle.z,beds:[]};
    const sx=DEGREE*Math.cos(middle.lat*RAD),u=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3();
    for(const {parcel,growth:g} of found.values()){
      const bare=g.tall<.05||g.cover<.02&&g.form!=='vine';
      if(g.form==='blade'&&!bare)continue;
      const form:Row=bare||g.form==='blade'?'furrow':g.form,[across,along]=beds[form],c=Math.cos(parcel.turn),s=Math.sin(parcel.turn);
      const mx=(middle.lon-parcel.origin[0])*sx,my=(middle.lat-parcel.origin[1])*DEGREE,mu=(mx*c+my*s)/along,mv=(my*c-mx*s)/across,half=side*.75;
      for(let i=Math.floor(mu-half/along);i<=mu+half/along;i++)for(let j=Math.floor(mv-half/across);j<=mv+half/across;j++){
        const du=(i+.5)*along,dv=(j+.5)*across,lat=parcel.origin[1]+(du*s+dv*c)/DEGREE,lon=parcel.origin[0]+(du*c-dv*s)/sx,cell=cellOf(lat,lon);
        if(cell.row!==row||cell.col!==col||parcelAt(lat,lon)?.key!==parcel.key)continue;
        const x=x0+(lon-middle.lon)*sx,z=z0-(lat-middle.lat)*DEGREE,a=chart.project(x-c*along/2,z+s*along/2),b=chart.project(x+c*along/2,z-s*along/2);
        if(a.wet||b.wet||surveys.length&&(cityPaving(lat,lon,surveys)||surveys.some(d=>{const q=d.locate(lat,lon);return d.roof(q.x,q.z,2)!==null;}))||cleared({lat,lon},this.yards))continue;
        const l=chart.project(x-s*across/2,z-c*across/2),r=chart.project(x+s*across/2,z+c*across/2);
        u.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();v.set(r.x-l.x,r.y-l.y,r.z-l.z);up.crossVectors(v,u).normalize();v.crossVectors(u,up);
        // Every other bed is turned round, so that no two neighbours are alike.
        const flip=(i+j)%2&&form!=='sunflower'?-1:1,east=form==='sunflower'&&c<0?-1:1,k=flip*east;
        plot.beds.push({form:rows.indexOf(form),matrix:new T.Matrix4().makeBasis(u.clone().multiplyScalar(k),up.clone(),v.clone().multiplyScalar(k)).setPosition((a.x+b.x)/2,(a.y+b.y)/2-.02,(a.z+b.z)/2),
          grow:[form==='furrow'?.17:g.tall*(.93+.14*chance(i*17+j)),g.form==='vine'?g.cover:1,form==='furrow'?-1:g.bloom],leaf:g.tint,petal:g.form==='tulip'?parcel.petal:0xffffff});
      }
    }
    return plot.beds.length?plot:null;
  }

  /** The relief, a built place or the season changed: the rows are set out again. */
  uproot(){this.plots.clear();}

  update(chart:Chart,east:number,south:number,agl:number,time:number,jd:number,thermal:boolean,onFoot:boolean,hull:{x:number;z:number}|null,camera?:T.Camera){
    this.root.visible=this.reach>0&&agl<70;
    if(!this.root.visible)return;
    if(this.chart!==chart||Math.abs(this.day-jd)>2){this.chart=chart;this.day=jd;this.uproot();}
    this.own.time.value=thermal?0:time%4096;this.own.reach.value=this.reach;this.own.feet.value.set(east,0,south,onFoot?1:0);
    this.own.clear.value.set(hull?.x??0,hull?.z??0,12,hull?1:0);
    const reach=this.reach+side*.75,n=Math.ceil(reach/side),here=chart.foot(east,south),home=cellOf(here.lat,here.lon),sx=DEGREE*Math.cos(here.lat*RAD);
    const wanted:{key:string;row:number;col:number;x:number;z:number;d:number}[]=[];
    for(let j=-n;j<=n;j++){
      const r=cellOf(here.lat,here.lon,home.row+j);
      for(let i=-n;i<=n;i++){
        const col=((r.col+i)%r.across+r.across)%r.across,x=east+(i+.5-r.u)*360/r.across*sx,z=south-(j+.5-home.v)*side/111195*DEGREE,d=Math.hypot(x-east,z-south);
        if(d<reach)wanted.push({key:r.row+':'+col,row:r.row,col,x,z,d});
      }
    }
    wanted.sort((a,b)=>a.d-b.d);
    if(this.plots.size>wanted.length*3)for(const key of this.plots.keys())if(!wanted.some(w=>w.key===key))this.plots.delete(key);
    let grown=0;const frustum=new T.Frustum(),ball=new T.Sphere(new T.Vector3(),side*.8),eye=new T.Vector3(east,camera?0:chart.project(east,south).y,south);
    this.root.updateWorldMatrix(true,false);
    if(camera){frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.root.matrixWorld));
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.root.matrixWorld.clone().invert());}
    for(const m of this.pools.values())m.count=0;
    this.stats.beds=this.stats.drawn=this.stats.waiting=0;const colour=new T.Color();
    for(const w of wanted){
      let plot=this.plots.get(w.key);
      if(plot===undefined){if(grown>=farms.perFrame){this.stats.waiting++;continue;}plot=this.plot(chart,w.row,w.col,w.x,w.z);this.plots.set(w.key,plot);if(plot)grown++;}
      if(!plot)continue;
      this.stats.beds+=plot.beds.length;
      if(camera&&!frustum.intersectsSphere(ball.set(ball.center.set(plot.x,plot.y,plot.z),side*.8)))continue;
      for(const bed of plot.beds){
        const e=bed.matrix.elements,away=Math.hypot(e[12]-eye.x,e[13]-eye.y,e[14]-eye.z),near=away<farms.near;
        if(away>this.reach*seen(bed.grow[0])+3)continue;
        const m=this.pool(bed.form,near?0:1);
        if(m.count>=most[near?0:1])continue;
        const k=m.count++;m.setMatrixAt(k,bed.matrix);m.setColorAt(k,colour.set(bed.leaf));
        (m.geometry.getAttribute('grow') as T.BufferAttribute).setXYZ(k,...bed.grow);colour.set(bed.petal);(m.geometry.getAttribute('petal') as T.BufferAttribute).setXYZ(k,colour.r,colour.g,colour.b);
      }
    }
    for(const m of this.pools.values()){
      m.visible=m.count>0;this.stats.drawn+=m.count;
      if(m.count)for(const a of [m.instanceMatrix,m.instanceColor!,m.geometry.getAttribute('grow') as T.BufferAttribute,m.geometry.getAttribute('petal') as T.BufferAttribute]){a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;}
    }
  }

  dispose(){for(const m of this.pools.values()){m.dispose();m.geometry.dispose();}this.pools.clear();this.material.dispose();}
}
