import * as T from 'three';
import type { Weather } from './weather';
import { hash, type TerrainModel } from './terrainModel';

// Near-eye precipitation wraps in world space. Only the observer moves the
// sampling volume. Wind and fall speed determine each streak's orientation.
function precipitation(seed:number,blind:boolean) {
  const capacity=2400;
  const geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,1,0,1,1,0,-1,-1,0,1,-1,0],3));
  geometry.setIndex([0,2,1,2,3,1]);
  const offsets=new Float32Array(capacity*3);
  for(let i=0;i<offsets.length;i++) offsets[i]=hash(i,6,seed)*24;
  geometry.setAttribute('offset',new T.InstancedBufferAttribute(offsets,3));
  const drops=new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    uniforms:{motion:{value:new T.Vector3()},velocity:{value:new T.Vector3()},
      tint:{value:new T.Color()},roundness:{value:0},shelter:{value:blind}},
    vertexShader:`
      attribute vec3 offset;
      uniform vec3 motion,velocity;
      uniform float roundness;
      uniform bool shelter;
      varying vec2 uvDrop;
      varying float strength;
      void main(){
        vec3 p=mod(offset+motion-cameraPosition+12.,24.)-12.;
        p.x+=.22*roundness*sin(p.y+offset.y);
        vec3 world=cameraPosition+p;
        vec3 viewVelocity=mat3(viewMatrix)*velocity;
        vec2 axis=normalize(viewVelocity.xy+vec2(.0001));
        vec2 side=vec2(-axis.y,axis.x);
        uvDrop=position.xy;
        float range=length(p);
        strength=(1.-smoothstep(8.,12.,range))*smoothstep(.7,3.,range);
        if(shelter && abs(world.x-8.)<3.41 && abs(world.z-31.)<3.41 && world.y<3.4) strength=0.;
        vec4 eye=viewMatrix*vec4(world,1.);
        float width=mix(.008,.028,roundness);
        float span=mix(.017*length(viewVelocity.xy),width,roundness);
        eye.xy+=axis*position.y*span+side*position.x*width;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying float strength;
      varying vec2 uvDrop;
      void main(){
        gl_FragColor=vec4(tint,.52*strength*(1.-smoothstep(.06,1.,dot(uvDrop,uvDrop))));
        #include <colorspace_fragment>
      }`,
  }));
  drops.name='precipitation';
  drops.frustumCulled=false;
  drops.visible=false;
  return drops;
}

export function localWeather(root:T.Group,model:TerrainModel) {
  const drops=precipitation(model.seed,!model.osm&&!model.offworld);
  root.add(drops);
  const u=drops.material.uniforms;
  const smoke=new T.Color(0x84949b), sand=new T.Color(0xc38352);
  let previous=0,flash=0;
  return (time:number,camera:T.PerspectiveCamera,w:Weather,thermal:boolean,day:number,
    fog:T.FogExp2,sun:T.DirectionalLight,fill:T.HemisphereLight,sky:T.ShaderMaterial)=>{
    const y=camera.position.y;
    const density=1-T.MathUtils.smoothstep(y,1200,4700);
    const dust=w.dust*density;
    const cover=w.cloud*density;
    const air=sky.uniforms;
    const dt=T.MathUtils.clamp(time-previous,0,.2);
    previous=time;
    // Smooth time-warped pulses so short flashes cannot alternate abruptly.
    flash+=(w.lightning*density-flash)*(1-Math.exp(-4*dt));
    const power=Math.max(.56*dust,w.precipitation);
    drops.visible=!thermal && power>.015 && y<2100;
    if(drops.visible) {
      const snow=w.kind==='snow', grit=.56*dust>w.precipitation;
      drops.geometry.instanceCount=Math.floor(2400*power);
      u.roundness.value=snow||grit?1:0;
      u.tint.value.setHex(grit?0xe8a669:snow?0xf9fcff:0xb8d8eb).multiplyScalar(.26+.7*day);
      u.velocity.value.set(w.windX,grit?-.18:snow?-1.5:-13,w.windZ);
      u.motion.value.addScaledVector(u.velocity.value,dt);
    }
    const haze=density*(w.fog+.28*w.precipitation);
    fog.density*=1+.76*haze+.88*dust;
    if(thermal||model.offworld?.material.vacuum) return;
    if(!model.offworld) {
      fog.color.lerp(smoke,.75*cover*day);
      air.zenith.value.lerp(fog.color,.79*cover);
      sky.uniforms.cover.value=cover;
      sky.uniforms.drift.value.x+=dt*w.windX*.001;
      sky.uniforms.drift.value.y+=dt*w.windZ*.001;
    }
    fog.color.lerp(sand,dust*day*.8).multiplyScalar(1+flash*.38);
    air.horizon.value.copy(fog.color);
    air.zenith.value.lerp(fog.color,.9*dust);
    air.glow.value*=(1-.84*cover)*(1-.9*dust);
    sun.intensity*=(1-.68*cover)*(1-.6*dust);
    fill.intensity*=1+.17*cover;
    fill.intensity+=flash*.64;
  };
}

