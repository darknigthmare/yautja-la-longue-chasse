import * as T from 'three';
import type { TerrainModel } from './terrainModel';

export type BridgeModel=NonNullable<TerrainModel['bridge']>;
type Axis=BridgeModel['points'][number];
type Point={x:number;y:number;z:number};
type Section=[offset:number,lift:number,v:number];
type Vertex=[p:Point,u:number,v:number];

const amber=0xffb534, turquoise=0x54f7d8, idle=0x849cae;

// X and Z in the road canvas are east and south in metres. Only ambient
// occlusion is baked here. The lamp pools use the same positions as the
// fixtures on the soffit, with additional glow in the street shader.
export function bridgeShade(g:CanvasRenderingContext2D,b:BridgeModel) {
  g.save();
  g.lineJoin='round';
  g.lineCap='butt';
  g.beginPath();
  const first=b.points[0];
  g.moveTo(first.x,first.z);
  for(const p of b.points) g.lineTo(p.x,p.z);
  for(const [extra,opacity] of [[4,.12],[2,.17],[0,.39]]) {
    g.lineWidth=b.width+extra;
    // Keep a neutral hue so shaded asphalt stays below the water shader's
    // blue-to-red threshold, including on the darker centre lane.
    g.strokeStyle='rgba(22,24,26,'+opacity+')';
    g.stroke();
  }
  for(const pier of b.piers) {
    const {x,z,radius}=pier;
    const r=radius*3;
    const shade=g.createRadialGradient(x,z,radius*.65,x,z,r);
    shade.addColorStop(0,'rgba(12,13,14,.83)');
    shade.addColorStop(1,'rgba(12,13,14,0)');
    g.fillStyle=shade;
    g.fillRect(x-r,z-r,r*2,r*2);
  }
  let distance=0,next=6;
  for(let i=1;i<b.points.length;i++) {
    const a=b.points[i-1],p=b.points[i];
    const dx=p.x-a.x,dz=p.z-a.z,length=Math.hypot(dx,dz);
    for(;next<distance+length;next+=12) {
      const t=(next-distance)/length;
      const x=a.x+dx*t,z=a.z+dz*t;
      const pool=g.createRadialGradient(x,z,0,x,z,5.6);
      pool.addColorStop(0,'rgba(255,221,167,.35)');
      pool.addColorStop(1,'rgba(255,215,156,0)');
      g.fillStyle=pool;
      g.fillRect(x-5.6,z-5.6,11.2,11.2);
      g.globalCompositeOperation='destination-out';
      g.fillRect(x-5.6,z-5.6,11.2,11.2);
      g.globalCompositeOperation='source-over';
    }
    distance+=length;
  }
  g.restore();
}

// Indexed strips with metric coordinates. The two sides of each section
// share exactly the miter and crossfall vectors used by the collision mesh.
function panel() {
  const pos:number[]=[],uv:number[]=[],layer:number[]=[],index:number[]=[];
  function face(id:number,a:Vertex,b:Vertex,c:Vertex,d?:Vertex) {
    const k=layer.length;
    for (const [p,u,v] of d?[a,b,c,d]:[a,b,c]) {
      pos.push(p.x,p.y,p.z);
      uv.push(u,v);
      layer.push(id);
    }
    // Both deck faces share their diagonal even at the twisted ends.
    // Reverse the winding of the soffit without changing the triangles.
    if(id===1) index.push(k,k+1,k+2,k,k+2,k+3);
    else {
      index.push(k,k+2,k+1);
      if(d) index.push(k,k+3,k+2);
    }
  }
  function geometry() {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('surfaceKind',new T.Uint8BufferAttribute(layer,1));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }
  return {face,geometry};
}

function section(p:Axis,distance:number,[d,h,v]:Section):Vertex {
  return [{x:p.x+d*p.nx,y:p.y+d*p.ny+h,z:p.z+d*p.nz},distance,v];
}

