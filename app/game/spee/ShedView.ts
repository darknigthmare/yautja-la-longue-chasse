import * as T from 'three';
import type {CityCell,CitySurvey} from './planetObstacles.ts';
import {vaults} from './trainSheds.ts';

/** Vaulted roofs of the stations of a square: `iron` holds what is solid, `glass` what the light goes through. */
export function shedGeometry(cell:CityCell,survey:CitySurvey,lod:number){
  const iron={at:[] as number[],tint:[] as number[],pane:[] as number[]},glass={at:[] as number[],tint:[] as number[],pane:[] as number[]};
  for(const feature of cell.buildings){
    if(!feature.record.shed)continue;
    const house=survey.building(feature),shed=house.shed!,v=vaults(house.ring,shed,house.height),spring=house.roof-house.height+shed.foot;
    const metal=new T.Color(shed.iron),skin=new T.Color(shed.clad),flat=house.ring.map(p=>[v.across(p.x,p.z),v.along(p.x,p.z)]);
    type V=readonly [number,number,number];
    /** `kind`: 0 iron, 1 roof cladding, 2 roof glass, 3 end screen. */
    const quad=(to:typeof iron,corners:readonly V[],color:T.Color,kind:number,uv:readonly (readonly [number,number])[])=>{
      for(const i of [0,1,2,0,2,3]){const [a,b,h]=corners[i],p=v.place(a,b);to.at.push(p.x,spring+h,p.z);to.tint.push(color.r,color.g,color.b);to.pane.push(kind,...uv[i]);}
    };
    /** Longest stretch of the outline met at a distance across the tracks. */
    const stretch=(u:number):[number,number,boolean,boolean]|undefined=>{
      const hits:[number,boolean][]=[];flat.forEach(([a,b],i)=>{const [c,d]=flat[(i+1)%flat.length];if((a>u)!==(c>u))hits.push([b+(d-b)*(u-a)/(c-a),!!shed.seams?.includes(i)]);});
      hits.sort((a,b)=>a[0]-b[0]);let best:[number,number,boolean,boolean]|undefined;for(let i=1;i<hits.length;i+=2)if(!best||hits[i][0]-hits[i-1][0]>best[1]-best[0])best=[hits[i-1][0],hits[i][0],hits[i-1][1],hits[i][1]];return best;
    };
    const none=[[0,0],[0,0],[0,0],[0,0]] as const,parts=lod===2?18:lod?12:6,arc=v.nave*(1+.9*(v.rise/v.nave)**2);
    for(let n=0;n<shed.spans;n++){
      const left=v.u0+n*v.nave,steps:{u:number;h:number;t:number}[]=[];
      for(let i=0;i<=parts;i++){const t=-Math.cos(Math.PI*i/parts);steps.push({u:left+(t+1)/2*v.nave,h:v.curve(t),t});}
      for(let i=1;i<=parts;i++){
        const p=steps[i-1],q=steps[i],a=stretch(p.u+.02),b=stretch(q.u-.02);if(!a||!b)continue;
        // A step of the outline cuts the strip square instead of stretching it.
        for(const [e,inner] of [[0,Math.max],[1,Math.min]] as const)if(Math.abs(a[e]-b[e])>(q.u-p.u)*2+3)a[e]=b[e]=inner(a[e],b[e]);
        if(a[1]-a[0]<1)continue;
        const s0=(p.t+1)/2*arc,s1=(q.t+1)/2*arc,open=Math.abs(p.t+q.t)/2<shed.glass*1.02;
        quad(open?glass:iron,[[p.u,a[0],p.h],[q.u,b[0],q.h],[q.u,b[1],q.h],[p.u,a[1],p.h]],open?metal:skin,open?2:1,[[s0,a[0]],[s1,b[0]],[s1,b[1]],[s0,a[1]]]);
        // Glazed screens close both ends above the trains.
        for(const e of [0,1] as const)if(!a[e+2])quad(glass,[[p.u,a[e],0],[q.u,b[e],0],[q.u,b[e],q.h],[p.u,a[e],p.h]],metal,3,[[p.u-left,0],[q.u-left,0],[q.u-left,q.h],[p.u-left,p.h]]);
        if(!lod)continue;
        // Arches under the skin, nine metres apart, each with its lower chord.
        const deep=Math.min(1.3,.35+v.nave*.013),from=Math.max(a[0],b[0]),to=Math.min(a[1],b[1]);
        // One rhythm for the whole roof, whatever the outline cuts from each strip.
        for(let at=Math.ceil((from+.2)/9)*9;at<=to-.2;at+=9){
          const low=(h:number)=>h-deep;
          if(lod===2){for(const z of [at-.14,at+.14])quad(iron,[[p.u,z,low(p.h)+.16],[q.u,z,low(q.h)+.16],[q.u,z,low(q.h)-.12],[p.u,z,low(p.h)-.12]],metal,0,none);
            const x=(p.u+q.u)/2,y=(p.h+q.h)/2;quad(iron,[[p.u-.06,at,low(p.h)],[p.u+.06,at,low(p.h)],[x+.06,at,y-.05],[x-.06,at,y-.05]],metal,0,none);quad(iron,[[q.u-.06,at,low(q.h)],[q.u+.06,at,low(q.h)],[x+.06,at,y-.05],[x-.06,at,y-.05]],metal,0,none);}
          quad(iron,[[p.u,at-.14,low(p.h)-.12],[q.u,at-.14,low(q.h)-.12],[q.u,at+.14,low(q.h)-.12],[p.u,at+.14,low(p.h)-.12]],metal,0,none);
          quad(iron,[[p.u,at,p.h-.03],[q.u,at,q.h-.03],[q.u,at,q.h-.28],[p.u,at,p.h-.28]],metal,0,none);
        }
      }
    }
    // Beams that carry the feet of the vaults, over the columns.
    for(let n=0;n<=shed.spans;n++){
      const u=v.u0+n*v.nave,run=stretch(n?u-.05:u+.05);if(!run)continue;
      for(const e of [-.25,.25])quad(iron,[[u+e,run[0],-.75],[u+e,run[1],-.75],[u+e,run[1],.25],[u+e,run[0],.25]],metal,0,none);
      quad(iron,[[u-.25,run[0],-.75],[u+.25,run[0],-.75],[u+.25,run[1],-.75],[u-.25,run[1],-.75]],metal,0,none);
    }
  }
  const make=({at,tint,pane}:typeof iron)=>{
    if(!at.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setAttribute('pane',new T.Float32BufferAttribute(pane,3));
    g.computeVertexNormals();return g;
  };
  return {iron:make(iron),glass:make(glass)};
}

/** One skin for both: the bars are drawn, the panes let the sky through. */
export function shedMaterial(clear:boolean){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:clear,depthWrite:!clear});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 pane;varying vec3 vPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=pane;');
    shader.fragmentShader=`varying vec3 vPane;
      float bar(float x,float step_,float wide){float w=fwidth(x)/step_,f=abs(fract(x/step_+.5)-.5),h=wide/step_*.5;return mix(1.-smoothstep(h,h+max(w,1e-4),f),min(1.,h*2.),smoothstep(.25,.7,w));}\n`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float lit=0.;
        if(vPane.x>2.5){
          float m=max(bar(vPane.y,1.4,.09),max(bar(vPane.z,2.6,.12),1.-smoothstep(.0,.5,vPane.z)));
          diffuseColor=vec4(mix(vec3(.55,.62,.64),vColor.rgb,m),mix(.3,1.,m));lit=1.-m;
        }else if(vPane.x>1.5){
          float m=max(bar(vPane.y,.62,.05),max(bar(vPane.z,3.,.11),bar(vPane.z,9.,.4)));
          float soot=.5+.5*sin(floor(vPane.y/.62)*12.9898+floor(vPane.z/3.)*78.233);
          diffuseColor=vec4(mix(vec3(.62,.68,.68)*(.85+.15*soot),vColor.rgb,m),mix(.3+.12*soot,1.,m));lit=1.-m;
        }else if(vPane.x>.5){
          // Boards line the inside, where the faces are wound to the front. Only the ground lights an underside: a pale tint stands for what the panes send back.
          if(gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),.35)*vec3(2.1,1.95,1.7);diffuseColor.rgb*=1.-.22*bar(vPane.z,.9,.05)-.12*bar(vPane.y,2.4,.05);
        }`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=lit*vec3(.30,.22,.12);');
  };
  mat.customProgramCacheKey=()=>'verriere-'+clear;
  return mat;
}
