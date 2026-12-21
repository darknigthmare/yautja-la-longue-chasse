import * as T from 'three';
import { polygonHit, type City, type GroundPoint } from './osm';
import { Panels } from './models';
import { bridgeShade, type BridgeModel } from './bridgeView';

type Focus = {
  center:T.Vector2;
  texture:T.CanvasTexture;
  bounds?:T.Vector4;
  repaint?:(x:number,z:number)=>void;
};
const closeMaps=new WeakMap<T.Texture,Focus>();
const closeSpan=256;

// Coarse index for redrawing a small street window. Polygons are never
// clipped at cell boundaries, so courtyards and long ways stay intact.
function nearbyBuildings(buildings:City['buildings']) {
  const index=new Map<number,City['buildings']>();
  const key=(i:number,j:number)=>i+j*65536;
  for(const b of buildings) {
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for (const {x,z} of b.ring) {
      left=Math.min(x,left);right=Math.max(x,right);
      top=Math.min(z,top);bottom=Math.max(z,bottom);
    }
    for(let i=Math.floor((left-148)/96);i<=Math.ceil((right+148)/96);i++) {
      for(let j=Math.floor((top-148)/96);j<=Math.ceil((bottom+148)/96);j++) {
        const k=key(i,j),cell=index.get(k);
        if(cell) cell.push(b);
        else index.set(k,[b]);
      }
    }
  }
  return (x:number,z:number)=>index.get(key(x/96,z/96))??[];
}

// Draw metric widths in the local tangent plane. The second, smaller raster
// keeps kerbs, pool edges and crossing paint clear near the landing zone.
export function streetMap(city:City,bridge?:BridgeModel|null) {
  if (typeof document==='undefined') return null;
  // This route is painted on the elevated mesh in the viaduct mission.
  // Leave the shared survey immutable for the regular Riviera campaign.
  if(bridge) city={...city,roads:city.roads.filter(road=>road.id!==bridge.roadId)};
  const coarse=typeof window!=='undefined'&&window.matchMedia?.('(pointer:coarse)').matches;
  const broad=paintStreets(city,coarse?2048:3072,false,bridge);
  if(!broad) return null;
  const localSize=coarse?768:1280;
  const nearby=city.id==='riviera'?nearbyBuildings(city.buildings):null;
  const close=paintStreets(city,localSize,true,bridge,0,0,nearby?.(0,0));
  if(close) {
    const focus:Focus={center:new T.Vector2(),texture:close};
    if(nearby) {
      const [a,,c]=city.coverage;
      focus.bounds=new T.Vector4(a.x,a.z,c.x,c.z);
    }
    if(nearby) focus.repaint=(x,z)=>{
      paintStreets(city,localSize,true,bridge,x,z,nearby(x,z),close);
      focus.center.set(x,z);
    };
    closeMaps.set(broad,focus);
    broad.addEventListener('dispose',()=>{
      closeMaps.delete(broad);
      close.dispose();
    });
  }
  return broad;
}

export function focusStreets(map:T.Texture|null,eye:T.Vector3) {
  const focus=map&&closeMaps.get(map);
  if(!focus?.repaint) return;
  const x=Math.round(eye.x/96)*96, z=Math.round(eye.z/96)*96;
  if(x!==focus.center.x || z!==focus.center.y) focus.repaint(x,z);
}

