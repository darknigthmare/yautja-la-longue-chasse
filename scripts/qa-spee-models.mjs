/** Validate the segmented standalone build and exercise the real decoder offline.
 * SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-models.mjs out/spee
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {models} from './spee-offline-models.mjs';

const target=resolve(process.argv[2]||'out/spee'),sheets={},allowed=new Map();
const html=await readFile(join(target,'SPEE.html'),'utf8');
for(const url of models){
  const source=await readFile('public'+url),sha256=createHash('sha256').update(source).digest('hex');
  assert.ok(html.includes(sha256),url+' manque au manifeste du jeu');
  const paths=[];
  for(let i=0;i<source.length;i+=1800000){
    const path='Medias/'+url.replace('/game/models/','').replaceAll('/','-')+'-'+sha256.slice(0,12)+'-'+paths.length+'.js';
    assert.ok(html.includes(path),path);
    paths.push(path);allowed.set('/'+path,join(target,path));
  }
  sheets[url]={paths,size:source.length,sha256,type:'model/gltf-binary'};
}
assert.equal(new Set(models).size,models.length);
const {outputFiles}=await build({
  stdin:{contents:`import {loadModel,releaseModel} from './app/game/spee/modelStream.ts';
    import {readDecorSheetV1} from './app/game/isles/islesDecorKitV1.ts';
    window.read=async(url,signal)=>{
      const scene=await loadModel(url,signal);
      let meshes=0,skinned=0,faces=0;
      scene.traverse(o=>{if(o.isMesh){meshes++;if(o.isSkinnedMesh)skinned++;faces+=(o.geometry.index??o.geometry.attributes.position).count/3;}});
      const shapes=url.includes('/decor/')?[...readDecorSheetV1(scene).shapes].map(([key,v])=>[key,v.levels.length]):[];
      releaseModel(scene);
      return {meshes,skinned,faces,shapes};
    };`,resolveDir:process.cwd()},
  bundle:true,write:false,target:'es2022',
  define:{SPEE_EMBEDDED:'{}',SPEE_SEGMENTS:JSON.stringify(sheets)},
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage']});
try {
  const page=await browser.newPage({serviceWorkers:'block'}),origin='http://127.0.0.1:39147';
  const unexpected=[],reads=[];
  let corrupt=true;
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin===origin&&url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>SPEE 3D</title>'});
    if(url.origin===origin&&allowed.has(url.pathname)){
      reads.push(url.pathname);
      const path=allowed.get(url.pathname);
      if(corrupt){
        corrupt=false;
        const script=await readFile(path,'utf8');
        return r.fulfill({contentType:'application/javascript',body:script.replace(/(speeImage=")(.)/,(_,key,c)=>key+(c==='a'?'b':'a'))});
      }
      return r.fulfill({contentType:'application/javascript',path});
    }
    unexpected.push(url.href);return r.abort();
  });
  await page.goto(origin);
  await page.addScriptTag({content:outputFiles[0].text});
  assert.equal(reads.length,0);
  const first=models[0];
  assert.equal(await page.evaluate(async url=>{
    const c=new AbortController(),pending=window.read(url,c.signal);c.abort();
    return pending.then(()=>'',e=>e.name);
  },first),'AbortError');
  assert.equal(reads.length,0);
  const read=url=>page.evaluate(u=>window.read(u),url);
  await assert.rejects(read(first),/endommagé/);
  reads.length=0;
  let meshes=0,faces=0;
  for(const name of models){
    const info=await read(name);meshes+=info.meshes;faces+=info.faces;
    assert.ok(info.meshes>0&&info.faces>0,name);
    if(name.includes('/decor/')){
      const props=new Map(info.shapes);
      assert.equal(props.get(name.includes('rails')?'locomotive':name.includes('tram')?'tram-cab':'car'),3);
    }else if(!name.includes('armes-'))assert.ok(info.skinned>=3,name);
  }
  assert.equal(await page.locator('script[src]').count(),0);
  assert.deepEqual(reads.sort(),[...allowed.keys()].sort());
  assert.deepEqual(unexpected,[]);
  console.log({models:models.length,segments:reads.length,meshes,faces});
}finally{await browser.close();}
