import * as T from 'three';

/**
 * Small BVH for the chase camera. Vertices arrive in construction order
 * (a whole brace, log or shelf at a time). Store only bounds and a skip
 * offset. The exact triangle test reads the same vertices as the GPU.
 * Built with the detailed site in the geometry worker, never per frame.
 */
const batch=12*3,stride=8;
export function fieldSight(g:T.BufferGeometry){
  const pos=g.getAttribute('position'),index=g.index,end=index?.count??pos.count;
  if(end<3)return;
  const leaves=Math.ceil(end/batch);
  const tree=new Float32Array((2*leaves-1)*stride);
  let at=0;
  function branch(lo:number,hi:number){
    const node=at;at+=stride;
    if(lo+1<hi){
      const cut=(lo+hi)>>1;
      const a=branch(lo,cut),b=branch(cut,hi);
      for(let k=0;k<3;k++){
        tree[node+k]=Math.min(tree[a+k],tree[b+k]);
        tree[node+k+3]=Math.max(tree[a+k+3],tree[b+k+3]);
      }
    }else{
      const first=lo*batch,last=Math.min(hi*batch,end);
      let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,v=-Infinity,w=-Infinity;
      for(let i=first;i<last;i++){
        const j=index?index.getX(i):i;
        const a=pos.getX(j),b=pos.getY(j),c=pos.getZ(j);
        x=Math.min(x,a);y=Math.min(y,b);z=Math.min(z,c);
        u=Math.max(u,a);v=Math.max(v,b);w=Math.max(w,c);
      }
      tree[node]=x;tree[node+1]=y;tree[node+2]=z;
      tree[node+3]=u;tree[node+4]=v;tree[node+5]=w;
      tree[node+7]=first+1;
    }
    tree[node+6]=at;
    return node;
  }
  branch(0,leaves);
  g.userData.sight=tree;
  return tree;
}
const face=new T.Triangle(),hit=new T.Vector3();
export function obstructed(g:T.BufferGeometry,p:T.Vector3,r=.16){
  const tree=g.userData.sight as Float32Array|undefined;
  if(!tree)return false;
  const {x,y,z}=p,pos=g.getAttribute('position'),ix=g.index,end=ix?.count??pos.count;
  let i=0;
  while(i<tree.length){
    if(x+r<tree[i]||y+r<tree[i+1]||z+r<tree[i+2]||x-r>tree[i+3]||y-r>tree[i+4]||z-r>tree[i+5]){
      i=tree[i+6];continue;
    }
    const first=tree[i+7]-1;
    if(first>=0){
      const last=Math.min(first+batch,end)-2;
      for(let j=first;j<last;j+=3){
        face.a.fromBufferAttribute(pos,ix?ix.getX(j):j);
        face.b.fromBufferAttribute(pos,ix?ix.getX(j+1):j+1);
        face.c.fromBufferAttribute(pos,ix?ix.getX(j+2):j+2);
        if(face.closestPointToPoint(p,hit).distanceToSquared(p)<r*r)return true;
      }
    }
    i+=stride;
  }
  return false;
}
