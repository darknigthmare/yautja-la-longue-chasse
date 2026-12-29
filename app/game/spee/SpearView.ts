/** Original mobility model 23. Chisel, bronze pressure collar, three
 * armoured vanes and hot longitudinal vents from the two catalogue views.
 * A vane is a rigid body rotating about its own tangential hinge. */
import * as T from 'three';
import {Panels} from './Panels';
import {spearAngles,spearSize as size} from './orbitalSpear';
import {geoToENU} from './geo';
import {surfaceHeight} from './planetSurface';
import {WELL_Z,type PlanetFrame} from './planetFrame';
import {tangent} from './planetGrid';

const {sin,cos,PI}=Math;
const {smoothstep,clamp}=T.MathUtils;
const ash=0x342f2c,iron=0x5b5751,brass=0xb0824f,stone=0x897761,black=0x141519;
const plasma=0xff4b0d,ember=0xffc460;
type Point=[number,number,number];
const at=(r:number,y:number,a:number):Point=>[r*sin(a),y,r*cos(a)];
function plate(b:Panels,colour:number,rows:[number,number][],arc=2*PI,axis=0,lit=false){
  const g=new T.LatheGeometry(rows.map(p=>new T.Vector2(...p)),Math.max(3,Math.ceil(arc*6)),axis-arc/2,arc);
  b.add(g,colour,0,0,0,lit);
}
function torus(b:Panels,colour:number,r:number,t:number,y:number,lit=false){
  b.add(new T.TorusGeometry(r,t,5,32).rotateX(PI/2),colour,0,y,0,lit);
}

function cradle(){
  const b=new Panels();
  plate(b,iron,[[0,0],[.045,.014],[.26,.24],[.341,.363],[.34,.46],[0,.46]]);
  for(let i=0;i<12;i++){
    const a=PI*i/6;
    plate(b,i%2?stone:ash,[[.045,.012],[.279,.246],[.352,.374]],.492,a);
    if(!(i%2)){
      b.beam(black,at(.116,.08,a),at(.268,.217,a),.031);
      b.beam(plasma,at(.129,.085,a),at(.247,.192,a),.009,true);
    }
  }
  plate(b,black,[[.33,.27],[.391,.303],[.412,.369],[.409,.424],[.366,.47],[0,.47]]);
  for(let i=0;i<32;i++){
    const a=i*PI/16;
    plate(b,i%4?brass:iron,[[.39,.292],[.433,.317],[.433,.406],[.412,.43]],.128,a);
  }
  torus(b,brass,.411,.014,.3);torus(b,brass,.424,.012,.42);
  torus(b,plasma,.421,.008,.286,true);
  for(const a of spearAngles){
    b.add(new T.CylinderGeometry(.065,.065,.37,10).rotateZ(PI/2).rotateY(a),ash,...at(size.base,size.hinge,a));
    b.add(new T.CylinderGeometry(.044,.088,.13,10),brass,...at(.336,.204,a));
    b.add(new T.CylinderGeometry(.06,.06,.008,10),plasma,...at(.336,.142,a),true);
    b.beam(iron,at(.4,.324,a+PI/3),at(.489,.046,a+PI/3),.079);
    b.add(new T.CylinderGeometry(.048,.061,.079,6),black,...at(.488,.04,a+PI/3));
    for(let i=-1;i<=1;i++){
      const p=a+i*.387;
      b.beam(ash,at(.115,.47,p),at(.291,.47,p),.026);
    }
  }
  return b.build('drop-spear');
}

