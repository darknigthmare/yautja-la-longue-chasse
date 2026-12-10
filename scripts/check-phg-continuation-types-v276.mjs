#!/usr/bin/env node
import path from "node:path";
import {execFileSync,spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,realpathSync} from "node:fs";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
const physicalRoot=fileURLToPath(new URL("../",import.meta.url));
// Keep a caller's stable checkout alias after a disk-space move. It must still
// resolve to this script's own checkout, never a separate tree or type fixture.
const root=process.env.PHG_MIMICRY_TYPES_ROOT?path.resolve(process.env.PHG_MIMICRY_TYPES_ROOT):physicalRoot;
if(realpathSync(root)!==realpathSync(physicalRoot))throw Error("PHG_MIMICRY_TYPES_ROOT must resolve to this checkout");
const base="f671886e681279a35026c0d62173c032f999ae96";
const configPath=path.join(root,"tsconfig.json");
const typescriptVersion=JSON.parse(readFileSync(fileURLToPath(import.meta.resolve("typescript/package.json")),"utf8")).version;
let ts,config;
async function loadCompiler(){
  if(ts)return;
  ts=(await import("typescript")).default;
  config=ts.readConfigFile(configPath,ts.sys.readFile);
  if(config.error)throw Error(ts.flattenDiagnosticMessageText(config.error.messageText,"\n"));
}
function strictGroup(targets){
  const parsed=ts.parseJsonConfigFileContent({...config.config,
    files:[...targets,"node_modules/next/types/global.d.ts"],include:[],exclude:[],
    compilerOptions:{...config.config.compilerOptions,incremental:false,plugins:[],allowJs:false,
      types:["node","react","react-dom"],typeRoots:[path.join(root,"node_modules/@types")]},
  },ts.sys,root,undefined,configPath);
  const program=ts.createProgram(parsed.fileNames,parsed.options);
  console.error(JSON.stringify({phase:"program-created",targets,sourceFiles:program.getSourceFiles().length,rssBytes:process.memoryUsage().rss}));
  const diagnostics=[...parsed.errors,...program.getOptionsDiagnostics()];
  for(const target of targets){
    const file=program.getSourceFile(path.join(root,target));if(!file)throw Error("Unresolved target "+target);
    diagnostics.push(...program.getSyntacticDiagnostics(file),...program.getSemanticDiagnostics(file));
  }
  return {targets,sourceFiles:program.getSourceFiles().length,diagnostics:diagnostics.map(d=>({code:d.code,category:ts.DiagnosticCategory[d.category],
    file:d.file?path.relative(root,d.file.fileName):null,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    column:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).character+1:null,
    message:ts.flattenDiagnosticMessageText(d.messageText,"\n")}))};
}
const hashValue=value=>createHash("sha256").update(value).digest("hex");
const hashFile=file=>hashValue(readFileSync(path.join(root,file)));
function atomicJson(file,value){
  mkdirSync(path.dirname(file),{recursive:true});
  const temporary=file+"."+process.pid+".tmp";
  writeFileSync(temporary,JSON.stringify(value,null,2)+"\n");
  renameSync(temporary,file);
}
function captureInputs(){
  const changed=execFileSync("git",["diff","--name-only",base],{cwd:root,encoding:"utf8"});
  const added=execFileSync("git",["ls-files","--others","--exclude-standard"],{cwd:root,encoding:"utf8"});
  const changedFiles=[...new Set((changed+"\n"+added).split("\n").filter(Boolean))].sort();
  const files=changedFiles.filter(f=>/^app\/.*\.tsx?$/.test(f));
  // The key covers the entire target set, not just the current worker. Imported,
  // changed app JSON and compiler inputs also invalidate every cached group.
  const additional=["tsconfig.json","package.json","package-lock.json","next-env.d.ts",
    path.relative(root,fileURLToPath(import.meta.url)),
    ...changedFiles.filter(f=>/^app\/.*\.json$/.test(f)),
  ].filter(f=>existsSync(path.join(root,f)));
  const inputFiles=[...new Set([...files,...additional])].sort();
  const inputSha256=Object.fromEntries(inputFiles.map(f=>[f,existsSync(path.join(root,f))?hashFile(f):null]));
  const sourceSha256=Object.fromEntries(files.map(f=>[f,inputSha256[f]]));
  const fingerprint=hashValue(JSON.stringify({base,root,typescript:typescriptVersion,node:process.version,files,inputSha256}));
  return {files,inputSha256,sourceSha256,fingerprint};
}
function validResult(value,targets){
  return value&&JSON.stringify(value.targets)===JSON.stringify(targets)
    &&Number.isInteger(value.sourceFiles)&&value.sourceFiles>=targets.length
    &&Array.isArray(value.diagnostics)&&value.diagnostics.every(d=>Number.isInteger(d.code)&&typeof d.message==="string");
}
if(process.argv[2]==="--worker"){
  await loadCompiler();
  console.log(JSON.stringify(strictGroup(JSON.parse(process.argv[3]))));
}else{
  const initial=captureInputs(),{files,sourceSha256,inputSha256,fingerprint}=initial;
  // The existing campaign coordinator exceeds executor memory under a full semantic pass.
  // Its provider wrapper is exercised by a separate native browser fixture;
  // this local gate checks the coordinator's syntax only.
  const syntaxOnly=files.filter(f=>f==="app/game/GameClient.tsx"),targets=files.filter(f=>!syntaxOnly.includes(f));
  // Isolate the large Canvas and Three graphs. Workers also bound retained checker caches.
  const large=targets.filter(f=>f==="app/game/HuntCanvas.tsx"||f==="app/game/isles/islesSceneV1.ts");
  const rest=targets.filter(f=>!large.includes(f));
  const groups=[...large.map(f=>[f])];for(let i=0;i<rest.length;i+=5)groups.push(rest.slice(i,i+5));
  const checkpointDirectory=path.join(tmpdir(),"phg-mimicry-types-v276",fingerprint);
  atomicJson(path.join(checkpointDirectory,"inputs.json"),{base,root,typescript:typescriptVersion,files,inputSha256,fingerprint});
  const results=[],workerFailures=[],splitAttempts=[],checkpointHits=[];
  function runGroup(group){
    const checkpoint=path.join(checkpointDirectory,"group-"+hashValue(JSON.stringify(group))+".json");
    let saved;
    try{saved=JSON.parse(readFileSync(checkpoint,"utf8"));}catch(error){
      if(error.code!=="ENOENT")console.warn("Unreadable group checkpoint; checking again: "+checkpoint+" "+error.message);
    }
    if(saved?.fingerprint!==fingerprint||JSON.stringify(saved?.targets)!==JSON.stringify(group))saved=undefined;
    if(saved?.kind==="complete"&&validResult(saved.result,group)){
      console.log("Reused strict group ("+saved.result.diagnostics.length+" diagnostics): "+group.join(", "));
      results.push(saved.result);checkpointHits.push(group);return;
    }
    const split=()=>{
      const middle=Math.ceil(group.length/2);
      // Deliberately synchronous: never keep two TypeScript programs alive.
      runGroup(group.slice(0,middle));runGroup(group.slice(middle));
    };
    if(saved?.kind==="split"&&saved.attempt?.signal==="SIGKILL"&&group.length>1){
      console.log("Resuming split strict group: "+group.join(", "));
      splitAttempts.push({...saved.attempt,reused:true});split();return;
    }
    console.log("Strict group: "+group.join(", "));
    const started=Date.now();
    const child=spawnSync(process.execPath,["--max-old-space-size=1500",fileURLToPath(import.meta.url),"--worker",JSON.stringify(group)],
      {cwd:root,encoding:"utf8",maxBuffer:8*1024*1024});
    const attempt={targets:group,status:child.status,signal:child.signal??null,durationMs:Date.now()-started,
      error:child.error?.message??null,stdout:child.stdout??"",stderr:child.stderr??""};
    let result;
    if(child.status===0&&!child.signal&&!child.error){
      try{result=JSON.parse(child.stdout);}catch(error){attempt.error="Invalid worker JSON: "+error.message;}
      if(result&&!validResult(result,group))attempt.error="Worker result did not match the requested group";
      if(!attempt.error&&validResult(result,group)){
        // Write before moving to the next worker, including every diagnostic.
        atomicJson(checkpoint,{fingerprint,targets:group,kind:"complete",result,durationMs:attempt.durationMs,stderr:attempt.stderr});
        results.push(result);
        console.log("Completed strict group: "+result.sourceFiles+" source files, "+result.diagnostics.length+" diagnostics");
        if(result.diagnostics.length)console.log(JSON.stringify(result.diagnostics,null,2));
        return;
      }
    }
    const killed=child.signal==="SIGKILL"||child.status===137;
    // Keep the failed attempt visible; a singleton failure is never a pass.
    if(killed)attempt.signal="SIGKILL";
    const kind=killed&&group.length>1?"split":"failed";
    atomicJson(checkpoint,{fingerprint,targets:group,kind,attempt});
    if(kind==="split"){
      splitAttempts.push(attempt);
      console.warn("Type worker was SIGKILLed; splitting "+group.length+" targets");
      split();
    }else{
      workerFailures.push(attempt);
      console.error("Incomplete strict group: "+JSON.stringify(attempt));
    }
  }
  for(const group of groups)runGroup(group);
  const diagnostics=results.flatMap(r=>r.diagnostics);
  // Keep the coordinator light while its worker owns the checker. Loading a
  // second TypeScript runtime early can exhaust the executor's narrow headroom.
  await loadCompiler();
  for(const target of syntaxOnly){
    const source=ts.createSourceFile(path.join(root,target),readFileSync(path.join(root,target),"utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    diagnostics.push(...source.parseDiagnostics.map(d=>({code:d.code,category:ts.DiagnosticCategory[d.category],file:target,
      line:d.start!==undefined?source.getLineAndCharacterOfPosition(d.start).line+1:null,
      column:d.start!==undefined?source.getLineAndCharacterOfPosition(d.start).character+1:null,
      message:ts.flattenDiagnosticMessageText(d.messageText,"\n")})));
  }
  const final=captureInputs();
  const changedDuringCheck=[...new Set([...Object.keys(inputSha256),...Object.keys(final.inputSha256)])]
    .filter(f=>inputSha256[f]!==final.inputSha256[f]);
  const targetSetChanged=JSON.stringify(files)!==JSON.stringify(final.files);
  const checked=new Set(results.flatMap(r=>r.targets)),incompleteTargets=targets.filter(f=>!checked.has(f));
  const report={schemaVersion:2,status:diagnostics.length||changedDuringCheck.length||targetSetChanged||incompleteTargets.length||workerFailures.length?"FAIL":"PASS",base,root,typescript:ts.version,
    strict:config.config.compilerOptions.strict,targets,syntaxOnly,groups:results.map(({targets,sourceFiles})=>({targets,sourceFiles})),
    sourceSha256,inputSha256,inputFingerprint:fingerprint,changedDuringCheck,targetSetChanged,incompleteTargets,diagnostics,
    checkpoints:{directory:checkpointDirectory,reusedGroups:checkpointHits},splitAttempts,workerFailures,
    scope:"Strict semantic/syntactic checks of the changed game modules, native HuntCanvas and model data; syntax only for GameClient. Not a full repository tsc or production build."};
  // A full-disk failure publishing the report must not erase the completed run.
  atomicJson(path.join(checkpointDirectory,"report.json"),report);
  atomicJson(path.join(root,"production/phg-mimicry-arsenal-20261209/v276/checks/typescript.json"),report);
  console.log(JSON.stringify({status:report.status,targets:targets.length,syntaxOnly,changedDuringCheck,targetSetChanged,incompleteTargets,
    diagnostics,splitAttempts:splitAttempts.length,workerFailures,checkpointDirectory},null,2));
  if(report.status!=="PASS")process.exitCode=1;
}
