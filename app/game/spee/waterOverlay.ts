import {surfaceWater} from './earthWater.ts';

// The polyline map and the observed banks have different positions and
// precision. Clip the former only in neighbourhoods with positive coverage.
// Both layers are read from the same resident pages as the ground contacts.
const postsPerDegree=1000;
const stride=8;
let surface:HTMLCanvasElement|undefined;
const counts=new Uint8Array(256);
for(let i=1;i<256;i++)counts[i]=counts[i>>1]+(i&1);

export function waterOverlay(ctx:CanvasRenderingContext2D,west:number,north:number,span:number){
  if(!surfaceWater.hasData()||span>1||typeof document==='undefined')return;
  const left=(west+180)*postsPerDegree,top=(80-north)*postsPerDegree;
  const extent=span*postsPerDegree,scale=ctx.canvas.width/extent;
  const startX=Math.floor(left/stride)*stride,startY=Math.floor(top/stride)*stride;
  const endX=Math.ceil((left+extent)/stride)*stride,endY=Math.ceil((top+extent)/stride)*stride;
  const step=span<=.25?4:span<=.5?2:1,w=(endX-startX)*step,h=(endY-startY)*step;
  const masks:number[]=[];
  for(let y=startY;y<endY;y+=stride){
    let start=-Infinity;
    for(let x=startX;x<=endX;x+=stride){
      if(x<endX&&surfaceWater.pattern(x,y)>=0&&surfaceWater.nearby(x,y)){
        if(start===-Infinity)start=x;
      }else if(start!==-Infinity){
        masks.push(start,x,y);start=-Infinity;
      }
    }
  }
  if(masks.length===0)return;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height);
  for(let i=0;i<masks.length;i+=3){
    ctx.rect((masks[i]-left)*scale,(masks[i+2]-top)*scale,(masks[i+1]-masks[i])*scale,stride*scale);
  }
  ctx.clip('evenodd');
  return ()=>{
    ctx.restore();
    const tile=surface??=document.createElement('canvas');
    if(tile.width!==w||tile.height!==h){tile.width=w;tile.height=h;}
    const brush=tile.getContext('2d')!,image=brush.createImageData(w,h),pixels=image.data;
    const mark=(at:number,v=255)=>{pixels[at+1]=68;pixels[at+2]=255;pixels[at+3]=v;};
    for(let i=0;i<masks.length;i+=3){
      const x0=masks[i],x1=masks[i+1],y0=masks[i+2];
      for(let y=y0;y<y0+stride;y++)for(let x=x0;x<x1;x++){
        const word=surfaceWater.pattern(x,y);
        if(word<=0)continue;
        const base=4*step*((y-startY)*w+x-startX);
        if(step===1){
          if(counts[word>>8]+counts[word&255]>=6)mark(base);
          continue;
        }
        if(step===2){
          for(let q=0;q<4;q++){
            const group=word>>((q&1)*2+(q>>1)*8);
            const count=counts[group&51];
            if(count)mark(base+4*((q>>1)*w+(q&1)),Math.min(255,count*72));
          }
          continue;
        }
        for(let mask=word;mask;mask&=mask-1){
          const bit=31-Math.clz32(mask&-mask);
          mark(base+4*((bit>>2)*w+(bit&3)));
        }
      }
    }
    // Smooth only in the visual layer. Never switch a wet or dry pixel
    // centre to the opposite class when rounding a staircase of banks.
    if(span<=.25){
      const alpha=new Uint8Array(w*h);
      for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3]?1:0;
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=y*w+x;
        const cross=alpha[i-1]+alpha[i+1]+alpha[i-w]+alpha[i+w];
        const corners=alpha[i-w-1]+alpha[i-w+1]+alpha[i+w-1]+alpha[i+w+1];
        const weight=16*(4*alpha[i]+2*cross+corners);
        if(weight)mark(i*4,alpha[i]?Math.max(145,weight):Math.min(110,weight));
      }
    }
    brush.putImageData(image,0,0);
    ctx.drawImage(tile,(startX-left)*scale,(startY-top)*scale,w*scale/step,h*scale/step);
  };
}
