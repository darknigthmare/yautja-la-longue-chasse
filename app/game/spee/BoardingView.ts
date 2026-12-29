import * as T from 'three';
import {courierDeck,iris,sentinel,accents} from './courierDeck';
import {animateHunter,createHunter} from './models';
import {become} from './yautjaHunter';
import {kindle} from './Finish';
import {consoles,dist,fits,visible,securityDoor,type ApplianceSite} from './boardingPlan';
import {nextDuty} from './boarding';
import type {World} from './World';
import type {Boarding,Courier} from './wreckOrbit';

const {mint,gold,hot,blue}=accents;
const {sin,cos,PI}=Math;
const both=[-1,1];
function shade(radius:number){
  return new T.Mesh(new T.PlaneGeometry(radius*2,radius*2).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.001,.003,.008,.78*pow(max(0.,1.-length(p)),1.37));}',
  }));
}
function beacon(site:ApplianceSite){
  const c=document.createElement('canvas');c.width=512;c.height=88;
  const p=c.getContext('2d')!;
  p.fillStyle='#06141bd9';p.fillRect(0,0,c.width,c.height);
  p.fillStyle='#fff';p.font='600 31px system-ui,sans-serif';p.textAlign='center';
  p.fillText(site.title,256,55,480);p.fillRect(160,84,192,4);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false,toneMapped:false}));
  tag.position.set(site.x,site.kind==='crew'?2.23:site.kind==='record'?2.76:site.kind==='airlock'?2.41:2.73,site.z);
  tag.renderOrder=10;
  return {site,tag};
}
function orb(){
  const shell=sentinel(),eye=new T.Mesh(new T.SphereGeometry(.094,14,9),new T.MeshBasicMaterial({color:hot}));
  const halo=new T.Mesh(new T.TorusGeometry(.36,.012,5,21),new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.8}));
  const wings=new T.Group();
  for(const s of both){
    const rotor=new T.Mesh(new T.BoxGeometry(.4,.016,.047),new T.MeshBasicMaterial({color:0x9ca7a9}));
    rotor.position.set(.46*s,.091,.022);wings.add(rotor);
  }
  eye.position.set(0,.01,-.399);halo.position.copy(eye.position);shell.add(eye,halo,wings);
  return {shell,eye,halo,wings,foot:shade(1.19)};
}
export class BoardingView{
  private readonly scene=new T.Scene();
  private readonly c=new T.PerspectiveCamera(73,1,.04,66);
  private readonly skin=courierDeck();
  private readonly lamps=[new T.PointLight(0xff9f58,25,11),new T.PointLight(blue,16,10),new T.PointLight(0xff9842,14,8)];
  private readonly ambient=new T.HemisphereLight(0xcfdff0,0x6a4846,1.25);
  private readonly fill=new T.DirectionalLight(0xc3e6ee,1.05);
  private readonly torch=new T.SpotLight(0xffefda,35,13,.63,.63,1.53);
  private readonly glow=new T.PointLight(0xff7752,0,4);
  private readonly shutters=both.map(iris);
  private readonly posts=consoles.map(beacon);
  private readonly drones=[orb(),orb(),orb()];
  private readonly evac=createHunter(true);
  private readonly feet=[shade(.72),shade(.74)];
  private readonly trace=new T.Mesh(new T.CylinderGeometry(.026,.013,1,6).rotateX(PI/2),
    new T.MeshBasicMaterial({color:mint,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  private readonly hand=new T.Group();
  private actor?:T.Group;
  private entry=-1;
  private readonly back=new T.Vector3();
  private readonly from=new T.Vector3();
  private readonly to=new T.Vector3();
  private readonly lastCrew=new T.Vector3();
  constructor(){
    const scene=this.scene;
    scene.background=new T.Color(0x02101a);scene.fog=new T.FogExp2(0x0d1d23,.027);
    scene.add(this.skin,this.c,...this.shutters,...this.lamps,this.fill,this.ambient,this.torch,this.torch.target,this.glow,
      ...this.feet,this.trace,this.evac,...this.posts.map(o=>o.tag));
    this.fill.position.set(2,7,-4);
    for(const d of this.drones)scene.add(d.shell,d.foot);
    // Keep the beam grazing the wall, above the silhouette of the leading shoulder.
    this.torch.shadow.mapSize.set(512,512);this.torch.shadow.camera.near=.23;
    this.torch.shadow.camera.far=14;this.torch.shadow.normalBias=.019;this.torch.shadow.bias=-.00043;
    for(const side of both){
      const blade=new T.Mesh(new T.ConeGeometry(.023,.53,5).scale(.48,1,1).rotateX(-PI/2),new T.MeshStandardMaterial({color:0xb1c3c0,roughness:.27,metalness:.61}));
      blade.position.x=side*.054;this.hand.add(blade);
    }
    this.c.add(this.hand);
    scene.traverse(n=>{
      if(n instanceof T.Mesh&&n.material instanceof T.MeshStandardMaterial){n.receiveShadow=n.castShadow=true;}
    });
    kindle(scene);
  }
  private camera(b:Boarding,hunter?:string){
    const c=this.c,bob=.026*sin(b.stride*2.87)*b.motion;
    c.rotation.set(b.pitch,-b.yaw,(b.pain>0?.021*sin(b.pain*18)*b.pain:0),'YXZ');
    c.position.set(b.x,1.86+bob,b.z);
    const back=this.back.set(0,0,1).applyQuaternion(c.quaternion);
    let boom=0;
    if(!b.first){
      for(let d=.12;d<3.51;d+=.12){
        const x=b.x+back.x*d,z=b.z+back.z*d,y=1.86+back.y*d+.45;
        if(!fits(this.open,x,z,.27)||y<.38||y>3.1)break;
        boom=d;
      }
    }
    const show=boom>1.15;
    if(show&&!this.actor){
      this.scene.add(this.actor=createHunter(false,hunter));
      this.actor.traverse(n=>{if(n instanceof T.Mesh){n.castShadow=n.receiveShadow=true;}});
      kindle(this.actor);
    }
    this.feet[0].visible=show;
    if(this.actor){
      this.actor.visible=show;
      if(show){
        c.position.addScaledVector(back,boom);c.position.y+=.45;
        c.rotateX(-Math.atan2(.45,boom+4));
        become(this.actor,hunter);
        this.actor.position.set(b.x,0,b.z);this.actor.rotation.y=-b.yaw;
        animateHunter(this.actor,b.time,b.motion>.12,b.cloak,3.64*b.motion);
        this.feet[0].position.set(b.x,.035,b.z);
      }
    }
    const blade=b.beam?.kind==='blade'?Math.max(0,b.beam.until-b.time):0;
    this.hand.visible=!show&&blade>0;
    if(this.hand.visible){
      this.hand.position.set(.24-1.6*blade,-.13-.19*cos(blade*18),-.486);
      this.hand.rotation.set(.16,-.18,.88-blade*7.7);
    }
    this.torch.position.set(b.x+.26*cos(b.yaw),show?2.36:1.75,b.z+.26*sin(b.yaw));
    this.torch.target.position.set(b.x,1.71,b.z).addScaledVector(back,-6);
  }
  private open={open:false};
  private light(b:Boarding,w:Courier){
    const power=w.on.includes('cell'),silent=w.on.includes('sentry');
    const near=Math.max(-11,Math.min(16,Math.round((b.z-.3)/4)*4+.3));
    const x=Math.abs(b.x)>2.38?Math.sign(b.x)*5:0;
    const [main,rim,bounce]=this.lamps;
    this.ambient.intensity=power?1.52:1.04;
    this.fill.intensity=power?1.34:.7;
    main.position.set(x,2.95,near);
    rim.position.set(0,2.76,near+(near>=0?-7:7));
    bounce.position.set(x===0?Math.sign(sin(near))*4.45:0,1.64,near-2.27);
    main.color.setHex(power?0xe6e5d8:0xff9c69);
    main.intensity=power?21:10+1.6*sin(b.time*6.8);
    rim.color.setHex(power?0x84ebde:blue);rim.intensity=power?16:9;
    bounce.color.setHex(silent?mint:hot);bounce.intensity=silent?7:9+5*sin(b.time*3.2);
    this.torch.intensity=b.cloak?8:power?20:35;
    this.torch.color.setHex(b.scan?0xff9652:0xffedda);
    const active=nextDuty(w),camera=this.c;
    camera.updateMatrixWorld();
    const occupied:{x:number; y:number}[]=[];
    const width=Math.min(.57,.48/camera.aspect);
    for(const {site,tag} of this.posts.slice().sort((a,h)=>Number(h.site.kind===active)-Number(a.site.kind===active)||
      dist(b,a.site)-dist(b,h.site))){
      const range=dist(b,site),focus=site.kind===active;
      const p=this.from.copy(tag.position).project(camera);
      // The use prompt already identifies a nearby console. Cap the
      // angular size from the actual camera, including the chase boom.
      tag.visible=range>2.65&&p.z>=-1&&p.z<1&&Math.abs(p.y)<.58&&Math.abs(p.x)<.64&&
        !w.on.includes(site.kind)&&(b.scan>0||range<(focus?11:5)&&visible(w,b,site,0,2.7))&&
        !occupied.some(o=>Math.abs(p.x-o.x)<width&&Math.abs(p.y-o.y)<.095);
      if(!tag.visible)continue;
      tag.material.color.setHex(focus?gold:mint);tag.material.depthTest=!b.scan;
      tag.material.opacity=focus?1:.86;
      occupied.push({x:p.x,y:p.y});
      const depth=-this.from.copy(tag.position).applyMatrix4(camera.matrixWorldInverse).z;
      const scale=width*depth*camera.aspect*Math.tan(camera.fov*PI/360);
      tag.scale.set(scale,scale*88/512,1);
    }
  }
  private characters(b:Boarding,w:Courier){
    const time=b.time,crew=w.crew;
    this.feet[1].visible=!!crew;
    if(crew){
      this.evac.position.set(crew.x,0,crew.z);this.evac.rotation.set(0,-crew.yaw,0);
      const moving=this.lastCrew.distanceTo(this.evac.position)>.001;
      this.lastCrew.copy(this.evac.position);
      animateHunter(this.evac,time,moving,false);
      this.feet[1].position.set(crew.x,.035,crew.z);
    }else{
      this.evac.position.set(6.85,1.437,-3.04);
      this.evac.rotation.set(-PI/2,0,0);animateHunter(this.evac,time,false,false);
    }
    this.drones.forEach(({shell,eye,halo,wings,foot},i)=>{
      const g=w.guards[i];
      shell.visible=foot.visible=!!g;
      if(!g)return;
      const alive=g.hp>0&&!w.on.includes('sentry');
      shell.position.set(g.x,alive?1.53+.089*sin(time*2.4+i):.41,g.z);
      shell.rotation.set(alive&&g.stun?.2:0,-g.yaw,alive?.068*sin(time*3+i):-.36,'YXZ');
      foot.position.set(g.x,.038,g.z);
      eye.material.color.setHex(alive?g.stun?blue:g.charge?hot:gold:0x253743);
      halo.visible=alive&&g.charge>0;
      halo.scale.setScalar(1-g.charge*.52);
      if(alive)wings.children.forEach((v,j)=>v.rotation.y=time*22*both[j]);
    });
    const trace=b.beam;
    this.trace.visible=!!trace&&trace.kind!=='blade';
    this.glow.intensity=0;
    if(this.trace.visible&&trace){
      const enemy=trace.kind==='defence',colour=enemy?hot:mint;
      const a=this.from.set(trace.x,enemy?1.53:1.43,trace.z),z=this.to.set(trace.toX,enemy?1.4:1.5,trace.toZ);
      if(!enemy){a.x+=cos(b.yaw)*.28;a.z+=sin(b.yaw)*.28;}
      this.trace.position.lerpVectors(a,z,.5);this.trace.lookAt(z);this.trace.scale.z=a.distanceTo(z);
      this.trace.material.opacity=Math.min(1,Math.max(0,(trace.until-time)*7));
      this.trace.material.color.setHex(colour);this.glow.position.copy(z);this.glow.color.setHex(colour);
      this.glow.intensity=this.trace.material.opacity*13;
    }
  }
  render(world:World,b:Boarding,w:Courier){
    const {renderer,tier,finish}=world,c=this.c;
    this.open.open=w.open;
    if(w.open&&this.entry===-1)this.entry=b.time<.25?-2:b.time;
    for(const [i,g] of this.shutters.entries()){
      const travel=w.open?T.MathUtils.smoothstep(b.time-this.entry,0,.54):0;
      g.position.set(both[i]*(.575+travel*1.25),0,securityDoor.z);
    }
    c.aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height);
    c.fov=73+Math.min(2,b.motion)*1.8;c.updateProjectionMatrix();
    this.camera(b,world.hunterId);
    this.characters(b,w);this.light(b,w);
    const before=renderer.autoClear,shadow=renderer.shadowMap.enabled;
    this.torch.castShadow=tier!=='eco';
    renderer.shadowMap.enabled=this.torch.castShadow;
    const framed=finish.begin(renderer,tier);
    try{
      renderer.autoClear=true;
      renderer.render(this.scene,c);
      if(framed)finish.end(renderer,{camera:c,tier,time:b.time,lens:false,dry:true});
    }finally{
      finish.drop(renderer);renderer.autoClear=before;renderer.shadowMap.enabled=shadow;
    }
  }
  dispose(){
    this.scene.traverse(n=>{
      if(n instanceof T.Mesh){n.geometry.dispose();for(const m of [n.material].flat())m.dispose();}
      if(n instanceof T.Sprite){n.material.map?.dispose();n.material.dispose();}
    });
    this.torch.shadow.dispose();this.scene.clear();
  }
}
