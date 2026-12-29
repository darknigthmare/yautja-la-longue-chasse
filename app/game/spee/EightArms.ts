import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Morph} from './exoMorph';
import {captiveBeast} from './captiveBodies';
import type {BannedFoe} from './exoBanned';

const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {sin,cos,PI}=Math;
const {clamp,damp,smoothstep}=T.MathUtils;
type Arm={root:T.Bone;knee:T.Bone;from:T.Vector3;through:T.Vector3;tip:T.Vector3;
  upper:T.Vector3;lower:T.Vector3;a:number;b:number;side:number;digit:number};
const axis=vec(),joint=vec(),swing=vec(),to=vec(),tip=vec();
const rotation=new T.Quaternion();

/** Two links with a preferred elbow direction. The claws stay planted
 * through half a stride and lift on the opposite diagonal. No stretching. */
function reach(arm:Arm,p:T.Vector3,low:boolean){
  const {root,knee,from,upper,lower,a,b,side:s}=arm;
  axis.subVectors(p,from);
  const c=clamp(axis.length(),Math.abs(a-b)+.02,a+b-.005);
  axis.normalize();
  const along=(a*a+c*c-b*b)/(2*c),across=Math.sqrt(Math.max(0,a*a-along*along));
  swing.set(s*.8,low?1.6:1,low?.24:-.5);
  swing.addScaledVector(axis,-swing.dot(axis)).normalize();
  joint.copy(axis).multiplyScalar(along).addScaledVector(swing,across);
  to.copy(axis).multiplyScalar(c).sub(joint);
  root.quaternion.setFromUnitVectors(upper,joint.normalize());
  knee.quaternion.copy(root.quaternion).invert().multiply(rotation.setFromUnitVectors(lower,to.normalize()));
}

type Skin={model:T.SkinnedMesh;arms:Arm[]};
function skin(detail:number,material:T.Material):Skin {
  const torso=new Morph(detail),bones=[new T.Bone()],arms:Arm[]=[],parts:Morph[]=[torso];
  captiveBeast(torso,[0,0,0],6.5,3.1,1941,(a,b,c,side,digit)=>{
    const from=vec(...a),through=vec(...b),tip=vec(...c),root=new T.Bone(),knee=new T.Bone();
    root.name='racine-'+side+'-'+digit;knee.name='coude-'+side+'-'+digit;
    root.position.copy(from);knee.position.copy(through).sub(from);
    bones[0].add(root);root.add(knee);bones.push(root,knee);
    arms.push({root,knee,from,through,tip,side,digit,
      upper:knee.position.clone().normalize(),lower:tip.clone().sub(through).normalize(),
      a:through.distanceTo(from),b:through.distanceTo(tip)});
    const m=new Morph(detail);parts.push(m);return m;
  });
  const pieces=parts.map((m,i)=>{
    const g=m.done(),p=g.getAttribute('position'),index=new Uint16Array(p.count*4),weight=new Float32Array(p.count*4);
    for(const k of ['live','rig','joint'])g.deleteAttribute(k);
    const arm=arms[i-1];
    for(let n=0;n<p.count;n++){
      const j=n*4;
      if(!arm){weight[j]=1;continue;}
      // Each piece owns its webbing, including the translucent-looking fork.
      // Weight by the measured knuckle, not a global split across all arms.
      const bend=Math.abs(arm.through.x),x=Math.abs(p.getX(n));
      const shoulder=smoothstep(x,.36,.78),elbow=smoothstep(x,bend-.22,bend+.22);
      index[j+1]=i*2-1;index[j+2]=i*2;
      weight[j]=1-shoulder;weight[j+1]=shoulder*(1-elbow);weight[j+2]=shoulder*elbow;
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
    return g;
  });
  const geometry=mergeGeometries(pieces);
  pieces.forEach(p=>p.dispose());
  const model=new T.SkinnedMesh(geometry,material);
  model.add(bones[0]);model.bind(new T.Skeleton(bones));
  model.boundingSphere=new T.Sphere(vec(),8.4);
  model.name='huit-bras';model.castShadow=true;model.receiveShadow=true;
  return {model,arms};
}

export class EightArms{
  readonly root=new T.Group();
  private readonly plate=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6,metalness:.08});
  private readonly skins:(Skin|undefined)[]=[];
  private wind=0;
  private swing=0;
  private stunned=0;
  private gait=0;
  private index=-1;
  update(time:number,dt:number,metres:number,awake:number,motion:number,foe?:BannedFoe){
    const lod=metres<(this.index===0?32:26)?0:metres<(this.index===1?73:64)?1:2;
    const s=this.skins[lod]??=skin([1,.57,.27][lod],this.plate);
    if(lod!==this.index){
      this.index=lod;this.root.clear();this.root.add(s.model);
    }
    const {model,arms}=s,mode=foe?.mode;
    this.wind=damp(this.wind,Number(mode==='tell'),8,dt);
    this.swing=damp(this.swing,Number(mode==='strike'),17,dt);
    this.stunned=damp(this.stunned,Number(mode==='down'||mode==='reel'),9,dt);
    this.gait+=motion*dt*PI/1.82;
    const walking=Math.min(1,motion/2),step=this.gait,fall=this.stunned;
    const h=2.83+awake*(.07*sin(2*time)-.3*fall+.1*walking*sin(step*2));
    model.position.y=h;
    model.rotation.y=PI;
    for(const a of arms){
      const {side,digit}=a;
      if(!awake){a.root.quaternion.identity();a.knee.quaternion.identity();continue;}
      const low=digit>=2,phase=step+((side>0?1:0)+digit)*PI;
      const back=digit===3?-1:1;
      if(low){
        const lift=Math.max(0,sin(phase));
        tip.set(side*(digit===2?3.09:2.08),
          -h+.24+.82*walking*lift,1.42*back+1.02*cos(phase)*walking);
      }else{
        const raised=(foe?.blow??0)%2===(side>0?1:0);
        const swing=raised?this.swing:this.swing*.26,pull=raised?this.wind:this.wind*.24;
        const breath=sin(time*2.7+side+digit*1.77);
        tip.set(side*(2.15+.28*breath+1.7*pull-1.42*swing),
          .85-digit*1.4+.22*breath+pull*1.4-1.7*swing-1.38*fall,
          2.67+.27*breath+.31*walking*cos(phase)-pull*2.5+swing*2.6);
      }
      tip.lerp(a.tip,1-awake);
      reach(a,tip,low);
      // A restrained limb lies on the glass. Blend the preferred elbow
      // direction in gradually, even while the effector is still close.
      if(awake<1){
        rotation.identity();a.root.quaternion.slerp(rotation,1-awake);
        a.knee.quaternion.slerp(rotation,1-awake);
      }
    }
  }
  dispose(){
    for(const s of this.skins)if(s){s.model.geometry.dispose();s.model.skeleton.dispose();}
    this.plate.dispose();this.root.removeFromParent();
  }
}
