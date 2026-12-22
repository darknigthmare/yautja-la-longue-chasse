import * as T from 'three';
import {
  GALLERY_LIMIT,GALLERY_WIDTH as W,RAMP,SECTION,DEPTH,
  galleryFront,galleryWorld,rampFloor,tunnelRoof,type Gallery,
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
  return (galleries:readonly Gallery[])=>{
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
export function buildGallery(g:Gallery,surface:Surface,kind:GalleryKind='rock'){
  const stone=faces(),lights=faces(),end=galleryFront(g),root=new T.Group();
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
      roof.push(base.clone().setY(base.y+tunnelRoof(t)-rampFloor(d)));
    }
    return {floor,roof};
  };
  const stoneColor=0x8c7970,wallColor=0x756057;
  let previous=ring(0);
  for(let d=0;d<end;d+=.5){
    const next=Math.min(end,d+.5),row=ring(next),open=d<RAMP;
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
      if(next===end)stone.quad(row.floor[j],row.floor[j+1],row.roof[j+1],row.roof[j],
        g.blocked?0xa66946:0x5c4942,.52+.1*Math.sin(j*23));
    }
    for(const side of [-1,1]){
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
    previous=row;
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
  root.name=g.blocked?'galerie-obstruee':'galerie';
  const mesh=stone.draw(false);
  strata(mesh,g,surface,kind);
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
