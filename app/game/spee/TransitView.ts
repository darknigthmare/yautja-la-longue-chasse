import * as T from 'three';
import {Turbine} from './Propulsion';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import { createShip, setShipFlying } from './models';
import { SolarMaterials } from './solarMaterials';
import { BODY, rotation } from './solar';
import { cruising, missionJD, type SpeeState } from './simulation';

// Chase camera. The target is magnified independently of the flight model
// so a moon remains visible millions of kilometres away. No J2000 position
// is stored in a GPU vertex.
export class TransitView {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(42,1,.1,600);
  private paints=new SolarMaterials(()=>{});
  private orb?:ReturnType<SolarMaterials['create']>;
  private focus='';
  private stars=new T.BufferGeometry();
  private ship:T.Group;
  private sun=new T.Vector3(-.84,.32,.49).normalize();
  private dims=new T.Vector2();
  private readonly rotor=new Turbine();
  private jets:T.Mesh[]=[];
  private streaks=new T.BufferGeometry();
  private readonly lines=new T.LineSegments(this.streaks,
    new T.LineBasicMaterial({color:0x9fe0fa,transparent:true,opacity:.25}));

  constructor(private renderer:T.WebGLRenderer,spec:FlagshipHullSpec) {
    this.ship=createShip(false,spec);
    this.scene.background=new T.Color(0x020712);
    const sunlight=new T.DirectionalLight(0xffefd7,4.7);
    sunlight.position.copy(this.sun);
    const rim=new T.DirectionalLight(0x63dcff,4);
    rim.position.set(1,1,-1);
    setShipFlying(this.ship,true);
    this.scene.add(this.ship,new T.HemisphereLight(0xc9e6ff,0x354570,1.7),sunlight,rim);
    for(const fan of this.ship.getObjectByName('in-flight')!.children) {
      const {radius,thruster,lift}=fan.userData;
      const nozzle=new T.Mesh(new T.ConeGeometry(radius*.63,1,18,1,true).rotateX(Math.PI/2).translate(0,0,.5),
        new T.MeshBasicMaterial({color:thruster,transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false}));
      nozzle.userData.lift=lift;
      nozzle.name='transit-plume';
      const light=new T.PointLight(thruster,3,4);
      // Repère de la lèvre, pas du centre de la boîte de la coque.
      fan.add(nozzle);nozzle.add(light);
      this.jets.push(nozzle);
    }
    const dots:number[]=[];
    for(let i=1;i<=9500;i++) {
      const r=245*Math.sqrt(i/9500),a=i*2.399963;
      dots.push(r*Math.sin(a),r*Math.cos(a),-210);
    }
    this.stars.setAttribute('position',new T.Float32BufferAttribute(dots,3));
    const sky=new T.Points(this.stars,new T.PointsMaterial({color:0x96aabb,size:1.1,sizeAttenuation:false}));
    this.streaks.setAttribute('position',new T.BufferAttribute(new Float32Array(400*6),3));
    this.lines.frustumCulled=false;
    this.scene.add(sky,this.lines);
  }

  render(s:SpeeState) {
    const {clientWidth:w,clientHeight:h}=this.renderer.domElement;
    if(!w||!h) return;
    this.renderer.getSize(this.dims);
    if(w!==this.dims.x||h!==this.dims.y) this.renderer.setSize(w,h,false);
    const path=cruising(s)!;
    const u=s.progress,aspect=w/h,k=Math.min(1,aspect);
    const power=Math.sin(u*Math.PI);
    this.camera.aspect=aspect;
    this.camera.updateProjectionMatrix();
    if(!this.orb||this.focus!==path.destination) {
      if(this.orb){this.scene.remove(this.orb.sphere);this.orb.dispose();}
      this.focus=path.destination;
      this.orb=this.paints.create(BODY[this.focus]);
      this.scene.add(this.orb.sphere);
    }
    const radius=(6+29*u**3)*Math.max(k,.67);
    this.orb.sphere.position.set(19*k,9,-91);
    this.orb.sphere.scale.setScalar(radius);
    this.orb.update(this.sun,rotation(this.focus,missionJD(s)),s.time,2*radius*h/69);
    this.orb.sphere.rotateOnWorldAxis(new T.Vector3(1,0,0),-Math.PI*.5);
    this.ship.scale.setScalar(.87*k);
    this.ship.position.set((-5.2+3.4*u)*k*k,-2.85,-27+2*power);
    this.ship.rotation.set(.25,-.42+.2*u,-.15*Math.sin(2*Math.PI*u));
    // The compressed transit uses the same -Z nose and +Z wake as the
    // metre-scale chase view. No forward burn before departure or at rest.
    this.lines.quaternion.copy(this.ship.quaternion);
    this.lines.visible=power>.001;
    this.lines.material.opacity=.25*power;
    setShipFlying(this.ship,true,false,true,undefined,this.rotor.sample(s.time,power));
    for(const nozzle of this.jets){
      nozzle.visible=!nozzle.userData.lift&&power>.001;
      (nozzle.children[0] as T.PointLight).intensity=3*power;
      nozzle.scale.z=power*(5.2+.22*Math.sin(s.time*35));
    }
    const stars=this.streaks.getAttribute('position');
    for(let i=0;i<stars.count/2;i++) {
      const d=9+(i*79.345%26),a=i*2.39996;
      const x=Math.sin(a)*d,y=Math.cos(a)*d,z=-123+(s.time*27+i*61.03)%122;
      stars.setXYZ(i*2,x,y,z);stars.setXYZ(i*2+1,x,y,z+1+power*7);
    }
    stars.needsUpdate=true;
    this.renderer.render(this.scene,this.camera);
    this.paints.finishFrame();
  }

  dispose() {
    if(this.orb) {this.scene.remove(this.orb.sphere);this.orb.dispose();}
    this.scene.traverse(obj=>{
      if(obj instanceof T.PointLight)obj.dispose();
      if(obj instanceof T.Mesh||obj instanceof T.Points||obj instanceof T.LineSegments) {
        obj.geometry.dispose();
        for(const m of [obj.material].flat()) m.dispose();
      }
    });
    this.paints.dispose();
  }
}
