/** User-requested deterministic cutting of generated modular sheets; no repainting or alpha replacement. */
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(root, 'art-source/homeworld-instances-v241');
const outputRoot = path.join(root, 'public/game/homeworld/instances-v241');
const sha = data => createHash('sha256').update(data).digest('hex');
const groups = [
  { sheet: 'clan-components.png', ids: ['basalt-plinth','rear-wall','gate-left','gate-right','gate-lintel','watchtower','side-wall','roof-canopy','brazier','cistern','workbench','memory-stele'],
    widths: [400,360,150,150,420,230,220,400,70,140,120,95],
    rows: [{top:0,bottom:369,x:[0,384,790,1090,1448]}, {top:369,bottom:712,x:[0,402,740,1040,1448]}, {top:712,bottom:1086,x:[0,360,728,1090,1448]}] },
  { sheet: 'cave-components.png', ids: ['cavern-floor','cavern-wall','cavern-corner','entrance-left','entrance-right','entrance-lintel','stone-stair','stone-bridge','stalagmites','crystal-cluster','thermal-vent','ancient-door'],
    widths: [500,440,300,240,240,560,240,320,120,80,100,220],
    rows: [{top:0,bottom:362,x:[0,362,724,1086,1448]}, {top:362,bottom:724,x:[0,362,724,1086,1448]}, {top:724,bottom:1086,x:[0,362,724,1086,1448]}] },
];
const manifest = { version:241, generationMode:'builtin-imagegen', transformation:'rectangular-crop-and-transparent-padding-only',
  sourcePixelsPreserved:true, runtimeEncoding:'lossless-webp', humanArtisticValidation:false, canon1to1Validated:false,
  loreStatus:'game-original-yautja-inspired-adaptation-of-existing-game-assets', sheets:[], assets:[] };
const runtime = {version:241,assets:{}};
await mkdir(outputRoot,{recursive:true});
for (const group of groups) {
  const original = await readFile(path.join(sourceRoot,group.sheet));
  const metadata = await sharp(original).metadata();
  if(metadata.width!==1448||metadata.height!==1086||!metadata.hasAlpha)throw Error('Unexpected source dimensions/alpha: '+group.sheet);
  manifest.sheets.push({file:'art-source/homeworld-instances-v241/'+group.sheet,width:metadata.width,height:metadata.height,sha256:sha(original),bytes:original.length});
  for(let i=0;i<group.ids.length;i++) {
    const id=group.ids[i], row=group.rows[Math.floor(i/4)], col=i%4;
    const crop={left:row.x[col],top:row.top,width:row.x[col+1]-row.x[col],height:row.bottom-row.top};
    const buffer=await sharp(original).extract(crop).extend({top:16,bottom:16,left:16,right:16,background:{r:0,g:0,b:0,alpha:0}}).webp({lossless:true,effort:6}).toBuffer();
    const {data,info}=await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let left=info.width,top=info.height,right=-1,bottom=-1,visible=0,transparent=0,edge=0;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
      const a=data[(y*info.width+x)*info.channels+3];
      if(a===0)transparent++;if(a>32){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
      if(a>200){visible++;if(x===0||y===0||x===info.width-1||y===info.height-1)edge++;}
    }
    if(visible<500||transparent<info.width*info.height*.15||edge)throw Error('Inadequate independent sprite: '+id);
    const isGround=id==='basalt-plinth'||id==='cavern-floor';
    const asset={src:'/game/homeworld/instances-v241/'+id+'.webp',sourceWidth:info.width,sourceHeight:info.height,
      pivotX:(left+right)/2/info.width,pivotY:(isGround?(top+bottom)/2:bottom)/info.height,
      drawWidthWorld:group.widths[i],artisticStatus:'generated-awaiting-human-review'};
    runtime.assets[id]=asset;
    await writeFile(path.join(outputRoot,id+'.webp'),buffer);
    manifest.assets.push({id,...asset,sheet:group.sheet,crop,padding:16,alpha:{visibleAbove200:visible,transparentPixels:transparent,opaqueEdgePixels:edge,boundsAbove32:{left,top,right,bottom}},bytes:buffer.length,sha256:sha(buffer)});
  }
}
await writeFile(path.join(root,'app/game/data/homeworldInstanceArtV241.json'),JSON.stringify(runtime,null,2)+'\n');
await writeFile(path.join(sourceRoot,'catalogue.json'),JSON.stringify(manifest,null,2)+'\n');
await writeFile(path.join(outputRoot,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({sprites:manifest.assets.length,sourceSheets:manifest.sheets.length,runtimeBytes:manifest.assets.reduce((n,a)=>n+a.bytes,0),transparentUnclipped:manifest.assets.every(a=>a.alpha.opaqueEdgePixels===0)},null,2));
