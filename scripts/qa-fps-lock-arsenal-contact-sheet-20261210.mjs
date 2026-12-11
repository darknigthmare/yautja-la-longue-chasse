/** Mechanical QA contact sheets; raw source PNGs remain unchanged and authoritative. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url)),proofRoot=path.join(root,'production/fps-lock-arsenal-20261210');
assert.ok(process.env.FPS_FAMILIES_INPUT,'Pass the exact families report directory');
const input=path.resolve(root,process.env.FPS_FAMILIES_INPUT),out=path.resolve(root,process.env.FPS_FAMILIES_PREVIEW_OUTPUT??path.join(proofRoot,'previews',path.basename(input)));
assert.ok(input.startsWith(proofRoot+path.sep)&&out.startsWith(proofRoot+path.sep));
const report=JSON.parse(await fs.readFile(path.join(input,'browser-report.json'),'utf8'));
assert.equal(report.galleryScope,'families');const rows=report.captures.filter(c=>c.observation?.resolved);
assert.equal(rows.length,26,'Exactly20 playable weapon and6gear presentation PNGs are expected');
const weapons=rows.filter(c=>c.observation.item.kind==='weapon'),gear=rows.filter(c=>c.observation.item.kind==='gear');assert.equal(weapons.length,20);assert.equal(gear.length,6);
const groups=[['weapons-1',weapons.slice(0,10)],['weapons-2',weapons.slice(10)],['gear',gear]];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
await fs.mkdir(out,{recursive:true});const sheets=[];
for(const[name,group]of groups){
  const tileWidth=480,tileHeight=270,gap=12,caption=46,header=76,cols=2,rows=Math.ceil(group.length/cols),width=cols*tileWidth+(cols+1)*gap,height=header+rows*(tileHeight+caption+gap)+gap;
  const layers=[],sources=[];let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><style>text{font-family:DejaVu Sans, sans-serif;fill:#edf3e6} .sub{fill:#b9c9b8}</style><text x="12" y="27" font-size="20">QA · GALERIE TECHNIQUE · ${escape(name)}</text><text x="12" y="52" font-size="14" class="sub">Présentations statiques, sans attaques ni équipement accordé. Voir les PNG bruts.</text>`;
  for(let index=0;index<group.length;index++){
    const record=group[index],file=path.join(input,record.file),bytes=await fs.readFile(file);assert.equal(sha(bytes),record.sha256);const info=await sharp(bytes).metadata(),left=gap+(index%cols)*(tileWidth+gap),top=header+Math.floor(index/cols)*(tileHeight+caption+gap);
    const thumbnail=await sharp(bytes).resize(tileWidth,tileHeight,{fit:'contain',background:'#13201d'}).png().toBuffer();layers.push({input:thumbnail,left,top});
    const pixelCount=record.observation.itemPixelDifference.pixels;svg+=`<text x="${left}" y="${top+tileHeight+20}" font-size="15">${escape(record.observation.selected)}</text><text x="${left}" y="${top+tileHeight+39}" font-size="13" class="sub">Objet visible : ${pixelCount} pixels différents · modèle natif</text>`;
    sources.push({file:path.relative(root,file),sha256:sha(bytes),width:info.width,height:info.height,previewRect:{left,top,width:tileWidth,height:tileHeight},scale:tileWidth/info.width,selected:record.observation.selected,itemPixels:pixelCount});
  }
  svg+='</svg>';layers.push({input:Buffer.from(svg),left:0,top:0});const bytes=await sharp({create:{width,height,channels:4,background:'#08110e'}}).composite(layers).png().toBuffer(),file=path.join(out,'families-'+name+'.png');await fs.writeFile(file,bytes);sheets.push({file:path.relative(root,file),sha256:sha(bytes),bytes:bytes.length,width,height,sources});
}
const manifest={schema:1,createdAt:new Date().toISOString(),kind:'mechanical-qa-preview-derivatives',sourceReport:path.relative(root,path.join(input,'browser-report.json')),sourceRawCount:rows.length,method:'Exact raw PNGs checked by SHA256, uniformly reduced into labelled contact sheets. No generated content, repainting, stretching, gameplay change or editing of the raw images.',scriptSha256:sha(await fs.readFile(new URL(import.meta.url))),sheets};
await fs.writeFile(path.join(out,'contact-sheets.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({sourceRawCount:26,sheets:sheets.map(s=>s.file),manifest:path.relative(root,path.join(out,'contact-sheets.json'))},null,2));
