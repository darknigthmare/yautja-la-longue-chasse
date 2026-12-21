import {SolarExcavationView} from './SolarExcavationView';
import * as T from "three";
import { WGS84, type Site } from "./geo";
import { hash, noise, type TerrainModel } from "./terrainModel";
import { cityBlocks, coastalDetails, focusStreets, rivieraBlocks, streetDetail, streetMap, surveyBeacon } from './osmView';
import { rivieraGround } from './rivieraGround';
import { bridgeView } from './bridgeView';
import { blind, forest, grazer } from './groundLife';
import { herdView } from './HerdView';
import { earthMaterials, localWeather } from './surfaceWeather';
import { weather } from './weather';
import type { SpeeState } from './simulation';
import type { Wildlife } from './wildlife';
import { TrailView } from './TrailView';
import { mineralScene, regolith, strata } from './geologicalView';

const palettes = {
  forest:   [0x2a4639, 0x909e46, 0x23604a, 0xa2c447, 0xbedbd0],
  wetland:  [0x42655b, 0xb1a570, 0x286050, 0x9dae5f, 0xc3e1d8],
  ice:      [0x7797af, 0xe7f5ff, 0x93aebf, 0xeefaff, 0xceeaf4],
  mountain: [0x49584b, 0x9b9478, 0x234d44, 0x50876b, 0xc8dbe0],
  grass:    [0x827042, 0xd7b76b, 0x4f6339, 0x9eac50, 0xe6dcc0],
  desert:   [0x955432, 0xf2bc73, 0xa07831, 0xdfb368, 0xf1d1af],
};

// WGS84 normal section about the local tangent origin. Retain the exact
// collision mesh inside the playable ring before blending into this surface.
function curvature(site: Site,tileRadius:number) {
  const {a, e2} = WGS84;
  const d = 1 - e2 * Math.sin(site.lat * Math.PI / 180) ** 2;
  const east = a / Math.sqrt(d);
  const north = east * (1 - e2) / d;
  return (x: number, z: number) => (x*x/east + z*z/north) * .5 *
    T.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), tileRadius, 2*tileRadius);
}

