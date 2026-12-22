import * as T from 'three';
import {geoToENU} from './geo.ts';
import {inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfaceHeight} from './planetSurface.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {activeSite,patrol,type Register} from './earthRegister.ts';
import {nextClue} from './earthOrders.ts';
import {floodFor} from './earthFlood.ts';
import {FloodView} from './FloodView.ts';

/** Survey highlights are projected by the mask. Only the marker itself and
 * the patrol are visible without it. Never place an old relic at a new site. */
export class EarthLandmarks{
  readonly root=new T.Group();
  private stone=new T.Group();
  private flood=new FloodView();
  private drone=new T.Group();
  private halo=new T.Group();
  private glow=new T.MeshBasicMaterial({color:0x91ffe6,toneMapped:false});
  private signal=new T.MeshBasicMaterial({color:0xffa45d,toneMapped:false});
  private sweep=new T.Mesh(new T.RingGeometry(.94,1,48),
    new T.MeshBasicMaterial({color:0xff914a,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));
  private disk=new T.Mesh(new T.CylinderGeometry(.56,.6,.18,12),
    new T.MeshStandardMaterial({color:0x705038,metalness:.6,roughness:.6}));
  constructor(){
    const dark=new T.MeshStandardMaterial({color:0x213341,metalness:.45,roughness:.58});
    const box=new T.BoxGeometry();
    this.root.add(this.stone,this.drone,this.sweep,this.flood);
    this.disk.position.y=.12;
    this.stone.add(this.disk,this.halo);
    for(let i=0;i<3;i++){
      const shard=new T.Mesh(box,this.glow);
      shard.rotation.y=.65;
      shard.position.set((i-1)*.19,.224,0);
      shard.scale.set(.046,.032,.24+.09*i);
      this.halo.add(shard);
    }
    const ring=new T.Mesh(new T.TorusGeometry(.8,.025,5,36),this.glow);
    ring.rotation.x=Math.PI/2;ring.position.y=.24;this.halo.add(ring);
    const beacon=new T.Mesh(new T.OctahedronGeometry(.15),this.glow);
    beacon.position.y=1.6;this.halo.add(beacon);
    const fuselage=new T.Mesh(box,dark);
    fuselage.scale.set(1.02,.37,.69);this.drone.add(fuselage);
    for(const side of [-1,1]){
      const arm=new T.Mesh(box,dark);
      arm.scale.set(1.2,.11,.14);arm.position.x=.63*side;this.drone.add(arm);
      const fan=new T.Mesh(new T.TorusGeometry(.39,.075,6,18),dark);
      fan.position.x=1.26*side;fan.rotation.x=Math.PI/2;this.drone.add(fan);
      const rotor=new T.Mesh(box,this.signal);
      rotor.position.x=1.26*side;rotor.scale.set(.72,.016,.045);rotor.name='rotor';this.drone.add(rotor);
    }
    const eye=new T.Mesh(new T.SphereGeometry(.11,10,8),this.signal);
    eye.position.y=-.2;this.drone.add(eye);
    this.sweep.rotation.x=-Math.PI/2;
    this.root.visible=false;
  }
  update(frame:PlanetFrame,r?:Register){
    const site=r&&activeSite(r);
    this.root.visible=false;
    if(!r||!site||!r.trip||frame.agl>500||inverseGeo(site,frame).metres>600)return;
    const project=(at:LatLon,offset=0)=>{
      const p=geoToENU({...at,altitude:surfaceHeight(at.lat,at.lon)+offset},{...frame,altitude:0});
      return new T.Vector3(p.east,p.up,-p.north);
    };
    this.root.visible=true;
    const powered=!!frame.mask&&!!frame.charge;
    this.flood.update(floodFor(r),project);
    this.stone.position.copy(project(nextClue(r)?.point??site.point));
    this.stone.visible=!r.trip.order||!r.trip.scanned;
    this.disk.visible=site.kind==='observe'||site.kind==='inscribe'&&r.trip.scanned;
    this.halo.visible=powered;
    this.glow.color.setHex(r.trip.scanned?0xe9b264:0x77ffe5);
    this.halo.rotation.y=site.id+.28*frame.time;
    const observer=patrol(r);
    this.drone.position.copy(project(observer,8+Math.sin(observer.phase)));
    this.drone.rotation.y=-observer.phase;
    for(const node of this.drone.children)if(node.name==='rotor')node.rotation.y=frame.time*27;
    this.sweep.visible=powered;
    this.sweep.position.copy(project(observer,.21));this.sweep.scale.setScalar(observer.radius);
    this.signal.color.setHex(r.argos?0xfa4422:0xffa45d);
  }
  dispose(){
    const resources=new Set<T.BufferGeometry|T.Material>();
    this.root.traverse(n=>{if(n instanceof T.Mesh||n instanceof T.Points){resources.add(n.geometry);resources.add(n.material);}});
    for(const item of resources)item.dispose();
    this.root.removeFromParent();this.root.clear();
  }
}
