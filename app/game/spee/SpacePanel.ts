import * as T from 'three';
import type { SpeeState } from './simulation';
import { type Helm, speed } from './space';
import { Panels } from './models';


type FlightDial={speed:number;range:number;charge:number};
export function spacePanel(spec?:import('../systems/flagshipHulls').FlagshipHullSpec){
  const bronze=spec?new T.Color(spec.palette.trim).getHex():0xac7852;
  const iron=spec?new T.Color(spec.palette.hull).getHex():0x203546;
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=192;
  const g=canvas.getContext('2d',{alpha:false})!;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearFilter;
  map.generateMipmaps=false;
  const slab=new Panels();
  slab.box(iron,0,0,-.06,1.32,.293,.096);
  slab.box(bronze,0,.142,-.02,1.32,.012,.018);
  const root=slab.build('space-console');
  const display=new T.Mesh(new T.PlaneGeometry(1.25,.2344),new T.MeshBasicMaterial({map,toneMapped:false}));
  root.add(display);
  root.rotation.x=-.315;
  let previous=-Infinity;
  function update(s:Pick<SpeeState,'third'|'time'>,h:Helm,shuttle:boolean,aspect:number,power:number,flight?:FlightDial){
    root.visible=!s.third;
    if(!root.visible)return;
    const compact=Math.min(shuttle?.84:1,aspect*.92);
    root.scale.set(compact,.78+.22*compact,1);
    root.position.set(0,shuttle?-.493:-.652,shuttle?-1.17:-1.43);
    if(s.time>=previous&&s.time-previous<1/20)return;
    previous=s.time;
    g.fillStyle='#061219';g.fillRect(0,0,1024,192);
    g.strokeStyle='#2d6270';g.lineWidth=3;g.strokeRect(4,4,1016,184);
    const heading=(Math.round(h.heading*180/Math.PI)%360+360)%360;
    const group=(x:number,name:string,value:string)=>{
      g.fillStyle=shuttle&&spec?spec.cockpit.displays[1]:'#7ed6d0';g.font='600 25px sans-serif';g.fillText(name,x,45);
      g.fillStyle='#defff9';g.font='bold 54px monospace';g.fillText(value,x,110,296);
    };
    if(flight){
      const large=flight.range>=1e9;
      group(33,large?'DISTANCE · MKS':'DISTANCE · KS',(flight.range/(large?1e9:1000)).toFixed(large?1:0));
      group(394,'CHARGE',Math.round(flight.charge)+' %');
      const fast=flight.speed>=1e9,slow=flight.speed<9999.5;
      group(690,fast?'VITESSE · MKS/S':slow?'VITESSE · U/S':'VITESSE · KS/S',(flight.speed/(fast?1e9:slow?1:1000)).toFixed(fast?1:0));
    }else{
      group(33,'ALTITUDE · KS',(h.altitude/1000).toFixed(1));
      group(394,'CAP',String(heading).padStart(3,'0')+'°');
      group(690,'VITESSE · U/S',String(Math.round(speed(h))));
    }
    for(let i=0;i<48;i++){
      const tones=shuttle?spec?.cockpit.displays:undefined;
      g.fillStyle=i/48<power?i<37?tones?.[1]??'#7bfff1':tones?.[0]??'#ffc178':'#21404c';
      g.fillRect(33+20*i,140,15,20);
    }
    map.needsUpdate=true;
  }
  return {root,update,map};
}
