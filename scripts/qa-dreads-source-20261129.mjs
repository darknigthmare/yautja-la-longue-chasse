import { readFile } from "node:fs/promises";
import sharp from "sharp";

const ids = ["classic","ringed","braided","veteran","elder","temple","feral","huntress"];
const base = "public/game/assets/v3/actors/yautja/hunter/dreads/registered";
const audit = [];
const thumbnails = [];
const tiles = [];
for (const [i,id] of ids.entries()) {
  const buf = await readFile(`${base}/${id}.webp`);
  const {data,info} = await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const span = [info.width,info.height,-1,-1];
  const colors = new Map();
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++) {
    const at=(y*info.width+x)*4;
    if(data[at+3]<12) continue;
    span[0]=Math.min(span[0],x);span[1]=Math.min(span[1],y);span[2]=Math.max(span[2],x);span[3]=Math.max(span[3],y);
    if(data[at+3]<110) continue;
    const color=[data[at],data[at+1],data[at+2]].map(n=>Math.round(n/8)*8).join(",");
    colors.set(color,1+(colors.get(color)??0));
  }
  const [left,top,right,bottom]=span;
  const width=right-left+1,height=bottom-top+1;
  audit.push({id,span,colors:[...colors.entries()].sort((a,b)=>b[1]-a[1]).slice(0,28)});
  const tile=await sharp(buf).extract({left,top,width,height}).resize(136,350,{fit:"contain",kernel:"nearest",background:"transparent"}).png().toBuffer();
  tiles.push({input:tile,left:140*(i%4)+2,top:370*Math.floor(i/4)+16});
  const name=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="140" height="16"><text fill="#e3e4df" x="2" y="14" font-size="12">${id} (${left},${top}→${right},${bottom})</text></svg>`);
  tiles.push({input:name,left:140*(i%4),top:370*Math.floor(i/4)});
}
const png=await sharp({create:{width:560,height:740,channels:3,background:"#29343c"}}).composite(tiles).png({palette:true,colors:160}).toBuffer();
console.log("DREADAUDIT="+JSON.stringify(audit));
const s=png.toString("base64");
for(let n=0;n<s.length;n+=4000)console.log("DREADPNG="+s.slice(n,n+4000));
