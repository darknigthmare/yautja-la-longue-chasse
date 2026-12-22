import * as T from 'three';
import { noise, type TerrainModel } from './terrainModel';

// Compact annuli. Keep only the outer strip of each coarser mesh, with the
// inner edge exactly on the previous perimeter. Coordinates remain metres.
export function rivieraGround(model:TerrainModel,sag:(x:number,z:number)=>number) {
  const {tileRadius,tileStep}=model;
  const rings:{radius:number;inside:number;step:number;count:number}[]=[];
  let vertices=0, triangles=0,inside=0;
  for(let step=tileStep;step<=2048;step*=2) {
    const radius=inside?Math.max(48*step,Math.ceil((inside+16*step)/(2*step))*2*step):tileRadius;
    const edge=2*radius/step,hole=2*inside/step;
    vertices+=(edge+1)**2-Math.max(0,hole-1)**2;
    triangles+=2*(edge**2-hole**2);
    rings.push({radius,inside,step,count:triangles*3});
    inside=radius;
  }
  const pos=new Float32Array(3*vertices);
  const color=new Uint8Array(3*vertices);
  const uv=new Float32Array(2*vertices),uv1=new Float32Array(2*vertices);
  const indices=new Uint32Array(3*triangles);
  let v=0,k=0;
  const sample=(x:number,z:number)=>model.height(x,z)-sag(x,z);
  const tint=new T.Color();
  for (const {radius,inside,step} of rings) {
    const width=radius*2/step+1;
    const row=new Uint32Array(width);
    for(let j=0;j<width;j++) {
      let diagonal=0;
      const z=step*j-radius;
      for(let i=0;i<width;i++) {
        const x=step*i-radius;
        const distance=Math.max(Math.abs(x),Math.abs(z));
        if(distance<inside) continue;
        let h=sample(x,z);
        if(distance===radius && step!==2048) {
          const vertical=Math.abs(x)===radius;
          const along=vertical?z:x;
          if(along%(step*2)) h=vertical?(sample(x,z-step)+sample(x,z+step))*.5:
            (sample(x-step,z)+sample(x+step,z))*.5;
        }
        pos[v*3]=x;pos[v*3+1]=h;pos[v*3+2]=z;
        uv[v*2]=x;uv[v*2+1]=z;
        uv1[v*2]=x/(2*tileRadius)+.5;uv1[v*2+1]=z/(2*tileRadius)+.5;
        const variation=noise(x/78,z/78,model.seed);
        // The shader fades the OSM layer into these colours at its bounds.
        // Keep sea and land in the same palette on both sides of the seam.
        if(h+sag(x,z)<model.seaLevel+.3) tint.setHex(0x185570);
        else tint.setHex(0x899864).multiplyScalar(.65+.45*variation);
        color[v*3]=255*tint.r;color[v*3+1]=255*tint.g;color[v*3+2]=255*tint.b;
        const top=row[i];
        if(i && j && Math.max(Math.abs(x-step*.5),Math.abs(z-step*.5))>=inside) {
          indices[k++]=diagonal;indices[k++]=v-1;indices[k++]=top;
          indices[k++]=top;indices[k++]=v-1;indices[k++]=v;
        }
        row[i]=v++;
        diagonal=top;
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('color',new T.BufferAttribute(color,3,true));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setAttribute('uv1',new T.BufferAttribute(uv1,2));
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage);
  geo.setIndex(index);
  geo.computeVertexNormals();

  // Cache a square around the camera. Rewrite the centre's indices only
  // after a cell crossing, preserving the original diagonals and normals.
  const n=2*tileRadius/tileStep;
  const outer=indices.slice(rings[0].count);
  let previousU=-1,previousV=-1,previousRange=-1,previousStep=-1;
  let count=rings[0].count;
  function windowAt(eye:T.Vector3,range:number,above:number) {
    const u=Math.round(eye.x/256)*256,z=Math.round(eye.z/256)*256;
    const size=Math.ceil((range+128)/256)*256;
    // At altitude, every second vertex joins the 32 m annulus directly.
    const stride=above>720?2:1;
    if(u===previousU && z===previousV && size===previousRange && stride===previousStep) return count;
    previousU=u;previousV=z;previousRange=size;previousStep=stride;
    const left=Math.max(0,(u-size+tileRadius)/tileStep),right=Math.min(n,(u+size+tileRadius)/tileStep);
    const top=Math.max(0,(z-size+tileRadius)/tileStep),bottom=Math.min(n,(z+size+tileRadius)/tileStep);
    count=0;
    const next=stride*(n+1);
    for(let j=top;j<bottom;j+=stride) {
      let a=j*(n+1)+left;
      for(let i=left;i<right;i+=stride,a+=stride) {
        indices[count++]=a;indices[count++]=a+next;indices[count++]=a+stride;
        indices[count++]=a+stride;indices[count++]=a+next;indices[count++]=a+next+stride;
      }
    }
    // Include the annuli when even one side of the window leaves the
    // central grid. Preserve the immutable source for future recentering.
    const far=size+Math.max(Math.abs(u),Math.abs(z));
    const last=rings.find(r=>r.radius>=far)??rings[rings.length-1];
    const extension=last.count-rings[0].count;
    if(extension) indices.set(outer.subarray(0,extension),count);
    count+=extension;
    index.clearUpdateRanges();
    index.addUpdateRange(0,count);
    index.needsUpdate=true;
    return count;
  }
  return {geo,rings,windowAt};
}
