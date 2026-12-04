/** Original-pixel packaging for generated VFX and environment sprites. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
const root=process.cwd(),target=path.join(root,'public/game/clan-war/v235');
const sourceRoot=path.join(root,'art-source/clan-war-v235');
const sources=[
 {file:'vfx-plasma-original.png',rows:4,cols:4,type:'effects',ids:['plasma-shot','plasma-muzzle','plasma-impact','dust-step'],fps:[20,20,14,10],loop:[false,false,false,false]},
 {file:'vfx-support-original.png',rows:4,cols:4,type:'effects',ids:['sparks-impact','heal-pulse','shield-hit','extraction-ring'],fps:[18,8,14,8],loop:[false,false,false,true]},
 {file:'terrain-biomes-original.png',rows:2,cols:4,type:'terrain',ids:['volcanic-rock','ice-rock','jungle-tree','ruined-arch','water-pool','lava-fissure','glow-mushrooms','fern-dense']},
];
const effects=[],terrain=[],audit=[];
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
await fs.mkdir(path.join(target,'effects'),{recursive:true});await fs.mkdir(path.join(target,'terrain'),{recursive:true});
for(const spec of sources){
 const input=path.join(sourceRoot,spec.file),bytes=await fs.readFile(input);
 const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let row=0;row<spec.rows;row++){
  const frames=[];
  for(let col=0;col<spec.cols;col++){
   const x0=Math.floor(col*info.width/spec.cols),x1=Math.floor((col+1)*info.width/spec.cols),y0=Math.floor(row*info.height/spec.rows),y1=Math.floor((row+1)*info.height/spec.rows);
   let minX=x1,minY=y1,maxX=x0,maxY=y0,edgeAlpha=0,edgeVisible=0,visible=0;
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const alpha=data[(y*info.width+x)*4+3];
    if(alpha>16){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);visible++;}
    if(x===x0||x===x1-1||y===y0||y===y1-1){edgeAlpha=Math.max(edgeAlpha,alpha);if(alpha>16)edgeVisible++;}
   }
   if(!visible||edgeVisible>0)throw new Error(`Missing or visibly clipped sprite ${spec.file}:${row}:${col}`);
   // Each cell is retained intact, including faint alpha. No chroma key or
   // threshold is applied to output pixels. Bounds above serve only anchors/QA.
   const width=x1-x0,height=y1-y0,id=spec.type==='effects'?spec.ids[row]:spec.ids[row*spec.cols+col];
   const name=spec.type==='effects'?`${id}-${String(col+1).padStart(2,'0')}`:id;
   const rect={left:x0,top:y0,width,height};
   const output=path.join(target,spec.type==='effects'?'effects':'terrain',name+'.png');
   await sharp(bytes).extract(rect).png().toFile(output);
   const expected=await sharp(bytes).extract(rect).ensureAlpha().raw().toBuffer();
   const actual=await sharp(output).ensureAlpha().raw().toBuffer();if(!expected.equals(actual))throw new Error('Pixels changed');
   const ground=spec.type==='terrain'||id==='dust-step'||id==='heal-pulse'||id==='extraction-ring';
   const pivot=[Math.round((minX+maxX)/2-x0),ground?maxY-y0:Math.round((minY+maxY)/2-y0)];
   if(id==='plasma-muzzle')pivot[0]=minX-x0;
   const src='/game/clan-war/v235/'+(spec.type==='effects'?'effects/':'terrain/')+name+'.png';
   const frame={src,width,height,rect:[0,0,width,height],pivot};frames.push(frame);
   if(spec.type==='terrain')terrain.push({id,...frame,visibleBounds:[minX-x0,minY-y0,maxX-x0+1,maxY-y0+1],classification:'original-project-environment'});
   audit.push({src,source:spec.file,sourceSha256:hash(bytes),sourceRect:[x0,y0,width,height],sha256:hash(await fs.readFile(output)),sourcePixelsSha256:hash(expected),runtimePixelsSha256:hash(actual),visiblePixels:visible,maximumCellEdgeAlpha:edgeAlpha,visibleEdgePixels:edgeVisible,pixelsUnchanged:true});
  }
  if(spec.type==='effects')effects.push({id:spec.ids[row],fps:spec.fps[row],loop:spec.loop[row],frames,classification:'original-project-effect'});
 }
}
// The thirty W3 structures and field props also receive independent
// files. This is extraction of existing art, not a count of new generations.
const field=JSON.parse(await fs.readFile(path.join(root,'app/game/data/clanWarFieldArt.json'),'utf8'));
for(const entry of field.entries){
 if(!['props','structures'].includes(entry.kind))continue;
 const input=path.join(root,'public',entry.src.replace(/^\//,''));
 const [left,top,width,height]=entry.sourceRect;
 const output=path.join(target,'terrain',entry.id.toLowerCase()+'.png');
 const bytes=await fs.readFile(input);
 await sharp(bytes).extract({left,top,width,height}).png().toFile(output);
 const expected=await sharp(bytes).extract({left,top,width,height}).ensureAlpha().raw().toBuffer(),actual=await sharp(output).ensureAlpha().raw().toBuffer();
 if(!expected.equals(actual))throw new Error('Native prop pixels changed');
 const src='/game/clan-war/v235/terrain/'+entry.id.toLowerCase()+'.png';
 terrain.push({id:entry.id,src,width,height,pivot:entry.pivot,visibleBounds:entry.visibleBounds,classification:'existing-source-extraction',sourceLabel:entry.label});
 audit.push({src,source:entry.src,sourceRect:entry.sourceRect,sha256:hash(await fs.readFile(output)),sourcePixelsSha256:hash(expected),runtimePixelsSha256:hash(actual),pixelsUnchanged:true,generatedNewAsset:false});
}
await fs.writeFile(path.join(root,'app/game/data/clanWarVisualAssetsV235.json'),JSON.stringify({schema:'yautja.clan-war-visual-assets.v235',humanArtValidated:false,canonCertified:false,effects,terrain},null,2)+'\n');
await fs.writeFile(path.join(sourceRoot,'visual-extraction-audit.json'),JSON.stringify({schema:'yautja.clan-war-visual-extraction-audit.v235',files:audit},null,2)+'\n');
console.log(JSON.stringify({effects:effects.length,effectFrames:effects.reduce((n,e)=>n+e.frames.length,0),terrain:terrain.length,files:audit.length}));
