#!/usr/bin/env node
/** Extract authored parts from native images. No generative painting, resampling, or inferred scale. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCitySupportV261, includeCitySupportKitsV261 } from './lib/modular-city-support-v261.mjs';
const sharp = (await import(process.env.YAUTJA_WEAPON_SHARP || 'sharp')).default;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = 'production/modular-weapons-20261207';
const check = process.argv.includes('--check');
const digest = value => createHash('sha256').update(value).digest('hex');
const specBytes=await readFile(path.join(root,folder,'spec.json'));
const spec=JSON.parse(specBytes.toString('utf8'));
const citySupport=await readCitySupportV261(root,sharp);
const safeId = /^[a-z0-9][a-z0-9-]*$/;
const finite = n => typeof n === 'number' && Number.isFinite(n);
const anchors=new Set(['hand-grip','wrist-blades','wrist-cannon','shoulder-cannon','gear-mount','companion','wrist-gauntlet','wrist-shield','articulated-arm']);
const states=new Set(['default','extended','folded','deployed','coiled','alternate']);
const bindings=new Set(['wristblades','plasma-caster','combistick','smart-disc','yautja-bow','sword','polearm','heavy-melee','rifle','energy-rifle','spear-gun','shuriken','hook','grappling-hook','whip','wrist-cannon','wrist-gauntlet','wrist-shield','articulated-arm','recon-drone']);
function safePath(relative) {
  if (typeof relative !== 'string' || path.isAbsolute(relative) || relative.split('/').some(s => !s || s === '..') || relative.includes('\\')) throw Error('Unsafe project path');
  return path.join(root, relative);
}
function contains(poly, x, y) {
  let inside = false;
  for (let i=0, j=poly.length-1; i<poly.length; j=i++) {
    const [xi,yi] = poly[i], [xj,yj] = poly[j];
    if (((yi>y)!==(yj>y)) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) inside=!inside;
  }
  return inside;
}
function selected(region, x, y) {
  if (region.type === 'remainder') return true;
  if (region.type === 'polygon') return contains(region.points,x,y);
  if (region.type === 'rect') return x>=region.x && x<region.x+region.width && y>=region.y && y<region.y+region.height;
  throw Error('Unknown extraction region');
}
async function output(relative, bytes) {
  const file = safePath(relative);
  if (check) {
    const current=await readFile(file);
    if (!current.equals(bytes)) throw Error('Stale output: '+relative);
  } else {
    await mkdir(path.dirname(file),{recursive:true});
    await writeFile(file,bytes);
  }
}
async function json(relative, value) { await output(relative,Buffer.from(JSON.stringify(value,null,2)+'\n')); }
const assets=[], entries=[], kits=[], report=[];
const ids=new Set();
const assetRecords=new Map(),entryRecords=new Map(),catalogueCache=new Map(),inspectionCache=new WeakMap();
const validId=value=>typeof value==='string'&&safeId.test(value);
function appendRecord(list, records, value, kind) {
  if(records.has(value.id)) {
    if(!isDeepStrictEqual(records.get(value.id),value))throw Error('Divergent compiled '+kind+': '+value.id);
    return;
  }
  records.set(value.id,value);list.push(value);
}
function uniqueRecords(rows, kind) {
  if(!Array.isArray(rows))throw Error('Invalid catalogue '+kind);
  const result=new Map();
  for(const row of rows) {
    if(!row||typeof row!=='object'||!validId(row.id)||result.has(row.id))throw Error('Ambiguous/invalid catalogue '+kind+': '+row?.id);
    result.set(row.id,row);
  }
  return result;
}
async function catalogueSource(relative) {
  if(!catalogueCache.has(relative)) {
    const bytes=await readFile(safePath(relative)),payload=JSON.parse(bytes.toString('utf8'));
    if(payload.schemaVersion!==1)throw Error('Invalid catalogue source schema');
    catalogueCache.set(relative,{entries:uniqueRecords(payload.entries,'entry'),assets:uniqueRecords(payload.assets,'asset'),sha256:digest(bytes)});
  }
  return catalogueCache.get(relative);
}
async function inspectCatalogueAsset(asset, known) {
  if(inspectionCache.has(asset)&&!known)return inspectionCache.get(asset);
  const pointValid=p=>p&&finite(p.x)&&finite(p.y)&&p.x>=0&&p.x<=asset.width&&p.y>=0&&p.y<=asset.height;
  const registration=asset.registration;
  if(asset.src!==`/assets/produced-arsenal/${asset.id}.png`||!Number.isInteger(asset.width)||!Number.isInteger(asset.height)
    ||asset.width<=0||asset.height<=0||!pointValid(asset.pivot)||asset.muzzle!==undefined&&!pointValid(asset.muzzle)
    ||asset.projectileRotationDegrees!==undefined&&!finite(asset.projectileRotationDegrees)
    ||!anchors.has(registration?.anchor)||!finite(registration?.rigPivot?.x)||!finite(registration?.rigPivot?.y)
    ||!finite(registration?.longSideRigPx)||registration.longSideRigPx<=0||!finite(registration.rotationDegrees)
    ||registration.status!=='working-placement'||registration.flipX!==undefined&&typeof registration.flipX!=='boolean'
    ||asset.artStatus!=='generated-unvalidated'||asset.canonicalFidelity!=='not-certified-1-to-1')throw Error('Invalid catalogue asset metadata: '+asset.id);
  const bytes=known?.bytes??await readFile(safePath('public'+asset.src));
  if(asset.sha256!==digest(bytes)||asset.bytes!==bytes.length)throw Error('Catalogue asset bytes differ: '+asset.id);
  const decoded=known??await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height}=decoded.info;
  if(asset.width!==width||asset.height!==height)throw Error('Catalogue asset dimensions differ: '+asset.id);
  let x0=width,y0=height,x1=-1,y1=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(decoded.data[(y*width+x)*4+3]>=128){
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  if(x1<0||!isDeepStrictEqual(asset.bounds,{x:x0,y:y0,width:x1-x0+1,height:y1-y0+1}))throw Error('Catalogue asset bounds differ: '+asset.id);
  inspectionCache.set(asset,bytes);return bytes;
}
const sourceCache=new Map();
const neededMasters=new Set(spec.weapons.filter(w=>w.sourceParts).map(w=>w.sourceParts.modelId));
for (const weapon of spec.weapons) {
  if (!safeId.test(weapon.id) || ids.has(weapon.id)) throw Error('Invalid/duplicate weapon: '+weapon.id);
  ids.add(weapon.id);
  const modelId=weapon.modelId??weapon.id, reuse=weapon.catalogueSource!==undefined;
  if(!validId(modelId)||!reuse&&modelId!==weapon.id)throw Error('A distinct modelId requires catalogueSource: '+weapon.id);
  if(reuse&&(weapon.sourceParts||weapon.views?.length||weapon.projectileAssetId))throw Error('Catalogue reuse cannot redefine source views: '+weapon.id);
  if (!weapon.sourceUrls?.length) throw Error('Missing reference: '+weapon.id);
  if(!anchors.has(weapon.registration?.anchor)||!states.has(weapon.state??'default'))throw Error('Invalid runtime registration/state: '+weapon.id);
  if(!bindings.has(weapon.binding))throw Error('Invalid weapon family: '+weapon.id);
  let sourceBytes;
  if(weapon.sourceParts){
    const parent=sourceCache.get(weapon.sourceParts.modelId);
    if(!parent||!Array.isArray(weapon.sourceParts.partIds)||!weapon.sourceParts.partIds.length)throw Error('Missing component master: '+weapon.id);
    const indices=weapon.sourceParts.partIds.map(id=>parent.partIds.indexOf(id));
    if(indices.some(i=>i<0)||new Set(indices).size!==indices.length)throw Error('Invalid source component: '+weapon.id);
    const chosen=new Set(indices),raw=Buffer.alloc(parent.data.length);
    for(let i=0;i<parent.owners.length;i++)if(chosen.has(parent.owners[i]))parent.data.copy(raw,i*4,i*4,i*4+4);
    sourceBytes=await sharp(raw,{raw:{width:parent.width,height:parent.height,channels:4}}).png({compressionLevel:9,adaptiveFiltering:false}).toBuffer();
    await output(weapon.source,sourceBytes);
  }else sourceBytes=await readFile(safePath(weapon.source));
  const {data,info}=await sharp(sourceBytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height}=info;
  let minX=width,minY=height,maxX=-1,maxY=-1,visible=0,clear=0;
  let solidMinX=width,solidMinY=height,solidMaxX=-1,solidMaxY=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=data[(y*width+x)*4+3];
    if(a){visible++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}else clear++;
    if(a>=128){solidMinX=Math.min(solidMinX,x);solidMaxX=Math.max(solidMaxX,x);solidMinY=Math.min(solidMinY,y);solidMaxY=Math.max(solidMaxY,y);}
  }
  if(!visible || !clear || solidMaxX<0)throw Error('Empty or nontransparent master: '+weapon.id);
  // Catalogue placement uses the established alpha>=128 silhouette contract.
  // Extraction below still preserves every native pixel with alpha>0, including fringes.
  const bounds={x:solidMinX,y:solidMinY,width:solidMaxX-solidMinX+1,height:solidMaxY-solidMinY+1};
  const pointValid=p=>p&&finite(p.x)&&finite(p.y)&&p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height;
  if(!pointValid(weapon.pivot)||weapon.muzzle&&!pointValid(weapon.muzzle))throw Error('Bad grip/muzzle '+weapon.id);
  const src='/assets/produced-arsenal/'+weapon.id+'.png';
  let asset;
  if(reuse) {
    const catalogue=await catalogueSource(weapon.catalogueSource),entry=catalogue.entries.get(modelId);
    asset=catalogue.assets.get(weapon.id);
    if(!entry||!asset||entry.binding?.kind!=='weapon'||entry.binding.id!==weapon.binding||!Array.isArray(entry.visuals))throw Error('Missing/mismatched catalogue identity: '+weapon.id);
    const references=entry.visuals.map(view=>view.assetId);
    if(new Set(references).size!==references.length||!references.includes(weapon.id)
      ||!entry.visuals.some(view=>view.assetId===entry.defaultAssetId&&view.role==='main')
      ||entry.visuals.some(view=>!catalogue.assets.has(view.assetId)||!states.has(view.state))
      ||weapon.state!==undefined&&!entry.visuals.some(view=>view.assetId===weapon.id&&view.state===weapon.state))throw Error('Ambiguous/missing catalogue view: '+weapon.id);
    if(!isDeepStrictEqual(asset.pivot,weapon.pivot)||!isDeepStrictEqual(asset.registration,weapon.registration)
      ||!isDeepStrictEqual(asset.muzzle,weapon.muzzle)||asset.projectileRotationDegrees!==weapon.projectileRotationDegrees)throw Error('Catalogue pivot/registration differs: '+weapon.id);
    // Reuse every referenced record verbatim. Companions remain visuals of this
    // model, and a second state may add a kit without adding an inventory item.
    for(const visualId of references) {
      const record=catalogue.assets.get(visualId);
      const bytes=await inspectCatalogueAsset(record,visualId===weapon.id?{bytes:sourceBytes,data,info}:undefined);
      appendRecord(assets,assetRecords,record,'asset');
      await output('public'+record.src,bytes);
    }
    appendRecord(entries,entryRecords,entry,'entry');
  } else {
  asset={id:weapon.id,src,width,height,bounds,pivot:weapon.pivot,
    ...(weapon.muzzle?{muzzle:weapon.muzzle}:{}),pivotStatus:'inspected-master-pixel-registration',
    ...(finite(weapon.projectileRotationDegrees)?{projectileRotationDegrees:weapon.projectileRotationDegrees}:{}),
    registration:weapon.registration,sha256:digest(sourceBytes),bytes:sourceBytes.length,
    referenceIds:weapon.referenceIds??[weapon.id+'-reference'],sourceUrls:weapon.sourceUrls,
    revisionOf:null,artStatus:'generated-unvalidated',canonicalFidelity:'not-certified-1-to-1'};
  appendRecord(assets,assetRecords,asset,'asset');
  await output('public'+src,sourceBytes);
  const views=[{assetId:weapon.id,role:'main',state:weapon.state??'default'}];
  if(weapon.projectileAssetId)views.push({assetId:weapon.projectileAssetId,role:'projectile',state:'default'});
  for(const view of weapon.views??[]) {
    if(!safeId.test(view.id)||ids.has(view.id))throw Error('Invalid alternative view');
    if(!states.has(view.state)||view.registration&&!anchors.has(view.registration.anchor))throw Error('Invalid alternative view state/anchor');
    ids.add(view.id);
    const bytes=await readFile(safePath(view.source));
    const decoded=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const vw=decoded.info.width,vh=decoded.info.height;let x0=vw,y0=vh,x1=-1,y1=-1;
    for(let y=0;y<vh;y++)for(let x=0;x<vw;x++)if(decoded.data[(y*vw+x)*4+3]>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    if(x1<0)throw Error('Empty alternative view');
    const viewSrc='/assets/produced-arsenal/'+view.id+'.png';
    appendRecord(assets,assetRecords,{...asset,id:view.id,src:viewSrc,width:vw,height:vh,bounds:{x:x0,y:y0,width:x1-x0+1,height:y1-y0+1},
      pivot:view.pivot,registration:view.registration??asset.registration,sha256:digest(bytes),bytes:bytes.length},'asset');
    await output('public'+viewSrc,bytes);
    views.push({assetId:view.id,role:'main',state:view.state});
  }
  appendRecord(entries,entryRecords,{id:weapon.id,label:weapon.label,family:weapon.family,character:weapon.character,
    binding:{kind:'weapon',id:weapon.binding},referenceIds:asset.referenceIds,sourceUrls:weapon.sourceUrls,
    defaultAssetId:weapon.id,visuals:views,
    grouping:'Arme distincte ; les pièces articulées partagent son identité et son échelle.',
    note:weapon.note,artStatus:'generated-unvalidated',canonicalFidelity:'not-certified-1-to-1',
    balanceSource:'la-longue-chasse-game-design'},'entry');
  }
  if(!weapon.parts?.length){report.push({id:weapon.id,parts:0,status:'whole-only',nativeSha256:asset.sha256});continue;}
  const definitions=weapon.parts;
  const names=new Set();
  for(const p of definitions){
    if(!safeId.test(p.id)||names.has(p.id)||!pointValid(p.pivot))throw Error('Invalid part '+weapon.id+':'+p.id);
    names.add(p.id);
    if(p.parentId&&!names.has(p.parentId))throw Error('Parent must precede child '+p.id);
    if((p.joint?.openDegrees??0)!==0)throw Error('Rest pose must reproduce native master: '+weapon.id+':'+p.id);
  }
  if(definitions.filter(p=>p.region.type==='remainder').length!==1)throw Error('Require one remainder '+weapon.id);
  const remainder=definitions.findIndex(p=>p.region.type==='remainder');
  const owners=new Int16Array(width*height).fill(-1);
  const extents=definitions.map(()=>({minX:width,minY:height,maxX:-1,maxY:-1,pixels:0}));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(!data[(y*width+x)*4+3])continue;
    const matched=definitions.findIndex(p=>p.region.type!=='remainder'&&selected(p.region,x+.5,y+.5));
    const owner=matched<0?remainder:matched;
    if(owner<0)throw Error('Unassigned pixel');
    owners[y*width+x]=owner;
    const b=extents[owner];b.minX=Math.min(b.minX,x);b.maxX=Math.max(b.maxX,x);b.minY=Math.min(b.minY,y);b.maxY=Math.max(b.maxY,y);b.pixels++;
  }
  const parts=[];
  const reconstructed=Buffer.alloc(data.length);
  for(let i=0;i<definitions.length;i++){
    const p=definitions[i],b=extents[i];
    if(!b.pixels)throw Error('Empty part '+weapon.id+':'+p.id);
    const pw=b.maxX-b.minX+1,ph=b.maxY-b.minY+1,raw=Buffer.alloc(pw*ph*4);
    for(let y=b.minY;y<=b.maxY;y++)for(let x=b.minX;x<=b.maxX;x++)if(owners[y*width+x]===i){
      const source=(y*width+x)*4,offset=((y-b.minY)*pw+x-b.minX)*4;
      data.copy(raw,offset,source,source+4);data.copy(reconstructed,source,source,source+4);
    }
    const png=await sharp(raw,{raw:{width:pw,height:ph,channels:4}}).png({compressionLevel:9,adaptiveFiltering:false}).toBuffer();
    const partSrc='/assets/modular-weapons/'+weapon.id+'/'+p.id+'.png';
    await output('public'+partSrc,png);
    parts.push({id:p.id,label:p.label,parentId:p.parentId??null,src:partSrc,
      sourceRect:{x:b.minX,y:b.minY,width:pw,height:ph},pivot:p.pivot,
      joint:p.joint??{type:'fixed'},z:p.z??i,role:p.role??'body',
      sha256:digest(png),bytes:png.length,visiblePixels:b.pixels});
  }
  let maxAlphaError=0,maxVisibleChannelError=0;
  for(let i=0;i<data.length;i+=4){
    maxAlphaError=Math.max(maxAlphaError,Math.abs(data[i+3]-reconstructed[i+3]));
    if(data[i+3])for(let c=0;c<3;c++)maxVisibleChannelError=Math.max(maxVisibleChannelError,Math.abs(data[i+c]-reconstructed[i+c]));
  }
  if(maxAlphaError||maxVisibleChannelError)throw Error('Reassembly differs: '+weapon.id);
  if(neededMasters.has(weapon.id))sourceCache.set(weapon.id,{data,width,height,owners,partIds:definitions.map(p=>p.id)});
  kits.push({id:weapon.id,modelId,visualId:weapon.id,width,height,sourceScale:1,
    masterSrc:src,masterSha256:asset.sha256,sourcePixelUnit:'native-pixel',
    includesMount:!!weapon.includesMount,includesHousing:!!weapon.includesHousing,
    sourceView:weapon.sourceView??'side-orthographic-candidate',
    ...(weapon.sourceParts?{sourceMasterId:weapon.sourceParts.modelId,sourcePartIds:weapon.sourceParts.partIds}:{}),
    hiddenSurfaceStatus:weapon.hiddenSurfaceStatus??'not-visible-in-master',
    artStatus:'generated-unvalidated',canonicalFidelity:'not-certified-1-to-1',
    maxAlphaError,maxVisibleChannelError,parts});
  report.push({id:weapon.id,parts:parts.length,status:'extracted-same-scale',nativeSha256:asset.sha256,
    visiblePixels:visible,transparentPixels:clear,maxAlphaError,maxVisibleChannelError,
    touchesImageEdge:minX===0||minY===0||maxX===width-1||maxY===height-1});
}
await json(folder+'/compiled-arsenal.json',{schemaVersion:1,assets,entries});
const installedKits=includeCitySupportKitsV261(kits,citySupport);
await json('app/game/data/modularWeaponKits.json',{schemaVersion:1,kits:installedKits});
await json(folder+'/verification.json',{schemaVersion:1,source:'spec.json',sourceSha256:digest(specBytes),
  weapons:entries.length,kits:kits.length,parts:kits.reduce((n,k)=>n+k.parts.length,0),
  meaning:'Pixel-identical reassembly and common source scale; does not certify canonical proportions or unseen surfaces.',items:report,
  ...(catalogueCache.size?{catalogueSources:[...catalogueCache].map(([source,value])=>({source,sha256:value.sha256}))}:{})});
console.log(JSON.stringify({checked:check,weapons:entries.length,kits:installedKits.length,
  historicalKits:kits.length,parts:installedKits.reduce((n,k)=>n+k.parts.length,0),citySupport:citySupport.nativeVerification}));
