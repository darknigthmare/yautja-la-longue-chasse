/** Measure only the wearable illustrations supplied with the game. A sparse
 * worktree can read its own local Git blobs without checking out the gallery. */
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {fileURLToPath, pathToFileURL} from "node:url";
import {build} from "esbuild";
import sharp from "sharp";

const root=fileURLToPath(new URL("../",import.meta.url));
export const geometryFile="app/game/fps/fpsBiomaskShapeDataV1.json";
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");

export async function maskOptions(){
  const bundle=await build({entryPoints:[root+"app/game/hunterLookOptions.ts"],platform:"node",bundle:true,format:"esm",write:false});
  const {MASK_OPTIONS}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
  return MASK_OPTIONS.filter(m=>m.id!==null);
}

function localArt(options){
  const files=options.map(m=>"public"+m.image),out=new Map();
  const missing=files.filter(path=>!existsSync(root+path));
  if(missing.length){
    const bytes=execFileSync("git",["-c","gc.auto=0","cat-file","--batch"],{
      cwd:root,env:{...process.env,GIT_NO_LAZY_FETCH:"1"},maxBuffer:128*1024*1024,
      input:missing.map(p=>"HEAD:"+p+"\n").join(""),
    });
    let start=0;
    for(const file of missing){
      const end=bytes.indexOf(10,start),size=Number(bytes.toString("utf8",start,end).split(" ")[2]);
      if(!(size>0))throw Error("Illustration absente du dépôt local "+file);
      out.set(file,bytes.subarray(end+1,end+1+size));start=end+2+size;
    }
  }
  return files.map(file=>out.get(file)??readFileSync(root+file));
}

// Coordinates in the 26 × 36 grid of the FPS glyphs, in tenths of a unit.
// The six left/right pairs follow the actual outer silhouette. The last three
// values describe the darkest central band and average red-green/blue biases.
async function measure(bytes){
  const {data,info:{width:w,height:h}}=await sharp(bytes).toColourspace("srgb").ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let x0=w,x1=-1,y0=h,y1=-1,count=0,red=0,green=0,blue=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);if(data[i+3]<120)continue;
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    red+=data[i];green+=data[i+1];blue+=data[i+2];count++;
  }
  if(!count||x0>=x1||y0>=y1)throw Error("Silhouette illisible");
  const rows=[];
  for(const band of [.07,.26,.42,.61,.77,.94]){
    let l=x1,r=x0;
    const y=Math.round(y0+(y1-y0)*band),span=Math.ceil((y1-y0)*.023);
    for(let j=y-span;j<=y+span;j++)for(let x=x0;x<=x1;x++){
      if(data[4*(j*w+x)+3]>=120){l=Math.min(l,x);r=Math.max(r,x);}
    }
    if(l>r)throw Error("Bande vide");
    const spanX=Math.min(110,110*(x1-x0)/(y1-y0)*1.24);
    for(const x of [l,r])rows.push(Math.round(130+(2*(x-x0)/(x1-x0)-1)*spanX));
  }
  let low=Infinity,band=0;
  for(let j=0;j<8;j++){
    const y=Math.round(y0+(y1-y0)*(.28+j*.044));
    let sum=0,n=0;
    for(let x=Math.round(x0+(x1-x0)*.17);x<=x0+(x1-x0)*.83;x++){
      const i=4*(y*w+x);if(data[i+3]<120)continue;
      sum+=data[i]+data[i+1]+data[i+2];n++;
    }
    if(n&&sum/n<low){low=sum/n;band=j;}
  }
  return [...rows,band,Math.round((red-green)/count),Math.round((blue-green)/count)];
}

export async function measureCatalogue(){
  const options=await maskOptions(),files=localArt(options),records={};
  for(const [i,mask] of options.entries()){
    try { records[mask.id]=await measure(files[i]); }
    catch(error){throw new Error(mask.id+" "+error.message);}
  }
  const json="{\n"+Object.entries(records).map(([id,row])=>"  "+JSON.stringify(id)+": "+JSON.stringify(row)).join(",\n")+"\n}\n";
  return {json,sourceSha256:hash(files.map(hash).join("\n")),count:options.length};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {json,sourceSha256,count}=await measureCatalogue();
  if(process.argv.includes("--write"))writeFileSync(root+geometryFile,json);
  else if(readFileSync(root+geometryFile,"utf8")!==json)throw Error("Relevés du HUD à actualiser avec --write");
  console.log({count,sourceSha256});
}
