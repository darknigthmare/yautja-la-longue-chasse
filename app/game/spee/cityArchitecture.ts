import {ridge} from './planetRoofs.ts';
import * as T from 'three';
import regions from './data/earthRoofs.json' with {type:'json'};
import {roomOf,roomFaces,halfDoor,localPoint,lintel} from './planetRooms.ts';
import type { City, GroundPoint } from './osm';

// Eight columns of 96px bays. Pairs of rows share a style, the last two
// rows hold shopfronts and residential entrances. The glass mask occupies A.
const cell = 96;
// Ground missions build synchronously. Flight advances the same routines
// in short steps without changing the resulting pixels or indices.
function finish<T>(task:Generator<void,T>) {
  let step=task.next();
  while(!step.done)step=task.next();
  return step.value;
}

function* atlas() {
  const size=cell*8;
  const paint=new Uint8Array(size*size*4), light=new Uint8Array(paint.length);
  for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
    const seed=(row*71+col*41+row*col*11)%101;
    const mediterranean=row<2, office=row>=4&&row<6, shop=row===6, ground=row>=6;
    const door=ground&&(col%3===0||row===7&&col%4===0);
    const side=door?29:office?3:shop?6:mediterranean?24:19;
    const sill=door?1:office?8:shop?9:mediterranean?19:18;
    const head=shop?68:office?89:door?72:77;
    const blind=!door&&!shop&&seed%5===1;
    const lit=seed%9<3||shop&&seed%3!==0||door;
    for(let y=0;y<cell;y++) for(let x=0;x<cell;x++) {
      if(x===0&&y%24===0)yield;
      const index=((row*cell+y)*size+col*cell+x)*4;
      const grain=((x*271+y*139+x*y*113+seed*179)%43)/43;
      const dx=Math.min(x,95-x);
      // Recesses, lintels, sill shadows, drip streaks and a shaded plinth.
      let shade=235+grain*14-(y>=90?(y-89)*8:0);
      if(ground&&y<13) shade=155+grain*22;
      if(dx>side-6&&y>=sill-9&&y<sill) shade*=.64+.03*(sill-y);
      if(dx>=side-5&&y>=sill-4&&y<sill) shade=y===sill-4?95:255;
      if(dx>=side-5&&y>head&&y<head+5) shade=y===head+1?120:255;
      if(y===0||y===89) shade*=.67;
      if(!office&&((y+1)%16===0||x%48===(Math.floor(y/16)%2)*24)) shade*=.93;
      let red=shade, green=shade, blue=shade, glass=0, glow=0;
      const pane=dx>=side&&y>=sill&&y<=head;
      if(pane) {
        const trim=dx<side+3||y<sill+3||y>head-3||Math.abs(x-48)<1.6||
          y===head-15||y===head-16||office&&dx===24;
        if(trim) {
          const v=mediterranean?224:office?58:ground?56:164;
          red=v; green=v+5; blue=v+9;
        } else {
          const recess=Math.min(1,.54+.08*Math.min(dx-side-2,head-y-2));
          const sky=(y-sill)/(head-sill);
          const shade=(.56+sky*.52+seed*.0025)*recess;
          red=63*shade; green=102*shade; blue=133*shade;
          glass=office?255:174;
          glow=lit?(.63+sky*.35)*recess:0;
          // Blinds, interior silhouettes and the two leaves of the entrance.
          if(blind&&y>35+seed%34) {
            red=green=blue=y%4?182:121; glass=16; glow*=.19;
          } else if(!office&&!door&&dx<side+8+Math.sin(y*.1)*2) {
            red=158; green=143; blue=128; glass=0; glow*=.34;
          } else if(door&&y<25) {
            red=89; green=67; blue=56; glass=0; glow=0;
          } else if(door&&Math.abs(dx-41)<2&&y>27&&y<42) {
            red=242; green=215; blue=160; glass=0; glow=0;
          } else if(y<34&&((x+seed)%29<16)) {
            glow*=.36; red*=.63; green*=.71; blue*=.74;
          }
        }
      } else if(mediterranean&&seed%4!==1&&dx>=6&&dx<side-1&&y>=sill&&y<=head) {
        const v=dx===6||dx===side-2||y%4===0?.58:1;
        red=47*v; green=100*v; blue=95*v;
      } else if(shop&&y>70&&y<85&&dx>1) {
          const stripe=x%16<8;
          red=stripe?197:237; green=stripe?74:221; blue=stripe?47:178;
          if(col>=4){red=stripe?37:221;green=stripe?86:209;blue=stripe?99:189;}
        if(y<75) {red*=.63;green*=.63;blue*=.63;}
      }
      if(mediterranean&&seed%3!==0&&dx>14&&y>=16&&y<32&&(y<19||y>=29||x%6===0)) {
        red=42; green=54; blue=57; glass=0; glow=0;
      }
      paint[index]=red;paint[index+1]=Math.min(255,green);paint[index+2]=Math.min(255,blue);paint[index+3]=glass;
      light[index]=glow*(office&&seed%2?175:255);
      light[index+1]=glow*(165+seed%62); light[index+2]=glow*(office&&seed%2?231:85+seed%64);
      light[index+3]=255;
    }
  }
  function texture(pixels:Uint8Array) {
    const t=new T.DataTexture(pixels,size,size);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.colorSpace=T.SRGBColorSpace;
    t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;
    t.anisotropy=2;
    t.needsUpdate=true;
    return t;
  }
  return {map:texture(paint),emissiveMap:texture(light)};
}

