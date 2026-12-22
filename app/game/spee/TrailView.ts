import * as T from 'three';
import type { SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';
import { readableClue, trail, visibleClue } from './tracking';
import { MAX_TRACKS, wildMark, type Wildlife } from './wildlife';

// One opaque batch for the three physical traces. Their headings indicate
// the grazer's historical route, never its live position.
function impressions(model:TerrainModel) {
  const points=trail(model);
  const dry=model.site.biome==='desert'||model.site.biome==='ice';
  const dark=model.site.biome==='ice'?0x56748c:0x271916;
  const rim=model.site.biome==='ice'?0xd1e4ef:dry?0xcd9956:0x8a5836;
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial(),3*5+11*3+3*9);
  const pose=new T.Object3D(), tint=new T.Color();
  mesh.count=0;
  points.forEach((point,index)=>{
    const next=points[index+1]??model.animal(0);
    const yaw=Math.atan2(next.x-point.x,next.z-point.z);
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    function part(x:number,y:number,z:number,w:number,h:number,l:number,color:number,turn=0,tilt=0) {
      const px=point.x+x*cos+z*sin, pz=point.z+z*cos-x*sin;
      pose.position.set(px,model.height(px,pz)+y,pz);
      pose.rotation.set(tilt,yaw+turn,0,'YXZ');
      pose.scale.set(w,h,l);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count,pose.matrix);
      mesh.setColorAt(mesh.count++,tint.setHex(color));
    }
    if(index===1) {
      // Broken stems lead into flattened leaves. Dry stalks replace green
      // fronds at the cold and arid sites.
      for(let i=0;i<11;i++) {
        const x=(i-5)*.064, z=Math.sin(i*2.7)*.14;
        const bend=.26*Math.sin(i), top=.13+.08*Math.cos(i*3);
        part(x,top/2,z-.18,.011,top/2,.016,0xb49253,0,.32);
        part(x+bend*.23,top*.6,z+.04,.018,.015,.25,0xe6bf6e,bend,top*1.6);
        part(x+bend*.43,top*.41,z+.23,.045,.02,.14,dry?0xc99d55:i%2?0xa9be50:0x618b30,bend+.2,.08);
      }
      return;
    }
    for(let i=-1;i<=1;i++) {
      const x=i===0?-.18:.18, z=.44*i;
      part(x,.009,z,.155,.018,.173,rim);
      part(x,.021,z-.035,.115,.014,.1,dark);
      for(let toe=-1;toe<=1;toe++) {
        part(x+toe*.077,.026,z+.12-Math.abs(toe)*.04,.037,.014,.061,dark,toe*.36);
      }
      if(index===2) {
        for(let j=0;j<4;j++) part(x+.07*(j-1.5),.016,z-.21-.06*(j%2),.034,.037,.046,rim,j);
      }
    }
  });
  return mesh;
}

function marker() {
  const geometry=new T.BoxGeometry();
  const material=new T.MeshBasicMaterial({toneMapped:false,fog:false});
  const ring=new T.InstancedMesh(geometry,material,32), pin=new T.InstancedMesh(geometry,material,8);
  const pose=new T.Object3D();
  for(let i=0;i<32;i++) {
    const angle=Math.PI*i/16;
    pose.position.set(.82*Math.sin(angle),.045,.82*Math.cos(angle));
    pose.rotation.set(0,angle,0);
    pose.scale.set(i%4?.132:.043,.017,i%4?.032:.144);
    pose.updateMatrix();
    ring.setMatrixAt(i,pose.matrix);
  }
  function bar(i:number,x:number,y:number,w:number,h:number,angle=0) {
    pose.position.set(x,y,0);
    pose.rotation.set(0,0,angle);
    pose.scale.set(w,h,.024);
    pose.updateMatrix();
    pin.setMatrixAt(i,pose.matrix);
  }
  // Open diamond with a stem and a count of the current trace.
  for(let i=0;i<4;i++) {
    const angle=Math.PI*(.25+i/2);
    bar(i,.174*Math.cos(angle),.174*Math.sin(angle),.032,.267,angle);
  }
  bar(4,0,-.56,.017,.49);
  pin.count=5;
  function showCount(n:number) {
    if(pin.count===5+n) return;
    for(let i=0;i<n;i++) bar(5+i,(i-(n-1)/2)*.084,0,.046,.09);
    pin.count=5+n;
    pin.instanceMatrix.needsUpdate=true;
  }
  return {ring,pin,material,showCount};
}

