import * as T from 'three';
import {DEPTH,GALLERY_WIDTH,galleryFront,tunnelRoof} from './gallery';
import {travel,type ExoTerrain} from './exoTerrain';
import type {ExoSurface} from './exoSurface';
import type {ExoChart} from './ExoGround';

/** Sweep the chase boom from eye to camera against both rock surfaces.
 * Retract to the visor when the operator's back is against a wall. */
export function galleryCamera(offset:T.Vector3,e:ExoSurface,terrain:ExoTerrain,yaw:number){
  const reach=Math.hypot(offset.x,offset.z);
  const local=terrain.passages.find(g=>g.distance(e)<reach+GALLERY_WIDTH+1);
  if(!local)return true;
  const eye=1.77;
  const course=e.heading+Math.atan2(offset.x,-offset.z)-yaw;
  const count=Math.ceil(Math.max(reach,Math.abs(offset.y-eye))/.23);
  let p=e as {lat:number;lon:number},below=!!e.underground;
  for(let i=1;i<=count;i++){
    const q=travel(e,course,reach*i/count,terrain.radius);
    const step=terrain.step(p,q,below),at=terrain.passage(q,step.underground);
    const y=e.floor+eye+(offset.y-eye)*i/count;
    if(!step.allowed||y<step.height+.26||at?.underground&&y>step.height+at.ceiling-at.floor-.25){
      const free=(i-1)/count;
      if(reach*free<1.38){
        offset.set(0,eye,0);
        return false;
      }
      offset.set(offset.x*free,eye+(offset.y-eye)*free,offset.z*free);
      break;
    }
    below=step.underground;p=q;
  }
  return true;
}

/** One draw for dislodged fragments. Their height is constrained by the
 * arch and the floor at each point, independently of the observer. */
export class ExoGalleryView{
  readonly lamp=new T.PointLight(0xffe6bc,0,13,1.65);
  readonly stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshLambertMaterial({color:0xb36a43}),42);
  private readonly part=new T.Object3D();

  constructor(){
    this.stones.frustumCulled=false;
    this.stones.visible=false;
  }
  update(e:ExoSurface,chart:ExoChart|undefined,player:T.Vector3){
    const at=e.onFoot&&chart?.terrain.passage(e,e.underground);
    this.lamp.position.copy(player);this.lamp.position.y+=1.84;
    this.lamp.intensity=at?22:0;
    this.stones.visible=false;
    if(!chart||!at||!at.underground||!at.site.blocked||e.alert<=4.64)return;
    const obj=this.part,start=chart.position(at.site),yaw=chart.yaw(at.site,at.site.heading);
    const u=Math.sin(yaw),v=Math.cos(yaw);
    for(let i=0;i<this.stones.instanceMatrix.count;i++){
      const time=Math.max(0,6-e.alert-(i*7%11)*.047);
      const d=galleryFront(at.local)-.2-Math.min(.94,time)*(.8+(i*7%13)/9);
      const t=1.99*Math.sin(i*93.23);
      const x=start.x+u*d+v*t,z=start.z-v*d+u*t;
      const floor=chart.surface(x,z)-DEPTH;
      const fall=tunnelRoof(t)+DEPTH-.1-5*time*time;
      const size=(.046+.086*(i%7)/6)*Math.min(1,e.alert*4-18.56);
      obj.position.set(x,floor+Math.max(size,fall),z);
      obj.scale.set(size,size*.89,size*1.27);
      obj.rotation.set(i*1.7+time*5,time*2,i+time*3);
      obj.updateMatrix();
      this.stones.setMatrixAt(i,obj.matrix);
    }
    this.stones.visible=true;
    this.stones.instanceMatrix.needsUpdate=true;
  }
}