export function* facadeSteps() {
  const textures=yield* atlas();
  return envelope(textures);
}

function envelope(textures=finish(atlas())) {
  const mat=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,...textures,emissive:0xffffff,emissiveIntensity:0,
  });
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float district; varying float vDistrict;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\n vDistrict=district;');
    shader.fragmentShader='varying float vDistrict;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 bay=vMapUv;
        vec2 du=dFdx(bay), dv=dFdy(bay);
        float px=max(length(du),length(dv));
        float closeDetail=1.-smoothstep(.032,.19,px);
        float glass=0.;
        vec3 lamps=vec3(0.);
        float districtIndex=floor(vDistrict+.5);
        if (districtIndex<3.5) {
          float family=districtIndex>2.5?1.:districtIndex;
          bool lobby=bay.y<1. && bay.y>=0.;
          float row=lobby ? (districtIndex<.5 ? 7. : 6.)+clamp(bay.y,.012,.988)
                          : 2.*family+mod(bay.y-1.,2.);
          float shift=floor(fract(floor(bay.y*.5)*.381966)*8.);
          vec2 coords=vec2(bay.x+shift,row)/8.;
          vec4 wall=textureGrad(map,coords,du/8.,dv/8.);
          glass=wall.a;
          lamps=textureGrad(emissiveMap,coords,du/8.,dv/8.).rgb;
          vec2 suite=floor(bay);
          float occupancy=fract((suite.x*.1847+suite.y*.5311)*(suite.y*.195+1.91));
          if(!lobby) lamps*=mix(.03,1.,smoothstep(.19,.62,occupancy));
          diffuseColor.rgb*=wall.rgb;
          float baseShade=mix(.62,1.,smoothstep(-.6,.92,bay.y));
          diffuseColor.rgb*=baseShade*(.82+.18*smoothstep(.0,.13,1.-fract(bay.y)));
          if(districtIndex>2.5) {
            vec2 brick=bay*vec2(12.,36.);
            brick.x+=step(.5,fract(brick.y*.5))*.5;
            vec2 seam=abs(fract(brick)-.5);
            diffuseColor.rgb*=1.-.24*(1.-glass)*smoothstep(.436,.50,max(seam.x,seam.y))*closeDetail;
          }
        } else if (districtIndex<4.5) {
          vec2 tile=bay*vec2(4.5,2.7);
          vec2 roof=abs(fract(tile)-.5);
          float seam=smoothstep(.4,.5,roof.y);
          vec2 joint=abs(fract(bay*.34)-.5);
          float panel=smoothstep(.463,.50,max(joint.x,joint.y))*(1.-smoothstep(.2,.8,px));
          diffuseColor.rgb*=.95+closeDetail*(.145*cos(tile.x*6.283)-.26*seam)-.11*panel;
        } else if (districtIndex>6.5) {
          // Ashlar of a church, and one high pointed window every other bay above the plinth.
          vec2 course=bay*vec2(3.4,7.);
          course.x+=step(.5,fract(course.y*.5))*.5;
          vec2 seam=abs(fract(course)-.5);
          float block=fract(sin(dot(floor(course),vec2(12.9898,78.233)))*43758.5453);
          diffuseColor.rgb*=.94+closeDetail*(.13*(block-.5)-.2*smoothstep(.44,.5,max(seam.x,seam.y)));
          vec2 light=vec2(fract(bay.x*.5)-.5,mod(bay.y-1.4,5.));
          float half_=.17*sqrt(clamp((3.7-light.y)/1.1,0.,1.));
          float open_=(1.-smoothstep(half_-px*.5,half_+px*.5,abs(light.x)))*step(1.4,bay.y)*step(.0,light.y)*step(light.y,3.7);
          float frame=(1.-smoothstep(half_+.05,half_+.07+px*.5,abs(light.x)))*step(1.3,bay.y)*step(light.y,3.85);
          float lead=max(1.-smoothstep(.008,.014+px*.5,abs(light.x)),step(.94,fract(light.y*2.4)))*closeDetail;
          diffuseColor.rgb*=1.-.22*frame*closeDetail;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.065,.085)+.05*lead,open_*.93);
          diffuseColor.rgb*=mix(.72,1.,smoothstep(-.6,.92,bay.y));
          glass=.35*open_*(1.-lead);
        } else if (districtIndex>5.5) {
          lamps=vec3(2.4,1.51,.61);
        }
      `)
      .replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance*=lamps;
        if(glass>.01) {
          vec3 reflected=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          vec3 sky=mix(vec3(.032,.065,.09),vec3(.18,.39,.66),smoothstep(-.14,.42,reflected.y));
          float daylight=clamp(1.-emissive.r,0.,1.);
          totalEmissiveRadiance+=sky*(.36+.56*fresnel)*glass*daylight;
        }
      `);
  };
  return mat;
}