// Physical evidence remains visible without the sensor. One batch contains
// all live impressions and receives updates only on contact or weathering.
function liveImpressions(model:TerrainModel) {
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),MAX_TRACKS*7);
  mesh.name='wildlife-prints';
  mesh.frustumCulled=false;
  const pose=new T.Object3D(),tint=new T.Color();
  let state:Wildlife|undefined, time=-1, newest=-1, live=0;
  function update(w:Wildlife) {
    const id=w.tracks[w.tracks.length-1]?.id;
    if(state===w&&newest===id&&live===w.tracks.length&&w.time-time<.35) return;
    state=w;
    time=w.time;
    newest=id;
    live=w.tracks.length;
    mesh.count=0;
    for(const t of w.tracks) {
      const sin=Math.sin(t.yaw),cos=Math.cos(t.yaw);
      const scale=(.3+.7*Math.sqrt(t.quality))*(t.animal===0?1:.86);
      function part(x:number,z:number,width:number,height:number,length:number,color:number,tilt=0) {
        const px=t.x+scale*(x*cos+z*sin),pz=t.z+scale*(x*sin-z*cos);
        pose.position.set(px,model.height(px,pz)+.015+height*.68,pz);
        pose.rotation.set(tilt,-t.yaw,0,'YXZ');
        pose.scale.set(width*scale,height,length*scale);
        pose.updateMatrix();
        mesh.setMatrixAt(mesh.count,pose.matrix);
        mesh.setColorAt(mesh.count++,tint.setHex(color));
      }
      if(t.soil==='stems') {
        for(let i=-3;i<=3;i++) {
          part(i*.063,.07*Math.cos(2*i),.027,.023,.24,i%2?0xa4a246:0xd9aa51,.25+i*.045);
        }
      } else {
        const gravel=t.soil==='stone';
        part(0,0,.199,.018,.235,gravel?0xaaa18e:0x8c5534);
        part(0,-.038,.133,.024,.122,0x331d17);
        for(let i=-1;i<=1;i++) part(i*.095,.14-.032*Math.abs(i),.047,.024,.085,0x271815);
        for(const i of [-1,1]) part(.108*i,-.202,.06,.044,.04,gravel?0x89887b:0x5d4029);
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
  }
  return {mesh,update};
}

export class TrailView {
  private readonly root=new T.Group();
  private readonly traces?:ReturnType<typeof impressions>;
  private readonly cue?:ReturnType<typeof marker>;
  private live?:ReturnType<typeof liveImpressions>;

  constructor(parent:T.Object3D,private readonly model:TerrainModel) {
    if (!trail(model).length) return;
    this.traces=impressions(model);
    this.cue=marker();
    this.root.add(this.traces,this.cue.ring,this.cue.pin);
    this.root.visible=false;
    parent.add(this.root);
  }

  update(s:SpeeState) {
    if(!this.cue||!this.traces) return;
    this.root.visible=s.phase==='foot';
    if(!this.root.visible) return;
    this.traces.visible=!s.wildlife;
    if(s.wildlife) {
      if(!this.live) {
        this.live=liveImpressions(this.model);
        this.root.add(this.live.mesh);
      }
      this.live.update(s.wildlife);
    }
    if(this.live) this.live.mesh.visible=!!s.wildlife;
    const mark=s.wildlife?wildMark(s,this.model):undefined;
    const clue=s.wildlife?mark?.track:visibleClue(s,this.model);
    const {ring,pin,material}=this.cue;
    ring.visible=pin.visible=!!clue;
    if(!clue) return;
    const ready=mark?mark.ready:readableClue(s,this.model);
    material.color.setHex(ready?0x88ffe0:0xffbf55);
    ring.position.copy(clue);
    ring.scale.setScalar(mark ? .72 : 1);
    ring.rotation.y=ready?0:s.time*.28;
    pin.position.set(clue.x,clue.y+1.3+(ready?0:.075*Math.sin(s.time*3)),clue.z);
    pin.rotation.y=Math.atan2(s.player.x-clue.x,s.player.z-clue.z);
    this.cue.showCount(mark?0:1+s.traces);
  }

  dispose() {
    if(!this.cue||!this.traces) return;
    this.root.removeFromParent();
    if(this.live) {
      const {mesh}=this.live;
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.traces.dispose();
    this.traces.geometry.dispose();
    this.traces.material.dispose();
    this.cue.ring.dispose();
    this.cue.pin.dispose();
    this.cue.ring.geometry.dispose();
    this.cue.material.dispose();
  }
}
