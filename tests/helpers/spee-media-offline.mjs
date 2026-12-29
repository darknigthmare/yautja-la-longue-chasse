import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {writeMediaParts} from '../../scripts/spee-offline-models.mjs';

export const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));

export async function playMedia(t,media,contents){
  const assets={},files=new Map(),reads=new Set(),errors=[];
  for(const {path,type} of media){
    const src=path.startsWith('/')?path:'/game/spee/'+path;
    const data=await readFile(new URL('../../public'+src,import.meta.url));
    const hash=createHash('sha256').update(data).digest('hex');
    assets[path]=await writeMediaParts(path,data,type,hash,(file,contents)=>{
      files.set('/'+file,contents);
    });
  }
  const {outputFiles}=await build({bundle:true,format:'esm',write:false,define:{
    SPEE_EMBEDDED:'{}',SPEE_SEGMENTS:JSON.stringify(assets),
  },stdin:{resolveDir:fileURLToPath(new URL('../../',import.meta.url)),contents}});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  // Offline origin with no server. Only exact generated scripts can load.
  const base='http://127.0.0.1:19868';
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===base&&url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    if(url.origin===base&&files.has(url.pathname)){
      reads.add(url.pathname);
      return route.fulfill({contentType:'application/javascript',body:files.get(url.pathname)});
    }
    errors.push(url.href);
    return route.abort();
  });
  await page.goto(base);
  await page.evaluate(()=>Object.defineProperty(navigator,'onLine',{value:false}));
  await page.addScriptTag({type:'module',content:outputFiles[0].text});
  return {page,verify(){
    assert.deepEqual(errors,[]);
    assert.equal(reads.size,files.size);
  }};
}
