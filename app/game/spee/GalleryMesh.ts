import * as T from 'three';
import {cellCoords,cellKey,levelY,occupied,volumeGrid,PITCH,fallAt,type Volume} from './voxel';
import {
  GALLERY_LIMIT,GALLERY_WIDTH as W,RAMP,SECTION,DEPTH,
  crossPoint,crossRoof,SLIDE_HALF,ribCentre,sideRamp,bridgePoint,galleryFront,galleryWorld,rampFloor,tunnelRoof,type Gallery,
} from './gallery';

/** Cut a real aperture in the original ground, leaving the roof beyond
 * the lintel intact. Uniforms stay in the local coordinates of position.xz.
 * Keep earlier rock, lighting and mapping shader extensions installed. */
export function galleryOpenings(material:T.Material){
  const frames=Array.from({length:GALLERY_LIMIT},()=>new T.Vector4());
  const amount={value:0};
  const earlier=material.onBeforeCompile,key=material.customProgramCacheKey();
  const entry=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  material.onBeforeCompile=function(shader,renderer){
    earlier.call(this,shader,renderer);
    shader.uniforms.galleryFrames={value:frames};
    shader.uniforms.galleryCount=amount;
    shader.vertexShader='varying vec2 galleryXZ;\n'+shader.vertexShader.replace(entry,
      '$&\n galleryXZ=position.xz;\n');
    shader.fragmentShader=`
      varying vec2 galleryXZ;
      uniform vec4 galleryFrames[${GALLERY_LIMIT}];
      uniform int galleryCount;
    `+shader.fragmentShader.replace(entry,`$&
      for(int gi=0;gi<${GALLERY_LIMIT};gi++){
        if(gi>=galleryCount)break;
        vec4 portal=galleryFrames[gi];
        vec2 delta=galleryXZ-portal.xy;
        float along=dot(delta,portal.zw);
        float lateral=dot(delta,vec2(-portal.w,portal.z));
        if(along>0.0&&along<${RAMP.toFixed(1)}&&abs(lateral)<${W.toFixed(2)})discard;
      }`);
  };
  material.customProgramCacheKey=()=>key+'-gallery-v1';
  material.needsUpdate=true;
  return (networks:readonly Gallery[])=>{
    const galleries:Gallery[]=[];
    for(const g of networks){
      galleries.push(g);
      for(const n of g.wings??[])galleries.push(sideRamp(g,n));
    }
    if(galleries.length>GALLERY_LIMIT)throw new RangeError('Trop de galeries visibles');
    amount.value=galleries.length;
    for(let i=0;i<amount.value;i++){
      const g=galleries[i];
      frames[i].set(g.x,g.z,Math.sin(g.heading),-Math.cos(g.heading));
    }
  };
}

type Surface=(x:number,z:number)=>number;

export type GalleryKind='ice'|'rock'|'volcano'|'organic';
const mineral:Record<GalleryKind,[number,number]>={
  ice:[0x91ceee,0x93f1ff],rock:[0xe4c3a9,0xf7ba79],
  volcano:[0x806969,0xff6532],organic:[0x7d9d89,0x8befb1],
};

/** A local triplanar field in metres avoids stretching the rock across a
 * steep wall. The gallery frame makes the veins follow chart rebases. */
