/** Non-mutating geometric study. Candidate is an explicitly recorded in-memory
 * renderer patch, not a claim that a new POV source or a played frame exists. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import sharp from 'sharp';
const root=process.cwd(),sourcePath='app/game/fps/fpsHandsV1.ts',source=await fs.readFile(sourcePath,'utf8');
const patches=[
 ['const shoulderPort=shoulderPorts[v.id];','const shoulderPort=shoulderPorts[v.id],framing=fpsCannonFramingV1(v,{width,height});'],
 ['a==="shoulder-cannon"?(shoulderPort?','a==="shoulder-cannon"?(framing?{...framing.origin}:shoulderPort?'],
 ['a==="shoulder-cannon"?.42','a==="shoulder-cannon"?(framing?.length??.42)'],
 ['shoulderPort?shoulderPort.roll*-shoulder:0','framing?.roll??(shoulderPort?shoulderPort.roll*-shoulder:0)'],
];
let candidate=source;
for(const[from,to]of patches){if(candidate.split(from).length!==2)throw Error('Study patch not unique: '+from);candidate=candidate.replace(from,to);}
candidate='import {fpsCannonFramingV1} from "./fpsCannonFramingV1";\n'+candidate;
async function moduleFor(contents){const result=await build({stdin:{contents,resolveDir:path.resolve(root,'app/game/fps'),loader:'ts'},bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent'});return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));}
const modules={before:await moduleFor(source),candidate:await moduleFor(candidate)};
const appearance={bodyMorphId:'classic',armorStyleId:'classic',presetId:'jungle-hunter'};
const models=[null,'jungle-plasmacaster','city-plasma-caster'];
const rows=[];const imageCache=new Map();
for(const[version,m]of Object.entries(modules))for(const modelId of models)for(const[width,height]of [[1280,720],[390,608],[390,844]])for(const aim of [{x:.5,y:.44},{x:.72,y:.39}]){
 const frame={appearance,weaponId:'plasma-caster',modelId,seconds:0,attack:0,charge:0,bladeExtension:1,aim:{...aim,depth:12},vanishingPoint:{x:.5,y:.44}};
 const layout=m.resolveFpsHandsLayoutV1(frame,width,height),item=layout.items[0];if(!item)throw Error('Missing source');
 const project=p=>m.projectFpsHandsPointV1(p,layout.camera),rear=project(item.boreRear),muzzle=project(item.muzzle),pivot=project(item.origin),quad=item.quad.map(project),target={x:aim.x*width,y:aim.y*height};
 const dx=muzzle.x-rear.x,dy=muzzle.y-rear.y;
 if(!imageCache.has(item.visual.src)){const raw=await sharp('public'+item.visual.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});imageCache.set(item.visual.src,raw);}
 const raw=imageCache.get(item.visual.src),cells=new Set(),visibleAlphaSamples=[];
 for(let y=0;y<raw.info.height;y+=3)for(let x=0;x<raw.info.width;x+=3){if(raw.data[(y*raw.info.width+x)*4+3]<128)continue;const p=project(item.sourcePoint(x,y));if(p&&p.x>=0&&p.x<width&&p.y>=0&&p.y<height){cells.add(Math.floor(p.x/4)+','+Math.floor(p.y/4));if(visibleAlphaSamples.length<30)visibleAlphaSamples.push({x,y,screen:{x:p.x,y:p.y}});}}
 const occupied=[...cells].map(cell=>cell.split(',').map(Number));const xs=occupied.map(p=>p[0]*4),ys=occupied.map(p=>p[1]*4);
 rows.push({version,modelId,visualId:item.visual.id,width,height,aim,target,pivot,rear,muzzle,quad,boreMissPixels:Math.abs(dx*(target.y-rear.y)-dy*(target.x-rear.x))/Math.hypot(dx,dy),
  sampledSilhouette:{method:'Opaque source pixels at stride3 projected into4×4 physical-pixel cells; numerical approximation, not renderer raster output',visibleCells:cells.size,occupiedViewportFraction:cells.size*16/(width*height),bounds:cells.size?{x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs)+4,height:Math.max(...ys)-Math.min(...ys)+4}:null,visibleAlphaSamples}});
}
const sha=s=>createHash('sha256').update(s).digest('hex');
const report={scope:'Counterfactual framing geometry only; sources and live renderer file are never mutated, no new image is produced',sourcePath,sourceSha256:sha(source),candidateSha256:sha(candidate),patches,rows};
await fs.writeFile('production/fps-grips-20261210/cannon/framing-study-03.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(rows.filter(x=>x.width===1280&&x.aim.x===.5).map(x=>({version:x.version,id:x.visualId,muzzle:x.muzzle,miss:x.boreMissPixels,fraction:x.sampledSilhouette.occupiedViewportFraction,bounds:x.sampledSilhouette.bounds})),null,2));
