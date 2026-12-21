import * as T from 'three';
import { HERD_SIZE, type Member } from './herd';
import type { TerrainModel } from './terrainModel';
import type { Wildlife } from './wildlife';

// Slightly smaller, long-legged grazers with upright ears and mottled
// coats. The two trackable individuals keep their own distinct markings.
const coats=[0xa77546,0x76513d,0xc0864e,0x644d42,0x9a6446,0xb38a5f];
const dark=0x34251f, pale=0xe6c698;

function batch(root:T.Group,near:boolean) {
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,near?1:0),
    new T.MeshLambertMaterial(),HERD_SIZE*(near?26:14));
  mesh.name=near?'verdant-herd-near':'verdant-herd-far';
  mesh.count=0;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(mesh);
  return mesh;
}

export function herdView(root:T.Group,m:TerrainModel) {
  const near=batch(root,true),far=batch(root,false);
  const pose=new T.Object3D(),color=new T.Color();
  let last:Wildlife|undefined, distant=-1, mask=0;

  function draw(a:Member,t:number) {
    const mesh=a.near?near:far;
    const scale=.8+.054*(a.id%4);
    const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw);
    const y=m.height(a.x,a.z);
    function part(x:number,h:number,z:number,w:number,r:number,d:number,tint:number,tilt=0) {
      pose.position.set(a.x+scale*(x*sin+z*cos),y+scale*h,a.z+scale*(-x*cos+z*sin));
      pose.scale.set(scale*w,scale*r,scale*d);
      pose.rotation.set(0,Math.PI/2-a.yaw,tilt,'YXZ');
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count,pose.matrix);
      mesh.setColorAt(mesh.count++,color.setHex(tint));
    }
    const coat=coats[a.id%coats.length];
    const pace=a.travel*4.4+a.id;
    const moving=Math.min(1,a.speed*2);
    const lift=.94+moving*.025*Math.cos(pace*2);
    const grazing=a.alarm?0:Math.max(0,Math.sin(.57*t+a.id))**3*(1-.48*moving);
    const head=lift+.43-1.08*grazing;
    const reach=1-.12*grazing;
    part(0,.014,0,.98,.014,.39,0x332c23);
    part(-.1,lift,0,.85,.39,.33,coat);
    part(.57,(lift+head)*.5,0,.48,.225,.21,coat,Math.atan2(head-lift,.68));
    part(reach,head,0,.32,.225,.20,coat,-.27);
    part(reach+.22,head-.11,0,.16,.122,.142,dark);
    if(a.near) {
      part(-.69,lift+.07,0,.24,.25,.32,pale);
      part(-.86,lift-.08,0,.066,.19,.076,dark,-.3+.16*Math.cos(t*3));
    }
    for(const side of [-1,1]) {
      part(reach-.09,head+.21,side*.12,.063,.17,.052,coat,.28+.13*Math.cos(t*1.7+a.id));
      if(a.near) {
        part(reach+.08,head+.038,side*.187,.04,.04,.03,0x15120c);
        for(let i=0;i<3;i++) part(-.37+.18*i,lift+.09+.045*(i%2),side*.303,.061,.041,.025,pale);
      }
      for(const front of [-1,1]) {
        const swing=side*front*Math.sin(pace)*moving;
        const up=.11*Math.max(0,side*front*Math.cos(pace))*moving;
        const x=front*.43-.1;
        part(x+swing*.121,.46+up,side*.177,.095,.47,.091,coat,swing*.31);
        if(a.near) part(x+swing*.238,.075+up,side*.177,.096,.083,.086,dark);
      }
    }
  }

  return (w:Wildlife|null|undefined,thermal:boolean)=>{
    if(!w) {near.visible=far.visible=false;last=undefined;return;}
    let active=0;
    for(const a of w.herd.members) if(a.near) active|=1<<a.id;
    // Both batches must refresh together on a transition. A single
    // individual must never be visible in both at once.
    const refresh=last!==w||active!==mask||w.time<distant||w.time-distant>=1/15-1e-8;
    last=w;
    mask=active;
    near.count=0;
    if(refresh) {far.count=0;distant=w.time;}
    for(const a of w.herd.members) if(a.near||refresh) draw(a,w.time);
    for(const mesh of [near,far]) {
      mesh.visible=mesh.count>0;
      mesh.material.emissive.setHex(thermal?0xe46723:0);
      if(mesh===far&&!refresh) continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    }
  };
}
