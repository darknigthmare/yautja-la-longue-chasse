import * as T from 'three';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {CLASSIC_HULL} from './hull';
import {spacePanel} from './SpacePanel';
import {roaming} from './remoteFlight';
import {PilotSeat,mounting} from './PilotSeat';
import { type FlightPose, landingConfiguration, Panels } from './models';
import { siteFor, wrap, type SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';
import { bodyId, worldAir } from './worlds';
import { drag, vehicle } from './physics';

const {PI}=Math;
const degree=180/PI;
const chalk='#f3fcff';
const bearing=(angle:number)=>String(Math.round((angle*degree+360)%360)%360).padStart(3,'0')+'°';

// The panel is a read-only projection of the current simulation tick. The
// aircraft datum is its landing pads, so clearance reads zero at touchdown.
export function readInstruments(s:SpeeState,m?:TerrainModel) {
  const site=siteFor(s), {x,y,z}=s.ship;
  const docked=s.phase==='cockpit'||s.phase==='hangar';
  const air=worldAir(bodyId(site),y+(m?.elevation?.originMSL??0));
  const district=s.siteId==='riviera'?m?.districts?.[s.waypoint]:undefined;
  const pad=s.space?.free?undefined:district?.pad??m?.pad;
  const dx=pad?pad.x-x:0,dz=pad?pad.z-z:0;
  const range=Math.hypot(dx,dz);
  const heading=s.phase==='flight'||s.phase==='landing'?s.yaw:0;
  const active=!docked&&s.phase!=='landed';
  const speed=active?Math.hypot(s.vx,s.vz):0;
  const power=active?Math.min(1,Math.abs(s.thrust)/(vehicle.ship.brake+(s.thrust<0?0:air.gravity))):0;
  const approach=s.phase==='flight'||s.phase==='landing';
  const warning=approach?m?.landing(x,z):null;
  const datum=m?Math.max(m.height(x,z),m.bridge?.top(x,z)??-Infinity):0;
  const altitude=docked?0:y-datum;
  // This is the admissible flight margin, distinct from terrain height.
  const margin=s.phase==='flight'&&m?.clearance?y-m.clearance(x,z):null;
  const resistance=s.phase==='flight'?-(.9+.42*Math.min(6,air.density))*s.vertical:
    drag(air.density,s.vertical,'ship')/vehicle.ship.mass;
  const braking=active&&Math.abs(s.vertical)>.25&&s.vertical*(s.thrust-air.gravity+resistance)<-.05;
  const gear=landingConfiguration(altitude).gear;
  return {docked, altitude, margin, braking, gear, speed, power, range,
    heading:bearing(heading), target:s.space?.free?'VOL LIBRE':(district?.name??site.name).toUpperCase(), vertical:active?s.vertical:0,
    relative:range>.1?wrap(Math.atan2(dx,-dz)-heading):0,
    drift:speed>.1?wrap(Math.atan2(s.vx,-s.vz)-heading):null,
    pressure:docked?'—':air.pascal>1000?(air.pascal/1000).toFixed(1)+' kPa':air.pascal.toFixed(1)+' Pa',
    mode:docked?'AMARRÉ':s.phase==='landed'?'POSÉ':s.phase==='landing'?'APPROCHE':s.auto?'GUIDAGE':'VOL',
    blocked:!!warning, status:warning?.toUpperCase()??(docked?'PRÊT AU DÉPART':
      s.phase==='landed'?'RAMPE OUVERTE':approach?'ZONE LIBRE':s.phase==='ascent'?'MONTÉE':'DESCENTE')};
}

export function bezel(spec:FlagshipHullSpec) {
  const {palette,cockpit}=spec;
  const steel=new T.Color(palette.plate).getHex(),brass=new T.Color(palette.trim).getHex();
  const iron=new T.Color(palette.hull).multiplyScalar(.46).getHex(),cyan=new T.Color(cockpit.displays[1]).getHex();
  const b=new Panels();
  b.box(iron,0,0,-.045,1.56,.422,.075);
  b.box(steel,0,0,-.079,1.61,.34,.079);
  for(const s of [-1,1]) {
    // Cockpit-specific fittings stay outside the active 1.46 m screen.
    if(cockpit.props.includes('wide-angular-viewport')){
      for(let j=0;j<3;j++){
        const x=s*(.76+j*.035);
        b.beam(steel,[x,.14,-.04],[x+s*.095,.235,-.09],.025);
        b.box(cyan,x,.12,-.008,.014,.025,.01,true);
      }
    }else if(cockpit.props.includes('rotor-levers')){
      b.add(new T.TorusGeometry(.056,.013,6,16),brass,s*.8,0,.004);
      b.add(new T.CylinderGeometry(.036,.038,.06,8).rotateX(PI/2),0xdec697,s*.8,0,.021);
      b.beam(brass,[s*.8,0,.047],[s*.86,.062,.1],.017);
    }else if(cockpit.props.includes('close-set-military-panels')){
      for(let j=0;j<6;j++){
        b.box(iron,s*.776,j*.037-.089,.006,.071,.032,.031);
        b.box(j===1?cyan:steel,s*.776,j*.037-.089,.023,.05,.009,.006,j===1);
      }
    }else{
      b.beam(brass,[s*.74,-.065,.001],[s*.78,.038,.001],.015);
      b.beam(brass,[s*.78,.038,.001],[s*.82,-.065,.001],.015);
      b.box(cyan,s*.78,-.063,.001,.079,.012,.014,true);
    }
    b.box(brass,0,.209*s,-.038,1.37,.017,.032);
    for(let i=0;i<5;i++) b.box(i===0?cyan:steel,s*(.684-i*.042),.201,-.009,.024,.009,.01,i===0);
    for(const t of [-1,1]) {
      b.beam(steel,[.796*s,.122*t,-.041],[.68*s,.214*t,-.041],.05);
      b.add(new T.CylinderGeometry(.012,.012,.01,8).rotateX(PI/2),brass,s*.755,t*.15,-.003);
    }
  }
  return b.build('flight-console');
}

export class Cockpit {
  private readonly plate:T.Group;
  private nav?:ReturnType<typeof spacePanel>;
  private readonly seat:PilotSeat;
  private readonly context:CanvasRenderingContext2D;
  private readonly texture:T.CanvasTexture;
  private readonly visor=document.createElement('canvas');
  private readonly readout:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  private last=-Infinity;
  private phase='';
  private site='';
  private waypoint=-1;
  private compact=false;

  constructor(ship:T.Group,private readonly spec:FlagshipHullSpec=CLASSIC_HULL) {
    this.seat=new PilotSeat(ship,spec);
    this.plate=bezel(spec);
    const canvas=document.createElement('canvas');
    canvas.width=1440;
    canvas.height=360;
    this.context=canvas.getContext('2d',{alpha:false})!;
    this.texture=new T.CanvasTexture(canvas);
    this.texture.colorSpace=T.SRGBColorSpace;
    this.texture.minFilter=T.LinearFilter;
    this.texture.generateMipmaps=false;
    const screen=new T.Mesh(new T.PlaneGeometry(1.46,.365),
      new T.MeshBasicMaterial({map:this.texture,toneMapped:false,fog:false}));
    screen.name='flight-display';
    this.plate.add(screen);
    this.plate.position.set(0,-.446,-1.23).add(this.seat.eye);
    this.plate.rotation.x=-.302;
    this.visor.width=768;this.visor.height=212;
    const glass=new T.CanvasTexture(this.visor);
    glass.colorSpace=T.SRGBColorSpace;
    glass.minFilter=T.LinearFilter;
    glass.generateMipmaps=false;
    this.readout=new T.Mesh(new T.PlaneGeometry(1.62,.447),new T.MeshBasicMaterial({
      map:glass,transparent:true,opacity:.94,depthWrite:false,toneMapped:false,fog:false,
    }));
    this.readout.name='radar-altimeter';
    this.readout.position.set(0,.265,-2.36).add(this.seat.eye);
    ship.add(this.plate,this.readout);
  }

  update(s:SpeeState,aspect:number,seated:boolean,m?:TerrainModel,pose?:FlightPose,camera?:T.PerspectiveCamera,engine?:{cruise:number;power:number}) {
    const entering=s.phase==='cockpit';
    const progress=entering?T.MathUtils.clamp(s.elapsed/1.55,0,1):1;
    const mount=mounting(progress,s.player.x,s.player.z,this.seat.eye);
    const aisle=s.phase==='hangar'&&s.player.z>=.64&&s.player.z<5&&Math.abs(s.player.x)<=.83;
    const rest=aisle?T.MathUtils.smoothstep(s.player.z,2,4):mount.rest;
    const remote=seated&&roaming(s);
    const power=entering?0:engine?.power??Math.abs(pose?.drive??0);
    this.seat.update(seated||aisle,seated,aspect,engine?.cruise??power,entering?0:pose?.roll??0,
      entering?0:pose?.brake??0,mount.grab,rest);
    if(this.nav)this.nav.root.visible=false;
    if(remote&&m&&camera){
      // Keep the orbital display attached to the seat all the way down.
      this.plate.visible=this.readout.visible=false;
      this.nav??=spacePanel(this.spec);
      const dial=this.nav.root;
      const altitude=Math.max(0,s.ship.y-m.height(s.ship.x,s.ship.z));
      this.nav.update(s,{...s.space!.skiff!,altitude,heading:s.yaw,east:s.vx,north:-s.vz,up:s.vertical},true,aspect,power);
      if(!dial.parent)this.plate.parent!.add(dial);
      dial.position.applyAxisAngle(new T.Vector3(1,0,0),-.075);
      dial.position.add(this.seat.eye);
      dial.rotation.x=-.315-.075;
      return;
    }
    if(entering&&camera){
      // Start at the player's actual position in the aisle. Turn toward
      // the controls before lowering the eye into the seat.
      const turn=1-T.MathUtils.smoothstep(progress,0,.51);
      camera.position.set(mount.x,mount.eye,mount.z+.145*mount.sit);
      camera.rotation.set(-.09+turn*(s.pitch+.09)-.203*Math.sin(progress*PI),-wrap(s.yaw)*turn,0,'YXZ');
    }
    this.plate.visible=seated||aisle;
    this.plate.scale.x=seated?Math.min(1,aspect*.935):1;
    this.readout.visible=seated&&s.phase!=='cockpit';
    this.readout.scale.x=Math.min(1,aspect*1.48);
    this.readout.rotation.z=-(pose?.roll??0);
    if(!this.plate.visible) return;
    const compact=seated&&aspect<.83;
    if(compact===this.compact&&s.phase===this.phase&&s.siteId===this.site&&
      s.waypoint===this.waypoint&&s.time>=this.last&&s.time-this.last<1/12) return;
    this.compact=compact;
    this.last=s.time;
    this.phase=s.phase;
    this.site=s.siteId;
    this.waypoint=s.waypoint;
    const d=readInstruments(s,m);
    this.paint(d);
    if(this.readout.visible) this.altimeter(d,s.phase,pose);
    this.texture.needsUpdate=true;
  }

  private altimeter(d:ReturnType<typeof readInstruments>,phase:string,pose?:FlightPose) {
    const c=this.visor.getContext('2d')!;
    const braking=d.braking||(pose?.brake??0)>.12;
    const near=d.margin!==null&&d.margin<2;
    const [amber,mint]=this.spec.cockpit.displays;
    const tint=near||braking?amber:mint;
    const number=(meters:number)=>meters.toFixed(Math.abs(meters)<100?1:0);
    const readout=d.margin!==null?'MARGE '+number(d.margin)+' M':
      phase==='landed'?'CONTACT':'SOL '+number(d.altitude)+' M';
    const state=braking?'FREINAGE':phase==='landing'||phase==='landed'?
      d.gear===1?'TRAIN SORTI':d.gear?'TRAIN EN COURS':'APPROCHE':
      near?'PLANCHER':d.vertical>1?'MONTÉE':d.vertical<-1?'DESCENTE':d.speed>.1?'TRANSIT':'STATION';
    c.clearRect(0,0,768,212);
    c.fillStyle='rgba(3,18,24,.81)';
    c.beginPath();c.roundRect(120,12,528,91,16);c.fill();
    c.fillStyle=tint;c.font='bold 43px monospace';c.textAlign='center';
    c.fillText(readout,384,53,495);
    c.fillStyle=chalk;c.font='bold 33px monospace';c.fillText(state,384,91);
    const fraction=1-T.MathUtils.clamp((d.margin??d.altitude)/(d.margin===null?42:16),0,1);
    c.shadowColor='#00222a';c.shadowBlur=6;
    for(const side of [-1,1]){
      for(let i=0;i<8;i++){
        c.fillStyle=i/8<fraction?tint:'rgba(210,247,252,.33)';
        c.fillRect(367+(side===1?34:0)+side*(255-i*28),111,18,6);
      }
      c.fillStyle=mint;c.fillRect(384+side*111-73,167,146,5);
      c.fillRect(384+side*40-2,168,4,19);
    }
    c.fillRect(378,163,12,12);
    c.shadowBlur=0;
    this.readout.material.map!.needsUpdate=true;
  }

  private paint(d:ReturnType<typeof readInstruments>) {
    const c=this.context;
    const slim=this.compact;
    const [accent,mint]=this.spec.cockpit.displays;
    // Les traits emploient le pigment franc ; éclaircir le petit texte
    // pour garder le cap et les graduations lisibles sur métal sombre.
    const amber='#'+new T.Color(accent).lerp(new T.Color(chalk),.22).getHexString();
    const dim='#'+new T.Color(mint).lerp(new T.Color(chalk),.44).getHexString();
    const box=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const label=(value:string,x:number,y:number,size:number,color=chalk,align:CanvasTextAlign='left',max=1440)=>{
      c.font='bold '+size+'px monospace';c.textAlign=align;c.fillStyle=color;
      const stretch=slim?1.66:1;
      c.save();c.scale(stretch,1);c.fillText(value,x/stretch,y,max/stretch);c.restore();
    };
    const stroke=(color:string,width:number,...points:number[])=>{
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    box(0,0,1440,360,'#041219');
    box(0,0,1440,61,this.spec.palette.hull);
    box(0,0,9,61,accent);
    label(d.mode,35,44,40,mint,'left',330);
    label(d.docked?this.spec.label.toUpperCase():d.target,720,44,40,chalk,'center',slim?596:700);
    label('CAP '+d.heading,1401,44,40,amber,'right');
    for(const x of [24,1004]){
      box(x,81,412,3,'#316170');box(x,237,412,3,'#316170');
    }
    label(slim?'ALT SOL  M':'ALT  ·  M / SOL',38,128,35,dim);
    label(d.altitude.toFixed(d.altitude<100?1:0),38,216,93,chalk,'left',390);
    label(slim?'V SOL  M/S':'VITESSE SOL  M/S',1402,128,35,dim,'right');
    label(d.speed.toFixed(1),1402,216,93,chalk,'right');
    label('VZ '+(d.vertical>0?'+':'')+d.vertical.toFixed(1)+' M/S',38,290,38,mint,'left',405);
    label('P EXT '+d.pressure,38,339,33,dim,'left',405);
    label((d.braking?'FREIN ':'POUSSÉE ')+Math.round(d.power*100)+' %',1402,290,38,d.braking?amber:mint,'right',405);
    for(let i=0;i<20;i++) box(1008+i*20,311,15,25,i<d.power*20?i>15?amber:mint:'#20434b');
    c.save();c.translate(720,169);
    for(let i=0;i<48;i++){
      const len=i%4?8:16;
      box(-1.5,-93,3,len,i%4?dim:mint);c.rotate(PI/24);
    }
    stroke(mint,5,-168,0,-82,0,-57,19,-32,0,-8,0);
    stroke(mint,5,168,0,82,0,57,19,32,0,8,0);
    if(d.drift!==null){
      c.save();c.rotate(d.drift);
      c.beginPath();c.arc(0,-95,11,0,PI*2);c.fillStyle=mint;c.fill();
      c.restore();
    }
    c.rotate(d.relative);
    stroke(amber,9,-14,-47,0,-68,14,-47);
    c.restore();
    box(641,142,158,51,'#041219');
    label(d.docked?'SPEE':(d.range>1000?(d.range/1000).toFixed(1)+' KM':Math.round(d.range)+' M'),720,181,35,amber,'center',144);
    label(d.status,720,329,40,d.blocked?'#ff785f':mint,'center',530);
  }

  dispose() {
    this.texture.dispose();
    this.readout.material.map!.dispose();
    this.nav?.map.dispose();
    for(const obj of [this.seat.root,this.plate,this.readout,...(this.nav?[this.nav.root]:[])]) {
      obj.removeFromParent();
      obj.traverse(child=>{
        if(child instanceof T.Mesh) {child.material.dispose();child.geometry.dispose();}
      });
    }
  }
}
