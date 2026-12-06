// Rebuild the city-body adaptations from the original eight-direction V74 art.
// Run from the repository root with Node: node scripts/build-training-city-v214.mjs
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {inflateSync,deflateSync} from "node:zlib";
const zlib={inflate:inflateSync,deflate:deflateSync};
const readU32=(b,i)=>b[i]*16777216+(b[i+1]<<16)+(b[i+2]<<8)+b[i+3];
function writeU32(b,i,n){b[i]=n>>>24;b[i+1]=n>>>16;b[i+2]=n>>>8;b[i+3]=n;}
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let n=0;n<8;n++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
function crc(b){let v=0xffffffff;for(const e of b)v=crcTable[(v^e)&255]^(v>>>8);return (v^0xffffffff)>>>0;}
function join(arr) {const length=arr.reduce((sum,a)=>sum+a.length,0);const result=new Uint8Array(length);let at=0;for(const a of arr){result.set(a,at);at+=a.length;}return result;}
function paeth(a,b,c) {const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
function readPng(data) {
 const width=readU32(data,16),height=readU32(data,20);
 if(data[24]!==8||data[25]!==6||data[28]!==0)throw Error("Expected noninterlaced RGBA");
 const packed=[];let offset=8;
 while(offset<data.length){const size=readU32(data,offset),kind=String.fromCharCode(...data.slice(offset+4,offset+8));if(kind==="IDAT")packed.push(data.subarray(offset+8,offset+8+size));offset+=12+size;}
 const raw=zlib.inflate(join(packed));const pitch=width*4,result=new Uint8Array(pitch*height);let pos=0,out=0;
 for(let y=0;y<height;y++){const filter=raw[pos++];for(let i=0;i<pitch;i++){const left=i>=4?result[out-4]:0,up=y?result[out-pitch]:0,ul=y&&i>=4?result[out-pitch-4]:0;result[out++]=raw[pos++]+(filter===0?0:filter===1?left:filter===2?up:filter===3?(left+up)>>1:paeth(left,up,ul));}}
 return {width,height,pixels:result};
}
function encodePng(width,height,pixels) {
 const header=new Uint8Array(13);writeU32(header,0,width);writeU32(header,4,height);header.set([8,6,0,0,0],8);
 const pitch=width*4,raw=new Uint8Array((pitch+1)*height);let p=0;
 for(let y=0;y<height;y++){raw[p++]=1;const base=y*pitch;for(let x=0;x<pitch;x++)raw[p++]=pixels[base+x]-(x<4?0:pixels[base+x-4]);}
 function chunk(type,payload){const out=new Uint8Array(12+payload.length);writeU32(out,0,payload.length);for(let i=0;i<4;i++)out[4+i]=type.charCodeAt(i);out.set(payload,8);writeU32(out,out.length-4,crc(out.subarray(4,out.length-4)));return out;}
 return join([Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",header),chunk("IDAT",zlib.deflate(raw,{level:6})),chunk("IEND",new Uint8Array(0))]);
}

const directions=["n","ne","e","se","s","sw","w","nw"];
const bodyMasks={
 // pelvis, waist, shoulders, jaw and crown widths are ratios of the original actor.
 classic:{height:1,hip:1,waist:1,chest:1,jaw:1,crown:1,reach:0,stoop:0,tint:[1,1,1]},
 young:{height:.88,hip:.86,waist:.82,chest:.83,jaw:.91,crown:.98,reach:0,stoop:0,tint:[.81,1.07,.83]},
 elder:{height:1.025,hip:.99,waist:.92,chest:1.045,jaw:1.13,crown:1.035,reach:2.5,stoop:2.4,tint:[.84,.88,.87]},
 feral:{height:1.04,hip:.92,waist:.83,chest:1.08,jaw:1.23,crown:.89,reach:4,stoop:3.1,tint:[1.09,1.06,.98]},
 huntress:{height:.955,hip:1.105,waist:.86,chest:.96,jaw:.93,crown:.92,reach:.8,stoop:0,tint:[1.13,1,.72]},
 super:{height:1.125,hip:1.12,waist:1.085,chest:1.32,jaw:1.29,crown:1.17,reach:3.9,stoop:1.8,tint:[1.13,.78,.69]},
};
const buildMasks={
 lean:{height:1,width:.89,chest:.93,waist:.94},
 balanced:{height:1,width:1,chest:1,waist:1},
 powerful:{height:1.015,width:1.09,chest:1.09,waist:1.035},
 colossal:{height:1.045,width:1.145,chest:1.15,waist:1.05},
};
const cellW=232,cellH=236,footX=116,footY=222,bodyHeight=164;
function smooth(a,b,t){const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);}
function lerp(a,b,k){return a+(b-a)*k;}
function envelope(t,knots){
 if(t<=knots[0][0])return knots[0][1];
 for(let i=1;i<knots.length;i++)if(t<=knots[i][0])return lerp(knots[i-1][1],knots[i][1],smooth(knots[i-1][0],knots[i][0],t));
 return knots[knots.length-1][1];
}
function shade(rgb,alpha,t,kind,traits){
 let [r,g,b]=rgb;const light=.299*r+.587*g+.114*b;
 const head=smooth(.72,.82,t);
 // Cloth is dark and nearly neutral. Midtones and warm highlights carry the exposed-skin texture.
 const warm=smooth(-3,20,r-b)*smooth(-4,13,g-b);
 const skin=warm*smooth(28,88,light)*(.88+head*.12);
 const tone=traits.tint;
 r=lerp(r,r*tone[0],skin);g=lerp(g,g*tone[1],skin);b=lerp(b,b*tone[2],skin);
 if(kind==="elder"){
  const strands=head*smooth(14,42,light)*(1-smooth(49,94,light))*(1-.63*warm);
  r=lerp(r,light+39,strands*.77);g=lerp(g,light+36,strands*.77);b=lerp(b,light+30,strands*.77);
  const patina=skin*.30;r=lerp(r,light+7,patina);g=lerp(g,light+2,patina);b=lerp(b,light-4,patina);
 } else if(kind==="feral"){
  const chalk=skin*(.19+.17*head);r=lerp(r,light+27,chalk);g=lerp(g,light+20,chalk);b=lerp(b,light+12,chalk);
 } else if(kind==="super"){
  const ochre=skin*head;r+=18*ochre;g-=4*ochre;b-=5*ochre;
 }
 return [r,g,b,alpha];
}
function drawCityFrame(src,meta,direction,column,key,output){
 const [kind,buildKey]=key.split("-"),m=bodyMasks[kind],build=buildMasks[buildKey];
 const [,,w,h]=meta.rect;
 const base=bodyHeight/meta.bodyHeight, sy=base*m.height*build.height;
 const facing=direction.includes("w")?-1:direction.includes("e")?1:0;
 const profile=direction==="e"||direction==="w"?1:direction==="n"||direction==="s"?.16:.69;
 const row=directions.indexOf(direction),packedW=cellW*5;
 const knots=[[-.05,1],[.16,.99],[.28,(1+m.hip)*.5],[.45,m.hip],[.56,m.waist*build.waist],[.70,m.chest*build.chest],[.76,m.chest*build.chest],[.81,m.jaw],[.87,m.jaw],[.95,m.crown],[1.12,m.crown]];
 let occupied=0,minX=cellW,minY=cellH,maxX=0,maxY=0;
 for(let y=0;y<cellH;y++){
  const t=(footY-y)/(bodyHeight*m.height*build.height);
  const iy=meta.pivot[1]+(y-footY)/sy;
  const y0=Math.floor(iy),fy=iy-y0;if(y0<0||y0>=h-1)continue;
  const bodyWidth=envelope(t,knots);
  const neck=smooth(.76,.83,t),buildW=lerp(build.width,1+.35*(build.width-1),neck);
  const sx=base*buildW*(1+(bodyWidth-1)*(1-.16*profile));
  const jaw=smooth(.76,.815,t)*(1-smooth(.88,.94,t));
  const shift=facing*(m.stoop*smooth(.54,.84,t)+m.reach*profile*jaw);
  for(let x=0;x<cellW;x++){
   const ix=meta.pivot[0]+(x-footX-shift)/sx;
   const x0=Math.floor(ix),fx=ix-x0;if(x0<0||x0>=w-1)continue;
   const p=(y0*w+x0)*4;const weights=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];const ids=[p,p+4,p+w*4,p+w*4+4];
   let r=0,g=0,b=0,a=0;
   for(let i=0;i<4;i++){const pos=ids[i],k=weights[i]*src[pos+3];a+=k;r+=k*src[pos];g+=k*src[pos+1];b+=k*src[pos+2];}
   if(a<1)continue;
   [r,g,b,a]=shade([r/a,g/a,b/a],a,t,kind,m);
   const dst=((row*cellH+y)*packedW+column*cellW+x)*4;
   output[dst]=Math.min(255,Math.max(0,Math.round(r)));output[dst+1]=Math.min(255,Math.max(0,Math.round(g)));
   output[dst+2]=Math.min(255,Math.max(0,Math.round(b)));output[dst+3]=Math.round(a);
   occupied++;minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);
  }
 }
 if(occupied<1500||minX<1||minY<1||maxX>cellW-2||maxY>cellH-2)throw Error(key+" "+direction+column+" invalid bounds "+[minX,minY,maxX,maxY,occupied]);
 return {minX,minY,maxX,maxY,occupied};
}

