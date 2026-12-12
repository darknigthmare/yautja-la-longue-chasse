/** Closed new reference recipe. Every child uses native controls or a separately labelled static renderer. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';

const root=process.cwd(),proof='production/fps-reference-20261212/final';
await fs.mkdir(proof,{recursive:true});
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const legacy=['weapon:combistick','weapon:sword','weapon:smart-disc','gear:netgun'].map(key=>({key,action:'idle',state:'default',mode:null,requireNativeItem:true}));
const jobs=[
  {id:'gallery-core',host:'gallery',env:{FPS_REFERENCE_FAMILIES:'classic,avp,feral',FPS_REFERENCE_FORMATS:'reference-4x3,desktop,portrait-tall'},expectedChecks:45},
  {id:'gallery-folded',host:'gallery',env:{FPS_REFERENCE_FAMILIES:'classic,avp,feral',FPS_REFERENCE_FORMATS:'reference-4x3',FPS_REFERENCE_CASES:JSON.stringify([{key:'weapon:wristblades',action:'idle',state:'folded',mode:null}])},expectedChecks:3},
  {id:'gallery-legacy',host:'gallery',env:{FPS_REFERENCE_FAMILIES:'classic',FPS_REFERENCE_FORMATS:'reference-4x3',FPS_REFERENCE_CASES:JSON.stringify(legacy)},expectedChecks:4},
  {id:'native-mobile',host:'native',env:{FPS_REFERENCE_MODE:'mobile'},expectedChecks:7},
  {id:'native-fixed-portrait',host:'native',env:{FPS_REFERENCE_MODE:'fixed',FPS_REFERENCE_VIEWPORT:'portrait'},expectedChecks:5},
  {id:'isles',host:'isles',env:{},expectedChecks:3},
];
const index={schema:1,startedAt:new Date().toISOString(),status:'RUNNING',goalSatisfied:false,jobs:[],
  scope:'52 static reference/native-fallback presentations and15 actual input checks in3 hosted routes. Not campaign completion, all235models or franchise1:1 certification.'};
let failed=false;
for(const job of jobs){
  const output=path.join(proof,job.id),log=path.join(proof,job.id+'-command.log');await fs.mkdir(output,{recursive:true});
  const handle=await fs.open(log,'w'),env={...process.env,...job.env,FPS_REFERENCE_HOST:job.host,FPS_REFERENCE_OUTPUT:output};
  const args=['scripts/qa-fps-reference-20261212.mjs'];
  const command={executable:process.execPath,args,envOverrides:{...job.env,FPS_REFERENCE_HOST:job.host,FPS_REFERENCE_OUTPUT:output}};
  await handle.write(JSON.stringify(command)+'\n');
  const child=spawn(process.execPath,args,{cwd:root,env,stdio:['ignore',handle.fd,handle.fd]});
  const execution=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',(exitCode,signal)=>resolve({exitCode,signal}));});await handle.close();
  const reportPath=path.join(output,'browser-report.json');let report=null,reportHash=null;
  try{const bytes=await fs.readFile(reportPath);report=JSON.parse(bytes);reportHash=digest(bytes);}catch(error){if(error.code!=='ENOENT')throw error;}
  const checks=report?.checks?.length??0,pass=execution.exitCode===0&&report?.technicalPass===true&&checks===job.expectedChecks;
  index.jobs.push({id:job.id,host:job.host,command,...execution,report:reportPath,reportSha256:reportHash,checks,expectedChecks:job.expectedChecks,captures:report?.captures?.length??0,pass});
  console.log(JSON.stringify({id:job.id,...execution,checks,expectedChecks:job.expectedChecks,pass}));
  await fs.writeFile(path.join(proof,'qualification.json'),JSON.stringify(index,null,2)+'\n');
  if(!pass){failed=true;break;}
}
index.finishedAt=new Date().toISOString();index.status=failed?'FAIL':'PASS_TARGETED_REFERENCE_INPUTS_ARTISTIC_REVIEW_SEPARATE';index.technicalPass=!failed;
index.staticPresentations=index.jobs.filter(job=>job.host==='gallery').reduce((sum,job)=>sum+job.checks,0);
index.actualInputChecks=index.jobs.filter(job=>job.host!=='gallery').reduce((sum,job)=>sum+job.checks,0);
await fs.writeFile(path.join(proof,'qualification.json'),JSON.stringify(index,null,2)+'\n');
assert.equal(failed,false,'A failed child recipe remains recorded; do not lower or remove its guard');