function structure(root:T.Group,b:BridgeModel,material:T.Material) {
  const slab=panel(), rails=panel(), piers=panel();
  const {points,width,thickness:t,railWidth:w,railHeight:h}=b;
  const r=width/2;
  let length=0;
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],p=points[i];
    const end=length+Math.hypot(p.x-a.x,p.z-a.z);
    function band(part:ReturnType<typeof panel>,kind:number,from:Section,to:Section) {
      part.face(kind,section(a,length,from),section(a,length,to),section(p,end,to),section(p,end,from));
    }
    band(slab,0,[-r,0,-r],[r,0,r]);
    band(slab,1,[-r,-t,-r],[r,-t,r]);
    for(const s of [-1,1]) {
      const edge=s*r, inner=s*(r-w);
      band(slab,2,[edge,-t,0],[edge,0,1]);
      band(rails,3,[inner,0,0],[inner,h,1]);
      band(rails,3,[edge,h,1],[edge,0,0]);
      band(rails,4,[Math.min(inner,edge),h,0],[Math.max(inner,edge),h,1]);
    }
    length=end;
  }
  for(const p of [points[0],points[points.length-1]]) {
    slab.face(2,section(p,-r,[-r,-t,0]),section(p,r,[r,-t,0]),section(p,r,[r,0,1]),section(p,-r,[-r,0,1]));
    for(const side of [-1,1]) {
      const a=side*r,b=side*(r-w);
      rails.face(6,section(p,0,[a,0,0]),section(p,w,[b,0,0]),section(p,w,[b,h,1]),section(p,0,[a,h,1]));
    }
  }
  for(const {x,z,bottom,top,radius} of b.piers) {
    const vert=(i:number,y:number):Vertex=>{
      const a=i*Math.PI/16;
      return [{x:x+radius*Math.cos(a),y,z:z+radius*Math.sin(a)},a*radius,y-bottom];
    };
    const cap:Vertex=[{x,z,y:top},0,top-bottom];
    for(let i=0;i<32;i++) {
      piers.face(5,vert(i,bottom),vert(i+1,bottom),vert(i+1,top),vert(i,top));
      piers.face(5,vert(i,top),vert(i+1,top),cap);
    }
  }
  for(const [name,part] of [['deck',slab],['rails',rails],['piers',piers]] as const) {
    const mesh=new T.Mesh(part.geometry(),material);
    mesh.name='bridge-'+name;
    root.add(mesh);
  }
}

