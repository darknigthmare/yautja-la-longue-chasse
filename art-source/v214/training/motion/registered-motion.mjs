export const TRAINING_BUILDS = {
  classic: ['lean','balanced','powerful'], elder: ['lean','balanced','powerful'],
  feral: ['lean','balanced','powerful'], huntress: ['lean','balanced','powerful'],
  young: ['lean','balanced'], super: ['balanced','powerful','colossal'],
};
const anatomy = {
  // head, shoulder/forearm, waist, thigh, ankle; RGB multipliers for exposed skin
  classic: [[1,1,1,1,1],[1,1,1]],
  elder: [[1.03,1.03,.96,.99,1],[.83,.86,.91]],
  super: [[1.13,1.15,1.11,1.09,1.04],[.82,.68,.69]],
  feral: [[.93,.96,.87,1.03,.93],[.94,.80,.74]],
  huntress: [[1.01,.98,.91,1.10,1.01],[.95,.91,.85]],
  young: [[.99,.87,.88,.92,.93],[.94,.95,.82]],
};
const breadth = {
  lean: [.94,.83,.87,.85,.94], balanced: [1,1,1,1,1],
  powerful: [1.02,1.12,1.07,1.12,1.03], colossal: [1.08,1.27,1.18,1.24,1.09],
};
function surface(w,h) {return {w,h,p:new Uint8Array(w*h*4)};}
function visibleBounds(im, rect) {
  const [x,y,w,h]=rect;
  let l=x+w, r=x, t=y+h, b=y;
  for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) {
    if(im.p[(j*im.w+i)*4+3]>26){
      if(i<l)l=i; if(j<t)t=j; if(i+1>r)r=i+1; if(j+1>b)b=j+1;
    }
  }
  return [l,t,r-l,b-t];
}
function take(im, rect) {
  const [x,y,w,h]=rect, out=surface(w,h);
  for(let j=0;j<h;j++) out.p.set(im.p.subarray((im.w*(y+j)+x)*4,(im.w*(y+j)+x+w)*4),j*w*4);
  return out;
}
function mixProfile(widths,t) {
  const stops=[0,.30,.54,.77,1];
  for(let i=1;i<stops.length;i++) if(t<=stops[i]){
    const f=(t-stops[i-1])/(stops[i]-stops[i-1]);
    return widths[i-1]*(1-f)+widths[i]*f;
  }
  return widths[4];
}
function sample(im,x,y,c) {
  const xx=Math.min(im.w-1,Math.max(0,x)), yy=Math.min(im.h-1,Math.max(0,y));
  const x0=Math.floor(xx), y0=Math.floor(yy), tx=xx-x0, ty=yy-y0;
  const i=4*(y0*im.w+x0)+c, dx=x0+1<im.w?4:0, dy=y0+1<im.h?4*im.w:0;
  return (im.p[i]*(1-tx)+im.p[i+dx]*tx)*(1-ty)+(im.p[i+dy]*(1-tx)+im.p[i+dy+dx]*tx)*ty;
}
export function headFromSource(source,direction,kind) {
  // V62 anatomical plates look to screen right. Portraits are independent
  // left/right figures. Only the isolated V62 head changes projection.
  let bounds=visibleBounds(source,[0,0,source.w,source.h]);
  if(kind==='portrait') {
    const [x,y,w,h]=bounds;
    const head=visibleBounds(source,[x,y,w,Math.round(h*.221)]);
    const cut=Math.round(head[2]*.72);
    bounds=[direction==='left'?head[0]:head[0]+head[2]-cut,head[1],cut,head[3]];
  }
  const head=take(source,bounds);
  if(kind==='portrait') {
    for(let y=0;y<head.h;y++)for(let x=0;x<head.w;x++){
      const back=(direction==='left'?x:head.w-1-x)/head.w;
      const blend=Math.min(1,(1-y/head.h)/.18,(1-back)/.15);
      head.p[4*(y*head.w+x)+3]*=blend;
    }
  }
  return {head, flip:kind==='v62'&&direction==='left'};
}
function applyHead(frame,bounds,mark,source,stage) {
  if(!mark)return;
  const [x,y,w,h]=bounds, [xp,yp,wp,hp,angle]=mark;
  const cx=x+w*xp/100, cy=y+h*yp/100;
  const tw=w*wp/100, th=h*hp/100, rad=angle*Math.PI/180;
  const cs=Math.cos(rad), sn=Math.sin(rad),{head,flip}=source;
  const span=Math.ceil(Math.hypot(tw,th)/2+2);
  for(let j=Math.max(0,Math.floor(cy-span));j<Math.min(frame.h,cy+span);j++){
    for(let i=Math.max(0,Math.floor(cx-span));i<Math.min(frame.w,cx+span);i++){
      const dx=i+.5-cx,dy=j+.5-cy, u=(dx*cs+dy*sn)/tw+.5, v=(-dx*sn+dy*cs)/th+.5;
      if(u<0||u>=1||v<0||v>=1)continue;
      const sx=(flip?1-u:u)*(head.w-1);
      // Keep natural juvenile jaw proportions without altering the motion rig.
      const sy=(stage==='nursery'?Math.pow(v,.94):v)*(head.h-1);
      const a=sample(head,sx,sy,3)/255;
      const idx=(j*frame.w+i)*4;
      const distance=Math.hypot((u-.5)/.48,(v-.48)/.49);
      const remove=Math.max(0,Math.min(1,(1-distance)/.16));
      const under=(1-remove)*(1-a)*frame.p[idx+3]/255, sum=a+under;
      if(sum>.005) {
        for(let c=0;c<3;c++)frame.p[idx+c]=(sample(head,sx,sy,c)*a+frame.p[idx+c]*under)/sum;
        frame.p[idx+3]=Math.round(255*sum);
      }else frame.p[idx+3]=0;
    }
  }
}
function bodyProjection(frameWidth,frameHeight,bounds,family,build,prone) {
  const [x,y,w,h]=bounds;
  const widths=anatomy[family][0].map((n,i)=>n*breadth[build][i]);
  const available=prone?frameHeight/h:frameWidth/w;
  const baseScale=Math.min(.97,(available-.02)/Math.max(1.10,...widths));
  return {
    origin: prone?y+h-1:x+w/2,
    scaleAt(i,j) {
      const t=Math.max(0,Math.min(1,prone?(i-x)/w:(j-y)/h));
      return mixProfile(widths,t)*baseScale;
    },
  };
}