function petal(){
  const b=new Panels();
  // A blackened inner shell, an air gap, and three split plates.
  plate(b,ash,[[.364,.468],[.488,.783],[.493,1.3],[.471,2.25],[.396,2.676],
    [.269,2.929],[.096,3.083],[.028,3.10],[.017,3.069],[.204,2.909],
    [.348,2.663],[.435,2.216],[.454,1.27],[.433,.783],[.329,.473],[.364,.468]],2.058);
  plate(b,black,[[.413,.519],[.534,.854],[.516,1.508],[.502,2.134],[.432,2.638],
    [.288,2.938],[.097,3.093]],1.78);
  plate(b,stone,[[.452,.57],[.545,.833],[.537,1.186],[.518,1.873],[.51,2.174]],.785);
  plate(b,iron,[[.511,2.203],[.475,2.519],[.435,2.67],[.278,2.94],[.057,3.097]],.781);
  plate(b,ash,[[.546,.878],[.541,1.087],[.526,1.717],[.511,2.088]],.337);
  plate(b,black,[[.549,.904],[.543,1.122],[.533,1.573]],.221);
  for(let j=0;j<7;j++){
    const y=.941+j*.079,r=.549-j*.0023;
    plate(b,j%3?plasma:ember,[[r,y],[r-.0004,y+.042]],.142,0,true);
  }
  for(const side of [-1,1]){
    const a=side*.75;
    plate(b,iron,[[.425,.518],[.526,.786],[.536,1.103],[.506,2.096]],.376,a);
    plate(b,stone,[[.505,2.139],[.446,2.604],[.299,2.922],[.166,3.032]],.379,a);
    b.beam(brass,at(.53181,.885,side*.37),at(.51,1.689,side*.37),.031);
    b.beam(iron,at(.516,1.67,side*.36),at(.52,1.913,side*.132),.037);
    b.beam(brass,at(.508,2.207,side*.37),at(.422,2.646,side*.34),.028);
    b.beam(brass,at(.422,2.646,side*.34),at(.227,2.963,side*.11),.027);
    for(let j=0;j<5;j++){
      const r=.508-j*.005,y=2.103+.074*j;
      plate(b,black,[[r,y],[r-.002,y+.055]],.239,a);
      plate(b,plasma,[[r+.002,y+.017],[r+.001,y+.039]],.153,a,true);
    }
    const pipe=side*.475;
    b.beam(black,at(.427,.561,pipe),at(.503,.81,pipe),.071);
    b.beam(black,at(.503,.81,pipe),at(.491,2.261,pipe),.069);
    b.beam(brass,at(.486,2.291,pipe),at(.424,2.6,pipe),.056);
    b.beam(ash,at(.416,2.64,pipe),at(.275,2.916,pipe),.059);
    for(const y of [.866,.921,1.18,1.86,2.05,2.123]){
      b.add(new T.CylinderGeometry(.044,.044,.036,10),y>2?brass:iron,...at(.513-.017*y,y,pipe));
    }
    // Inner face is visible when taking cover behind an open shell.
    b.beam(brass,at(.356,.578,side*.93),at(.424,1.415,side*.93),.042);
    b.beam(iron,at(.424,1.403,side*.93),at(.381,2.313,side*.93),.044);
    b.beam(brass,at(.381,2.313,side*.93),at(.276,2.78,side*.93),.04);
    b.beam(ember,at(.401,1.305,side*.91),at(.359,2.224,side*.91),.018,true);
  }
  for(let i=0;i<7;i++){
    const y=.863+i*.208;
    b.beam(black,at(.417,y,-.55),at(.417,y,.55),.107);
    b.beam(iron,at(.38,y-.047,-.56),at(.38,y-.047,.56),.021);
  }
  return b.build('spear-armour',{metalness:.51,roughness:.43});
}

/** Shock air is a short-lived ground-following ring. No terrain edit,
 * decal baked into the map or permanent particle allocation per landing. */