// Extra ledges extend at most 22 cm and stay above the walkable ground
// floor. Riviera separates this decorative pass from the permanent shells.
type Detail='all'|'shell'|'trim'|'coarse';
type Town=Pick<City,'id'>&{lat?:number;lon?:number;streamed?:boolean};
const tones=(list:string[])=>list.map(c=>parseInt(c,16));
const habits=regions.regions.map(r=>({...r,roofs:tones(r.roofs),walls:tones(r.walls)}));
/** How towns are built where no survey tells the colour of a wall or of a roof. */
export const habitOf=(lat:number,lon:number)=>habits.find(({box:[w,s,e,n]})=>lon>=w&&lon<e&&lat>=s&&lat<n);
function geometry(city:Town,buildings:City['buildings'],mode:Detail,cx=0,cz=0) {
  return finish(geometrySteps(city,buildings,mode,cx,cz));
}

/** Neutral once lit by the greenish light of the open ground. */
const pale=new T.Color(.86,.62,1);
export function* geometrySteps(city:Town,buildings:Iterable<City['buildings'][number]>,mode:Detail,cx=0,cz=0) {
  const positions:number[]=[], colors:number[]=[], indices:number[]=[], uv:number[]=[], family:number[]=[];
  const stucco=[0xf1dfbb,0xffdda7,0xf0bc9b,0xf8e8d2,0xe5ddd7,0xd4c0a3];
  const brick=[0xbf765f,0xae6755,0xa55744,0xdbbc8f,0xd69874,0xcf886b];
  const glass=[0x8cadbd,0xbcced2,0x88afba,0xb3cad8];
  const clay=[0xc47552,0xab644d,0xc57850,0xe2d1af];
  const zinc=[0x8e969c,0x788791,0xb5b0a7,0x687379];
  const color=new T.Color();
  let kind=4;
  function vertex(p:GroundPoint,y:number,u:number,v:number) {
    positions.push(p.x,y,p.z);
    colors.push(color.r,color.g,color.b);
    if(mode!=='coarse') uv.push(u,v);
    family.push(kind);
  }
  function quad(a:GroundPoint,b:GroundPoint,c:GroundPoint,d:GroundPoint,y:number,h:number) {
    const start=family.length;
    vertex(a,y,0,0); vertex(b,y,0,0); vertex(c,h,0,0); vertex(d,h,0,0);
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const vector=({x,z}:GroundPoint)=>new T.Vector2(x,z);
  const american=city.id==='new-york'||city.id==='baltimore';
  const alpine=city.id==='vaduz';
  const habit=city.streamed&&city.lat!==undefined&&city.lon!==undefined?habitOf(city.lat,city.lon):undefined;
  let detail=0;
  const limit=typeof window!=='undefined'&&window.matchMedia?.('(pointer:coarse)').matches?3200:7200;
  let batch=0;
  for (const house of buildings) {
    if(house.hidden)continue;
    const {id,ring,holes,roof,base,height,material,minHeight=0}=house;
    const pitch=ridge(house);
    const room=mode==='all'||mode==='shell'?roomOf(house):undefined;
    const eave=roof-(pitch?.rise??0),ground=roof-height+minHeight;
    const walls=eave-ground;
    if(batch>=128){yield;batch=0;}
    batch+=ring.length;
    let style=0;
    for (const digit of String(id)) style=(Math.imul(style,31)+digit.charCodeAt(0))>>>0;
    const tower=height>(habit?.tower??(american?40:29))||city.id==='singapore'&&height>10;
    const wall=material==='brick'?3:material==='glass'||tower&&!material?2:material?1:habit?style%100<habit.brick*100?3:(style>>>7)%100<habit.shutters*100?0:1:american?style%4!==0?3:1:style%3===1?1:0;
    const palette=wall===2?glass:wall===3?brick:habit?.walls??stucco;
    const tint=house.wallColor?parseInt(house.wallColor.slice(1),16):
      material==='concrete'?0xbeb9b1:material==='wood'?0xad7e52:material==='stone'?0xc5b29b:palette[style%palette.length];
    const roofPaint=tower||material==='stone'&&habit?zinc:habit?.roofs??(american||alpine?zinc:clay);
    const tiles=house.roofColor?parseInt(house.roofColor.slice(1),16):roofPaint[(style>>>4)%roofPaint.length];
    const angle=Math.atan2(ring[1].z-ring[0].z,ring[1].x-ring[0].x);
    const co=Math.cos(angle),si=Math.sin(angle);
    const contour=ring.map(vector);
    const sign=T.ShapeUtils.isClockWise(contour)?-1:1;
    // The spire of a church stands on a ridge that no survey draws: it goes down to the roof.
    const bottom=minHeight?ground-(house.sacred?12:0):base-2;
    if(mode!=='trim') {
      const place=(p:GroundPoint,y:number)=>vertex(p,y,p.x*co+p.z*si,p.z*co-p.x*si);
      const slab=(y:number,underside:boolean)=>{
        const start=family.length;
        ring.forEach(p=>place(p,y));
        for(const hole of holes)hole.forEach(p=>place(p,y));
        for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,holes.map(h=>h.map(vector)))) {
          if(underside)indices.push(start+a,start+b,start+c);
          else indices.push(start+a,start+c,start+b);
        }
      };
      kind=4;color.setHex(tiles);if(mode==='coarse')color.multiplyScalar(.93);
      if(!pitch)slab(roof,false);
      else{
        const {a,b,c,d,left,right,gable}=pitch;
        const face=(a:GroundPoint,b:GroundPoint,top:GroundPoint,end?:GroundPoint)=>{
          const j=family.length;
          place(a,eave);place(b,eave);place(top,roof);
          indices.push(j,j+1,j+2);
          if(end&&end!==top){
            place(end,roof);indices.push(j,j+2,j+3);
          }
        };
        face(a,b,right,left);face(c,d,left,right);
        if(gable){kind=5;color.setHex(tint);}
        face(b,c,right);face(d,a,left);
      }
      // Only the ground lights an underside: a pale tint stands for what it sends back.
      if(minHeight){kind=5;color.setHex(tint).lerp(pale,.8);slab(bottom,true);}
    }
    if(room&&mode==='all'){
      roomFaces(room,(a,b,c,d,low,high,tint,light)=>{
        color.setHex(tint);kind=light?6:5;
        quad(a,b,c,d,low,high);
      },(perimeter,hole,y,tint)=>{
        // Keep concave wings and the open stairwell in the same footprint
        // as the collision query. Interior surfaces are double sided.
        color.setHex(tint);kind=5;
        const first=family.length;
        for(const p of perimeter)vertex(p,y,0,0);
        for(const p of hole)vertex(p,y,0,0);
        const triangles=T.ShapeUtils.triangulateShape(perimeter.map(vector),hole.length?[hole.map(vector)]:[]);
        for(const [a,b,c] of triangles)indices.push(first+a,first+c,first+b);
      });
      // One interior can add more vertices than a dozen simple shells.
      yield;
    }
    // Whole windows from the plinth to the eaves, whatever the height of the nave.
    const levels=house.sacred?5*Math.max(1,Math.round(walls/17)):house.levels??Math.max(1,Math.round(walls/(tower?3.7:3.18)));
    const floor=walls/levels;
    let u=house.sacred?0:style%8;
    for(const loop of [ring,...holes]) {
      if(mode==='coarse') {
        // Keep every mapped corner and interior courtyard. Adjacent walls
        // share their vertices in this untextured, far-distance mesh.
        const first=family.length;
        // Windows darken a wall: seen from afar it keeps the mean of its bays.
        color.setHex(tint).multiplyScalar(wall===2?.62:.7);
        kind=wall;
        for(const p of loop) {
          vertex(p,bottom,0,0);
          vertex(p,eave,0,0);
        }
        for(let i=0;i<loop.length;i++){
          const a=first+i*2,b=first+((i+1)%loop.length)*2;
          indices.push(a,b,b+1,a,b+1,a+1);
        }
        continue;
      }
      for(let i=0;i<loop.length;i++) {
        const a=loop[i], b=loop[(i+1)%loop.length];
        const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
        const bays=house.ruin?0:house.sacred?2*Math.round(len/7):Math.round(len/(tower?2.9:3.18+(style%4)*.24));
        const j=family.length;
        color.setHex(tint);
        kind=bays&&walls>=2.4?house.sacred?7:wall:5;
        if(room&&loop===ring&&(room.door===i||room.publicDoor===i)){
          const split=room.publicDoor!==undefined;
          const left=split&&i===room.publicDoor?a:localPoint(room,-halfDoor,0);
          const right=split&&i===room.door?b:localPoint(room,halfDoor,0);
          const panel=(start:GroundPoint,end:GroundPoint,x:number,z:number,low:number)=>{
            const k=family.length;
            vertex(start,low,u+bays*x,levels-(eave-low)/floor);
            vertex(end,low,u+bays*z,levels-(eave-low)/floor);
            vertex(end,eave,u+bays*z,levels);vertex(start,eave,u+bays*x,levels);
            indices.push(k,k+1,k+2,k,k+2,k+3);
          };
          const lo=Math.hypot(left.x-a.x,left.z-a.z)/len,hi=1-Math.hypot(b.x-right.x,b.z-right.z)/len;
          if(lo>0)panel(a,left,0,lo,bottom);
          if(hi<1)panel(right,b,hi,1,bottom);
          panel(left,right,lo,hi,room.base+lintel);
          u=(u+bays)%8;
          continue;
        }
        if(mode!=='trim') {
          vertex(a,bottom,u,levels-(eave-bottom)/floor); vertex(b,bottom,u+bays,levels-(eave-bottom)/floor);
          vertex(b,eave,u+bays,levels); vertex(a,eave,u,levels);
          indices.push(j,j+1,j+2,j,j+2,j+3);
        }
        u=(u+bays)%8;
        if(mode==='shell'||house.ruin||house.sacred||loop!==ring||len<2.8||detail+3>limit||walls<3) continue;
        const d=Math.hypot((a.x+b.x)*.5-cx,(a.z+b.z)*.5-cz);
        if(d>225) continue;
        const nx=sign*dz/len,nz=-sign*dx/len;
        const ledge=(y:number,width:number,thickness:number,tint:number)=>{
          const c={x:a.x+nx*width,z:a.z+nz*width},e={x:b.x+nx*width,z:b.z+nz*width};
          kind=5;
          color.setHex(tint);
          quad(a,b,e,c,y,y);
          quad(c,e,e,c,y-thickness,y);
          color.multiplyScalar(.52);
          quad(a,b,e,c,y-thickness,y-thickness);
          detail+=3;
        };
        ledge(eave,.21,.23,tower?0x405463:0xf0dcc0);
        // Keep the doorway canopy aligned with the actual ground-floor
        // bays of the atlas. All pieces share the existing trim draw call.
        if(d<80&&!minHeight&&floor>=3&&floor<=5.2&&bays>0&&len/bays>=2.4){
          for(let k=0;k<Math.min(3,bays)&&detail+4<=limit;k++){
            const col=(u-bays+k+80)%8;
            if(col%3&&!(wall===0&&col%4===0))continue;
            const y=ground+.84*floor;
            const p=(u:number,w:number)=>({x:a.x+dx*(k+u)/bays+nx*w,z:a.z+dz*(k+u)/bays+nz*w});
            const c=p(.13,0),e=p(.87,0),l=p(.13,.74),r=p(.87,.74);
            kind=5;color.setHex(wall===2?0x42545a:0x684635);
            quad(c,e,r,l,y+.16,y);quad(l,r,r,l,y-.1,y);
            color.multiplyScalar(.48);
            quad(c,l,l,c,y-.1,y);quad(r,e,e,r,y-.1,y);
            detail+=4;break;
          }
        }
        if(d>115||levels<2) continue;
        if(len>=5&&detail+2<=limit) {
          // Warm wall light over the street floor. Kept flush to the wall
          // so the decorative fixture does not change player collisions.
          const c={x:a.x+dx*.5+nx*.08,z:a.z+dz*.5+nz*.08};
          const a0={x:c.x-dx*.29/len,z:c.z-dz*.29/len};
          const b0={x:c.x+dx*.29/len,z:c.z+dz*.29/len};
          const y=ground+2.67;
          color.setHex(0x3e474b);
          quad(a0,b0,b0,a0,y,y+.26);
          const a1={x:c.x-dx*.23/len+nx*.025,z:c.z-dz*.23/len+nz*.025};
          const b1={x:c.x+dx*.23/len+nx*.025,z:c.z+dz*.23/len+nz*.025};
          color.setHex(0xffefd1); kind=6;
          quad(a1,b1,b1,a1,y+.04,y+.21);
          detail+=2;
        }
        const maxFloors=Math.min(levels,10);
        for(let l=1;l<maxFloors&&detail+3<=limit;l+=tower?2:1) {
          const y=ground+l*floor;
          if(y<ground+2.55) continue;
          ledge(y,l===1?.22:.12,l===1?.21:.12,wall===3?0x8c695a:tower?0x65818c:0xe9dcc9);
        }
      }
    }
  }
  if(family.length>1024)yield;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(mode!=='coarse') geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('district',new T.Float32BufferAttribute(family,1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if(mode==='shell'||mode==='coarse') {
    // Positions and metric UVs retain float precision. Normalized bytes are
    // sufficient for the unit normals, palette and discrete style selector.
    const n=geo.attributes.normal.array;
    const normals=new Int8Array(n.length),tints=new Uint8Array(colors.length);
    for(let i=0;i<n.length;i++){
      normals[i]=Math.round(n[i]*127);
      tints[i]=Math.round(colors[i]*255);
    }
    geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    geo.setAttribute('color',new T.BufferAttribute(tints,3,true));
    geo.setAttribute('district',new T.Uint8BufferAttribute(family,1));
  }
  return geo;
}

export function cityBlocks(city:City) {
  const mesh=new T.Mesh(geometry(city,city.buildings,'all'),envelope());
  mesh.name='osm-buildings';
  return mesh;
}

// Keep a building, including all its courtyards, in exactly one cell.
// Distance queries use the true box of the mesh, never its grid address.
function footprint(g:T.BufferGeometry) {
  return Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index?.array.byteLength??0);
}