// Each ring doubles the grid spacing. Interpolate the fine perimeter onto
// its coarser neighbour, including the curvature term, to keep edges closed.
function groundGeometry(model: TerrainModel, site: Site, sag: ReturnType<typeof curvature>) {
  const pos: number[] = [], rgb: number[] = [], indices: number[] = [], uv: number[] = [], uv1: number[] = [];
  const fresh:number[]=[];
  const [a,b] = palettes[site.biome];
  const base = new T.Color(a), accent = new T.Color(b), snow = new T.Color(0xe4f0f3);
  const shore = new T.Color(0xc69b69), color = new T.Color();
  const deep = new T.Color(0x10385e), shallows = new T.Color(0x53c7b5);
  const rings: {radius:number; count:number}[] = [];
  const paint=model.offworld?strata(model.offworld,model.seed):null;
  const projection=model.offworld?.horizontalScale;
  let inside = 0;
  const sample = (x:number,z:number) => model.nativeHeight(x,z) - sag(x,z);
  const {tileRadius,tileStep}=model;
  for (let step=tileStep; step<=2048; step*=2) {
    const radius = step === tileStep ? tileRadius : step === tileStep*2 ? step*64 : 48*step;
    const n = radius * 2 / step + 1;
    const start = pos.length / 3;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = step*i-radius, z = step*j-radius;
      const distance = Math.max(Math.abs(x), Math.abs(z));
      let h = sample(x,z);
      const factor=projection?.(x,z)??1;
      let px=x*factor,pz=z*factor;
      if (distance === radius && step < 2048) {
        const spacing = step*2;
        const axis = Math.abs(x) === radius ? z : x;
        const lo = Math.floor(axis/spacing)*spacing;
        const edge = (p:number) => Math.abs(x) === radius ? sample(x,p) : sample(p,z);
        h = T.MathUtils.lerp(edge(lo), edge(lo+spacing), (axis-lo)/spacing);
        if (projection && lo!==axis) {
          // Project both ends of a coarse edge before interpolation so
          // small moons also have watertight horizontal coordinates.
          const a=projection(radius,lo), b=projection(radius,lo+spacing);
          const along=(lo*a+(lo+spacing)*b)*.5;
          px=Math.abs(x)===radius?x*(a+b)*.5:along;
          pz=Math.abs(x)===radius?along:z*(a+b)*.5;
        }
      }
      pos.push(px,h,pz);
      if (model.osm) uv.push(x,z);
      else uv.push(x/21,z/21);
      uv1.push(x/(2*tileRadius)+.5,z/(2*tileRadius)+.5);
      if (paint) paint(color,x,z,h);
      else {
        const tint = noise(x/17,z/17,model.seed) * .46 + noise(x/117,z/117,model.seed + 8) * .54;
        color.copy(base).lerp(accent,tint).multiplyScalar(.68 + .48*noise(x/5,z/5,model.seed+4));
        const elevation = h+sag(x,z);
        if (site.biome === "mountain") color.lerp(snow, T.MathUtils.smoothstep(elevation, 106, 175));
        const kind=model.kindAt(x,z);
        if (kind) {
          if (kind==="sand"||kind==="road"||kind==="mud"||kind==="ford") color.lerp(shore,.65);
          if (kind==="rock"||kind==="ruin") color.lerp(snow,.3);
        } else if (site.biome !== "ice") color.lerp(shore, 1-T.MathUtils.smoothstep(elevation, model.seaLevel, model.seaLevel+3));
        if (model.city) {
          if (model.city.covers(x,z)) color.setHex(0xffffff).multiplyScalar(.82+tint*.29);
          else if (elevation <= model.seaLevel+.25) color.setHex(0x399dbd);
          else color.setHex(0xb7bf83).multiplyScalar(.52+tint);
        } else if (elevation <= model.seaLevel+.05) {
          const shelf = 1 - T.MathUtils.smoothstep(Math.hypot(x,z),1500,6500);
          color.copy(deep).lerp(shallows,shelf*T.MathUtils.smoothstep(elevation,model.seaLevel-80,model.seaLevel)**2);
        } else if (site.biome !== "ice" && site.biome !== "desert" && z > 7 && z < 44) {
          color.lerp(shore,.65*(1-T.MathUtils.smoothstep(Math.abs(x),.5,4)));
        }
      }
      if(model.waterAt)fresh.push(model.waterAt(x,z)&&h+sag(x,z)>model.seaLevel+.05?1:0);
      rgb.push(color.r,color.g,color.b);
      if (i===n-1 || j===n-1 || Math.max(Math.abs(x+step/2),Math.abs(z+step/2)) < inside) continue;
      const k = start + j*n+i;
      indices.push(k,k+n,k+1, k+1,k+n,k+n+1);
    }
    inside = radius;
    rings.push({radius,count:indices.length});
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setAttribute("uv1",new T.Float32BufferAttribute(uv1,2));
  if(fresh.length)geo.setAttribute("inland",new T.Float32BufferAttribute(fresh,1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return {geo,rings};
}

// Static occlusion on a second UV channel. One byte per texel, no shadow pass.
function shadeMap(model: TerrainModel) {
  const size=2048, scale=size/(model.tileRadius*2);
  const data=new Uint8Array(size*size).fill(255);
  function shade(x:number,z:number,w:number,d:number,depth:number,box=false) {
    const u=(x+model.tileRadius)*scale, v=(z+model.tileRadius)*scale;
    const rx=w*scale, rz=d*scale;
    for (let i=Math.floor(u-rx); i<=u+rx; i++) for (let j=Math.floor(v-rz); j<=v+rz; j++) {
      const a=((i+.5-u)/rx)**2, b=((j+.5-v)/rz)**2;
      const q=box?Math.max(a,b):a+b;
      if (q<1) data[j*size+i]=Math.min(data[j*size+i],255-depth*Math.min(1,2*(1-q)));
    }
  }
  for (const {x,z,kind,height:h,radius:r} of model.features) {
    shade(x,z,r*1.9,r*1.9,220);
    if (kind==="tree") {
      shade(x+.56*h,z-.67*h,2.4+r*4,2.7+r*4,160);
    } else {
      shade(x+.37*h,z-.41*h,r*1.4,r*1.5,222);
    }
  }
  if (!model.osm && !model.offworld) {
    shade(9,29.9,5.3,5.7,245,true);
    shade(.27,20.7,3.8,1.3,228,true);
  }
  const map=new T.DataTexture(data,size,size,T.RedFormat);
  map.channel=1;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function grit(seed: number) {
  const size = 128;
  const bytes = new Uint8Array(size * size * 4);
  for (let i=0; i<size*size; i++) {
    const x=i%size,z=Math.floor(i/size);
    const v=132 + hash(x,z,seed)*62 + noise(x/5,z/5,seed)*61;
    bytes.set([v,v,v,255],4*i);
  }
  const texture=new T.DataTexture(bytes,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Concentrate sea samples near the playable coast. Use the same height
// function for shallow water, beach and tide line.
function seaGeometry(model:TerrainModel,sag:ReturnType<typeof curvature>) {
  const sea=new T.PlaneGeometry(2,2,192,192).rotateX(-Math.PI/2);
  const {position,uv}=sea.attributes;
  const rgb=new Float32Array(position.count*3);
  const deep=new T.Color(0x10385e), shallows=new T.Color(0x53c7b5), c=new T.Color();
  const stretch=(v:number)=>v*1300 + v**5*97004;
  for (let i=0; i<position.count; i++) {
    const x=stretch(position.getX(i)), z=stretch(position.getZ(i));
    position.setXYZ(i,x,model.seaLevel-sag(x,z),z);
    uv.setXY(i,x/2500,z/2500);
    const h=model.height(x,z);
    const shelf = 1 - T.MathUtils.smoothstep(Math.hypot(x,z),1500,6500);
    c.copy(deep).lerp(shallows, shelf*T.MathUtils.smoothstep(h,model.seaLevel-80,model.seaLevel)**2);
    c.multiplyScalar(.94+noise(x/1600,z/1600,model.seed)*.45).toArray(rgb,i*3);
  }
  sea.setAttribute("color",new T.BufferAttribute(rgb,3));
  return sea;
}

function cirrus(seed:number) {
  const bytes=new Uint8Array(256*256);
  for (let i=0; i<bytes.length; i++) bytes[i]=255*hash(i%256,i>>8,seed);
  const source=new T.DataTexture(bytes,256,256,T.RedFormat);
  source.wrapS=source.wrapT=T.RepeatWrapping;
  source.minFilter=source.magFilter=T.LinearFilter;
  source.needsUpdate=true;
  const layer=new T.Mesh(new T.PlaneGeometry(196608,196608),new T.ShaderMaterial({
    transparent:true, side:T.DoubleSide, depthWrite:false, forceSinglePass:true,
    uniforms:{source:{value:source},time:{value:0},opacity:{value:0}},
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      uniform float time,opacity;
      uniform sampler2D source;
      float n(vec2 p){return texture2D(source,p/256.).r;}
      void main(){
        vec2 p=(offset+vec2(time*14.,0.))/vec2(3200.,1900.);
        p.y+=.55*sin(p.x*1.6)+.28*n(3.*p);
        float density=n(p)*.41+n(p*2.7)*.24+n(p*5.2)*.16+n(p*11.)*.12+n(p*28.)*.07;
        float alpha=smoothstep(.48,.75,density)*opacity*(1.-smoothstep(50000.,90000.,length(offset)));
        gl_FragColor=vec4(vec3(.62,.77,.88)*(.53+.75*density),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  layer.rotation.x=-Math.PI/2;
  layer.position.y=3200;
  return layer;
}

function atmosphere() {
  const material = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{ horizon:{value:new T.Color()}, zenith:{value:new T.Color()}, solar:{value:new T.Vector3()},
      glow:{value:1}, apparent:{value:0}, skyNoise:{value:null},
      cover:{value:0},drift:{value:new T.Vector2()},day:{value:1},climate:{value:1} },
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon, zenith, solar;
      uniform float glow, apparent, cover, day, climate;
      uniform sampler2D skyNoise;
      uniform vec2 drift;
      float cloud(vec2 p){return texture2D(skyNoise,p/256.).r;}
      float bank(vec2 q){
        return .52*cloud(q)+.26*cloud(q*2.35)+.14*cloud(q*5.2)+.08*cloud(q*11.7);
      }
      void main(){
        vec3 n=normalize(ray);
        float sun=max(0.,dot(n,solar));
        vec3 sky=mix(horizon,zenith,pow(clamp(n.y*1.35,0.,1.),.55));
        if(apparent>0.) {
          float separation=length(n-solar);
          float blur=max(.0006,fwidth(separation));
          float disc=1.-smoothstep(apparent-blur,apparent+blur,separation);
          sky+=glow*vec3(1.,.9,.76)*(disc*6.+.38*pow(sun,760.)+.032*pow(sun,46.));
        } else {
          float halo=.37*pow(sun,8.)+.71*pow(sun,180.)+3.*smoothstep(.99975,.99993,sun);
          sky+=glow*vec3(1.,.72,.38)*halo;
          if(n.y>.012 && climate>.0){
            vec2 q=3.1*n.xz/(n.y+.065)-drift;
            q+=1.3*cloud(.34*q);
            float mass=bank(q);
            float edge=bank(q+.46*solar.xz);
            float opacity=smoothstep(.55-.48*cover,.82-.43*cover,mass);
            float haze=smoothstep(.015,.26,n.y);
            float detail=clamp(.65+.83*(mass-edge)+.38*solar.y-.46*cover,.12,1.12);
            vec3 cloudLight=vec3(.86,.95,1.)*detail*(.015+.98*day);
            cloudLight+=glow*vec3(1.,.7,.45)*pow(sun,8.)*(1.-opacity);
            sky=mix(sky,cloudLight,opacity*haze*climate);
            vec2 cell=n.xz*450./(n.y+.5);
            float star=step(.992,cloud(floor(cell)+.5))*(1.-smoothstep(.0,.32,length(fract(cell)-.5)));
            sky+=star*(1.-opacity)*(1.-day)*haze;
          }
        }
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky=new T.Mesh(new T.SphereGeometry(1,32,16),material);
  sky.frustumCulled=false;
  sky.renderOrder=-10;
  return sky;
}

export class Terrain {
  private root = new T.Group();
  private grove = new T.Group();
  private sky = atmosphere();
  private clouds?: ReturnType<typeof cirrus>;
  private cuts?:SolarExcavationView;
  private model:TerrainModel;
  private minerals?: ReturnType<typeof mineralScene>;
  private fill = new T.HemisphereLight(0xfff5e4,0x928571,1.6);
  private sun = new T.DirectionalLight(0xffe3ae,2);
  private fog = new T.FogExp2(0xbedbd0);
  private highSky = new T.Color(0x5fa6c3);
  private dusk = new T.Color(0xf49765);
  private night = new T.Color(0x152746);
  private moonlight = new T.Color(0xb2cfff);
  private horizon: T.Color;
  private updateAnimal?: (time:number,thermal:boolean,wildlife?:Wildlife|null)=>void;
  private site:Site;
  private updateWeather:ReturnType<typeof localWeather>;
  private vegetation?:ReturnType<typeof forest>;
  private tracking?:TrailView;
  private details?:ReturnType<typeof earthMaterials>;
  private terrain: ReturnType<typeof groundGeometry>|ReturnType<typeof rivieraGround>;
  private districts:ReturnType<typeof surveyBeacon>[]=[];
  private region?:ReturnType<typeof rivieraBlocks>;
  get buildingStats() {return this.region?.stats;}
  // The cloud deck belongs between the landscape and the chase camera's
  // foreground. Keep the vehicle lit by this same terrain on both passes.
  throughClouds(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,clouds:()=>void){
    const others=this.scene.children.filter(c=>c!==this.root&&c.visible);
    const background=this.scene.background,clear=renderer.autoClear;
    const visible=this.root.children.filter(c=>c!==this.fill&&c!==this.sun&&c.visible);
    try{
      for(const c of others)c.visible=false;
      renderer.render(this.scene,camera);
      clouds();
      for(const c of others)c.visible=true;
      for(const c of visible)c.visible=false;
      this.scene.background=null;renderer.autoClear=false;
      renderer.clearDepth();
      renderer.render(this.scene,camera);
    }finally{
      for(const c of visible)c.visible=true;
      for(const c of others)c.visible=true;
      this.scene.background=background;renderer.autoClear=clear;
    }
  }
  private crossing?:ReturnType<typeof bridgeView>;
  private localHeight?:TerrainModel['height'];
  private ground: T.MeshLambertMaterial;
  private sea: T.MeshBasicMaterial;
  private water?: T.Mesh;
  private blocks?: ReturnType<typeof cityBlocks>;
  private waveTime?: ReturnType<typeof streetDetail>;

  constructor(private scene:T.Scene, site:Site, model:TerrainModel) {
    this.site=site;
    this.model=model;
    this.updateWeather=localWeather(this.root,model);
    this.horizon = new T.Color(palettes[site.biome][4]);
    const sag=model.offworld?()=>0:curvature(site,model.tileRadius);
    const grain=grit(model.seed);
    const bridge=site.id==='viaduc'?model.bridge:null;
    this.ground = new T.MeshLambertMaterial({vertexColors:true,map:model.city?streetMap(model.city,bridge):grain,aoMap:shadeMap(model)});
    this.terrain=model.city?.id==='riviera'?rivieraGround(model,sag):groundGeometry(model,site,sag);
    this.root.add(new T.Mesh(this.terrain.geo,this.ground));
    this.sea = new T.MeshBasicMaterial({vertexColors:true,map:grain});
    // Inside a surveyed city the OSM fills resolve piers and harbour water.
    // A coplanar ocean on SRTM sea samples would obscure the actual shoreline.
    if (!model.city && !model.offworld) {
      this.water=new T.Mesh(seaGeometry(model,sag),this.sea);
      if (model.elevation) this.water.position.y=.12;
      this.root.add(this.water);
    } else if (model.city) this.waveTime=streetDetail(this.ground,grain,model.tileRadius*2);
    if (!model.offworld) {
      this.clouds=cirrus(model.seed);
      this.root.add(this.clouds);
      this.sky.material.uniforms.skyNoise.value=this.clouds.material.uniforms.source.value;
      this.vegetation=forest(this.grove,model,site,palettes[site.biome]);
      if(!model.city) this.details=earthMaterials(this.ground,this.sea,!!model.waterAt);
    }
    this.sun.position.set(-6,8,7);
    this.root.add(this.sky,this.sun,this.fill,this.grove);
    if (model.offworld) {
      regolith(this.ground,model.offworld);
      this.cuts=new SolarExcavationView(this.ground);
      this.cuts.update(model);
      this.grove.add(this.cuts.root);
      this.minerals=mineralScene(this.root,this.grove,site,model,model.offworld);
    } else if (model.city?.id==='riviera') {
      this.region=rivieraBlocks(model.city);
      this.localHeight=model.height;
      this.root.add(this.region.group);
      if(bridge) this.crossing=bridgeView(this.grove,bridge,grain,model.height);
      for (const [index,district] of model.districts.entries()) {
        coastalDetails(this.grove,model.city,model.height,index===0?undefined:district);
        if(!bridge && district.beacon) this.districts.push(surveyBeacon(this.grove,district.beacon,index));
      }
    } else if (model.city) {
      this.blocks=cityBlocks(model.city);
      this.root.add(this.blocks);
      if (!site.id.startsWith('map-') && ['monaco','cap-d-ail','roquebrune'].includes(model.city.id)) {
        coastalDetails(this.grove,model.city,model.height);
      }
      const beacon=surveyBeacon(this.grove,model.animal(0));
      this.updateAnimal=(time,thermal)=>beacon(time,thermal);
    } else {
      blind(this.grove);
      const first=grazer(this.grove,model);
      let second:ReturnType<typeof grazer>|undefined;
      let background:ReturnType<typeof herdView>|undefined;
      this.updateAnimal=(time,thermal,w)=>{
        first(time,thermal,w?.animals[0]);
        if(w&&!second) second=grazer(this.grove,model,true);
        second?.(time,thermal,w?.animals[1]);
        if(w&&!background) background=herdView(this.grove,model);
        background?.(w,thermal);
      };
      this.tracking=new TrailView(this.grove,model);
    }
    this.scene.fog = this.fog;
    this.scene.add(this.root);
  }

  update(time:number,camera:T.PerspectiveCamera,thermal:boolean,solar?:{x:number;y:number;z:number},sampleIndex=0,jd?:number,s?:SpeeState) {
    if (solar) this.sun.position.copy(solar);
    else this.sun.position.set(-6,8,7);
    this.sun.position.normalize();
    const sunY=this.sun.position.y;
    const day=T.MathUtils.smoothstep(sunY,-.15,.22);
    const twilight=1-T.MathUtils.smoothstep(Math.abs(sunY),.01,.17);
    const height=Math.max(0,camera.position.y);
    const space=T.MathUtils.smoothstep(height, 2000,20000);
    this.sky.position.copy(camera.position);
    this.sky.scale.setScalar(camera.far*.85);
    this.grove.visible=height<2600;
    // At altitude a 24-bit depth buffer can no longer resolve the 55 cm
    // between native Verdant ground and water. Keep the baked ocean colour
    // instead of alternating between both surfaces during descent.
    if (this.water) this.water.visible=(2*height)**2/(camera.near*2**24)<.45;
    // At pod release the outermost ring must already match the sky.
    const eye=camera.position;
    const above=this.localHeight?Math.max(0,eye.y-this.localHeight(eye.x,eye.z)):height;
    this.fog.density=1/Math.min(28000,(this.blocks||this.region?650:250)+above*4);
    this.fog.color.copy(this.horizon).lerp(this.highSky,space).lerp(this.night,1-day).lerp(this.dusk,.56*twilight);
    if(thermal) this.fog.color.setHex(0x172b56);
    const uniforms=this.sky.material.uniforms;
    uniforms.day.value=day*(1-space);
    uniforms.climate.value=thermal?0:1-space;
    uniforms.cover.value=0;
    uniforms.horizon.value.copy(this.fog.color);
    uniforms.zenith.value.setHex(thermal?0x040c26:0x387eb6).multiplyScalar((1-.97*space)*(thermal?1:.018+.982*day));
    uniforms.solar.value.copy(this.sun.position);
    uniforms.glow.value=thermal?0:T.MathUtils.smoothstep(sunY,-.09,.04);
    this.sun.color.setHex(thermal?0x257dce:0xffe3ae);
    if (!thermal) this.sun.color.lerp(this.dusk,twilight);
    this.sun.intensity=2*T.MathUtils.smoothstep(sunY,-.03,.22);
    this.fill.color.setHex(thermal?0x2072f6:0xfff5e4);
    if (!thermal) this.fill.color.lerp(this.moonlight,1-day);
    this.fill.intensity=thermal?1.8:.54+1.06*day;
    this.fill.groundColor.setHex(thermal?0x3c1bba:0x928571);
    this.sea.color.setHex(thermal?0x3046a3:0xffffff).multiplyScalar(thermal?1:.12+.88*day);
    if (this.clouds) {
      this.clouds.visible=!thermal && height>1900;
      this.clouds.material.uniforms.time.value=time;
      this.clouds.material.uniforms.opacity.value=(.05+.76*day)*T.MathUtils.smoothstep(height,1900,2800)*T.MathUtils.smoothstep(Math.abs(height-3200),0,1000);
    }
    if (this.blocks) this.blocks.material.emissiveIntensity=thermal?0:.88*(1-day);
    for (const beacon of this.districts) beacon(time,thermal,s?.waypoint,s?.verified);
    this.crossing?.(time,thermal,day,s?.verified);
    if (this.waveTime) this.waveTime.value=time;
    this.ground.emissive.setHex(thermal?0x06183b:0);
    this.updateAnimal?.(time,thermal,s?.wildlife);
    if(s) this.tracking?.update(s);
    this.cuts?.update(this.model,time);
    this.minerals?.update(time,camera,thermal,sampleIndex,this.sun,this.fill,this.fog,this.sky.material,jd);
    const conditions=weather(this.site,jd??2451545);
    this.vegetation?.(time,camera,conditions);
    this.details?.(time,this.sun.position,conditions,thermal);
    this.updateWeather(time,camera,conditions,thermal,day,this.fog,this.sun,this.fill,this.sky.material);
    if ('windowAt' in this.terrain) {
      const range=3.45/this.fog.density;
      this.region?.update(camera,range,above,thermal?0:.88*(1-day));
      if(above<340) focusStreets(this.ground.map,eye);
      this.terrain.geo.setDrawRange(0,this.terrain.windowAt(eye,range,above));
      return;
    }
    const farRing=Math.max(Math.abs(camera.position.x),Math.abs(camera.position.z))+3/this.fog.density;
    const last=this.terrain.rings.find(r=>r.radius>=farRing);
    this.terrain.geo.setDrawRange(0,last?.count??Infinity);
  }

  dispose() {
    this.root.removeFromParent();
    if (this.scene.fog===this.fog) this.scene.fog=null;
    this.ground.map?.dispose();
    if (this.sea.map!==this.ground.map) this.sea.map?.dispose();
    if (!this.water) this.sea.dispose();
    this.blocks?.material.map?.dispose();
    this.blocks?.material.emissiveMap?.dispose();
    this.region?.dispose();
    this.ground.aoMap?.dispose();
    this.clouds?.material.uniforms.source.value.dispose();
    this.cuts?.dispose();
    this.minerals?.dispose();
    this.tracking?.dispose();
    const geometries=new Set<T.BufferGeometry>(), materials=new Set<T.Material>();
    this.root.traverse(node=>{
      if(node instanceof T.InstancedMesh || node instanceof T.Light) node.dispose();
      if(node instanceof T.Mesh) {
        geometries.add(node.geometry);
        materials.add(node.material);
      }
    });
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
  }
}
