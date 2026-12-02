/** Materialize immutable Git receipts for the NPC workbook. No report is edited. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const definitions=JSON.parse(fs.readFileSync(path.join(root,'docs/qa/homeworld-npc-browser-sources-v115.json'),'utf8'));
assert.equal(definitions.schemaVersion,1);
const output=path.join(root,'production/browser-evidence');
fs.mkdirSync(output,{recursive:true});
const git=(args,options={})=>execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024,...options});
const digest=(kind,bytes)=>createHash(kind).update(bytes).digest('hex');
function readReceipt(definition){
 assert.match(definition.evidenceCommit,/^[a-f0-9]{40}$/);
 assert.match(definition.sourceCommit,/^[a-f0-9]{40}$/);
 assert.match(definition.gitBlob,/^[a-f0-9]{40}$/);
 assert.match(definition.id,/^[a-z0-9-]+$/);
 assert.match(definition.gitPath,/^outputs\/[A-Za-z0-9._/-]+\.json$/);
 assert(!definition.gitPath.includes('..'));
 assert.equal(definition.sourceUrl,'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/'+definition.evidenceCommit+'/'+definition.gitPath);
 try{git(['cat-file','-e',definition.evidenceCommit+'^{commit}'],{stdio:'ignore'});}
 catch{git(['fetch','--no-tags','--depth=1','--filter=blob:none','origin',definition.evidenceCommit],{stdio:'inherit'});}
 const bytes=git(['show',definition.evidenceCommit+':'+definition.gitPath]);
 const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(gitBlob,definition.gitBlob,'Preserve the exact recorded Git bytes: '+definition.id);
 const report=JSON.parse(bytes.toString('utf8'));
 assert.equal(report.sourceCommit??report.checkoutCommit,definition.sourceCommit);
 return{bytes,report,sha256:digest('sha256',bytes)};
}
const reports=definitions.reports.map(definition=>{
 const {bytes,sha256}=readReceipt(definition);
 const localPath='production/browser-evidence/'+definition.id+'.json';
 fs.writeFileSync(path.join(root,localPath),bytes);
 const {id,format,sourceCommit,evidenceCommit,gitPath,sourceUrl,supersedes}=definition;
 return{id,format,localPath,sha256,sourceCommit,evidenceCommit,gitPath,sourceUrl,...(supersedes?{supersedes}:{})};
});
const manifest={schemaVersion:1,reports};
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const medical=readReceipt(definitions.medical),report=medical.report;
assert.equal(report.complete,true,'The final medical receipt must be complete');
assert.equal(report.captures.length,8);
assert(report.checks.length>0&&report.checks.every(check=>check.status==='PASS'));
for(const key of ['errors','consoleErrors','missingAssets','failedRequests'])assert.equal((report[key]??[]).length,0,key);
const compactDom=dom=>({
 scenario:dom.scenario,room:dom.room,scrollX:dom.scrollX,scrollY:dom.scrollY,viewport:dom.viewport,world:dom.world,
 patients:(dom.patients??[]).map(patient=>({
  id:patient.id,x:patient.x,y:patient.y,platform:patient.platform,label:patient.label,body:patient.body,avatars:patient.avatars,
  requiredImages:(patient.bodyImages??[]).filter(image=>image.required).length,
  decodedRequiredImages:(patient.bodyImages??[]).filter(image=>image.required&&image.loaded).length,
 })),
 crew:(dom.crew??[]).map(person=>({id:person.id,box:person.box,style:person.style,
  source:person.image?.src,decoded:person.image?.loaded})),canvases:dom.canvases,
});
const summary={
 schemaVersion:1,scope:report.scope,sourceCommit:report.checkoutCommit,sourceFingerprint:report.sourceFingerprint,
 originalReceipt:{...definitions.medical,bytes:medical.bytes.length,sha256:medical.sha256},
 complete:report.complete,checks:report.checks.map(check=>({name:check.name,status:check.status})),
 captures:report.captures.map(capture=>({file:capture.file,sha256:capture.sha256,bytes:capture.bytes,
  sourceUrl:'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/'+definitions.medical.evidenceCommit+'/'+path.posix.dirname(definitions.medical.gitPath)+'/'+capture.file,
  before:compactDom(capture.before),after:compactDom(capture.after)})),
 imageResponses:report.imageResponses,errors:report.errors,consoleErrors:report.consoleErrors,missingAssets:report.missingAssets,
 limits:'Development component host with source-played medical fixtures and native room controls; no human art, full campaign or production certification.',
};
fs.writeFileSync(path.join(root,'production/INTEGRATION_PNJ_20261202.medical.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({reports:reports.length,manifest:'production/browser-evidence/manifest.json',
 medical:{source:report.checkoutCommit,checks:report.checks.length,captures:report.captures.length,originalBytes:medical.bytes.length}}));