export function rivieraBlocks(city:City,budgetBytes=8*1024*1024) {
  const bins=new Map<number,City['buildings']>();
  const group=new T.Group();
  group.name='osm-buildings';
  const facade=envelope();
  const distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const building of city.buildings) {
    const {x,z}=building.ring[0];
    const key=Math.floor(x/384)+Math.floor(z/384)*65536;
    const cell=bins.get(key);
    if(cell) cell.push(building);
    else bins.set(key,[building]);
  }
  const cells=Array.from(bins,([key,buildings])=>{
    const geo=geometry(city,buildings,'coarse');
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,distant);
    mesh.name='riviera-'+key;
    group.add(mesh);
    return {mesh,box:geo.boundingBox!,buildings,parent:geo,child:null as T.BufferGeometry|null,
      distance:Infinity,used:0,bytes:0};
  });
  let tick=0;
  const stats={cells:cells.length,active:0,loaded:0,queued:0,evicted:0,built:0,budgetBytes,
    baseBytes:cells.reduce((n,c)=>n+footprint(c.parent),0),detailBytes:0,trimBytes:0};
  const queue:typeof cells=[];
  function evict(c:typeof cells[number]){
    if(!c.child) return;
    c.mesh.geometry=c.parent;
    c.mesh.material=distant;
    c.child.dispose();
    c.child=null;
    stats.detailBytes-=c.bytes;
    stats.evicted++;
    stats.loaded--;
  }
  let trim:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>|undefined;
  const probe=new T.Vector3();
  let tx=Infinity,tz=Infinity;
  function update(camera:T.PerspectiveCamera,range:number,above:number,emissive:number) {
    const eye=camera.position;
    facade.emissiveIntensity=emissive;
    // All collisions and low-detail meshes stay available. Rebuild the
    // priority order each frame so a camera jump drops stale requests.
    tick++;
    queue.length=0;
    stats.active=0;
    for(const c of cells){
      c.distance=c.box.distanceToPoint(eye);
      c.mesh.visible=c.distance<=range;
      if(c.mesh.visible) stats.active++;
      if(c.distance<1050) {
        c.used=tick;
        if(!c.child) queue.push(c);
      } else if(c.child&&c.distance>1500) evict(c);
    }
    queue.sort((a,b)=>a.distance-b.distance);
    // Warm up two cells per render. Neighbours are prefetched before they
    // enter the facade band. An already visible parent stays until the swap.
    let built=0;
    for(const c of queue) {
      if(built>=2) break;
      c.child=geometry(city,c.buildings,'shell');
      c.child.boundingBox=c.box.clone();
      c.child.computeBoundingSphere();
      c.bytes=footprint(c.child);
      stats.detailBytes+=c.bytes;
      stats.loaded++;stats.built++;built++;
    }
    stats.queued=queue.length-built;
    if(stats.detailBytes>budgetBytes) {
      const idle=cells.filter(c=>c.child&&c.distance>=1050);
      idle.sort((a,b)=>a.used-b.used||b.distance-a.distance);
      for(const c of idle){
        if(stats.detailBytes<=budgetBytes) break;
        evict(c);
      }
    }
    for(const c of cells){
      if(!c.child) continue;
      // Separate arrival and departure thresholds prevent material flicker.
      const close=c.distance<(c.mesh.geometry===c.child?920:820);
      c.mesh.geometry=close?c.child:c.parent;
      c.mesh.material=close?facade:distant;
    }
    if(trim) trim.visible=above<210;
    if(above>=210) return;
    const x=Math.round(eye.x/96)*96, z=Math.round(eye.z/96)*96;
    if(tx===x && tz===z) return;
    tx=x;tz=z;
    const near:City['buildings']=[];
    for(const {box,buildings} of cells) {
      probe.set(x,T.MathUtils.clamp(eye.y,box.min.y,box.max.y),z);
      if(box.distanceToPoint(probe)>225) continue;
      for(const b of buildings) near.push(b);
    }
    // Let the closest entrances consume the trim budget first.
    const distance=(b:City['buildings'][number])=>(b.ring[0].x-x)**2+(b.ring[0].z-z)**2;
    near.sort((a,b)=>distance(a)-distance(b));
    const relief=geometry(city,near,'trim',x,z);
    stats.trimBytes=footprint(relief);
    if(trim) {
      trim.geometry.dispose();
      trim.geometry=relief;
    } else {
      trim=new T.Mesh(relief,facade);
      trim.name='riviera-trim';
      group.add(trim);
    }
  }
  function dispose() {
    group.removeFromParent();
    for(const c of cells){
      evict(c);
      c.parent.dispose();
    }
    stats.baseBytes=stats.trimBytes=stats.queued=stats.active=0;
    queue.length=0;
    trim?.geometry.dispose();
    facade.map?.dispose();
    facade.emissiveMap?.dispose();
    facade.dispose();
    distant.dispose();
    group.clear();
  }
  return {group,update,dispose,stats};
}

// The planetary renderer shares the mission's palette, glazing and courtyards.
export {geometry as districtGeometry,envelope as districtFacade};