export function earthMaterials(ground:T.MeshLambertMaterial,sea:T.MeshBasicMaterial,inland=false) {
  const wet={value:0},light={value:new T.Vector3()},clock={value:0};
  ground.customProgramCacheKey=()=>inland?'spee-freshwater':'spee-earth';
  ground.onBeforeCompile=shader=>{
    shader.uniforms.wet=wet;
    shader.fragmentShader='uniform float wet;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float fine=texture2D(map,vMapUv*17.).r;
        float medium=texture2D(map,vMapUv*4.).r;
        float substrate=texture2D(map,vMapUv*.33).r;
        float variation=clamp(.26+.59*fine+.42*medium,.62,1.3);
        float puddle=wet*smoothstep(.72,.91,substrate);
        diffuseColor.rgb*=variation*(1.-.19*wet-.23*puddle);
        diffuseColor.rgb*=mix(vec3(.83,.74,.56),vec3(1.09,1.13,1.04),smoothstep(.55,.9,medium));
      `).replace('#include <opaque_fragment>',`
        float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
        outgoingLight+=vec3(.11,.155,.19)*fresnel*puddle;
        outgoingLight*=.35+.65*texture2D(aoMap,vAoMapUv).r;
        #include <opaque_fragment>
      `);
    if(inland){
      shader.uniforms.streamTime=clock;
      shader.uniforms.solarRay=light;
      shader.vertexShader='attribute float inland; varying float waterMask; varying vec3 reach;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          waterMask=inland;reach=position;
        `);
      shader.fragmentShader='varying float waterMask; varying vec3 reach; uniform float streamTime; uniform vec3 solarRay;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          if(waterMask>.15){
            vec2 q=reach.xz*.042;
            float a=texture2D(map,q+streamTime*vec2(.003,.011)).r-.7;
            float b=texture2D(map,q.yx*.37-streamTime*vec2(.009,.002)).r-.7;
            vec3 eye=normalize(cameraPosition-reach);
            vec3 ripples=normalize(vec3(a*.27,1.,b*.32));
            float sheen=pow(max(dot(reflect(-eye,ripples),solarRay),0.),110.);
            float angle=pow(1.-clamp(dot(eye,ripples),0.,1.),4.);
            vec3 water=mix(vec3(.016,.14,.157),vec3(.17,.34,.44),angle);
            water+=vec3(.06,.099,.085)*(a+b)+sheen*vec3(.98,.91,.7);
            water*=.14+.86*smoothstep(-.1,.2,solarRay.y);
            outgoingLight=mix(outgoingLight,water,smoothstep(.15,.7,waterMask));
          }
          #include <opaque_fragment>
        `);
    }
  };
  sea.onBeforeCompile=shader=>{
    shader.uniforms.sunRay=light;
    shader.uniforms.clock=clock;
    shader.vertexShader='varying vec3 waterPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      waterPoint=position;
    `);
    shader.fragmentShader='varying vec3 waterPoint; uniform vec3 sunRay; uniform float clock;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 uv=waterPoint.xz*vec2(.029,.074);
        vec3 eye=normalize(cameraPosition-waterPoint);
        float grain=texture2D(map,uv+clock*vec2(.003,.012)).r;
        float wake=texture2D(map,.37*uv.yx-clock*vec2(.007,.009)).r;
        vec3 n=normalize(vec3(.35*(grain-.71),1.,.51*(wake-.71)));
        float glint=pow(max(0.,dot(reflect(-eye,n),sunRay)),128.);
        diffuseColor.rgb*=.49+.34*grain+.39*wake;
      `).replace('#include <opaque_fragment>',`
        outgoingLight+=glint*vec3(1.,.78,.44)*smoothstep(.01,.17,sunRay.y);
        #include <opaque_fragment>
      `);
  };
  return (time:number,sun:T.Vector3,w:Weather,thermal:boolean)=>{
    wet.value=thermal?0:w.precipitation;
    light.value.copy(sun);
    clock.value=time;
  };
}
