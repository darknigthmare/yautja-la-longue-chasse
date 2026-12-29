import * as T from 'three';

type Tile={start:number;end:number};
type Cut={water:number;ice:number;t:number;crest:boolean};
type Vertex=number|Cut;

function attribute(source:T.BufferAttribute,n:number){
  const size=source.itemSize;
  const array=source.array instanceof Uint8Array?new Uint8Array(n*size)
    :source.array instanceof Int8Array?new Int8Array(n*size):new Float32Array(n*size);
  return new T.BufferAttribute(array,size,source.normalized);
}

/** Split land/sea triangles at their signed shoreline. A crossing has
 * two vertices at the same horizontal position, one for the top of the
 * ice and one at sea level. Adjacent triangles share the same pair.
 * Ring borders only join even grid vertices. Choose by edge length so
 * both levels always make the same decision at a common border. */
export function splitIce(terrain:T.BufferGeometry,source:Uint16Array,tiles:Tile[],material:T.Material){
  const a=terrain.attributes;
  const shore=a.groundData,grid=a.gridPoint,bank=a.harbour;
  const list:Vertex[]=[],faces:number[]=[],original=new Map<number,number>();
  const edges=new Map<number,number>();
  const n=bank.count;
  const side=(i:number)=>bank.getY(i)<0?1:shore.getY(i)<0&&bank.getX(i)===0?-1:0;
  function corner(i:number){
    const first=original.get(i);
    if(first!==undefined)return first;
    const k=list.length;list.push(i);original.set(i,k);
    return k;
  }
  function crossing(i:number,j:number){
    const sign=side(i);
    if(sign*side(j)!==-1)return -1;
    const dx=grid.getX(i)-grid.getX(j),dz=grid.getY(i)-grid.getY(j);
    if(dx*dx+dz*dz>128**2)return -1;
    const ice=sign>0?i:j,water=sign>0?j:i,key=ice*n+water;
    const first=edges.get(key);
    if(first!==undefined)return first;
    const t=-shore.getY(water)/(shore.getY(ice)-shore.getY(water));
    const k=list.length;
    list.push({water,ice,t,crest:false},{water,ice,t,crest:true});
    edges.set(key,k);
    return k;
  }
  // With two crossings, the first vertex is the lone corner. With
  // one, a third surface (rock, for example) closes the end of the wall.
  function add(i:number,j:number,k:number,left:number,right:number){
    const u=corner(i),v=corner(j),w=corner(k),high=Number(side(i)>0);
    const m=left+high,p=left+1-high;
    if(right<0){
      faces.push(u,m,w,m,p,w,p,v,w);return;
    }
    const q=right+high,r=right+1-high;
    faces.push(u,m,q,m,p,r,m,r,q,p,v,w,p,w,r);
  }
  let write=0;
  const spans=tiles.map(tile=>{
    const start=faces.length,old=tile.start;
    tile.start=write;
    for(let i=old;i<tile.end;i+=3){
      const x=source[i],y=source[i+1],z=source[i+2];
      const xy=crossing(x,y),yz=crossing(y,z),zx=crossing(z,x);
      if(xy>=0&&yz<0)add(x,y,z,xy,zx);
      else if(yz>=0&&zx<0)add(y,z,x,yz,xy);
      else if(zx>=0)add(z,x,y,zx,yz);
      else {source[write++]=x;source[write++]=y;source[write++]=z;}
    }
    tile.end=write;
    return {start,end:faces.length};
  });
  if(!faces.length)return;
  const g=new T.BufferGeometry();
  for(const [name,src] of Object.entries(a)){
    const dest=attribute(src as T.BufferAttribute,list.length);
    for(let i=0;i<list.length;i++){
      const v=list[i];
      dest.copyAt(i,src as T.BufferAttribute,typeof v==='number'?v:v.crest?v.ice:v.water);
    }
    g.setAttribute(name,dest);
  }
  const b=g.attributes;
  for(let k=0;k<list.length;k++){
    const v=list[k];
    if(typeof v==='number')continue;
    const {t,water,ice,crest}=v;
    const mix=(i:number,j:number)=>i+(j-i)*t;
    const pos=a.position,coarse=a.coarser,h=bank.getX(ice);
    const height=crest?h:0;
    const x=mix(pos.getX(water),pos.getX(ice)),z=mix(pos.getZ(water),pos.getZ(ice));
    const base=mix(pos.getY(water),pos.getY(ice)-h);
    b.gridPoint.setXY(k,mix(grid.getX(water),grid.getX(ice)),mix(grid.getY(water),grid.getY(ice)));
    b.position.setXYZ(k,x,base+height,z);
    b.groundData.setY(k,crest?.0001:-.0001);
    // The sea and the crest share the same horizontal edge at all LODs.
    const coarseBase=mix(coarse.getY(water)-bank.getZ(water),coarse.getY(ice)-bank.getZ(ice));
    b.harbour.setZ(k,height);
    b.harbour.setW(k,crest?-1:0);
    b.coarser.setXYZW(k,mix(coarse.getX(water),coarse.getX(ice)),coarseBase+height,
      mix(coarse.getZ(water),coarse.getZ(ice)),crest?.0001:-.0001);
  }
  const full=Uint16Array.from(faces);
  const index=new T.BufferAttribute(new Uint16Array(full.length),1).setUsage(T.DynamicDrawUsage);
  g.setIndex(index);
  const mesh=new T.Mesh(g,material);
  mesh.name='SCAR · front de glace';
  mesh.frustumCulled=false;
  mesh.renderOrder=-50;
  const gpu=Object.values(g.attributes).reduce((sum,f)=>sum+f.array.byteLength,index.array.byteLength);
  function select(mask:number){
    let count=0;
    for(let i=0;i<spans.length;i++)if(mask&(1<<i)){
      const {start,end}=spans[i];
      index.array.set(full.subarray(start,end),count);
      count+=end-start;
    }
    mesh.visible=count>0;
    g.setDrawRange(0,count);
    if(count){
      index.clearUpdateRanges();
      index.addUpdateRange(0,count);
      index.needsUpdate=true;
    }
    return count/3;
  }
  function dispose(){mesh.removeFromParent();g.dispose();}
  return {mesh,spans,cpu:gpu+full.byteLength,gpu,select,dispose,
    triangles:faces.length/3,remaining:write/3};
}
