/**
 * Chromium, same static inputs on f8f9f64e and the workspace. Reuses the
 * reference fixture's actual painter, image observer and numerical controls.
 * No game state, shots, locks, item grants, gameplay or artistic certification.
 *
 * node scripts/qa-fps-field-20261212.mjs [--before] [--family=classic] [--save=qa]
 * The default is a diagnostic run in a fresh temp directory. --save=qa
 * requires both passes, a complete manifest and a new destination.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir='production/fps-field-20261212';
const script='scripts/qa-fps-field-20261212.mjs';
const fixture='tests/browser/fps-reference-20261212.fixture.tsx';
const base='f8f9f64e534a2c87f97cf7a6aa39db0001e721fe';
const registryPath='app/game/data/fpsReferenceViewmodelsV1.json';
const manifestPath=dir+'/generated-assets.json';
const prefix='/game/assets/fps/field-v3/';
const beforeOnly=process.argv.includes('--before');
const save=process.argv.find(s=>s.startsWith('--save='))?.slice(7);
const focus=process.argv.find(s=>s.startsWith('--family='))?.slice(9);
if(save!==undefined){
  assert.match(save,/^[a-z0-9][a-z0-9-]*$/);
  assert.ok(!beforeOnly&&!focus,'Evidence requires both passes and all families');
}
const output=save?path.join(root,dir,save):await mkdtemp(path.join(tmpdir(),'llc-fps-field-'));
console.log('Output',output);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:['ignore','pipe','pipe'],maxBuffer:40*1024*1024});
const read=relative=>readFile(path.join(root,relative));
const gitFiles=new Map(git('ls-tree','-rz',base,'--',fixture,'app/game','public/assets','public/game/assets','public/game/amengi-v1','package.json','package-lock.json')
  .toString().split('\0').filter(Boolean).map(line=>{const [info,file]=line.split('\t');return [file,info.split(' ')[2]];}));
const formats={'reference-4x3':[640,480],desktop:[1280,720],'portrait-tall':[390,844]};
const familyNames={classic:'Classic',avp:'AvP',feral:'Feral'};
const allFamilies=Object.keys(familyNames);
if(focus!==undefined)assert.ok(allFamilies.includes(focus));
const families=focus?[focus]:allFamilies;
const beforeEntries=JSON.parse(git('cat-file','blob',gitFiles.get(registryPath))).entries;
const registry=await read(registryPath);
const entries=JSON.parse(registry).entries;
const field=entries.filter(e=>e.src.startsWith(prefix));
const newArt=new Map();
let manifest;
try{manifest=await read(manifestPath);}
catch(error){if(save||error.code!=='ENOENT')throw error;}
if(manifest){
  const data=JSON.parse(manifest);
  assert.equal(data.sourceCommit,base);
  for(const entry of data.entries){
    assert.match(entry.src,/^\/game\/assets\/fps\/field-v3\/(classic|avp|feral)-[a-z0-9-]+\.png$/);
    assert.ok(!newArt.has(entry.src),'Duplicate '+entry.src);
    newArt.set(entry.src,entry);
  }
}
const fieldTypes={
  rest:['Lames rentrées','weapon:wristblades','folded'],
  jungle:['Gantelet · Jungle Hunter','model:jungle-wrist-gauntlet'],
  'jungle-open':['Gantelet ouvert · Jungle Hunter','model:jungle-wrist-gauntlet','deployed'],
  shield:['Bouclier · Feral','model:feral-wrist-shield'],
  'shield-folded':['Bouclier replié · Feral','model:feral-wrist-shield','folded'],
  assassin:['Canon de poignet · Assassin','model:assassin-wrist-cannon-neca'],
  'city-launcher':['Lanceur de poignet · City Hunter','model:city-wrist-launcher-phg'],
  'city-net':['Lance-filet · City Hunter','model:city-net-launcher'],
  alpha:['Shuriken en os · Alpha','model:alpha-bone-shuriken'],
  'wolf-star':['Shuriken · Wolf','model:wolf-shuriken-avpr'],
  spear:['Lance · Ahab','model:ahab-spear'],
};
const fieldModes={
  rest:'wrist-rest',jungle:'wrist-gauntlet','jungle-open':'wrist-gauntlet',
  shield:'wrist-shield','shield-folded':'wrist-shield',assassin:'wrist-cannon',
  'city-launcher':'wrist-cannon','city-net':'netgun',alpha:'shuriken','wolf-star':'shuriken',spear:'polearm',
};
const prior={
  burner:'weapon:rifle',computer:'weapon:plasma-caster',wristblades:'weapon:wristblades',medicomp:'weapon:wristblades',
  combi:'weapon:combistick',disc:'weapon:smart-disc',sword:'weapon:sword',netgun:'gear:netgun',
  ahab:'model:ahab-engineer-gun',wolf:'model:wolf-plasma-pistol-avpr',net:'model:net-gun-phg',
  scarface:'model:scarface-spear-gun',bolter:'weapon:spear-gun',
};
const fieldPath=(family,type)=>prefix+family+'-'+type+'.png';
const cases=[];
function addCase(type,label,selected,state,action,refs){
  const aimed=['assassin','city-launcher','city-net'].includes(type)||!!refs[0]?.sourceBore;
  for(const ref of refs){
    assert.equal(!!ref.sourceBore,aimed,'Inconsistent or missing axis '+ref.src);
    assert.ok(ref.states.includes(state)||action==='heal','Unregistered state '+state+' for '+ref.src);
  }
  cases.push({type,label,selected,state,action,aimed,checkManual:aimed||['computer','jungle','jungle-open'].includes(type),
    sources:Object.fromEntries(refs.map(e=>[e.family,e.src]))});
}
// Keep all prior composites under the same format and grip checks. Every
// registered sight and body-anchored computer also gets manual aim.
for(const [type,selected] of Object.entries(prior)){
  const refs=beforeEntries.filter(e=>e.id.includes('-reference-'+type+'-v'));
  assert.equal(refs.length,allFamilies.length,type);
  addCase(type,type,selected,['wristblades','medicomp'].includes(type)?'extended':'default',
    type==='computer'?'charge':type==='medicomp'?'heal':'idle',refs);
}
const currentTypes=new Set(field.map(e=>e.src.slice((prefix+e.family+'-').length,-4)));
const known=Object.keys(fieldTypes);
if(save)for(const type of known)assert.ok(currentTypes.has(type),'Missing field family '+type);
const activeTypes=[...known.filter(type=>!field.length||currentTypes.has(type)),...[...currentTypes].filter(type=>!known.includes(type)).sort()];
for(const type of activeTypes){
  const refs=field.filter(e=>e.src===fieldPath(e.family,type));
  if(field.length){
    assert.deepEqual(refs.map(e=>e.family).sort(),[...allFamilies].sort(),type);
    for(const entry of refs){
      const recorded=newArt.get(entry.src);
      assert.ok(recorded,'Unlisted field art '+entry.src);
      assert.equal(entry.mode,fieldModes[type]??recorded.mode,entry.src);
      if(recorded.mode)assert.equal(recorded.mode,entry.mode,entry.src);
      assert.deepEqual([recorded.family,recorded.sha256,recorded.width,recorded.height],
        [entry.family,entry.sourceSha256,entry.width,entry.height],entry.src);
    }
  }
  const record=newArt.get(refs[0]?.src);
  const [label,selected,state='default']=fieldTypes[type]??[type,'model:'+record.modelId,refs[0].states[0]];
  if(record?.modelId)assert.equal('model:'+record.modelId,selected,type);
  addCase(type,label,selected,state,'idle',refs);
}
if(save){
  assert.deepEqual([...newArt.keys()].sort(),field.map(e=>e.src).sort());
  assert.equal(new Set([...newArt.values()].map(e=>e.sha256)).size,newArt.size,'Duplicate art bytes');
}
const report={schema:1,baseline:base,head:git('rev-parse','HEAD').toString().trim(),scriptSha256:sha(await read(script)),fixture,
  registrySha256:sha(registry),manifestSha256:manifest?sha(manifest):null,
  scope:'Static renderer on neutral background. Manual reticle at 72% / 39% without lock. No native action, gameplay or artistic certification.',
  startedAt:new Date().toISOString(),formats,families,cases,runs:{},sheets:[],errors:[],passed:false};
const captures=new Map();
const keyFor=(phase,family,type,format='reference-4x3',aim='rest')=>[phase,family,type,format,aim].join('/');
// Independently clip each projected wrist boundary against the padded
// viewport. A cut may pass around a corner and cross two adjacent edges.
function outside(a,b,w,h,margin){
  let low=0,high=1;
  for(const [key,limit] of [['x',w],['y',h]]){
    const change=b[key]-a[key];
    if(change===0){
      if(a[key]< -margin||a[key]>limit+margin)return true;
      continue;
    }
    const from=(-margin-a[key])/change,to=(limit+margin-a[key])/change;
    low=Math.max(low,Math.min(from,to));
    high=Math.min(high,Math.max(from,to));
  }
  return high<low;
}
function inspect(sample,expected){
  const {width:w,height:h,foreground:f,resolved,paintReceipt,draws}=sample;
  assert.ok(resolved);
  if(sample.selected.startsWith('model:'))assert.equal(resolved.modelId,sample.selected.slice(6));
  else assert.equal(resolved.id,sample.selected.split(':')[1]);
  if(sample.requestedState!=='default')assert.equal(resolved.resolvedState,sample.requestedState);
  assert.deepEqual([w,h],formats[sample.format]);
  assert.ok(sample.assets.every(a=>a.ready));
  assert.equal(sample.sameFrameControl.differentPixels,0);
  assert.ok(sample.foregroundPixelDifference.pixels>0,'Missing foreground or native item pixels');
  const target=sample.aim==='manual'?[.72*w,.39*h]:[.5*w,.44*h];
  assert.ok(Math.hypot(sample.aimPixels.x-target[0],sample.aimPixels.y-target[1])<1e-6,'Wrong reticle');
  if(!expected){
    assert.ok(!f,'Unexpected fallback source '+f?.src);
    assert.equal(paintReceipt.foregroundDrawn,false);
    assert.ok(draws.some(draw=>sample.itemLayouts.some(layout=>layout.src===draw.src||
      draw.src.startsWith('/assets/modular-weapons/'+layout.id+'/'))),'Expected native draw');
    return;
  }
  assert.equal(f?.src,expected.src);
  assert.equal(f.id,expected.id);
  assert.equal(f.mode,expected.mode);
  assert.equal(f.framingStatus,'ready','Unresolved foreground');
  assert.equal(paintReceipt.foregroundDrawn,true);
  assert.equal(paintReceipt.foregroundSrc,f.src);
  assert.equal(paintReceipt.foregroundId,f.id);
  assert.ok(draws.length>0&&draws.every(draw=>draw.src===f.src),'Unexpected overlay');
  assert.ok(draws.some(draw=>draw.crop.every((v,i)=>v===expected.crop[i])));
  assert.deepEqual([...f.sourceVisualIds].sort(),[...resolved.visualIds].sort());
  assert.deepEqual(f.hands.map(h=>h.side).sort(),['left','right']);
  assert.deepEqual(f.aimPixels,sample.aimPixels);
  assert.deepEqual(f.sourceBore,expected.sourceBore??null);
  const margin=8*Math.min(w/390,h/520)-1e-5;
  for(const {side,grip,cutBoundary:cut} of f.hands){
    assert.ok(grip.x>margin&&grip.x<w-margin&&grip.y>margin&&grip.y<h-margin,side+' grip outside');
    assert.ok(cut.length>=2&&cut.slice(1).every((p,i)=>outside(cut[i],p,w,h,margin)),side+' arm cut');
  }
  if(f.mode==='wrist-computer')assert.equal(sample.hud.bar?.ratio,.75);
  if(!f.sourceBore)return;
  const {boreRear:a,muzzle:b,aimPixels:t}=f;
  const along=(t.x-b.x)*(b.x-a.x)+(t.y-b.y)*(b.y-a.y);
  const across=(t.x-b.x)*(b.y-a.y)-(t.y-b.y)*(b.x-a.x);
  const errorPx=Math.abs(across)/Math.hypot(b.x-a.x,b.y-a.y);
  assert.ok(along>0&&errorPx<1e-6,'Projected art axis differs from reticle');
  return {rear:[a.x,a.y],tip:[b.x,b.y],errorPx};
}
async function render(browser,phase){
  const baseline=phase==='before',sources={},loaded=new Map(),assets={},changed={};
  const run=report.runs[phase]={changed,assets,checks:[]};
  async function source(file){
    const pinned=gitFiles.get(file);
    const bytes=await read(file);
    // Installed npm modules are common to both runs, with the lockfile pinned.
    if(!file.startsWith('node_modules/')&&blob(bytes)!==pinned){
      if(baseline) {
        assert.ok(pinned,'Source missing from baseline '+file);
        const original=git('cat-file','blob',pinned);
        assert.equal(blob(original),pinned);
        return original;
      }
      changed[file]=sha(bytes);
    }
    return bytes;
  }
  for(const file of ['package-lock.json','package.json']){
    const bytes=await read(file);assert.equal(blob(bytes),gitFiles.get(file));sources[file]=sha(bytes);
  }
  const bundle=await build({absWorkingDir:root,entryPoints:[fixture],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',jsx:'automatic',
    define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent',plugins:[{name:'pin-inputs',setup(builder){
      builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json)$/},async({path:p})=>{
        const file=path.relative(root,p),bytes=await source(file);
        sources[file]=sha(bytes);
        return {contents:bytes,resolveDir:path.dirname(p),loader:path.extname(p).slice(1).replace(/^mjs$/,'js')};
      });
    }}]});
  assert.equal(bundle.outputFiles.length,1);
  assert.ok(!Object.keys(sources).some(file=>file.endsWith('/huntFirstPersonV1.ts')),'Foreground fixture unexpectedly loaded world rendering');
  if(!baseline&&report.registrySha256)assert.equal(sources[registryPath],report.registrySha256);
  run.bundleSha256=sha(bundle.outputFiles[0].contents);
  run.sourceCount=Object.keys(sources).length;
  run.sourceDigest=sha(JSON.stringify(Object.entries(sources).sort()));
  const page=await browser.newPage({viewport:{width:1400,height:1000},deviceScaleFactor:1});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  // A virtual origin handles only this fixture and the public images it selects.
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),src=url.pathname;
    try{
      assert.equal(url.origin,'http://fps.test');
      if(src==='/')return await route.fulfill({contentType:'text/html;charset=utf-8',body:'<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><link rel="icon" href="data:,"><div id="root"></div><script type="module" src="/render.js"></script></html>'});
      if(src==='/render.js')return await route.fulfill({contentType:'text/javascript',body:Buffer.from(bundle.outputFiles[0].contents)});
      assert.match(src,/^\/(game|assets)\/[a-zA-Z0-9._/-]+\.(?:png|webp)$/);
      assert.ok(!src.split('/').includes('..'));
      if(!loaded.has(src))loaded.set(src,(async()=>{
        const file='public'+src,bytes=await source(file);
        const expected=baseline?null:newArt.get(src);
        const metadata=await sharp(bytes).metadata();
        if(expected){
          assert.deepEqual([sha(bytes),bytes.length,metadata.width,metadata.height],[expected.sha256,expected.bytes,expected.width,expected.height],src);
        } else assert.equal(blob(bytes),gitFiles.get(file),'Unregistered art '+src);
        assets[src]=sha(bytes);
        return bytes;
      })());
      await route.fulfill({contentType:src.endsWith('png')?'image/png':'image/webp',body:await loaded.get(src)});
    }catch(error){report.errors.push(String(error));await route.abort();}
  });
  await page.goto('http://fps.test/');
  await page.waitForFunction(()=>window.__fpsReferenceGallery?.snapshot());
  const choose=async(name,value)=>{const box=page.getByRole('combobox',{name,exact:true});if(await box.inputValue()!==value)await box.selectOption(value);};
  const gallery=await page.evaluate(()=>window.__fpsReferenceGallery.catalogue);
  for(const test of cases){
    const row=gallery.find(e=>e.key===test.selected);
    assert.ok(row?.resolved&&row.availableStates.includes(test.state),'Missing '+test.selected+' / '+test.state);
  }
  for(const family of families){
    await choose('Famille anatomique',family);
    for(const format of Object.keys(formats)){
      await choose('Format technique',format);
      for(const aim of ['rest','manual']){
        await choose('Visée',aim);
        for(const test of cases){
          if(aim==='manual'&&!test.checkManual)continue;
          const {selected,state,action,type}=test;
          await choose('Équipement technique',selected);
          await choose('État visuel natif',state);
          await choose('Pose illustrative',action);
          const requested={selected,requestedState:state,family,format,action,aim};
          await page.waitForFunction(expect=>{
            const s=window.__fpsReferenceGallery.snapshot();
            return s&&(s.error||Object.entries(expect).every(([k,v])=>s[k]===v));
          },requested);
          const {sample,data}=await page.evaluate(()=>{
            const sample=window.__fpsReferenceGallery.snapshot();
            return {sample,data:document.querySelector('[data-fps-reference-canvas]').toDataURL('image/png')};
          });
          const bytes=Buffer.from(data.split(',')[1],'base64');
          try{
            assert.ok(!sample.error,sample.error);
            const ref=(baseline?beforeEntries:entries).find(e=>e.src===test.sources[family]);
            const axis=inspect(sample,ref);
            const sources=[...new Set(sample.draws.map(d=>d.src))];
            for(const src of sources)assert.ok(assets[src],'Painted image was not served: '+src);
            const f=sample.foreground;
            const grips=f?.hands.map(h=>[h.grip.x,h.grip.y]);
            if(aim==='manual'&&f){
              const centre=run.checks.find(e=>e.family===family&&e.type===type&&e.format===format&&e.aim==='rest');
              assert.ok(centre,'Central frame missing');
              if(test.aimed){
                assert.ok(axis&&centre.axis);
                assert.notDeepEqual(axis.tip,centre.axis.tip,'No motion from centred pose');
              }else assert.deepEqual(grips,centre.grips,'Wrist computer followed the reticle');
            }
            run.checks.push({family,format,type,aim,model:sample.resolved.modelId,state:sample.resolved.resolvedState,visualIds:sample.resolved.visualIds,
              foreground:f?.id??null,mode:f?.mode,sources,repeatDifference:sample.sameFrameControl.differentPixels,
              target:[sample.aimPixels.x,sample.aimPixels.y],axis,scale:f?.transform.scale,grips,
              visiblePixels:sample.foregroundPixelDifference.pixels,bounds:sample.foregroundPixelDifference.bounds,sha256:sha(bytes)});
            if(activeTypes.includes(type)&&format!=='desktop')captures.set(keyFor(phase,family,type,format,aim),bytes);
          }catch(error){report.errors.push({phase,...requested,error:String(error)});}
        }
      }
    }
    console.log(phase,family,run.checks.length,'frames,',report.errors.length,'errors');
  }
  await page.close();
  assert.equal(run.checks.length,(cases.length+cases.filter(c=>c.checkManual).length)*families.length*Object.keys(formats).length);
  if(!baseline){
    // Record drift as a failure even in diagnostics, where a temporary
    // sheet can still help inspect the exact rendered bundle.
    const pinned={...sources,...Object.fromEntries(Object.entries(assets).map(([src,digest])=>['public'+src,digest]))};
    if(report.manifestSha256)pinned[manifestPath]=report.manifestSha256;
    for(const [file,digest] of Object.entries(pinned)){
      if(sha(await read(file))!==digest)report.errors.push('Changed during capture '+file);
    }
  }
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
report.browserVersion=browser.version();
try{
  await render(browser,'before');
  if(!beforeOnly){
    await render(browser,'after');
    const before=report.runs.before.checks,after=report.runs.after.checks;
    assert.equal(before.length,after.length);
    for(const [i,row] of after.entries()){
      const other=before[i];
      for(const field of ['type','family','format','aim','state','model','visualIds'])assert.deepEqual(row[field],other[field]);
      row.pngBytesDiffer=row.sha256!==other.sha256;
    }
    report.paintedNewSources=[...new Set(after.flatMap(row=>row.sources.filter(src=>newArt.has(src))))].sort();
    report.paintedIds=[...new Set(after.map(row=>row.foreground).filter(Boolean))].sort();
    const checkedEntries=entries.filter(e=>families.includes(e.family));
    report.registeredIds=checkedEntries.map(e=>e.id).sort();
    assert.deepEqual(report.paintedIds,report.registeredIds,'Missing registered view');
    if(save)assert.equal(report.paintedNewSources.length,newArt.size,'Loaded but unpainted art');
    for(const entry of checkedEntries){
      const samples=after.filter(row=>row.foreground===entry.id);
      assert.deepEqual(samples.filter(row=>row.aim==='rest').map(row=>row.format).sort(),Object.keys(formats).sort(),entry.id);
      if(entry.sourceBore)assert.deepEqual(samples.filter(row=>row.aim==='manual'&&row.axis).map(row=>row.format).sort(),Object.keys(formats).sort(),entry.id);
    }
  }
  assert.equal(sha(await read(script)),report.scriptSha256);
  if(save){
    assert.equal(report.errors.length,0,'Refusing to publish an invalid run');
    await mkdir(output);
  }
  if(!beforeOnly)await writeSheets();
  report.passed=report.errors.length===0;
}catch(error){report.errors.push(error.stack);}
finally{
  await browser.close();
  report.finishedAt=new Date().toISOString();
  if(!save||report.passed)await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(!report.passed){console.error(report.errors.slice(0,8));process.exitCode=1;}
}
async function writeSheets(){
  const rows=cases.filter(c=>activeTypes.includes(c.type));
  const groups=[['rest','jungle','jungle-open','shield','shield-folded'],['assassin','city-launcher','city-net']];
  const other=rows.filter(c=>!groups.some(group=>group.includes(c.type)));
  const sets=groups.map(group=>rows.filter(c=>group.includes(c.type))).filter(group=>group.length);
  for(let i=0;i<other.length;i+=5)sets.push(other.slice(i,i+5));
  for(const family of families){
    const framed=(phase,aim='rest')=>({phase,aim});
    const standard=[framed('before'),framed('after')];
    for(const [index,group] of sets.entries())await sheet(family,'poses-'+(index+1),group,standard);
    const aimed=rows.filter(c=>c.aimed);
    if(aimed.length)await sheet(family,'visee',aimed,[framed('after'),framed('after','manual')]);
    await sheet(family,'portrait',rows,standard,true);
  }
}
async function sheet(family,tag,rows,columns,portrait=false){
  const format=portrait?'portrait-tall':'reference-4x3';
  const aimed=tag==='visee';
  const [tileWidth,tileHeight]=formats[format].map(v=>portrait?v/2:v);
  // Only portrait thumbnails are resized, always as a full frame at 50%.
  // Each 4:3 capture is copied 1:1, with labels and margins outside.
  const groups=portrait?Math.min(rows.length,3):1;
  const span=2*tileWidth+16,pitch=tileHeight+(portrait?74:58);
  const width=groups*(span+24)+24,height=122+pitch*Math.ceil(rows.length/groups);
  const labels=[],images=[],sourceHashes=[];
  const title=(x,y,size,fill,weight,text)=>labels.push(
    '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+weight+'">'+text+'</text>');
  const heading=portrait?'Format portrait':aimed?'Déplacement du réticule':'Prises et postures';
  title(24,40,28,'#edf3ed',700,heading+' · '+familyNames[family]);
  title(24,70,17,'#9bafa8',400,'La Longue Chasse   /   Rendu FPS sur fond neutre   /   '+
    (portrait?'390 × 844 à 50 %':aimed?'640 × 480   /   Visée manuelle sans verrouillage':'640 × 480'));
  for(let i=0;i<groups;i++){
    const x=24+i*(span+24);
    title(x,109,portrait?16:20,'#b8c2bf',600,aimed?'POINT DE FUITE':'AVANT');
    title(x+tileWidth+16,109,portrait?16:20,'#ffe0ab',600,aimed?'VISÉE DÉCENTRÉE':'APRÈS');
  }
  for(const [index,{type,label}] of rows.entries()){
    const x=24+index%groups*(span+24),y=122+Math.floor(index/groups)*pitch;
    for(const [column,{phase,aim}] of columns.entries()){
      const input=captures.get(keyFor(phase,family,type,format,aim));
      assert.ok(input,'Missing sheet source '+type);
      const left=x+column*(tileWidth+16);
      const tile=portrait?await sharp(input).resize(tileWidth,tileHeight).png().toBuffer():input;
      images.push({input:tile,top:y,left});
      sourceHashes.push({phase,type,aim,left,top:y,sha256:sha(input)});
    }
    title(x,y+tileHeight+32,portrait?16:19,'#ecddbe',600,label);
  }
  const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="#0c1415"/><g font-family="DejaVu Sans">'+labels.join('')+'</g></svg>');
  const file=family+'-'+tag+'.png';
  const bytes=await sharp(svg).composite(images).png().toBuffer();
  await writeFile(path.join(output,file),bytes);
  report.sheets.push({file,family,format,tileWidth,tileHeight,sourceHashes,sha256:sha(bytes)});
}