function strata(mesh:T.Mesh,g:Gallery,surface:Surface,kind:GalleryKind){
  const [stone,seam]=mineral[kind];
  const material=mesh.material as T.MeshLambertMaterial;
  const base=surface(g.x,g.z),s=Math.sin(g.heading),c=Math.cos(g.heading);
  material.onBeforeCompile=shader=>{
    shader.uniforms.seamStone={value:new T.Color(stone)};
    shader.uniforms.seamColour={value:new T.Color(seam)};
    shader.uniforms.seamOrigin={value:new T.Vector3(g.x,base,g.z)};
    shader.uniforms.seamAxis={value:new T.Vector2(s,-c)};
    shader.vertexShader=`
      varying vec3 seamP;
      uniform vec3 seamOrigin;
      uniform vec2 seamAxis;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 delta=position-seamOrigin;
      seamP=vec3(dot(delta.xz,seamAxis),delta.y,dot(delta.xz,vec2(-seamAxis.y,seamAxis.x)));
    `);
    shader.fragmentShader=`
      varying vec3 seamP;
      uniform vec3 seamStone,seamColour;
      float geoRand(vec3 p){
        p=fract(p*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      float geoLayer(vec3 p){
        vec3 a=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        vec4 n=vec4(geoRand(a),geoRand(a+vec3(1,0,0)),geoRand(a+vec3(0,1,0)),geoRand(a+vec3(1,1,0)));
        a.z+=1.;
        n=mix(n,vec4(geoRand(a),geoRand(a+vec3(1,0,0)),geoRand(a+vec3(0,1,0)),geoRand(a+vec3(1,1,0))),u.z);
        vec2 v=mix(n.xz,n.yw,u.x);
        return mix(v.x,v.y,u.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float band=geoLayer(seamP*vec3(.47,1.52,.72));
      float gravel=geoLayer(seamP*5.7);
      float vein=abs(sin(6.3*seamP.y+seamP.x*1.1-seamP.z*.7+band*6.+gravel*.7));
      float fleck=geoRand(floor(seamP*160.));
      float seam=(1.-smoothstep(.02,.19,vein))*smoothstep(.27,.79,gravel);
      float lum=dot(diffuseColor.rgb,vec3(.28,.6,.12));
      vec3 tint=mix(diffuseColor.rgb,seamStone*lum*1.9,.8);
      diffuseColor.rgb=tint*(.48+.38*band+.66*gravel+.18*fleck)+seamColour*seam*.62;
    `).replace('#include <opaque_fragment>',`
      // Compress near-field lamp highlights without whitening the veins.
      float rockPeak=max(outgoingLight.x,max(outgoingLight.y,outgoingLight.z));
      outgoingLight/=1.+.95*max(0.,rockPeak-.43);
      #include <opaque_fragment>
    `);
  };
}

