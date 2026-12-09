#!/usr/bin/env node
/** Small UI previews only. Native PNGs and modular part geometry remain unchanged. */
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const check=process.argv.includes('--check');
const folder=path.join(root,'public/assets/produced-arsenal/previews');
const catalogue=JSON.parse(await readFile(path.join(root,'app/game/data/producedArsenal.json'),'utf8'));
const sha256=b=>createHash('sha256').update(b).digest('hex');
const records=[];
if(!check)await mkdir(folder,{recursive:true});
for(const asset of catalogue.assets){
  if(!/^[a-z0-9][a-z0-9-]*$/.test(asset.id))throw Error('Unsafe preview identity: '+asset.id);
  const native=await readFile(path.join(root,'public'+asset.src));
  const {data,info}=await sharp(native).resize({width:512,height:512,fit:'inside',withoutEnlargement:true})
    .webp({quality:90,alphaQuality:100,effort:4}).toBuffer({resolveWithObject:true});
  const filename=asset.id+'.webp',destination=path.join(folder,filename);
  if(check){if(!(await readFile(destination)).equals(data))throw Error('Stale preview: '+filename);}
  else await writeFile(destination,data);
  records.push({id:asset.id,src:'/assets/produced-arsenal/previews/'+filename,nativeSrc:asset.src,
    width:info.width,height:info.height,nativeSha256:sha256(native),sha256:sha256(data)});
}
const expected=new Set(records.map(r=>path.basename(r.src)));
const extra=(await readdir(folder)).filter(f=>f.endsWith('.webp')&&!expected.has(f));
if(extra.length)throw Error('Unregistered preview files: '+extra.join(', '));
const manifest=Buffer.from(JSON.stringify({schemaVersion:1,purpose:'Reduced catalogue cards only; use nativeSrc for animation, full inspection and downloads.',maxSidePx:512,assets:records},null,2)+'\n');
const manifestPath=path.join(folder,'manifest.json');
if(check){if(!(await readFile(manifestPath)).equals(manifest))throw Error('Stale preview manifest');}
else await writeFile(manifestPath,manifest);
console.log(JSON.stringify({checked:check,previews:records.length,maxSidePx:512,
  decodedMiB:Number((records.reduce((n,r)=>n+r.width*r.height*4,0)/2**20).toFixed(2)),nativePNGsModified:0}));