function paintStreets(city:City,resolution:number,local:boolean,bridge?:BridgeModel|null,cx=0,cz=0,
  buildings=city.buildings,existing?:T.CanvasTexture) {
  const canvas:HTMLCanvasElement=existing?.image??document.createElement('canvas');
  if(!existing) canvas.width=canvas.height=resolution;
  const g=canvas.getContext('2d');
  if (!g) return null;
  g.save();
  const {x,z}=city.coverage[0];
  const size=local?closeSpan:Math.max(city.coverage[2].x-x,city.coverage[2].z-z)+16;
  const ox=local?size/2-cx:8-x,oz=local?size/2-cz:8-z;
  const scale=canvas.width/size;
  g.fillStyle=city.id==='new-york'||city.id==='baltimore'?'#b9b4a9':'#c3bcab';
  g.fillRect(0,0,canvas.width,canvas.height);
  g.scale(scale,scale);
  g.translate(ox,oz);
  g.beginPath();
  if(city.id==='riviera') {
    line(city.coverage);
    g.closePath();
  } else g.rect(x,z,city.coverage[2].x-x,city.coverage[2].z-z);
  g.clip();
  g.lineJoin=g.lineCap='round';
  const beyond=(points:GroundPoint[])=>local&&(
    points.every(p=>p.x>cx+148)||points.every(p=>p.x<cx-148)||
    points.every(p=>p.z>cz+148)||points.every(p=>p.z<cz-148));
  function line(points:GroundPoint[]) {
    if (!points.length) return;
    g!.moveTo(points[0].x,points[0].z);
    for (let i=1;i<points.length;i++) g!.lineTo(points[i].x,points[i].z);
  }
  function area(shape: City['water'][number]) {
    g!.beginPath();
    line(shape.ring);
    g!.closePath();
    for(const hole of shape.holes) { line(hole); g!.closePath(); }
    g!.fill('evenodd');
  }
  for (const [i,park] of city.parks.entries()) {
    if(beyond(park.ring)) continue;
    g.fillStyle=['#7b9756','#729953','#799953','#819b65'][i%4];
    area(park);
    g.lineWidth=.9;g.strokeStyle='#879e68';g.stroke();
  }
  for (const water of city.water) {
    if(beyond(water.ring)) continue;
    g.fillStyle='#185570';
    area(water);
    // Clip the shallows to the surveyed basin, including its inner rings.
    g.save();
    g.clip('evenodd');
    g.strokeStyle='#1b697e';g.lineWidth=20;g.stroke();
    g.strokeStyle='#257e8d';g.lineWidth=8;g.stroke();
    g.strokeStyle='#4b9fa7';g.lineWidth=2;g.stroke();
    g.restore();
  }
  for (const pass of ['kerb','surface','wear','paint']) {
    for (const {width,line:points,kind} of city.roads) {
      if(beyond(points)) continue;
      const path=/path|steps|footway|pedestrian|track/.test(kind);
      if ((pass==='paint'||pass==='wear') && (path || width<5)) continue;
      g.beginPath();
      line(points);
      const major=/^(primary|secondary|tertiary|motorway|trunk)$/.test(kind);
      g.strokeStyle=pass==='kerb'?'#dfd9c9':pass==='paint'?major?'#f7d597':'#eeece3':
        pass==='wear'?'#636a71':path?'#ae9f89':kind==='cycleway'?'#96766c':'#555e66';
      g.lineWidth=pass==='paint'?.3:pass==='wear'?width*.74:width+(pass==='kerb'?(path?.7:1.75):0);
      g.setLineDash(pass==='paint'?[3,major?4:6]:[]);
      g.stroke();
    }
  }
  g.setLineDash([]);
  // Decorative crossing marks on broad streets. Keep them on the actual
  // road alignment and clear of the curb. These are not navigation data.
  g.strokeStyle='#e7e1ce';
  g.lineCap='butt';
  g.lineWidth=.62;
  for (const {width,kind,line:points} of city.roads) {
    if(beyond(points)) continue;
    if (width<5 || !/^(primary|secondary|tertiary|residential)$/.test(kind)) continue;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i];
      const length=Math.hypot(b.x-a.x,b.z-a.z);
      if (length<23) continue;
      const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
      g.beginPath();
      for (let offset=-width*.5+1;offset<width*.5-.5;offset+=1.2) {
        g.moveTo(a.x+dx*7-dz*offset,a.z+dz*7+dx*offset);
        g.lineTo(a.x+dx*10-dz*offset,a.z+dz*10+dx*offset);
      }
      g.stroke();
      break;
    }
  }
  // Soft contact occlusion and light pools are baked once. Alpha is free
  // on the opaque ground and avoids an extra texture or dynamic lights.
  if(bridge) bridgeShade(g,bridge);
  g.fillStyle='rgba(30,27,34,.18)';
  for (const building of buildings) {
    if(beyond(building.ring)) continue;
    area(building);
    g.strokeStyle='rgba(30,24,32,.08)';g.lineWidth=Math.min(11,building.height*.74);g.stroke();
    g.strokeStyle='rgba(30,24,32,.24)';g.lineWidth=2.7;g.stroke();
  }
  g.globalCompositeOperation='destination-out';
  for(const {ring,height} of buildings) {
    if(height<5) continue;
    for(let i=0;i<ring.length;i++) {
      const a=ring[i], b=ring[(i+1)%ring.length];
      if(Math.hypot(a.x-b.x,a.z-b.z)<5) continue;
      const px=(a.x+b.x)*.5,pz=(a.z+b.z)*.5;
      if((px-cx)**2+(pz-cz)**2>115*115) continue;
      const lamp=g.createRadialGradient(px,pz,0,px,pz,5.2);
      lamp.addColorStop(0,'rgba(0,0,0,.73)');
      lamp.addColorStop(.52,'rgba(0,0,0,.22)');
      lamp.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=lamp;
      g.fillRect(px-5.2,pz-5.2,10.4,10.4);
    }
  }
  g.globalCompositeOperation='source-over';
  g.restore();
  const map=existing??new T.CanvasTexture(canvas);
  if(existing) existing.needsUpdate=true;
  map.colorSpace=T.SRGBColorSpace;
  map.flipY=false;
  map.repeat.setScalar(1/size);
  map.offset.set(ox/size,oz/size);
  map.anisotropy=4;
  return map;
}