const metadata=JSON.parse(fs.readFileSync("app/game/data/homeworldYouthMotionArtV74.json","utf8"));
const frames=new Map();
const sha=data=>createHash("sha256").update(data).digest("hex");
for(const [id,source] of Object.entries(metadata.sources)){
 const bytes=fs.readFileSync("public"+source.src);
 if(sha(bytes)!==source.sha256)throw Error("Source V74 modifiée : "+id);
 const png=readPng(bytes);
 for(const [direction,actor] of Object.entries(metadata.actors))for(const [column,frame] of [actor.idle,...actor.walk].entries()){
  if(frame.sourceId!==id)continue;
  const [x,y,w,h]=frame.rect,rgba=new Uint8Array(w*h*4);
  for(let row=0;row<h;row++){const p=((y+row)*png.width+x)*4;rgba.set(png.pixels.subarray(p,p+w*4),row*w*4);}
  if(sha(rgba)!==frame.nativeWindowSha256)throw Error("Cadrage V74 modifié : "+direction+" "+column);
  frames.set(direction+column,rgba);
 }
}
const legal={classic:["lean","powerful"],elder:["lean","balanced","powerful"],feral:["lean","balanced","powerful"],huntress:["lean","balanced","powerful"],young:["lean","balanced"],super:["balanced","powerful","colossal"]};
for(const [morph,builds] of Object.entries(legal))for(const build of builds){
 const key=morph+"-"+build,width=cellW*5,height=cellH*8,pixels=new Uint8Array(width*height*4);
 for(const direction of directions){const actor=metadata.actors[direction];for(const [column,frame] of [actor.idle,...actor.walk].entries())drawCityFrame(frames.get(direction+column),frame,direction,column,key,pixels);}
 const png=encodePng(width,height,pixels),roundtrip=readPng(png);
 if(!Buffer.from(roundtrip.pixels).equals(pixels))throw Error("PNG RGBA non réversible : "+key);
 const dir=path.join("public/game/training/v214",key);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"city.png"),png);
}
