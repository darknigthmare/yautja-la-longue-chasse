import * as T from 'three';
import {BANK,channel,fieldDepth,fieldPoint,type Flood} from './earthFlood.ts';
import {planetDemRevision} from './planetDEM.ts';
import {cutRevision} from './earthCuts.ts';
import {surfaceHeight} from './planetSurface.ts';
import type {LatLon} from './planetGeodesy.ts';

const columns=BANK*2+1,rows=11;
const count=columns*rows;
const dark=new T.Color(0x136b79),light=new T.Color(0xd0f9f1);
/** A single ribbon follows the same geodesic course and depth function as
 * the crossing. Sample the ground on site / relief changes, never per frame. */
export class FloodView extends T.Group{
  private river=new T.Mesh(new T.PlaneGeometry(1,1,columns-1,rows-1),
    new T.MeshBasicMaterial({transparent:true,opacity:.78,side:T.DoubleSide,depthWrite:false,vertexColors:true}));
  private steam=new T.Points(new T.BufferGeometry(),
    new T.PointsMaterial({color:0xd9fbf4,transparent:true,opacity:.32,depthWrite:false,size:.4}));
  private refuge=new T.Group();
  private lamp=new T.MeshBasicMaterial({color:0x9be1d4,toneMapped:false});
  private bed=new Float32Array(count);
  private site=-1;
  private revision=-1;
  constructor(){
    super();
    const geometry=this.river.geometry;
    geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
    (geometry.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    this.steam.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(96*3),3).setUsage(T.DynamicDrawUsage));
    const roof=new T.Mesh(new T.ConeGeometry(3.2,.72,8,1,true),
      new T.MeshStandardMaterial({color:0x39464d,roughness:.72,side:T.DoubleSide}));
    roof.position.y=3;
    this.refuge.add(roof);
    // Perimeter illumination outlines the protected radius at ground level.
    const hoop=new T.Mesh(new T.TorusGeometry(3,.045,5,32),this.lamp);
    hoop.position.y=.12;hoop.rotation.x=Math.PI/2;
    this.refuge.add(hoop);
    const post=new T.CylinderGeometry(.065,.14,3.8,5);
    for(const side of [-1,1]){
      const pillar=new T.Mesh(post,this.lamp);
      pillar.position.set(2.94*side,1.1,0);this.refuge.add(pillar);
    }
    this.add(this.river,this.steam,this.refuge);
  }
  private sample(f:Flood){
    const p=this.river.geometry.getAttribute('position');
    const base=surfaceHeight(f.site.lat,f.site.lon);
    let extent=0;
    for(let i=0;i<count;i++){
      const x=i%columns-BANK,z=channel(f,x)+f.width*(2*Math.floor(i/columns)/(rows-1)-1);
      const at=fieldPoint(f.site,x,z);
      this.bed[i]=surfaceHeight(at.lat,at.lon)-base;
      extent=Math.max(extent,Math.abs(this.bed[i]));
      p.setXYZ(i,x,this.bed[i],z);
    }
    const bounds=new T.Sphere(new T.Vector3(0,0,22),22+extent);
    this.river.geometry.boundingSphere=bounds;
    this.steam.geometry.boundingSphere=bounds;
  }
  update(f:Flood|undefined,project:(at:LatLon)=>T.Vector3){
    this.visible=!!f;
    if(!f)return;
    this.refuge.position.copy(project(f.refuge));
    this.lamp.color.setHex(f.phase==='alert'||f.closed?0xffaf52:0x73f2d1);
    this.river.visible=f.crest>.01;
    this.steam.visible=this.river.visible&&f.steam;
    if(!this.river.visible)return;
    const revision=planetDemRevision()+cutRevision();
    if(this.site!==f.site.id||this.revision!==revision){
      this.site=f.site.id;this.revision=revision;this.sample(f);
    }
    this.river.position.copy(project(f.site));
    const geo=this.river.geometry,p=geo.getAttribute('position'),colors=geo.getAttribute('color');
    const tint=new T.Color();
    this.river.material.opacity=Math.min(.78,f.crest*3.2);
    for(let i=0;i<count;i++){
      const x=p.getX(i),z=p.getZ(i),depth=fieldDepth(f,x,z);
      const wave=Math.sin(x*1.6-f.clock*5+Math.cos(z*2+f.clock))*.5+.5;
      const foam=Math.max(.15,.83-depth*1.5);
      tint.copy(dark).lerp(light,Math.min(1,foam+.28*wave**5));
      colors.setXYZ(i,tint.r,tint.g,tint.b);
      p.setY(i,this.bed[i]+.024+depth+wave*Math.min(.05,depth*.11));
    }
    p.needsUpdate=colors.needsUpdate=true;
    if(this.steam.visible){
      this.steam.position.copy(this.river.position);
      const mist=this.steam.geometry.getAttribute('position');
      for(let i=0;i<mist.count;i++){
        const j=5*columns+2+(i*17%29),age=(i*.373+f.clock*.82)%1;
        mist.setXYZ(i,p.getX(j)+age*.6,p.getY(j)+age*f.crest*1.8,p.getZ(j)+Math.sin(i+age));
      }
      mist.needsUpdate=true;
    }
  }
}
