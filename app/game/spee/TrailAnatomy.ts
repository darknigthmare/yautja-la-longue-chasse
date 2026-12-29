import * as T from 'three';
import {FieldSculpt,type Hinge,type Point} from './FieldSculpt';
import type {HydraVitals} from '../systems/hydraHeads';

export type Skin={flesh:number;back:number;belly:number;plate:number;light:number;bone:number};
export type Act={
  clock:number;gait:number;stride:number;warn:number;strike:number;hurt:number;down:number;
  phase:number;heads?:HydraVitals;attack?:string|null;lift:number;breach?:{u:number;pitch:number};
};
export type Motion=(a:Act)=>void;
const {sin,cos,PI}=Math;
export const flanks=[-1,1] as const;
export type Build={name:string;h:number;w:number;detail:number;prepared?:T.BufferGeometry;outline?:boolean};
export class Anatomy extends FieldSculpt{
  readonly moves:Motion[]=[];
  readonly body=this.hinge([0,.5,0],this.root);
  constructor(readonly skin:Skin,readonly build:Build){
    super(build.detail,build.prepared,build.outline);
  }
  /** The protected width of the armoured biped runs across the
   * shoulders. On a tunneller it spans the armoured core. Trailing
   * feelers and flexible tails may extend behind it. */
  rig(metal=.16,axis:'length'|'front'|'tail'='length'){
    const mesh=this.finish(this.build.name,metal),{w,h}=this.build;
    const light=this.build.outline&&!this.build.prepared?mesh.geometry:undefined;
    let fine=light?undefined:mesh.geometry;
    function fit(g:T.BufferGeometry){
      mesh.geometry=g;
      if(!g.boundingBox)g.computeBoundingBox();
      if(!g.boundingSphere)g.computeBoundingSphere();
      mesh.boundingSphere=g.boundingSphere!.clone();
      mesh.boundingSphere.radius*=1.46;
      if(mesh.boundingBox)mesh.computeBoundingBox();
      const box=g.boundingBox!,span=box.getSize(new T.Vector3());
      const v=h/span.y;
      const u=axis==='front'?v:axis==='tail'?Math.min(v,w/(box.max.x+.491)):w/span.x;
      mesh.scale.set(u,v,axis==='front'?w/span.z:Math.min(v,u*1.41));
      mesh.position.x=axis==='front'?0:-u*(box.max.x+(axis==='tail'?-.491:box.min.x))*.5;
      mesh.position.z=-mesh.scale.z*(box.max.z+box.min.z)*.5;
      mesh.position.y=-v*box.min.y;
    }
    fit(mesh.geometry);
    const run=(a:Act)=>{for(const move of this.moves)move(a);};
    return {mesh,run,
      get waiting(){return !fine;},
      get detailed(){return mesh.geometry===fine;},
      // Both skins use the same skeleton. A change of viewing distance
      // must not interrupt a strike, a wound or a head turning to aim.
      dress(near:boolean,skin?:T.BufferGeometry){
        if(skin&&!fine)fine=skin;
        const chosen=near?fine:light;
        if(chosen&&chosen!==mesh.geometry)fit(chosen);
      },
      dispose:()=>{
        mesh.removeFromParent();light?.dispose();fine?.dispose();mesh.skeleton.dispose();mesh.material.dispose();
      }};
  }
  /** A muscular leg with an independently planted three-toed foot.
   * The forelimbs of the excavator carry hooked, reinforced digits. */
  leg(j:Hinge,at:Point,side:number,phase:number,thick:number,claw=false){
    const [x,,z]=at,c=this.skin;
    const front=x>0?1:-1;
    const elbow:Point=[x-front*.12,.31,z+side*.116];
    const wrist:Point=[x+front*.086,.092,z+side*.184];
    const hip=this.hinge(at,j),knee=this.hinge(elbow,hip),foot=this.hinge(wrist,knee);
    this.ball(hip,c.back,at,[.145*thick,.186*thick,.126*thick],-.31);
    this.rod(hip,c.flesh,at,elbow,.132*thick,.078*thick,10);
    this.ball(knee,c.belly,elbow,[.105,.106,.091]);
    this.rod(knee,c.flesh,elbow,wrist,.106*thick,.058,10);
    for(let i=0;i<3;i++){
      const v=.22+i*.262;
      const p:Point=[T.MathUtils.lerp(elbow[0],wrist[0],v),.326-.21*v,elbow[2]+side*(.053+.066*v)];
      this.scale(knee,i===0?c.plate:c.back,p,[.092*thick,.047,.049],.22*front,side*.73);
    }
    const [a,b,d]=wrist;
    this.ball(foot,c.belly,[a+.049,b-.022,d],[.133,.059,.095]);
    for(let i=-1;i<=1;i++){
      const l=(claw?.25:.198)-Math.abs(i)*.041;
      const base:Point=[a+.089,.083,d+.065*i];
      const tip:Point=[a+l,.041,d+i*.105];
      this.rod(foot,c.back,base,tip,.046,.039);
      this.rod(foot,c.bone,tip,[tip[0]+(claw?.092:.046),.004,tip[2]+i*.008],.038,.002);
    }
    this.moves.push(a=>{
      const q=phase+a.gait,weight=(1-a.down)*a.stride;
      const glide=a.breach?sin(a.breach.u*PI):0;
      const stroke=sin(q)*weight*(1-glide)+(.72-.15*front)*glide,step=Math.max(0,cos(q))*weight*(1-glide)+glide*.52;
      hip.bone.rotation.z=.51*stroke+.49*step+.47*a.down-.24*a.warn*front;
      knee.bone.rotation.z=-.89*step-.61*a.down+.35*a.strike*front;
      foot.bone.rotation.z=-.44*stroke+.36*step+.15*a.down;
    });
  }
  tail(j:Hinge,base:Point,length:number,wide:number,armour:boolean){
    const c=this.skin,[x,y,z]=base,count=this.build.detail>.65?13:7;
    const tip=(t:number):Point=>[x-length*t,y-.268*sin(t*2.7),z+.11*sin(t*3.86)];
    for(let n=0;n<count;n++){
      const v=n/count,a=tip(v),b=tip((n+1)/count),r=wide*(1-v*.93);
      j=this.hinge(a,j);
      this.rod(j,c.flesh,a,b,r,r-wide*.88/count,9);
      this.ball(j,c.back,b,[r*.9,r*.92,r*.92],0,8);
      if(armour)this.scale(j,c.plate,[a[0]-.018,a[1]+r*.71,a[2]],[r*1.18,.47*r,r*.69],-.31);
      const bone=j.bone;
      this.moves.push(({clock,gait,stride,down})=>{
        bone.rotation.y=.118*(1-down)*sin(clock*2.82-4.1*v+.72*stride*sin(gait));
        bone.rotation.z=.046*sin(clock*1.6-v*PI)*(1-down)+down*(v>.43?-.11:.071);
      });
    }
  }
  teeth(j:Hinge,at:Point,span:number,depth:number,n:number){
    const [x,y,z]=at;
    for(const side of flanks)for(let i=0;i<n;i++){
      const u=i/(n-1),k=depth*(.8+.41*sin(4*i)),a:Point=[x+span*u,y,z+side*depth*(2.3-.9*u*u)];
      this.rod(j,this.skin.bone,a,[a[0]+depth*.34,y-k,a[2]],.012,.001,5);
    }
  }
}
export type BeastRig=ReturnType<Anatomy['rig']>;
