import * as T from 'three';

/** Local interior inside the envelope of either passenger car. The seat and
 * window layout are original; the body length comes from the exterior GLB. */
export class RailCabin {
  readonly root=new T.Group();
  private readonly shell=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.48,metalness:.18,emissive:0x151d21}),320);
  private readonly lights=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xfff0cc,toneMapped:false}),48);
  private readonly doors=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.37,metalness:.29}),24);
  private length=0;
  private gap=NaN;
  constructor(){
    this.root.name='Rame · intérieur';
    this.root.matrixAutoUpdate=false;
    this.root.add(this.shell,this.lights,this.doors);
    this.shell.count=this.lights.count=this.doors.count=0;
  }
  private fit(length:number){
    const body=this.shell,lights=this.lights;
    const steel=0x6a7d80,panel=0xafbdb7,rubber=0x142127,cloth=0x166578,safety=0xf9aa36;
    const half=length*.5-.17;
    body.count=lights.count=0;
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,colour?:number)=>{
      const mesh=colour===undefined?lights:body;
      mesh.setMatrixAt(mesh.count,new T.Matrix4().makeScale(w,h,d).setPosition(x,y+.95,z));
      if(colour!==undefined)mesh.setColorAt(mesh.count,new T.Color(colour));
      mesh.count++;
    };
    box(0,-.07,0,2.96,.14,half*2,rubber);
    box(0,2.55,0,2.96,.14,half*2,panel);
    const bays=Math.floor((half-1.1)/1.58),step=(half-1.1)/bays;
    for(const side of [-1,1]){
      const x=side*1.41;
      box(0,.61,side*half,2.9,1.22,.13,steel);
      box(0,2.35,side*half,2.9,.34,.13,steel);
      for(const end of [-1,1]){
        const mid=end*(half+1.02)/2;
        box(side*1.29,1.7,end*half,.27,1.05,.14,rubber);
        box(x,.42,mid,.13,.84,half-1.02,panel);
        box(x,2.36,mid,.16,.28,half-1.02,steel);
        box(side*1.31,.86,mid,.18,.07,half-1.02,rubber);
        box(side*1.16,2.33,mid,.41,.09,half-1.02,panel);
        box(side*.95,1.15,end*1.06,.044,2.35,.044,safety);
        box(x,1.24,end*1.04,.16,2.48,.14,steel);
        box(side*.6,2.45,mid,.15,.035,half-1.13);
        box(side*.98,2.08,mid,.038,.038,half-1.05,safety);
        for(let i=0;i<bays;i++){
          const z=end*(1.1+(i+.5)*step);
          box(x,1.53,end*(1.1+(i+1)*step),.13,1.42,.09,rubber);
          box(side*1.04,.26,z,.24,.46,.96,steel);
          box(side*1.05,.5,z,.56,.14,step-.12,cloth);
          box(side*1.28,.77,z,.105,.55,step-.12,cloth);
          box(side*.89,.64,z+end*(step*.5-.04),.27,.052,.054,steel);
          if(!(i%2)){
            box(side*.98,1.94,z,.035,.28,.036,rubber);
            box(side*.98,1.8,z,.04,.034,.22,safety);
          }
        }
      }
      box(side*1.26,.012,0,.25,.024,2.06,safety);
    }
    body.instanceMatrix.needsUpdate=lights.instanceMatrix.needsUpdate=body.instanceColor!.needsUpdate=true;
    body.computeBoundingSphere();lights.computeBoundingSphere();
    this.length=length;
  }
  show(parent:T.Group,pose:T.Matrix4,length:number,open:number){
    if(length!==this.length)this.fit(length);
    if(this.root.parent!==parent)parent.add(this.root);
    this.root.visible=true;this.root.matrix.copy(pose);this.root.matrixWorldNeedsUpdate=true;
    if(open===this.gap)return;
    this.gap=open;
    const doors=this.doors;doors.count=0;
    for(const side of [-1,1])for(const end of [-1,1]){
      const z=end*(.5+Math.max(0,side*open)*.98);
      for(const [h,y,w,d] of [[.85,.425,1,0],[.32,2.32,1,0],[1.31,1.505,.06,-.47],[1.31,1.505,.06,.47]]){
        doors.setMatrixAt(doors.count,new T.Matrix4().makeScale(.08,h,w).setPosition(side*1.45,y+.95,z+d));
        doors.setColorAt(doors.count++,new T.Color(d?0x202c2f:0x738481));
      }
    }
    doors.instanceMatrix.needsUpdate=doors.instanceColor!.needsUpdate=true;
    doors.computeBoundingSphere();
  }
  dispose(){
    this.root.removeFromParent();
    for(const mesh of [this.shell,this.lights,this.doors]){
      mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
    }
  }
}
