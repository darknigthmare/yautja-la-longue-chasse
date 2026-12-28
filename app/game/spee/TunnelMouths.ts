import * as T from 'three';
import type {CityCell,CitySurvey} from './planetObstacles.ts';

const kept=new WeakMap<CitySurvey,CityCell['buildings']>();
/** Every portal of a survey: a twin may lie in the next square. */
function portals(survey:CitySurvey){
  let all=kept.get(survey);
  if(!all)kept.set(survey,all=[...survey.cells.values()].flatMap(c=>c.buildings.filter(f=>f.record.mouth)));
  return all;
}

/** Stone fronts of the tunnels of a square, drawn in one piece. The bore itself is drawn by the light: a ray is followed
 * inside a box of the size of the tunnel, so that it has depth without cutting the relief. */
export function mouthGeometry(cell:CityCell,survey:CitySurvey){
  const at:number[]=[],tint:number[]=[],uv:number[]=[],side:number[]=[],bore:number[]=[];
  const mine=cell.buildings.filter(f=>f.record.mouth);if(!mine.length)return;
  const raised=(list:typeof mine)=>list.map(f=>survey.building(f)).filter(h=>!h.flat),houses=raised(portals(survey));
  const heart=(h:(typeof houses)[number])=>({x:(h.ring[0].x+h.ring[1].x)/2,z:(h.ring[0].z+h.ring[1].z)/2});
  for(const house of raised(mine)){
    const mouth=house.mouth!;
    const [a,b,,d]=house.ring,wide=Math.hypot(b.x-a.x,b.z-a.z),deep=Math.hypot(d.x-a.x,d.z-a.z),sx=(b.x-a.x)/wide,sz=(b.z-a.z)/wide,ix=(d.x-a.x)/deep,iz=(d.z-a.z)/deep;
    const ox=(a.x+b.x)/2,oz=(a.z+b.z)/2,half=mouth.width/2+(mouth.rail?.3:.5),spring=mouth.rail?3.9:3,rise=Math.min(half*.8,mouth.rail?1.9:2.1),crown=spring+rise;
    const floor=house.base,top=house.roof-floor,W=wide/2;
    // `face`: 0 masonry, 1 the opening.
    const put=(x:number,y:number,z:number,c:number,face:number,u=x,v=y)=>{at.push(ox+sx*x+ix*z,floor+y,oz+sz*x+iz*z);tint.push(c,c*.97,c*.9);uv.push(u,v);side.push(sx,sz,ix,iz);bore.push(half,crown,face,mouth.rail?1:0);};
    type V=[number,number,number];
    const quad=(p:V,q:V,r:V,s:V,c:number,face=0,along=false)=>{for(const [x,y,z] of [p,q,r,p,r,s])put(x,y,z,c,face,along?z+x:x,y);};
    const arch=(x:number,grow=0)=>Math.abs(x)>=half+grow?0:spring+(rise+grow)*Math.sqrt(1-(x/(half+grow))**2);
    const parts=20,ring=.6,cuts=[-W,...Array.from({length:parts+1},(_,i)=>-(half+ring)*Math.cos(Math.PI*i/parts)),W];
    // The front stands before the block and carries a projecting ring of cut stone.
    for(let i=1;i<cuts.length;i++){
      const x=cuts[i-1],y=cuts[i];if(y-x<1e-4)continue;
      quad([x,arch(x,ring),0],[y,arch(y,ring),0],[y,top,0],[x,top,0],.4);
    }
    for(let i=1;i<=parts;i++){
      const p=-Math.cos(Math.PI*(i-1)/parts),q=-Math.cos(Math.PI*i/parts),h=(t:number,grow:number)=>spring+(rise+grow)*Math.sqrt(Math.max(0,1-t*t)),wide=half+ring;
      const stone=i%2?.56:.5;
      quad([p*half,h(p,0),-.18],[q*half,h(q,0),-.18],[q*wide,h(q,ring),-.18],[p*wide,h(p,ring),-.18],stone);
      quad([p*wide,h(p,ring),-.18],[q*wide,h(q,ring),-.18],[q*wide,h(q,ring),0],[p*wide,h(p,ring),0],.3);
      quad([p*half,h(p,0),-.18],[q*half,h(q,0),-.18],[q*half,h(q,0),.7],[p*half,h(p,0),.7],.26);
      quad([p*half,0,.7],[q*half,0,.7],[q*half,h(q,0),.7],[p*half,h(p,0),.7],.1,1);
    }
    for(const s of [-1,1]){
      const x=s*half,o=s*(half+ring);
      for(let k=0;k<5;k++)quad([x,k*spring/5,-.18],[o,k*spring/5,-.18],[o,(k+1)*spring/5,-.18],[x,(k+1)*spring/5,-.18],k%2?.5:.56);
      quad([x,-1,-.18],[x,-1,.7],[x,spring,.7],[x,spring,-.18],.28,0,true);quad([o,-1,-.18],[o,-1,0],[o,spring,0],[o,spring,-.18],.3,0,true);
      quad([s*W,-2,0],[s*W,-2,deep],[s*W,top,deep],[s*W,top,0],.36,0,true);
      // Twin tunnels share one front: no wall between their two mouths.
      if(houses.some(h=>{const p=heart(h),u=p.x-ox,v=p.z-oz,across=(u*sx+v*sz)*s;return h!==house&&across>.5&&across<wide+7&&Math.abs(u*ix+v*iz)<9;}))continue;
      // A wall that holds the slope back, lower as it goes away.
      const e=s*(W+3.2);quad([s*W,-2,0],[e,-2,-5.4],[e,1.4,-5.4],[s*W,top-.6,0],.38,0,true);quad([s*W,top-.6,0],[e,1.4,-5.4],[e+s*.4,1.4,-5.1],[s*(W+.4),top-.6,.3],.55);
    }
    // Coping and roof.
    quad([-W-.25,top-.5,-.3],[W+.25,top-.5,-.3],[W+.25,top+.12,-.3],[-W-.25,top+.12,-.3],.56);quad([-W-.25,top-.5,-.3],[W+.25,top-.5,-.3],[W+.25,top-.5,0],[-W-.25,top-.5,0],.22);
    quad([-W-.25,top+.12,-.3],[W+.25,top+.12,-.3],[W+.25,top+.12,.6],[-W-.25,top+.12,.6],.6);quad([-W,top,0],[W,top,0],[W,top,deep],[-W,top,deep],.33);
  }
  if(!at.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('frame',new T.Float32BufferAttribute(side,4));g.setAttribute('bore',new T.Float32BufferAttribute(bore,4));
  g.computeVertexNormals();
  return g;
}

export function mouthMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 frame,bore;varying vec4 vBore;varying vec2 vSpot;varying vec3 vRay;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vBore=bore;vSpot=uv;
      vec3 look=position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
      vRay=vec3(dot(look.xz,frame.xy),look.y,dot(look.xz,frame.zw));`);
    shader.fragmentShader='varying vec4 vBore;varying vec2 vSpot;varying vec3 vRay;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 inner=vec3(0.);
        if(vBore.z<.5){
          vec2 course=vSpot*vec2(1.15,2.3);course.x+=step(.5,fract(course.y*.5))*.5;
          float px=max(length(dFdx(course)),length(dFdy(course)));
          vec2 seam=abs(fract(course)-.5);
          float block=fract(sin(dot(floor(course),vec2(12.9898,78.233)))*43758.5453);
          diffuseColor.rgb*=1.+(1.-smoothstep(.15,.8,px))*(.24*(block-.5)-.34*smoothstep(.45,.5,max(seam.x,seam.y)));
          diffuseColor.rgb*=.72+.28*smoothstep(0.,1.6,vSpot.y);
        }else{
          // Walls, floor or vault: the first one met by the ray.
          vec3 ray=vRay;ray.z=max(ray.z,1e-4);
          float half_=vBore.x,high=vBore.y;
          float wall=abs(ray.x)<1e-5?1e6:((ray.x>0.?half_:-half_)-vSpot.x)/ray.x;
          float flat_=abs(ray.y)<1e-5?1e6:((ray.y>0.?high:0.)-vSpot.y)/ray.y;
          float hit=max(0.,min(wall,flat_)),deep=hit*ray.z;
          vec3 p=vec3(vSpot+hit*ray.xy,deep);
          float soft=clamp(1.-deep/90.,0.,1.),lamp=exp(-abs(fract(deep/14.)-.5)*9.);
          vec3 stone=wall<flat_?vec3(.30,.29,.26)*(.75+.25*smoothstep(.0,1.4,p.y)):ray.y>0.?vec3(.17,.165,.155):vec3(.09,.09,.095);
          if(wall>=flat_&&ray.y<0.){
            if(vBore.w>.5)stone=mix(vec3(.13,.12,.11),vec3(.34,.33,.32),step(abs(abs(p.x)-.75),.05));
            else stone=mix(stone,vec3(.55),step(abs(p.x),.07)*step(.45,fract(deep/7.))*soft);
          }
          // Daylight dies within a few metres; then come the lamps of the vault.
          float day=exp(-deep/9.)*(1.-emissive.r);
          inner=stone*(day*.55+(vBore.w>.5?.03:.16)*(.4+lamp)*vec3(1.,.8,.52)*exp(-deep/70.));
          float bulb=vBore.w>.5?0.:step(abs(abs(p.x)-half_*.55),.16)*step(high-.05,p.y)*smoothstep(.44,.47,fract(deep/14.))*(1.-smoothstep(.53,.56,fract(deep/14.)));
          inner+=vec3(1.6,1.15,.62)*bulb*exp(-deep/90.);
          inner*=diffuse;diffuseColor.rgb=vec3(0.);
        }`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vBore.z<.5?totalEmissiveRadiance*0.:inner;');
  };
  return mat;
}
