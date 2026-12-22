import * as T from 'three';
import {PilotSeat} from './PilotSeat';
import {PlanetConsole} from './PlanetOptics';
import {Deployment} from './Deployment';
import {ExoGround,palette,type ExoChart} from './ExoGround';
import {galleryCamera,ExoGalleryView} from './ExoGalleryView';
import {ExoHabitat} from './ExoHabitat';
import {fieldScout} from './PlanetScout';
import {ExoCombatView} from './ExoCombatView';
import {ExoRuinView} from './ExoRuinView';
import {makeTerrain,rangeTo,travel,type ExoTerrain} from './exoTerrain';
import {drillSite,surfaceOrbit,type ExoSurface} from './exoSurface';
import {StarView} from './StarView';
import {starLanding,type StarNode} from './starflight';
import {createShip,landingConfiguration,setShipFlying} from './models';
import type {World} from './World';
import type {HuntScene} from './exoHuntSession';
import type {SpeeState} from './simulation';

function canopy(noise:T.Texture){
  const u={light:{value:new T.Vector3()},air:{value:new T.Color()},sunset:{value:new T.Color()},cold:{value:0},
    coverage:{value:0},mist:{value:noise},time:{value:0}};
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,transparent:true,
    vertexShader:`
      varying vec3 sky;
      void main(){
        sky=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 sky;
      uniform vec3 light,air,sunset;
      uniform float coverage,time,cold;
      uniform sampler2D mist;
      void main(){
        vec3 n=normalize(sky);
        float day=smoothstep(-.28,.32,light.y);
        float hz=exp(-max(0.,n.y)*3.2);
        vec3 color=mix(air*.21,sunset,hz);
        vec2 uv=n.xz/max(.08,n.y)*.035+time*.00024;
        float vapor=.58*texture2D(mist,uv).r+.29*texture2D(mist,uv*2.7).r+.13*texture2D(mist,uv*7.9).r;
        float cloud=smoothstep(.43,.7,vapor)*smoothstep(.0,.27,n.y);
        color=mix(color,vec3(.63,.78,.85)*(.02+day*.98),cloud*.68);
        float d=distance(n,light);
        color+=vec3(1.,.79,.49)*(1.2*exp(-d*11.)+.35*exp(-d*3.)+1.9*(1.-smoothstep(.023,.026,d)));
        float stars=pow(texture2D(mist,n.xy+n.z*.45).r,32.);
        color+=(1.-day)*(1.-hz)*(vec3(.01,.02,.065)+.47*stars);
        // Through the thermal mask the air is cold: clouds stay a faint veil.
        color=mix(color,mix(vec3(.004,.006,.045),vec3(.03,.035,.17),hz)+vec3(.018,.024,.08)*cloud,cold);
        gl_FragColor=vec4(color,coverage);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled=false;
  return {mesh,u};
}

function loop(count:number,color:number,opacity:number){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
  const line=new T.LineLoop(geo,new T.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
  line.frustumCulled=false;
  return line;
}

/** StarView owns the orbital pass. The local terrain, wildlife and ship use
 * metre-scale depth, with a floating chart origin and no cut to a loading UI. */
export class ExoView{
  private readonly scene=new T.Scene();
  private readonly atmosphere=new T.Scene();
  private readonly camera=new T.PerspectiveCamera(63,1,.08,48000);
  private readonly size=new T.Vector2();
  private readonly ground:ExoGround;
  private readonly galleries=new ExoGalleryView();
  private readonly life=new ExoHabitat();
  private readonly craft:T.Group;
  private readonly seat:PilotSeat;
  private readonly instruments:PlanetConsole;
  private readonly drive=new Deployment(this.scene);
  private warmed=false;
  private readonly hunter=fieldScout().scout;
  private readonly combat=new ExoCombatView();
  private readonly ruins:ExoRuinView;
  private readonly jolt=new T.Vector3();
  private readonly sun=new T.DirectionalLight(0xffecc9,2.4);
  private readonly ambient=new T.HemisphereLight(0xd8efff,0x948295,1.8);
  private readonly fog=new T.FogExp2(0x87ceeb,.001);
  private readonly aim=loop(48,0x72ffeb,.88);
  private readonly shadow=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x08121c,transparent:true,opacity:.48,depthWrite:false}));
  private readonly sky:StarView;
  private readonly haze:ReturnType<typeof canopy>;
  private terrain?:ExoTerrain;
  private revision='';
  private clearance=0;
  private touchdown=0;

  constructor(private readonly world:World){
    this.craft=createShip(false,world.hull);
    this.seat=new PilotSeat(this.craft,world.hull);
    this.instruments=new PlanetConsole(world.hull);
    this.craft.add(this.instruments.root);
    const noise=world.orbit.bayMaps.noise;
    this.ground=new ExoGround(noise);
    this.ruins=new ExoRuinView(noise);
    this.sky=new StarView(noise);
    this.haze=canopy(noise);
    this.atmosphere.add(this.haze.mesh);
    this.scene.fog=this.fog;
    this.combat.equip(this.hunter);
    this.scene.add(this.combat.root,this.combat.flash);
    this.scene.add(this.galleries.lamp,this.galleries.stones);
    this.scene.add(this.ground.mesh,this.ruins.root,this.life.root,this.hunter,this.craft,this.sun,this.ambient,this.shadow,this.aim);
  }

  private target(e:ExoSurface,b:StarNode,chart:ExoChart){
    const site=drillSite(e,b),line=this.aim.geometry.getAttribute('position');
    for(let i=0;i<line.count;i++){
      const p=chart.position(travel(site,2*Math.PI*i/line.count,.47,b.radius));
      line.setXYZ(i,p.x,p.y+.067,p.z);
    }
    line.needsUpdate=true;
    this.aim.material.color.setHex(e.alert>5?0xffae5f:0x72ffeb);
  }

  render(s:SpeeState,dt:number,hunt?:HuntScene){
    const log=s.space!,f=log.interstellar!,e=log.exo!,b=starLanding(f);
    if(!b||!this.world.fit(dt))return;
    const {renderer}=this.world,c=this.camera,size=renderer.getSize(this.size);
    this.world.firstPerson=!s.third;
    c.aspect=size.x/size.y;
    c.fov=s.third?64:72;
    c.updateProjectionMatrix();
    const foot=e.onFoot;
    if(e.phase==='landed'&&this.clearance>0&&this.clearance<=41){
      this.touchdown=Math.min(1,this.touchdown+dt/1.05);
    }else{
      this.touchdown=0;this.clearance=e.altitude;
    }
    const h=this.clearance*(1-T.MathUtils.smoothstep(this.touchdown,0,1));
    const flying=!foot&&h>.01;
    const terrainFade=1-T.MathUtils.smoothstep(h,5100,11700);
    const revision=(log.exoDigs?.reduce((n,d)=>n+d.depth,0)??0)+'|'+
      (log.exoGalleries?.map(g=>g.sections+(g.blocked?'x':'')).join(',')??'');
    if(!this.terrain||this.revision!==revision){
      this.terrain=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries);this.revision=revision;
    }
    const chart=terrainFade>0?this.ground.update(e,b,this.terrain,h):undefined;
    this.ground.mesh.visible=!!chart;
    const soil=this.ground.mesh.material;
    soil.opacity=terrainFade;
    if(soil.transparent!==(terrainFade<1)){soil.transparent=terrainFade<1;soil.needsUpdate=true;}
    const pos=chart?.position(e)??new T.Vector3();
    const at=foot&&this.terrain.passage(e,e.underground);
    if(at)pos.y+=at.floor;
    const yaw=chart?.yaw(e,e.heading)??e.heading;
    const cameraTarget=pos.clone().add(new T.Vector3(0,h,0));
    const downward=T.MathUtils.smoothstep(Math.log10(h+1),1.2,5);
    const tilt=at?(at.open?.38:.13):s.third?(foot?hunt?.2:.32:.27):foot?hunt?.06:.2:.12;
    const pitch=T.MathUtils.clamp(e.pitch-tilt-downward*1.04,-1.47,1.3);
    const arm=s.third?at?3.05:(foot?4.7:23)*Math.max(1,.95/c.aspect):0;
    const reach=arm*Math.cos(pitch);
    c.rotation.set(pitch,-yaw,0,'YXZ');
    if(!foot&&!s.third)c.position.copy(this.seat.eye).applyQuaternion(c.quaternion);
    else c.position.set(-Math.sin(yaw)*reach,(foot?(s.third?1.5:1.88):2)-arm*Math.sin(pitch),
      Math.cos(yaw)*reach);
    if(foot&&s.third){
      const shoulder=at?.64:hunt?1.55:1.13;
      c.position.x+=Math.cos(yaw)*shoulder;
      c.position.z+=Math.sin(yaw)*shoulder;
    }
    if(chart&&foot&&s.third&&this.terrain.passages.some(g=>g.distance(e)<reach+5)){
      this.world.firstPerson=!galleryCamera(c.position,e,this.terrain,yaw);
    }else if(chart&&s.third){
      const lookBehind=travel(e,e.heading+Math.PI,reach,b.radius);
      c.position.y=Math.max(c.position.y,chart.position(lookBehind).y-cameraTarget.y+.9);
    }
    const clear=renderer.autoClear,reset=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    try{
      this.sky.render(renderer,c,{...f,...surfaceOrbit(e,b,f.time)});
      const daylight=T.MathUtils.smoothstep(this.sky.sunlight.y,-.28,.32);
      const {u}=this.haze;
      u.light.value.copy(this.sky.sunlight);
      u.coverage.value=1-T.MathUtils.smoothstep(h,3700,18000);
      u.air.value.setHex(palette(b)[2]).multiplyScalar(.16+daylight*.84);
      u.sunset.value.copy(u.air.value).lerp(new T.Color(0xe4f6fd),.37*daylight);
      u.cold.value=foot&&hunt?.session.thermal?1:0;
      u.time.value=f.time%1e5;
      if(u.coverage.value>0)renderer.render(this.atmosphere,c);
      this.sun.position.copy(this.sky.sunlight);
      if(!daylight)this.sun.position.set(-.6,.57,-.8);
      this.sun.color.setHex(daylight?0xffecc9:0x9ac4ff);
      this.sun.intensity=daylight?2.7*daylight:.96;
      this.ambient.intensity=1.45+daylight*.66;
      this.fog.color.copy(u.sunset.value);
      this.fog.density=.91/(1150+h*4.8);
      const session=foot?hunt?.session:undefined,thermal=!!session?.thermal;
      if(thermal){
        // Cold ground and sky; only bodies, blood and the shuttle keep a heat trace.
        this.sun.color.setHex(0x4a62ff);this.sun.intensity=.5;
        this.ambient.color.setHex(0x3a49d8);this.ambient.groundColor.setHex(0x130a3c);this.ambient.intensity=1.25;
        this.fog.color.setHex(0x0b0f43);this.fog.density*=4;
      }else{this.ambient.color.setHex(0xd8efff);this.ambient.groundColor.setHex(0x948295);}

      c.position.add(cameraTarget);
      if(session)c.position.add(this.combat.shake(f.time,this.jolt));
      this.craft.visible=!e.ship||rangeTo(e,e.ship,b.radius).distance<1600;
      const seated=!foot&&!s.third;
      if(this.craft.visible){
        const vehicle=e.ship??e;
        this.craft.position.copy(e.ship&&chart?chart.position(e.ship):cameraTarget);
        if(seated)this.craft.quaternion.copy(c.quaternion);
        else this.craft.rotation.set(0,-(chart?.yaw(vehicle,vehicle.heading)??yaw),0);
        const config=landingConfiguration(h),power=flying?.56:0;
        setShipFlying(this.craft,flying,foot,true,config,f.time*5);
        this.seat.update(seated,seated,c.aspect,power,0,0);
        this.instruments.update({time:f.time,heading:e.heading,pitch,agl:h,altitude:h,third:s.third,onFoot:foot},
          c.aspect,power,config.gear,0);
      }
      if(flying&&s.third)this.drive.update({time:f.time,ship:{model:this.craft,thrust:.56},dust:pos});
      else this.drive.hide();
      this.galleries.update(e,chart,pos);
      this.hunter.visible=foot&&!this.world.firstPerson;
      if(this.hunter.visible){
        this.hunter.position.copy(pos);this.hunter.rotation.y=-yaw;
      }
      this.combat.veil(this.hunter,f.time,e.motion>.05,!!session?.hunt.cloaked);
      this.shadow.visible=h<48&&(!foot||!this.world.firstPerson);
      this.shadow.position.copy(pos);this.shadow.position.y+=.074;
      this.shadow.scale.set(foot?.57:5.7,1,foot?.43:7);
      this.shadow.rotation.y=-yaw;
      this.shadow.material.opacity=.38*(1-h/48);
      this.aim.visible=foot&&!at&&!session?.sight&&!(session&&Object.keys(session.hunt.actors).length);
      if(this.aim.visible&&chart)this.target(e,b,chart);
      this.ruins.root.visible=!!chart&&!e.underground;
      this.life.clearings=hunt?.ruins?.sites.map(r=>r.site)??[];
      if(chart)this.ruins.update(hunt?.ruins,chart,b,f.time,thermal,this.world.still.matches);
      if(chart)this.life.update(e,b,chart,c,this.craft.position,f.time,log.biosphere,session&&{session,world:{system:f.systemId,body:b.id},dt});
      else this.life.root.visible=false;
      if(session&&chart)this.combat.update(e,hunt!,c,{dt,time:f.time,first:this.world.firstPerson,yaw,feet:pos,
        hunter:this.hunter,places:this.life.places});
      else{this.combat.root.visible=false;this.combat.flash.intensity=0;}
      // Blades, bolt and blood are hidden on arrival. Build their shaders now, not at the first shot.
      if(!this.warmed){this.warmed=true;renderer.compile(this.scene,c);}
      renderer.clearDepth();
      renderer.render(this.scene,c);
    }finally{
      renderer.autoClear=clear;
      renderer.info.autoReset=reset;
    }
  }

  dispose(){
    this.ruins.dispose();this.combat.dispose();this.instruments.dispose();this.drive.dispose();this.life.dispose();this.sky.dispose();
    for(const root of [this.scene,this.atmosphere]){
      root.traverse(o=>{
        if(o instanceof T.Mesh||o instanceof T.Line){
          o.geometry.dispose();
          if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());
          else o.material.dispose();
          if(o instanceof T.InstancedMesh)o.dispose();
        }
      });
      root.clear();
    }
  }
}
