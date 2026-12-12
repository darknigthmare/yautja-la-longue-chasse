/** Register the transparent rows of each supplied master without rewriting any pixels.
 * A consistent chest anchor keeps capes, tails and raised arms from shifting the target. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import sharp from "sharp";

const sources={
  "AME-I08": "/game/amengi-v1/runtime/AME-I08.webp",
  "AME-P10": "/game/amengi-v1/runtime/AME-P10.webp",
  "AME-I10": "/game/amengi-v1/runtime/AME-I10.webp",
  "AME-I07": "/game/amengi-v1/runtime/AME-I07.webp",
  "AME-P08": "/game/amengi-v1/runtime/AME-P08.webp",
  "boss-volcano-bad-blood": "/game/sprites/bad-blood.webp",
  "boss-jungle-vey": "/game/sprites/v4/commandante-vey.png",
  "boss-ice-cryostalker": "/game/sprites/cryostalker.webp"
};
const path="app/game/data/fpsBossFacingV1.json";
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
const sheets=[];
for(const [id,source] of Object.entries(sources)){
  const src="/game/assets/fps/boss-facing-v1/"+id+".png",bytes=await readFile("public"+src);
  const {data,info:{width,height}}=await sharp(bytes).extractChannel(3).raw().toBuffer({resolveWithObject:true});
  // Blank gutters differ by several pixels across the hand-painted sheets.
  const columns=new Uint8Array(width),rows=new Uint8Array(height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[y*width+x]>46)columns[x]=rows[y]=1;
  function cuts(mask){
    return [0,...[1,2].map(n=>{
      const center=n*mask.length/3,limit=mask.length/12;
      let best=-1,score=0;
      for(let i=Math.floor(center-limit);i<center+limit;i++){
        const start=i;
        while(i<center+limit&&!mask[i])i++;
        const middle=Math.round((i+start)/2);
        const weight=i-start-Math.abs(center-middle)*.05;
        if(weight>score){best=middle;score=weight;}
      }
      assert.ok(score>1,id);
      return best;
    }),mask.length];
  }
  const xs=cuts(columns),ys=cuts(rows);
  const frames=[];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const [left,right]=xs.slice(col),[top,bottom]=ys.slice(row);
    let l=right,r=left,t=bottom,b=top;
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      if(data[y*width+x]<60)continue;
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    assert.ok(r-l>80&&b-t>140,id);
    let mass=0,sum=0;
    for(let y=t+Math.floor((b-t)*.24);y<t+(b-t)*.65;y++)for(let x=l;x<=r;x++){
      if(data[y*width+x]<150)continue;
      mass++;sum+=x;
    }
    assert.ok(mass>500,id);
    const x=Math.max(left,l-3),y=Math.max(top,t-3);
    const anchor=Math.round(sum/mass)-x;
    frames.push({x,y,width:Math.min(right,r+4)-x,height:Math.min(bottom,b+4)-y,anchor,feet:b-y+1});
  }
  sheets.push({id,source,sourceSha256:digest(await readFile("public"+source)),src,sha256:digest(bytes),width,height,frames});
}
const text=JSON.stringify(sheets,null,2)+"\n";
if(process.argv.includes("--write"))await writeFile(path,text);
else assert.equal(await readFile(path,"utf8"),text);
console.log(sheets.length,"planches de boss,",sheets.length*9,"poses");