export class SpearView {
  readonly root=cradle();
  private readonly petals:T.Group[]=[];
  private readonly hot=new Set<T.MeshBasicMaterial>();
  private readonly armour=new Set<T.MeshStandardMaterial>();
  private readonly beacon=new T.Mesh(new T.CylinderGeometry(.098,.16,.054,12),
    new T.MeshBasicMaterial({color:0x9ffff6,toneMapped:false}));
  private readonly wave=new T.Mesh(new T.RingGeometry(.87,1,48,1).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xffc97a,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));
  private readonly unit=this.wave.geometry.attributes.position.clone();
  private readonly trail=new T.PointLight(0xff5d20,0,4);
  constructor(){
    const a=petal();
    for(const angle of spearAngles){
      const base=new T.Group(),hinge=new T.Group(),leaf=a.clone();
      leaf.position.set(0,-size.hinge,-size.base);
      hinge.position.set(0,size.hinge,size.base);
      base.rotation.y=angle;
      hinge.name='orbital-hinge-'+this.petals.length;
      hinge.add(leaf);base.add(hinge);this.root.add(base);
      this.petals.push(hinge);
    }
    this.root.traverse(m=>{
      if(m instanceof T.Mesh){
        if(m.material instanceof T.MeshBasicMaterial)this.hot.add(m.material);
        else if(m.material instanceof T.MeshStandardMaterial)this.armour.add(m.material);
      }
    });
    this.trail.position.y=.95;
    this.beacon.name='spear-homing';this.beacon.position.y=.514;
    this.wave.name='spear-shock';this.wave.frustumCulled=false;
    this.root.add(this.beacon,this.wave,this.trail);
  }
  update(f:PlanetFrame){
    const d=f.payload?.kind==='spear'&&f.payload.phase!=='field'?f.payload:undefined;
    const site=f.spear;
    this.root.visible=false;
    if(!d&&!site)return;
    const heading=d?.heading??site!.heading;
    if(d){
      const rail=WELL_Z*(1-smoothstep(d.gap,3.2,6.6));
      this.root.position.set(-sin(heading)*rail,f.altitude,cos(heading)*rail);
    }else if(site){
      if(Math.abs(site.lat-f.lat)>.008||f.agl>900)return;
      const p=geoToENU({lat:site.lat,lon:site.lon,altitude:surfaceHeight(site.lat,site.lon)},
        {lat:f.lat,lon:f.lon,altitude:0});
      if(Math.hypot(p.east,p.north)>750)return;
      this.root.position.set(p.east,p.up,-p.north);
    }
    this.root.visible=true;
    this.root.rotation.y=-heading;
    const age=site?Math.max(0,f.time-site.at):Infinity;
    const open=d?d.open:1;
    this.petals.forEach(hinge=>{hinge.rotation.x=open*size.angle;});
    const heat=Math.max(d?.heat??0,.49*(1-smoothstep(age,0,2.1))),glow=1+3*heat;
    for(const light of this.hot)light.color.setRGB(glow,glow*(1-heat*.31),glow*.83);
    for(const mat of this.armour)mat.emissive.setRGB(1.38*heat**1.8,.14*heat**2.5,.015*heat**3);
    this.trail.intensity=heat*7;
    this.beacon.visible=!!site&&open>.8;
    this.beacon.material.color.setHex(site?.used?0x37434b:0x83ffde).multiplyScalar(site?.used?.68:1+.45*Math.sin(f.time*8));
    this.wave.visible=age<.84;
    if(this.wave.visible){
      const t=clamp(age/.84,0,1),r=.61+7*(1-(1-t)**2);
      const positions=this.wave.geometry.attributes.position;
      const {x:ox,y:oy,z:oz}=this.root.position;
      const {project}=tangent(f.lat,f.lon);
      for(let i=0;i<positions.count;i++){
        const x=this.unit.getX(i)*r,z=this.unit.getZ(i)*r;
        const wx=ox+x*cos(heading)-z*sin(heading),wz=oz+x*sin(heading)+z*cos(heading);
        positions.setXYZ(i,x,project(wx,wz).y-oy+.077,z);
      }
      positions.needsUpdate=true;
      this.wave.material.opacity=.61*(1-t)**2;
    }
  }
}
