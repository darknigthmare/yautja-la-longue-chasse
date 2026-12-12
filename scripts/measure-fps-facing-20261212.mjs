/** Read the alpha channel of unmodified painted masters. Register the nine
 * independent cells; no resizing, masking or retouching of the artwork. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile,writeFile,readdir} from "node:fs/promises";
import sharp from "sharp";
const root="/game/assets/fps/facing-v1/", out="app/game/data/fpsEnemyFacingV1.json";
const atlas=[];
const sha=data=>createHash("sha256").update(data).digest("hex");
for(const file of (await readdir("public"+root)).filter(f=>f.endsWith(".png")).sort()){
  const name=file.slice(0,-4),src=root+file;
  const amengi=name.startsWith("AME-"),v7=name.startsWith("xeno-");
  const source=amengi?"/game/amengi-v1/runtime/"+name+".webp":v7?"/game/sprites/v7/enemies/flora-other/"+name+"-sheet.png":
    "/game/sprites/v8/ecology/common/"+name+"-sheet.png";
  const bytes=await readFile("public"+src);
  const {data,info:{width,height,channels}}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
  assert.equal(channels,4);
  // The rightmost figure leans into the previous third on these two
  // sheets. The empty vertical gutter runs through column 664.
  const columns=[0,Math.round(width/3),["AME-P03","AME-P06"].includes(name)?664:Math.round(width*2/3),width];
  const frames=[];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const l=columns[col],r=columns[col+1];
    const t=Math.round(height*row/3),b=Math.round(height*(row+1)/3);
    let x0=r,y0=b,x1=l,y1=t;
    for(let y=t;y<b;y++)for(let x=l;x<r;x++){
      if(data[(y*width+x)*4+3]<64)continue;
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    }
    assert.ok(x1>x0+64&&y1>y0+64,file);
    const pad=Math.min(x0-l,r-x1-1,y0-t,b-y1-1);
    assert.ok(pad>=3,`${file} cell ${row},${col} has no margin`);
    const p=3;
    frames.push({x:x0-p,y:y0-p,width:x1-x0+2*p+1,height:y1-y0+2*p+1});
  }
  const id=amengi||v7?name:"common--"+name;
  atlas.push({id,source,sourceSha256:sha(await readFile("public"+source)),src,sha256:sha(bytes),width,height,frames});
}
const json=JSON.stringify(atlas,null,2)+"\n";
if(process.argv.includes("--write"))await writeFile(out,json);
else assert.equal(await readFile(out,"utf8"),json);
console.log(atlas.length,"planches,",atlas.length*9,"cellules");