// Procedural aggregate, expansion joints, retroreflectors, inset luminaires
// and lane paint all use metre UVs. No secondary overlapping road plane.
function skin(b:BridgeModel,grain:T.Texture) {
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,map:grain});
  const light={value:1};
  material.onBeforeCompile=shader=>{
    shader.uniforms.deckLight=light;
    shader.uniforms.edge={value:b.width/2-b.railWidth};
    shader.vertexShader='attribute float surfaceKind; varying float layer;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nlayer=surfaceKind;');
    shader.fragmentShader='varying float layer;uniform float edge,deckLight;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 st=vMapUv;
        float u=st.x, v=st.y;
        float side=abs(v);
        float px=max(.003,length(fwidth(st)));
        float detail=1.-smoothstep(.03,.25,px);
        float n=texture2D(map,st*.48).r;
        float grain=texture2D(map,st*.054).r;
        float tone=.46+.47*n+.27*grain;
        vec3 glow=vec3(0.);
        float fixture=abs(mod(u,12.)-6.);
        if(layer<.5) {
          float wheels=abs(abs(side-edge*.5)-.78);
          vec3 road=vec3(.113,.135,.156)*(.74+.26*smoothstep(.04,.31,wheels));
          float edgeLine=1.-smoothstep(.071,.077+px,abs(side-edge+.36));
          float dash=(1.-smoothstep(.066,.072+px,side))*step(mod(u,8.),3.);
          float stripe=max(edgeLine,dash)*(1.-smoothstep(.12,.6,px));
          road=mix(road,vec3(.9,.89,.76),stripe);
          float seam=abs(mod(u,24.)-12.);
          float joint=(1.-smoothstep(.047,.063+px,seam))*detail;
          road=mix(road,vec3(.041,.045,.054),joint);
          float gutter=smoothstep(edge-.29,edge-.28,side);
          road=mix(road,vec3(.27,.29,.28),gutter*.92);
          road*=1.-.41*smoothstep(edge-.45,edge,side);
          glow=vec3(.18,.22,.21)*stripe*deckLight;
          diffuseColor.rgb=road;
        } else if(layer<1.5) {
          float beam=abs(fract(v*.71)-.5);
          float slot=1.-smoothstep(.04,.05+px,beam);
          vec3 base=mix(vec3(.29,.31,.32),vec3(.086,.098,.111),slot);
          float joint=1.-smoothstep(.024,.03+px,abs(mod(u,3.)-1.5));
          float lamp=(1.-smoothstep(.64,.67+px,fixture))*(1.-smoothstep(.14,.16+px,side));
          vec3 warm=vec3(1.,.72,.38);
          glow=warm*(lamp*2.7+.17*exp(-.15*fixture*fixture-.33*side*side));
          diffuseColor.rgb=base*(1.-.58*joint);
        } else if(layer<2.5) {
          float girder=step(.16,v)*(1.-step(.67,v));
          diffuseColor.rgb=mix(vec3(.48,.44,.37),vec3(.041,.115,.137),girder);
          diffuseColor.rgb*=1.-.42*step(.91,fract(u*.45))*girder;
          diffuseColor.rgb+=vec3(.33,.19,.075)*step(.89,v);
          glow=vec3(.025,.056,.059)*girder*deckLight;
        } else if(layer<3.5) {
          float post=step(.94,fract(u*.38));
          vec3 rail=mix(vec3(.35,.34,.30),vec3(.089,.145,.16),smoothstep(.46,.51,v));
          rail=mix(rail,vec3(.34,.43,.45),post);
          rail*=.55+.45*smoothstep(.02,.24,v);
          float reflector=step(.80,v)*step(v,.92)*step(.96,fract(u*.19));
          glow=vec3(1.,.49,.12)*(reflector*1.22+.25*step(.99,v))*deckLight;
          diffuseColor.rgb=rail;
        } else if(layer<4.5) {
          diffuseColor.rgb=vec3(.41,.44,.42)*(.75+.25*sin(3.14*v));
        } else if(layer<5.5) {
          float seam=1.-smoothstep(.012,.026+px,abs(fract(v*.65)-.5));
          vec3 pier=vec3(.46,.43,.38)*(.77+.3*grain-.15*seam);
          pier*=.4+.6*smoothstep(.0,.6,v);
          float tape=step(.7,v)*step(v,1.34);
          float band=step(.48,fract(1.6*u+v));
          diffuseColor.rgb=mix(pier,mix(vec3(.036,.054,.06),vec3(.99,.48,.06),band),tape);
          glow=vec3(.26,.12,.02)*tape*band*deckLight;
        } else {
          diffuseColor.rgb=mix(vec3(.052,.073,.085),vec3(1.,.51,.02),step(.48,fract((u+v)*3.)));
        }
        diffuseColor.rgb*=tone;
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=glow;
      `);
  };
  return {material,light};
}

// Scan cues are optical markers. None creates an additional obstacle on
// the carriageway, in the underpass or on the extraction footprint.
function scanner(root:T.Group,p:Point,name:string,index:number) {
  const cue=new T.Group();
  cue.position.copy(p);
  cue.name=name;
  const signal=new T.MeshBasicMaterial({toneMapped:false});
  const crystal=new T.Mesh(new T.OctahedronGeometry(.27),signal);
  crystal.scale.y=1.5;
  const ring=new T.Mesh(new T.TorusGeometry(.61,.025,6,40),signal);
  ring.rotation.x=Math.PI/2;
  ring.position.y=.23;
  const stripes=new T.InstancedMesh(new T.BoxGeometry(.045,.15,.045),signal,index+1);
  for(let i=0;i<=index;i++) stripes.setMatrixAt(i,new T.Matrix4().makeTranslation((i-index*.5)*.11,.52,0));
  cue.add(ring,crystal,stripes);
  root.add(cue);
  return (time:number,done:boolean,current:boolean)=>{
    signal.color.setHex(done?turquoise:current?amber:idle);
    crystal.position.y=1.26+(current?.12*Math.sin(time*2.7):0);
    crystal.rotation.y=time*1.35;
    ring.scale.setScalar(current?1+.13*Math.cos(time*2.7):.72);
    crystal.scale.setScalar(current?1:.75);
    crystal.scale.y*=1.5;
  };
}

function retrieval(root:T.Group,exit:Point,height:TerrainModel['height']) {
  const signal=new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide});
  const position:number[]=[];
  const point=(angle:number,r:number)=>{
    const x=exit.x+Math.cos(angle)*r,z=exit.z+Math.sin(angle)*r;
    return [x,height(x,z)+.065,z];
  };
  for(let i=0;i<64;i++) {
    const a=2*Math.PI*i/64,b=a+.071;
    const r=i%8?4.7:4.29;
    const p=point(a,r),q=point(b,r),s=point(b,4.84),t=point(a,4.84);
    position.push(...p,...q,...s,...p,...s,...t);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  const pad=new T.Mesh(geo,signal);
  pad.name='bridge-recovery';
  root.add(pad);
  const marker=scanner(root,exit,'bridge-exit',2);
  return (time:number,ready:boolean)=>{
    marker(time,false,ready);
    signal.color.setHex(ready?amber:idle);
    pad.visible=ready;
  };
}

export function bridgeView(parent:T.Group,b:BridgeModel,grain:T.Texture,height:TerrainModel['height']) {
  const group=new T.Group();
  group.name='larvotto';
  const {material,light}=skin(b,grain);
  structure(group,b,material);
  const deck=scanner(group,b.deck,'bridge-upper',0);
  const below=scanner(group,b.beacon,'bridge-lower',1);
  const exit=retrieval(group,b.exit,height);
  parent.add(group);
  return (time:number,thermal:boolean,day:number,verified=0)=>{
    light.value=thermal?.08:.2+.8*(1-day);
    material.emissive.setHex(thermal?0x071932:0);
    deck(time,!!(verified&1),verified===0);
    below(time,!!(verified&2),verified===1);
    exit(time,verified===3);
  };
}