// Keep fine paving detail in metre space while the aerial layer remains
// bounded in memory. Move only the reflection on water, never its boundary.
export function streetDetail(material:T.MeshLambertMaterial, grain:T.Texture, span:number) {
  const clock={value:0};
  if (!material.map) return clock;
  const close=closeMaps.get(material.map);
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetNoise={value:grain};
    shader.uniforms.clock=clock;
    shader.uniforms.span={value:span};
    shader.uniforms.streetClose={value:close?.texture??material.map};
    shader.uniforms.focusCenter={value:close?.center??new T.Vector2()};
    shader.uniforms.surveyBounds={value:close?.bounds??new T.Vector4()};
    shader.uniforms.focusSpan={value:close?closeSpan:0};
    shader.fragmentShader='uniform sampler2D streetNoise,streetClose; uniform vec2 focusCenter; uniform vec4 surveyBounds; uniform float clock,span,focusSpan;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 metres = (vAoMapUv-.5) * span;
      vec4 sampledDiffuseColor=texture2D(map,vMapUv);
      vec2 localMetres=metres-focusCenter;
      float radius=max(abs(localMetres.x),abs(localMetres.y));
      if (radius<focusSpan*.5) {
        vec4 closePaint=texture2D(streetClose,localMetres/focusSpan+.5);
        sampledDiffuseColor=mix(closePaint,sampledDiffuseColor,smoothstep(.39,.5,radius/focusSpan));
      }
      if(surveyBounds.z>surveyBounds.x) {
        vec2 distances=min(metres-surveyBounds.xy,surveyBounds.zw-metres);
        float boundary=min(distances.x,distances.y);
        sampledDiffuseColor.rgb=mix(vColor.rgb,sampledDiffuseColor.rgb,smoothstep(0.,75.,boundary));
      }
      diffuseColor.rgb*=sampledDiffuseColor.rgb;
      vec2 pixel = max(fwidth(metres),vec2(.0001));
      float grit = texture2D(streetNoise, metres / 5.).r;
      float wide = texture2D(streetNoise, metres / 37.).r;
      float fine = 1.-smoothstep(.04,.31,max(pixel.x,pixel.y));
      float day = 0.;
      #if NUM_DIR_LIGHTS > 0
        day=clamp(directionalLights[0].color.r*.66,0.,1.);
      #endif
      vec3 streetGlow=vec3(0.);
      if (diffuseColor.b > diffuseColor.r * 2.) {
        // Two independent ripple bands distort reflected light. Both sample
        // the existing terrain grain, never displacing the water boundary.
        float ripple = texture2D(streetNoise, metres / vec2(70.,14.) + clock*vec2(.009,-.018)).r;
        float swell = texture2D(streetNoise, metres.yx / vec2(27.,91.) + clock*vec2(.011,.005)).r;
        float wave=(ripple+swell-1.49);
        diffuseColor.rgb *= (1.1 + wave*.88);
        vec3 eye=transformDirectionByInverseViewMatrix(normalize(vViewPosition),viewMatrix);
        float grazing=pow(1.-clamp(abs(eye.y),.0,1.),3.);
        float glitter=smoothstep(.22,.37,wave);
        streetGlow=(.09+.91*day)*(vec3(.12,.25,.36)*grazing*(.73+wave)+glitter*vec3(.72,.89,1.));
        #if NUM_DIR_LIGHTS > 0
          vec3 sun=transformDirectionByInverseViewMatrix(directionalLights[0].direction,viewMatrix);
          vec3 mirror=reflect(-eye,normalize(vec3(wave*.37,1.,(ripple-swell)*.38)));
          streetGlow+=pow(max(dot(mirror,sun),0.),114.)*directionalLights[0].color;
        #endif
      } else if (diffuseColor.g > diffuseColor.r * 1.18 && diffuseColor.g > diffuseColor.b*1.35) {
        diffuseColor.rgb *= .32+.46*grit+.46*wide;
      } else if (diffuseColor.b > diffuseColor.r * 1.06) {
        diffuseColor.rgb *= .48+.53*grit+.15*wide;
      } else {
        vec2 paver=metres/vec2(.86,.43);
        paver.x+=step(.5,fract(paver.y*.5))*.5;
        vec2 mortar=(.5-abs(fract(paver)-.5))*vec2(.86,.43) / pixel;
        float joint=1.-smoothstep(.0,.87,min(mortar.x,mortar.y));
        float tint=texture2D(streetNoise,(floor(paver)+.5)/128.).r;
        diffuseColor.rgb*=.48+.38*grit+.20*wide+mix(.12,.15*tint-.24*joint,fine);
      }
      streetGlow+=vec3(.63,.32,.11)*(1.-sampledDiffuseColor.a)*(1.-day);
    `).replace('#include <color_fragment>',`
      if(surveyBounds.z<=surveyBounds.x) {
        #include <color_fragment>
      }
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(emissive.b<.01) totalEmissiveRadiance+=streetGlow;
    `);
  };
  return clock;
}

export { cityBlocks, rivieraBlocks } from './cityArchitecture';

// Original decorative 10 m day boats. The OSM extract supplies the wet
// boundary only. It does not describe the vessels, moorings or pool gear.
function craft(sail:boolean, docked:boolean) {
  const b=new Panels();
  const white=0xf5f2e7, chrome=0xb3c3cb, glass=0x143745, wood=0xb0784c;
  const paint=sail?0x164976:0xc55238;
  b.shell(white,[[-5.2,0,.81,.07,.29],[-3.4,0,.32,1.34,.71],[-1,0,.21,1.75,.78],
    [2,0,.22,1.72,.73],[4.4,0,.29,1.45,.59]]);
  b.shell(paint,[[-5.16,0,.73,.11,.08],[-3.4,0,.53,1.39,.12],[-1,0,.45,1.78,.14],
    [2,0,.44,1.77,.12],[4.42,0,.51,1.48,.1]]);
  b.box(wood,0,.9,.57,2.52,.07,6.8);
  b.box(white,0,1.08,-.43,2.39,.36,3.8);
  b.box(glass,0,1.42,-.42,2.26,.44,3.46);
  b.box(white,0,1.65,-.42,2.38,.13,3.5);
  b.box(white,0,1.06,3.3,2.38,.38,.54);
  for (const s of [-1,1]) {
    b.beam(chrome,[0,1.58,-5.1],[1.3*s,1.48,-2.9],.054);
    b.beam(chrome,[1.3*s,1.48,-2.9],[1.3*s,.9,-2.9],.056);
    b.box(white,1.13*s,1.42,-.78,.08,.56,.14);
    b.box(white,1.13*s,1.42,.51,.08,.56,.14);
  }
  if (sail) {
    b.box(chrome,0,6.35,-.84,.165,11.8,.165);
    b.box(white,0,9.12,-.84,2.5,.1,.11);
    b.box(paint,0,2.51,1.3,.33,.41,4.27);
    b.beam(chrome,[0,12.12,-.84],[0,1.12,-5.08],.04);
    b.beam(chrome,[0,12.12,-.84],[0,1,4.15],.04);
    b.box(0xe15031,0,11.94,-.24,.05,.45,1.1);
  } else {
    b.box(glass,0,2.02,-.16,1.88,.8,2.16);
    b.box(white,0,2.5,.15,2.28,.19,3.7);
    b.box(chrome,0,2.88,-.43,.22,.71,.22);
    b.box(white,0,3.26,-.43,1.04,.21,.23);
    for (const s of [-1,1]) b.beam(chrome,[s,2.42,1.8],[s,.9,2.3],.09);
  }
  if (docked) {
    // The cleat sits on the water side of the blocked edge of the quay.
    b.add(new T.CylinderGeometry(.15,.19,.85,8),0x293744,0,.01,5.63);
    b.add(new T.CylinderGeometry(.23,.23,.12,8),0xffb835,0,.43,5.63);
    for (const s of [-1,1]) b.beam(wood,[s,.88,4.03],[0,.38,5.63],.05);
  } else {
    b.add(new T.SphereGeometry(.35,8,5),0xff7440,0,.15,5.63);
    b.beam(wood,[0,.9,4.15],[0,.15,5.63],.05);
  }
  return b.build('decorative-boat').children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
}

export function coastalDetails(root:T.Group,city:City,height:(x:number,z:number)=>number,anchorage?:GroundPoint&{id:string}) {
  const sea=city.water.filter(poly=>String(poly.id).startsWith('sea'));
  const berths:T.Matrix4[][]=[[],[]];
  const docked=city.id==='monaco'||city.id==='riviera'&&!anchorage;
  // Use the same lighting pass as the tiled neighbourhoods. These small
  // fittings do not need a separate renderer-wide BRDF lookup texture.
  const finish=(obj:T.Object3D)=>{
    if(city.id!=='riviera') return;
    obj.traverse(child=>{
      if(child instanceof T.Mesh && child.material instanceof T.MeshStandardMaterial) {
        child.material.dispose();
        child.material=new T.MeshLambertMaterial({vertexColors:true});
      }
    });
  };
  const seaAt=(x:number,z:number)=>sea.some(poly=>polygonHit(poly,x,z));
  function berth(x:number,z:number,dx:number,dz:number,scale:number,type:number) {
    const y=height(x,z);
    // Sample the oriented hull all the way from bow to stern. Skip shallow
    // embankments where a rigid boat would float above a draped surface.
    if (!city.covers(x,z,7) || city.occupied(x,z,-Infinity,7)) return;
    for (const side of [-1.8,0,1.8]) for (let k=0;k<=10;k++) {
      const d=(k-5)*1.06, u=x+(d*dx-side*dz)*scale, v=z+(d*dz+side*dx)*scale;
      if (!seaAt(u,v) || Math.abs(height(u,v)-y)>.44) return;
    }
    const pose=new T.Matrix4().makeRotationY(Math.atan2(-dx,-dz));
    pose.scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z);
    berths[type].push(pose);
  }
  if (docked) {
    // Straight, parallel quays of the bundled Port Hercule extract only.
    const region=city.id==='riviera';
    const quay=sea.find(poly=>poly.id===(region?'sea0.0':'sea1.0'));
    if (quay) for (const i of region?[499,504,507,513,517,521]:[68,73,76,82,86,90]) {
      const a=quay.ring[i], b=quay.ring[i+1];
      if (!a||!b) continue;
      const length=Math.hypot(b.x-a.x,b.z-a.z);
      const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
      for (let d=3.6,j=0;d<length-3;d+=5.4,j++) {
        const x=a.x+dx*d,z=a.z+dz*d;
        const side=seaAt(x-dz,z+dx)?1:-1;
        const scale=.84+.075*((i+j)%5);
        berth(x-side*dz*5.92*scale,z+side*dx*5.92*scale,-side*dz,side*dx,scale,(i+j)%3===1?0:1);
      }
    }
    const pool=city.water.find(poly=>poly.id==='w167625723.0.0');
    if (pool?.ring.length===4) {
      const [a,b,,c]=pool.ring;
      const floats=new Panels();
      for (let i=1;i<8;i++) {
        const point=(t:number):[number,number,number]=>{
          const x=a.x+(b.x-a.x)*i/8+(c.x-a.x)*t,z=a.z+(b.z-a.z)*i/8+(c.z-a.z)*t;
          return [x,height(x,z)+.065,z];
        };
        for (let j=0;j<10;j++) floats.beam(j===0||j===9?0xef5242:i%2?0xfad553:0xc4e8fb,
          point(.01+.098*j),point(.01+.098*(j+1)),.16);
      }
      for (let i=0;i<8;i++) {
        const x=a.x+(b.x-a.x)*(i+.5)/8+(c.x-a.x)*.982;
        const z=a.z+(b.z-a.z)*(i+.5)/8+(c.z-a.z)*.982;
        const y=height(x,z);
        floats.box(0xdce9ee,x,y+.31,z,.39,.66,.42);
        floats.box(0x1570ae,x,y+.68,z,.58,.11,.62);
      }
      const ropes=floats.build('decorative-lane-ropes');
      finish(ropes);
      root.add(ropes);
    }
  } else {
    // Anchorage in open water, given as east/south offsets from each city's
    // fixed origin so a different free landing does not move the boats.
    const origin=anchorage??city.origin;
    const anchors=(anchorage?.id??city.id)==='cap-d-ail'?[[-19,38],[31,55],[-42,74],[64,100],[-74,132],[15,114]]:
      [[-425,320],[-388,375],[-401,417],[-328,466],[-255,523],[-204,554]];
    anchors.forEach(([x,z],i)=>berth(x+origin.x,z+origin.z,
      Math.cos(i*.72),Math.sin(i*.72),.87+.09*i,i%3===0?0:1));
  }
  berths.forEach((transforms,type)=>{
    if (!transforms.length) return;
    const template=craft(type===1,docked);
    finish(template);
    const fleet=new T.InstancedMesh(template.geometry,template.material,transforms.length);
    transforms.forEach((matrix,index)=>fleet.setMatrixAt(index,matrix));
    fleet.name=type===1?'decorative-sailboats':'decorative-launches';
    root.add(fleet);
  });
}

export function surveyBeacon(root:T.Group,p:{x:number;y:number;z:number},district?:number) {
  const group=new T.Group();
  group.position.copy(p);
  group.name=district===undefined?'survey-beacon':'district-beacon-'+district;
  const steel=new T.MeshLambertMaterial({color:0x394659});
  const glass=new T.MeshBasicMaterial({color:0x53fff2});
  const shaft=new T.Mesh(new T.CylinderGeometry(.08,.14,1.25,8),steel);
  shaft.position.y=.625;
  const foot=new T.Mesh(new T.CylinderGeometry(.2,.48,.42,8),steel);
  foot.position.y=.13;
  const light=new T.Mesh(new T.OctahedronGeometry(.32),glass);
  light.position.y=1.48;
  const ring=new T.Mesh(new T.TorusGeometry(.44,.033,6,24),glass);
  ring.rotation.x=Math.PI/2;
  group.add(foot,shaft,light,ring);
  root.add(group);
  return (time:number,thermal:boolean,active=0,verified=0)=>{
    const done=district!==undefined && !!(verified & (1<<district));
    const target=district===active && !done;
    glass.color.setHex(district===undefined?thermal?0xff8024:0x53fff2:
      done?0x53fff2:target?0xffb534:0xc2d5ee);
    ring.scale.setScalar(target?1.32:1);
    ring.position.y=1+.38*Math.sin(time*2.7);
    light.rotation.y=time;
  };
}
