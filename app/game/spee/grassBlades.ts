import * as T from 'three';

/** Side of a patch of grass, in metres. */
export const cellSize=2.4;
const hash=(n:number)=>{const s=Math.sin(n*91.7+13.1)*24634.6345;return s-Math.floor(s);};

/** Blades of one patch: root and rank, then side, height, bearing and seed. Low ranks survive the longest. */
export function bladeGeometry(blades:number,rows:number){
  const g=new T.InstancedBufferGeometry(),root:number[]=[],shape:number[]=[],index:number[]=[];
  for(let i=0;i<blades;i++){
    const x=(hash(i)-.5)*cellSize*1.06,z=(hash(i+.31)-.5)*cellSize*1.06,seed=hash(i+.62),turn=hash(i+.87)*6.2832,first=root.length/3;
    for(let r=0;r<=rows;r++)for(const side of r===rows?[0]:[-1,1]){root.push(x,z,(i+.5)/170);shape.push(side,r/rows,turn,seed);}
    for(let r=0;r<rows;r++){
      const a=first+2*r;
      index.push(a,a+1,a+2);
      if(r<rows-1)index.push(a+1,a+3,a+2);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(root,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(root.map((_,i)=>i%3===1?1:0),3));
  g.setAttribute('shape',new T.Float32BufferAttribute(shape,4));
  g.setIndex(index);
  return g;
}
