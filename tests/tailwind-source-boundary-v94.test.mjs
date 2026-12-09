import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import postcss from 'postcss';
import {compile} from '@tailwindcss/node';
import {fixtureGlobalCssV94} from '../scripts/lib/fixture-global-css-v94.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const css=readFileSync(join(root,'app/globals.css'),'utf8');
const compiled=compile(css,{base:join(root,'app'),onDependency:()=>{}});
const inside=(parent,path)=>path===parent||path.startsWith(parent+sep);

test('the installed Tailwind compiler uses only declared application sources and keeps generated CSS identical for equal candidates',async()=>{
  const bounded=await compiled;
  assert.equal(bounded.root,'none','automatic repository scanning must remain disabled');
  assert.ok(bounded.sources.length>0);
  for(const source of bounded.sources){
    assert.equal(source.negated,false);
    assert.ok(inside(root,resolve(source.base,source.pattern)),`source outside project: ${source.pattern}`);
    assert.doesNotMatch(source.pattern,/[?*{}[\]]/,'source coverage must stay an explicit directory or file');
  }
  const previous=await compile(css.replace(/(@import\s+["']tailwindcss["'])\s+source\(none\)/,'$1'),{base:join(root,'app'),onDependency:()=>{}});
  const candidates=['flex','hidden','absolute','relative','items-center','text-center','p-4','hover:bg-amber-500'];
  assert.equal(bounded.build(candidates),previous.build(candidates),'restricting discovery must not change compilation of retained classes');
});

test('real Oxide discovery includes every declared source and excludes archive or unrelated public content',async t=>{
  const compiler=await compiled;
  const dir=mkdtempSync(join(tmpdir(),'yautja-tailwind-boundary-'));
  try{
    mkdirSync(join(dir,'.git'));
    const sources=compiler.sources.map(source=>({...source,base:resolve(dir,relative(root,source.base))}));
    const expected=[];
    for(const [index,source] of sources.entries()){
      const target=resolve(source.base,source.pattern);
      const file=/\.[a-z]+$/i.test(target)?target:join(target,'source-fixture.tsx');
      const candidate=`p-${index+1}`;expected.push(candidate);
      mkdirSync(dirname(file),{recursive:true});
      writeFileSync(file,JSON.stringify({className:candidate}));
    }
    for(const [file,candidate] of [['production/archive.tsx','p-97'],['art-source/archive.json','p-98'],['docs/example.md','p-99'],['public/unrelated.json','p-96'],['scripts/unrelated.mjs','p-95']]){
      const target=join(dir,file);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,JSON.stringify({className:candidate}));
    }
    // The native scanner sees only this tiny private fixture, never the real
    // repository. Its .files getter also reads contents in Oxide 4.2.1.
    const scannerModule=createRequire(import.meta.url).resolve('@tailwindcss/oxide');
    const probe=`const {Scanner}=require(${JSON.stringify(scannerModule)});const scanner=new Scanner({sources:${JSON.stringify(sources)}});console.log(JSON.stringify({candidates:scanner.scan(),files:scanner.files}));`;
    const result=spawnSync(process.execPath,['--eval',probe],{env:{...process.env,RAYON_NUM_THREADS:'1',UV_THREADPOOL_SIZE:'1'},encoding:'utf8',timeout:15000,maxBuffer:1048576});
    assert.equal(result.status,0,result.error?.message??result.stderr);
    const observed=JSON.parse(result.stdout);
    for(const candidate of expected)assert.ok(observed.candidates.includes(candidate),`lost declared source utility ${candidate}`);
    for(const candidate of ['p-97','p-98','p-99','p-96','p-95'])assert.ok(!observed.candidates.includes(candidate),`unrelated content discovered: ${candidate}`);
    assert.equal(observed.files.length,expected.length);
    const selectors=new Set();postcss.parse(compiler.build(observed.candidates)).walkRules(rule=>selectors.add(rule.selector));
    for(const candidate of expected)assert.ok(selectors.has(`.${candidate}`),`real compiler omitted ${candidate}`);
    for(const candidate of ['p-97','p-98','p-99','p-96','p-95'])assert.ok(!selectors.has(`.${candidate}`));
    t.diagnostic(`${expected.length} declared sources compiled; five unrelated roots excluded; only fixture bytes scanned`);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('all tracked application and desktop local imports stay inside the declared Tailwind sources',async t=>{
  const compiler=await compiled;
  const ts=(await import('typescript')).default;
  const tracked=new Set(execFileSync('git',['ls-files','-z','--cached'],{cwd:root,encoding:'utf8',maxBuffer:16777216}).split('\0').filter(Boolean));
  const directories=new Set([root]);
  for(const path of tracked){let dir=dirname(join(root,path));while(inside(root,dir)&&!directories.has(dir)){directories.add(dir);dir=dirname(dir);}}
  const virtual=new Map();
  const readFile=path=>{
    try{return readFileSync(path,'utf8');}catch(error){
      if(error.code!=='ENOENT'||!tracked.has(relative(root,path)))return undefined;
      if(!virtual.has(path))virtual.set(path,execFileSync('git',['show',`:${relative(root,path)}`],{cwd:root,encoding:'utf8',maxBuffer:8388608}));
      return virtual.get(path);
    }
  };
  const host={...ts.sys,readFile,fileExists:path=>tracked.has(relative(root,path))||ts.sys.fileExists(path),
    directoryExists:path=>directories.has(path)||ts.sys.directoryExists(path),getCurrentDirectory:()=>root};
  const config=ts.readConfigFile(join(root,'tsconfig.json'),readFile);
  assert.equal(config.error,undefined);
  const options=ts.convertCompilerOptionsFromJson(config.config.compilerOptions,root).options;
  const cache=ts.createModuleResolutionCache(root,value=>value,options);
  const sourceRoots=compiler.sources.map(source=>resolve(source.base,source.pattern));
  const queue=[...tracked].filter(path=>/^(app|desktop)\//.test(path)&&/\.(?:[cm]?[jt]sx?|json|css)$/.test(path)).map(path=>join(root,path));
  const visited=new Set(),uncovered=[],missing=[];
  while(queue.length){
    const file=queue.pop();if(visited.has(file))continue;visited.add(file);
    if(!sourceRoots.some(source=>inside(source,file)))uncovered.push(relative(root,file));
    if(!/\.[cm]?[jt]sx?$/.test(file))continue;
    const text=readFile(file);assert.notEqual(text,undefined,`missing source ${relative(root,file)}`);
    for(const item of ts.preProcessFile(text,true,true).importedFiles){
      const specifier=item.fileName;
      if(!specifier.startsWith('.')&&!specifier.startsWith('@/'))continue;
      let imported=ts.resolveModuleName(specifier,file,options,host,cache).resolvedModule?.resolvedFileName;
      if(!imported){
        const direct=specifier.startsWith('@/')?resolve(root,specifier.slice(2)):resolve(dirname(file),specifier);
        if(host.fileExists(direct))imported=direct;
      }
      if(!imported){missing.push(`${relative(root,file)} -> ${specifier}`);continue;}
      if(inside(root,imported)&&!imported.includes(`${sep}node_modules${sep}`))queue.push(imported);
    }
  }
  assert.deepEqual(missing,[],'every local import must resolve, including sparse-checkout sources read exactly from the index');
  assert.deepEqual(uncovered,[],'register an exact @source before importing UI data/classes from a new root');
  assert.ok(visited.size>0);
  t.diagnostic(`${visited.size} local application/desktop sources covered; ${virtual.size} exact sparse Git inputs read; no typecheck or Oxide scan of real contents`);
});

test('raw CSS fixtures strip only Tailwind build directives while preserving authored rules and other imports',()=>{
  const authored='@import "other.css";\n/* @source "documentation-only"; */\n:root { --fixture: "@import tailwindcss"; }\n@media (min-width: 20px) { .selected { color: red; } }\n';
  for(const header of ['@import "tailwindcss";','@import "tailwindcss" source(none);\n@source "./";\n@source "../content";']){
    const actual=postcss.parse(fixtureGlobalCssV94(header+'\n'+authored));
    const expected=postcss.parse(authored);
    const clean=node=>node.nodes.map(child=>child.toString());
    assert.deepEqual(clean(actual),clean(expected));
  }
  const before=postcss.parse(css),after=postcss.parse(fixtureGlobalCssV94(css));
  assert.ok(!after.nodes.some(node=>node.type==='atrule'&&(node.name==='source'||(node.name==='import'&&node.params.includes('tailwindcss')))));
  const authoredNodes=before.nodes.filter(node=>!(node.type==='atrule'&&(node.name==='source'||(node.name==='import'&&node.params.includes('tailwindcss')))));
  assert.deepEqual(after.nodes.map(node=>node.toString()),authoredNodes.map(node=>node.toString()));
  assert.ok(existsSync(join(root,'app/globals.css')));
});