function faces(){
  const vertices:number[]=[],colors:number[]=[],paint=new T.Color();
  function triangle(a:T.Vector3,b:T.Vector3,c:T.Vector3,color:number,light:number){
    paint.setHex(color).multiplyScalar(light);
    for(const p of [a,b,c]){
      vertices.push(p.x,p.y,p.z);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  function quad(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,color:number,light=1){
    triangle(a,b,c,color,light);
    triangle(a,c,d,color,light*.95);
  }
  function draw(emissive:boolean){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const settings={vertexColors:true,side:T.DoubleSide};
    const material=emissive?new T.MeshBasicMaterial(settings):new T.MeshLambertMaterial(settings);
    return new T.Mesh(geometry,material);
  }
  return {quad,triangle,draw};
}

/** Two draws per tunnel. Floor, walls, arched ceiling, lintel and end wall
 * use the same heightfield and dimensions as the walkable volume. */
export function buildGallery(main:Gallery,surface:Surface,kind:GalleryKind='rock'){
  const stone=faces(),lights=faces(),root=new T.Group();
  // Branches share materials and vertex streams with the main bore.
  function emit(g:Gallery,lateral=false){
    const end=galleryFront(g);
    const point=(d:number,t:number,offset:number)=>{
      const {x,z}=galleryWorld(g,d,t);
      return new T.Vector3(x,surface(x,z)+offset,z);
    };
    const slices=12;
    const ring=(d:number)=>{
      const floor:T.Vector3[]=[],roof:T.Vector3[]=[];
      for(let j=0;j<=slices;j++){
        const t=W*(2*j/slices-1);
        const base=point(d,t,rampFloor(d));
        floor.push(base);
        const height=lateral?Math.min(tunnelRoof(t),tunnelRoof(W)+(end-d)*.75):tunnelRoof(t);
        roof.push(base.clone().setY(base.y+height-rampFloor(d)));
      }
      return {floor,roof};
    };
    const stoneColor=0x8c7970,wallColor=0x756057;
    let previous=ring(0),d=0;
    const stops=Array.from({length:Math.ceil(end*2)},(_,i)=>Math.min(end,(i+1)/2));
    const windows=[...g.wings??[],...g.junction?.crosses?.map(c=>c.rib)??[]];
    if(windows.length){
      const cuts=new Set(windows.map(ribCentre));
      for(const c of cuts)stops.push(c-W,c+W);
      stops.sort((a,b)=>a-b);
    }
    for(const next of stops){
      const row=ring(next),open=d<RAMP;
      const shade=open?1-.36*d/RAMP:.63;
      for(let j=0;j<slices;j++){
        const variation=.97+.081*Math.sin(d*37+j*4.18);
        stone.quad(previous.floor[j],previous.floor[j+1],row.floor[j+1],row.floor[j],stoneColor,shade*variation);
        if(!open)stone.quad(previous.roof[j],row.roof[j],row.roof[j+1],previous.roof[j+1],
          wallColor,(.38+.11*Math.cos(d*4+j*.7))*variation);
        // The portal face closes the solid layer between surface and arch.
        if(next===RAMP){
          const t=W*(2*j/slices-1),u=W*(2*(j+1)/slices-1);
          stone.quad(row.roof[j],row.roof[j+1],point(RAMP,u,.09),point(RAMP,t,.09),wallColor,variation);
        }
        if(next===end&&!lateral&&!g.volume&&!g.junction)stone.quad(row.floor[j],row.floor[j+1],row.roof[j+1],row.roof[j],
          g.blocked?0xa66946:0x5c4942,.52+.1*Math.sin(j*23));
      }
      for(const side of [-1,1]){
        if(windows.some(n=>n*side>0&&Math.abs((d+next)*.5-ribCentre(n))<W))continue;
        const index=side===1?slices:0;
        const lo=previous.floor[index],hi=row.floor[index];
        const left=open?point(d,side*W,.09):previous.roof[index];
        const right=open?point(next,side*W,.09):row.roof[index];
        const layers=6;
        for(let k=0;k<layers;k++){
          const a=k/layers,b=(k+1)/layers;
          const tint=(k===2?0xa77455:k===4?0x756358:wallColor);
          const lum=shade*(.73+.26*a+.09*Math.sin(k*17+side*d*34));
          stone.quad(lo.clone().lerp(left,a),hi.clone().lerp(right,a),
            hi.clone().lerp(right,b),lo.clone().lerp(left,b),tint,lum);
        }
        // Directional chevrons point back to daylight.
        if(d>1&&d%2===0&&d+.48<end){
          const t=side*(W-.15),h=rampFloor(d);
          lights.triangle(point(d,t,h+.065),point(d+.39,t-.29*side,rampFloor(d+.39)+.065),
            point(d+.39,t,rampFloor(d+.39)+.065),0x6ae8ee,.98);
        }
      }
      previous=row;d=next;
    }

    for(let d=RAMP;d<end-.25;d+=SECTION){
      const rib=(along:number,t:number)=>point(along,t,tunnelRoof(t)-.06);
      for(let i=0;i<slices;i++){
        const t=W*(2*i/slices-1),u=W*(2*(i+1)/slices-1);
        lights.quad(rib(d,t),rib(d,u),rib(d+.105,u),rib(d+.105,t),0xffbd66);
      }
      for(const side of [-1,1]){
        const t=side*(W-.04),h=tunnelRoof(t);
        lights.quad(point(d,t,-DEPTH),point(d,t,h),point(d+.105,t,h),point(d+.105,t,-DEPTH),0xffbd66);
      }
    }
    if(g.blocked){
      // Interlocking angular fragments backed by a closed collision face.
      for(let j=0;j<4;j++)for(let i=0;i<6;i++){
        const t=(i-2.5)*.75+.11*Math.sin(i+j);
        const h=-DEPTH+.35+j*(tunnelRoof(t)+DEPTH-.72)/3;
        const apex=point(end-.13-.20*(1+Math.sin(j*27+i*13))*.5,t,h);
        const edge=[point(end+.01,t-.52,h-.44),point(end+.01,t+.52,h-.44),
          point(end+.01,t+.52,h+.44),point(end+.01,t-.52,h+.44)];
        for(let k=0;k<4;k++)stone.triangle(apex,edge[k],edge[(k+1)%4],0xba7650,.7+.18*Math.sin(i*12+j+k));
      }
    }
    if(g.junction?.draw){
      const steps=Math.ceil(g.junction.length*2);
      const at=(u:number,t:number,h:number)=>{
        const p=bridgePoint(g,u,t);
        return point(p.d,p.t,h);
      };
      if(g.slide){
        const centre=g.slide/4;
        for(const face of [-1,1]){
          const u=centre+face*SLIDE_HALF/g.junction.length;
          const rock=(t:number,height:number,depth=0)=>at(u+face*depth/g.junction!.length,t,height);
          for(let i=0;i<slices;i++){
            const a=W*(2*i/slices-1),b=W*(2*(i+1)/slices-1);
            stone.quad(rock(a,-DEPTH),rock(b,-DEPTH),rock(b,tunnelRoof(b)),rock(a,tunnelRoof(a)),0x61362a,.6);
            for(let k=0;k<4;k++){
              const t=(a+b)/2,h=-DEPTH+(k+.5)*(tunnelRoof(t)+DEPTH)/4;
              const tip=rock(t,h,.1+.17*(1+Math.sin(k*17+face*6+i*23))*.5);
              const base=[rock(a,h-.46),rock(b,h-.46),rock(b,h+.46),rock(a,h+.46)];
              for(let j=0;j<4;j++)stone.triangle(base[j],base[(j+1)%4],tip,0xc57846,.53+.14*j);
            }
          }
          for(const sign of [-1,1])lights.quad(rock(-.62,-DEPTH+1.5+sign*.58,.32),rock(.62,-DEPTH+1.5-sign*.58,.32),
            rock(.62,-DEPTH+1.59-sign*.58,.32),rock(-.62,-DEPTH+1.59+sign*.58,.32),0xff6327);
        }
      }
      for(let i=0;i<steps;i++){
        const a=i/steps,b=(i+1)/steps;
        for(let j=0;j<slices;j++){
          const t=W*(2*j/slices-1),v=W*(2*(j+1)/slices-1);
          stone.quad(at(a,t,-DEPTH),at(a,v,-DEPTH),at(b,v,-DEPTH),at(b,t,-DEPTH),stoneColor,.68);
          const roof=tunnelRoof(t),high=tunnelRoof(v);
          stone.quad(at(a,t,roof),at(b,t,roof),at(b,v,high),at(a,v,high),wallColor,.51);
          if(i%8===0)lights.quad(at(a,t,roof-.05),at(a,v,high-.05),
            at(a+.2/steps,v,high-.05),at(a+.2/steps,t,roof-.05),0x6ae8ee);
        }
        for(const side of [-1,1]){
          const t=side*W,h=tunnelRoof(t);
          stone.quad(at(a,t,-DEPTH),at(b,t,-DEPTH),at(b,t,h),at(a,t,h),wallColor,.62);
          if(i%4===0){
            const u=a<.5?a:b,v=a<.5?b:a;
            lights.triangle(at(u,t*.90,-DEPTH+.06),at(v,t*.74,-DEPTH+.06),at(v,t*.90,-DEPTH+.06),0x6ae8ee,.98);
          }
        }
      }
    }
    for(const c of g.junction?.crosses??[]){
      const reach=ribCentre(c.rib),s=Math.sign(c.rib);
      lights.quad(point(reach-.2,s*(W-.76),-DEPTH+.06),point(reach+.2,s*(W-.76),-DEPTH+.06),
        point(reach+.2,s*(W-.12),-DEPTH+.06),point(reach-.2,s*(W-.12),-DEPTH+.06),0x92fa70);
      if(!c.draw)continue;
      const at=(u:number,t:number,y:number)=>{
        const q=crossPoint(c,u,t);
        return point(q.d,q.t,y);
      };
      const steps=Math.ceil(c.length*2);
      for(let i=0;i<steps;i++){
        const a=i/steps,b=(i+1)/steps;
        for(let j=0;j<slices;j++){
          const t=W*(2*j/slices-1),v=W*(2*(j+1)/slices-1);
          stone.quad(at(a,t,-DEPTH),at(a,v,-DEPTH),at(b,v,-DEPTH),at(b,t,-DEPTH),stoneColor,.68);
          const roof=(u:number,t:number,offset=0)=>at(u,t,crossRoof(c,u,t)+offset);
          stone.quad(roof(a,t),roof(b,t),roof(b,v),roof(a,v),wallColor,.54);
          if(i%6===0)lights.quad(roof(a,t,-.03),roof(a,v,-.03),roof(a+.24/steps,v,-.03),roof(a+.24/steps,t,-.03),0x92fa70);
        }
        for(const t of [-W,W]){
          const h=tunnelRoof(t);
          stone.quad(at(a,t,-DEPTH),at(b,t,-DEPTH),at(b,t,h),at(a,t,h),wallColor,.6);
          if(i%4===0)lights.quad(at(a,t,.4-DEPTH),at(b,t,.4-DEPTH),at(b,t,.51-DEPTH),at(a,t,.51-DEPTH),0x92fa70);
        }
      }
    }
    if(g.volume)buildVolume(g.volume,end,point,stone,lights);
    for(const n of g.wings??[]){
      const c=ribCentre(n),s=Math.sign(n);
      const arrow=(x:number,t:number)=>point(c+x,s*t,-DEPTH+.06);
      lights.triangle(arrow(0,W-.12),arrow(-.45,W-.85),arrow(.45,W-.85),0x6ae8ee,.98);
      emit(sideRamp(g,n),true);
    }
  }
  emit(main);
  root.name=main.blocked?'galerie-obstruee':'galerie';
  const mesh=stone.draw(false);
  strata(mesh,main,surface,kind);
  root.add(mesh,lights.draw(true));
  return root;
}

export function releaseGallery(root:T.Group){
  root.traverse(node=>{
    if(node instanceof T.Mesh){
      node.geometry.dispose();
      if(Array.isArray(node.material))node.material.forEach(m=>m.dispose());
      else node.material.dispose();
    }
  });
  root.clear();
}

/** One quad per contiguous exposed span. Air shared by two columns never
 * emits a face. The camera, drill and mesh all use the same metre grid. */
function buildVolume(volume:Volume,start:number,point:(d:number,t:number,y:number)=>T.Vector3,
  stone:ReturnType<typeof faces>,lights:ReturnType<typeof faces>){
  const grid=volumeGrid(volume),fall=fallAt(volume),vertices=new Map<number,T.Vector3>();
  const step=PITCH;
  const corner=(i:number,j:number,k:number)=>{
    const key=cellKey(i,j)*64+k;
    let v=vertices.get(key);
    if(!v){
      // Share a gentle horizontal fracture at every height. This keeps
      // the wall watertight across floor steps and the entrance exact.
      const offset=i?.054:0;
      v=point(start+i*step+offset*Math.sin(i*12+j*23),j*step+offset*Math.cos(i*31-j*7),levelY(k));
      vertices.set(key,v);
    }
    return v;
  };
  const spans=(mask:number,emit:(lo:number,hi:number)=>void)=>{
    for(let i=0;i<32;){
      if(!occupied(mask,i)){i++;continue;}
      const lo=i++;
      while(occupied(mask,i))i++;
      emit(lo,i);
    }
  };
  for(const [key,bits] of grid.air){
    if(!bits)continue;
    const {d:i,t:j}=cellCoords(key);
    const tint=.72+.13*Math.cos(i*13+j*23);
    const cap=(h:number,color:number,light:number)=>stone.quad(
      corner(i,j,h),corner(i+1,j,h),corner(i+1,j+1,h),corner(i,j+1,h),color,light);
    spans(bits,(lo,hi)=>{
      cap(lo,0x89776b,tint);
      cap(hi,0x6a5654,tint*.72);
    });
    const wall=(di:number,dj:number,x0:number,y0:number,x1:number,y1:number)=>{
      const mask=bits&~(grid.air.get(cellKey(i+di,j+dj))??0);
      if(!mask)return;
      const x=(i+.5+di)*step,t=(j+.5+dj)*step;
      const debris=fall&&Math.abs(fall.d-x)<1.25&&Math.abs(fall.t-t)<1.25;
      spans(mask,(lo,hi)=>{
        const v=corner(x0,y0,lo),w=corner(x1,y1,lo),u=corner(x1,y1,hi),z=corner(x0,y0,hi);
        const rock=debris&&fall.y>=levelY(lo)-.3&&fall.y<levelY(hi);
        stone.quad(v,w,u,z,rock?0xa35e37:0x736059,tint);
        if(hi-lo<3)return;
        // An angular fractured face stays inside the shoulder clearance.
        const side=new T.Vector3().subVectors(w,v).normalize();
        const normal=new T.Vector3(side.z,0,-side.x);
        // A collapsed column breaks into angular blocks. Keep these
        // inside the collision margin, even at the crest of a fracture.
        const pieces=rock?Math.ceil((hi-lo)/2):1;
        let a=v,b=w;
        for(let piece=0;piece<pieces;piece++){
          const crack=Math.sin(i*13+j*27+piece*7);
          const height=(piece+1)/pieces;
          const c=pieces===1?u:w.clone().lerp(u,height);
          const h=pieces===1?z:v.clone().lerp(z,height);
          const peak=a.clone().lerp(c,.46+.17*crack).addScaledVector(normal,rock?.21+.065*crack:.105+.042*crack);
          for(const [p,q] of [[a,b],[b,c],[c,h],[h,a]])
            stone.triangle(peak,p,q,rock?0xc57946:0x7d6760,tint*(.85+.14*crack));
          a=h;b=c;
        }
      });
    };
    if(i||j< -3||j>2)wall(-1,0,i,j,i,j+1);
    wall(1,0,i+1,j+1,i+1,j);
    wall(0,-1,i+1,j,i,j);
    wall(0,1,i,j+1,i+1,j+1);
  }
  // Match the flat opening to the original curved arch, including the
  // intact side pillars where the first stroke did not remove any rock.
  for(let j=-3;j<3;j++){
    const bits=grid.air.get(cellKey(0,j))??0;
    for(let half=0;half<2;half++){
      const left=(j+.5*half)*step,right=left+step*.5;
      const seal=(h:number,k:number)=>stone.quad(point(start,left,h),point(start,right,k),
        point(start,right,tunnelRoof(right)),point(start,left,tunnelRoof(left)),0x68594d,.7);
      if(!bits)seal(-DEPTH,-DEPTH);
      else spans(bits,(lo,hi)=>{
        seal(levelY(hi),levelY(hi));
        if(Math.abs(levelY(lo)+DEPTH)>.01)
          stone.quad(point(start,left,-DEPTH),point(start,right,-DEPTH),
            point(start,right,levelY(lo)),point(start,left,levelY(lo)),0x68594d,.7);
      });
    }
  }
  // Project a breadcrumb along each cut back towards its origin.
  for(const code of volume.strokes){
    const d=(code&127)-4,t=((code>>7)&127)-64,angle=((code>>19)&31)*Math.PI/16;
    const x=Math.round(d+2*Math.cos(angle)),z=Math.round(t+2*Math.sin(angle));
    if(x<0)continue;
    const h=(code>>14)&31,bits=grid.air.get(cellKey(x,z))??0;
    if(!occupied(bits,h))continue;
    let y=h;while(occupied(bits,y-1))y--;
    const marker=(u:number,v:number)=>point(start+(x+.5)*step+u*Math.cos(angle)-v*Math.sin(angle),
      (z+.5)*step+u*Math.sin(angle)+v*Math.cos(angle),levelY(y)+.052);
    lights.triangle(marker(-.26,0),marker(.16,.18),marker(.16,-.18),0x6ae8ee,1);
  }
}
