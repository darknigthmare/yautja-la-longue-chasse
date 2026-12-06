import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=process.cwd();
const ts=(await import(pathToFileURL(path.join(root,'node_modules/typescript/lib/typescript.js')).href)).default;
const proof=JSON.parse(fs.readFileSync('production/customisation-lot16/runtime-typescript.json','utf8'));
const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile);
const options=ts.parseJsonConfigFileContent(config.config,ts.sys,root).options;
const cache=ts.createModuleResolutionCache(root,name=>name,options);
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const sources=[...proof.resolvedProjectFiles,...proof.declarationRoots].map(({file,sha256})=>{
 const bytes=fs.readFileSync(file),text=bytes.toString('utf8');
 return {file,expectedSha256:sha256,sha256:hash(bytes),info:ts.preProcessFile(text,true,true)};
});
const ambient=sources.flatMap(source=>(source.info.ambientExternalModules??[]).map(name=>({name,file:source.file})));
const matches=(pattern,name)=>pattern.includes('*')?name.startsWith(pattern.slice(0,pattern.indexOf('*')))&&name.endsWith(pattern.slice(pattern.indexOf('*')+1)):pattern===name;
let literalImports=0,resolved=0;
const ambientMatches=[],unresolved=[];
for(const source of sources.filter(source=>!source.file.startsWith('node_modules/')))for(const item of source.info.importedFiles){
 literalImports++;
 const result=ts.resolveModuleName(item.fileName,path.resolve(source.file),options,ts.sys,cache).resolvedModule;
 if(result){resolved++;continue;}
 const declaration=ambient.find(value=>matches(value.name,item.fileName));
 if(declaration){ambientMatches.push({file:source.file,specifier:item.fileName,declaration});continue;}
 unresolved.push({file:source.file,specifier:item.fileName});
}
const changedInputs=sources.filter(source=>source.expectedSha256!==source.sha256).map(source=>source.file);
const report={schemaVersion:1,date:'2026-12-05',status:unresolved.length||changedInputs.length?'FAIL':'PASS',
 command:'node production/customisation-lot16/runtime-module-resolution.mjs',script:fs.readFileSync(fileURLToPath(import.meta.url),'utf8'),
 scope:'Literal imports/re-exports/type imports discovered in the project files resolved by the final TypeScript program. Normal installed TypeScript resolution and actual loaded ambient module declarations only; no replacement declarations.',
 typescript:ts.version,projectFiles:proof.resolvedProjectFiles.length,literalImports,resolved,ambientMatches,unresolved,changedInputs,
 limitations:'Resolution of computed dynamic import expressions and semantic checking of imported implementation bodies are outside this audit.'};
fs.writeFileSync('production/customisation-lot16/runtime-module-resolution.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,projectFiles:report.projectFiles,literalImports,resolved,ambientMatches:ambientMatches.length,unresolved,changedInputs}));
process.exitCode=report.status==='PASS'?0:1;