function liesAcrossFrame(clip,bounds) {
  return (clip==='thrown'||clip==='ko')&&bounds[2]>bounds[3]*1.1;
}

/** Map the authored weapon grip through the very same deformation as its hand. */
export function registeredHandAnchors(native,actor,family,build) {
  return Object.fromEntries(Object.entries(actor.clips).map(([clip,animation])=>[
    clip,animation.frames.map(({rect,handAnchor})=>{
      const [rx,ry,fw,fh]=rect, [x,y,w,h]=visibleBounds(native,rect);
      const bounds=[x-rx,y-ry,w,h], prone=liesAcrossFrame(clip,bounds);
      const projection=bodyProjection(fw,fh,bounds,family,build,prone);
      const [hx,hy]=handAnchor, scale=projection.scaleAt(hx,hy);
      const projected=projection.origin+((prone?hy:hx)-projection.origin)*scale;
      return prone?[hx,Math.round(projected)]:[Math.round(projected),hy];
    }),
  ]));
}

function registerBody(frame,out,rect,bounds,family,build,prone) {
  const [rx,ry]=rect, tone=anatomy[family][1];
  const projection=bodyProjection(frame.w,frame.h,bounds,family,build,prone);
  const origin=projection.origin;
  for(let j=0;j<frame.h;j++)for(let i=0;i<frame.w;i++) {
    const amount=projection.scaleAt(i,j);
    const ix=prone?i:(i-origin)/amount+origin;
    const iy=prone?(j-origin)/amount+origin:j;
    if(ix<0||ix>=frame.w||iy<0||iy>=frame.h)continue;
    const alpha=sample(frame,ix,iy,3);
    if(alpha<4)continue;
    const r=sample(frame,ix,iy,0),g=sample(frame,ix,iy,1),b=sample(frame,ix,iy,2);
    // The original garment and rust wraps retain their clan dyes. Only the
    // golden exposed tissue picks up the phenotype's skin response.
    const skin=Math.min(1,Math.max(0,(g-.45*r)/28))*Math.min(1,Math.max(0,(r-b-12)/30));
    const k=4*((ry+j)*out.w+rx+i);
    out.p[k]=r*(1+(tone[0]-1)*skin);out.p[k+1]=g*(1+(tone[1]-1)*skin);
    out.p[k+2]=b*(1+(tone[2]-1)*skin);out.p[k+3]=alpha;
  }
}
export function registeredAtlas(native,actor,source,marks,family,build,stage) {
  const result=surface(native.w,native.h), visited=new Set();
  const clips=['idle','walk',stage==='nursery'?'ready':'jump','jab','blade','throw','dodge','hurt','thrown','ko'];
  let n=0;
  for(const clip of clips)for(const frame of actor.clips[clip].frames) {
    const marker=marks[n++], rect=frame.rect, key=rect.join(',');
    if(visited.has(key))continue;
    visited.add(key);
    const part=take(native,rect), bounds=visibleBounds(part,[0,0,part.w,part.h]);
    applyHead(part,bounds,marker,source,stage);
    const prone=liesAcrossFrame(clip,bounds);
    registerBody(part,result,rect,bounds,family,build,prone);
  }
  return result;
}
