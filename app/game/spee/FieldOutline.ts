import * as T from 'three';
import type {Hinge,Point} from './FieldSculpt';

const ring=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)]);
const up=new T.Vector3(0,1,0);

/** Low detail skin built straight into one set of arrays. Each section
 * uses the same local coordinates and hinge numbers as its fine skin.
 * A slow worker can postpone engraving, never the animal's silhouette. */
export class FieldOutline{
  private readonly positions:number[]=[];
  private readonly joints:number[]=[];
  private readonly colors:number[]=[];
  private readonly faces:number[]=[];
  private readonly tint=new T.Color();
  private readonly axis=new T.Vector3();
  private readonly pos=new T.Vector3();
  private readonly euler=new T.Euler();
  private readonly rotation=new T.Quaternion();
  private n=0;
  private vertex(x:number,y:number,z:number){
    this.positions.push(x,y,z);
    this.colors.push(this.tint.r,this.tint.g,this.tint.b);
    return this.n++;
  }
  private start(j:Hinge,c:number,n:number){
    this.tint.setHex(c);
    for(let i=0;i<n;i++)this.joints.push(j.index,0,0,0);
    return this.n;
  }
  private connect(root:number){
    for(let i=0;i<6;i++){
      const a=root+i,b=root+(i+1)%6;
      this.faces.push(a,a+6,b,b,a+6,b+6);
    }
  }
  oval(j:Hinge,c:number,at:Point,r:Point,tilt:number,bank=0,yaw=0,plate=false){
    const base=this.start(j,c,14);
    const q=this.rotation.setFromEuler(this.euler.set(bank,yaw,tilt,'YXZ'));
    const add=(x:number,y:number,z:number)=>{
      const p=this.pos.set(x*r[0],y*r[1],z*r[2]).applyQuaternion(q);
      this.vertex(p.x+at[0],p.y+at[1],p.z+at[2]);
    };
    for(const side of [-1,1])for(const [a,b] of ring){
      const x=a*.9;
      add(x,plate?side*.44-.43*x*x:side*.44,plate?b*(.76+.22*x):b);
    }
    add(0,-1,0);add(0,1,0);
    this.connect(base);
    this.cap(base);
  }
  private cap(base:number){
    for(let i=0;i<6;i++){
      const a=base+i,b=base+(i+1)%6;
      this.faces.push(base+12,a,b,base+13,b+6,a+6);
    }
  }
  rod(j:Hinge,c:number,a:Point,b:Point,r:number,w:number){
    const axis=this.axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    if(axis.lengthSq()<1e-12)return;
    const base=this.start(j,c,14),q=this.rotation.setFromUnitVectors(up,axis.normalize());
    for(const origin of [a,b])for(const [x,z] of ring){
      const s=origin===a?r:w,p=this.pos.set(s*x,0,s*z).applyQuaternion(q);
      this.vertex(origin[0]+p.x,origin[1]+p.y,origin[2]+p.z);
    }
    this.vertex(...a);this.vertex(...b);
    this.connect(base);this.cap(base);
  }
  /** A continuous tapered silhouette along the nape, without caps
   * inside the skull or at the bend. */
  lock(j:Hinge,c:number,a:Point,b:Point,tip:Point){
    const base=this.start(j,c,9),axis=this.axis.set(tip[0]-a[0],tip[1]-a[1],tip[2]-a[2]).normalize();
    const q=this.rotation.setFromUnitVectors(up,axis);
    for(const origin of [a,b])for(const i of [0,1,2,3]){
      const angle=Math.PI*i*.5,r=origin===a?.023:.026;
      const p=this.pos.set(r*Math.cos(angle),0,r*Math.sin(angle)).applyQuaternion(q);
      this.vertex(origin[0]+p.x,origin[1]+p.y,origin[2]+p.z);
    }
    this.vertex(...tip);
    for(let i=0;i<4;i++){
      const left=base+i,right=base+(i+1)%4;
      this.faces.push(left,left+4,right,right,left+4,right+4,left+4,base+8,right+4);
    }
  }
  web(j:Hinge,c:number,at:Point,ribs:Point[]){
    for(let d=0;d<2;d++){
      const base=this.start(j,c,ribs.length+1);
      this.vertex(...at);
      for(const p of ribs)this.vertex(...p);
      for(let i=1;i<ribs.length;i++)this.faces.push(base,base+i+d,base+i+1-d);
    }
  }
  band(j:Hinge,c:number,p:Point,r:number,w:number){
    for(let i=0;i<ring.length;i++){
      const tip=([y,z]:number[]):Point=>[p[0],p[1]+r*y,p[2]+r*z];
      this.rod(j,c,tip(ring[i]),tip(ring[(i+1)%ring.length]),w,w);
    }
  }
  finish(){
    const g=new T.BufferGeometry(),weights=new Float32Array(this.joints.length);
    for(let i=0;i<weights.length;i+=4)weights[i]=1;
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
    g.setIndex(this.faces);g.computeVertexNormals();
    return g;
  }
}
