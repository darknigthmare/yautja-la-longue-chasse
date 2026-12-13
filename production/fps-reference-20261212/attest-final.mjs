import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const dir='production/fps-reference-20261212';
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
// On a checkout of the delivered revision, validate the recorded bytes without
// needing the original generator workspace or changing any recorded evidence.
const deliveryPath=`${dir}/delivery-manifest.json`,resultPath=`${dir}/final-checks.json`;
if(process.argv.includes('--verify') || fs.existsSync(resultPath)){
  const result=read(resultPath);
  assert.equal(result.manifest,deliveryPath);
  assert.equal(hash(deliveryPath),result.manifestSha256);
  const manifest=read(deliveryPath);
  assert.equal(manifest.sourceBaseCommit,result.sourceBaseCommit);
  for(const [file,record] of Object.entries(manifest.files)){
    assert.equal(fs.statSync(file).size,record.bytes,file);
    assert.equal(hash(file),record.sha256,file);
  }
  for(const check of result.checks)assert.equal(hash(check.result),check.sha256,check.result);
  for(const key of ['qualification','previews','visualReview'])assert.equal(hash(result[key]),result[key+'Sha256'],key);
  console.log(JSON.stringify({verifiedFiles:Object.keys(manifest.files).length,manifestSha256:result.manifestSha256}));
  process.exit(0);
}
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),'304340431fb143bdad4a5c0a8c1d98c317162744');
const checks=[];
for(const id of ['source-build','typegen','typecheck','lint','regressions']){
  const file=`${dir}/${id}-result.json`,result=read(file);
  assert.equal(result.exitCode,0,file);assert.deepEqual(result.changedInputs,[],file);
  for(const [source,sha]of Object.entries(result.sourceSha256))assert.equal(hash(source),sha,`${file}: ${source}`);
  if(id==='regressions'){
    assert.equal(new Set(result.testFiles).size,38);
    assert.equal(result.counts.tests,391);
    assert.equal(result.counts.pass,result.counts.tests);
    for (const key of ['fail','cancelled','skipped','todo']) assert.equal(result.counts[key],0,key);
  }
  checks.push({name:id,result:file,sha256:hash(file),...(result.counts?{counts:result.counts}:{})});
}
const qualificationPath=`${dir}/final/qualification.json`,qualification=read(qualificationPath);
assert.equal(qualification.technicalPass,true);assert.equal(qualification.staticPresentations,52);assert.equal(qualification.actualInputChecks,15);
const captures=new Map(),drawnForegroundSources=new Set();
const expectedJobs={'gallery-core':45,'gallery-folded':3,'gallery-legacy':4,'native-mobile':7,'native-fixed-portrait':5,isles:3};
assert.deepEqual(qualification.jobs.map(job=>job.id).sort(),Object.keys(expectedJobs).sort());
for(const job of qualification.jobs){
  const file=job.report,report=read(file);
  assert.equal(job.pass,true,file);assert.equal(job.exitCode,0,file);assert.equal(hash(file),job.reportSha256,file);
  const gallery=job.id.startsWith('gallery-');
  assert.equal(report.host,job.id.split('-')[0],file);
  assert.equal(report.phase,gallery?'static-reference-presentations':'targeted-ui',file);
  assert.equal(report.checks.length,expectedJobs[job.id],file);
  assert.equal(report.technicalPass,true,file);
  for(const key of ['changedInputs','changedAssets','errors','httpErrors','assetErrors'])assert.deepEqual(report[key],[],`${file}: ${key}`);
  for(const [source,sha]of Object.entries(report.sourceSha256))assert.equal(hash(source),sha,`${file}: ${source}`);
  for(const [source,asset]of Object.entries(report.assets))assert.equal(hash(source),asset.sha256,`${file}: ${source}`);
  for(const capture of report.captures){
    // Both synchronous treatment samples are native canvas-only files.
    for(const [fileKey,shaKey,kind]of [['file','sha256',gallery?'gallery':'host-raw'],['rawFile','rawSha256','host-raw'],['viewportFile','viewportSha256','host-viewport']]){
      if(!capture[fileKey])continue;
      const artifact=path.join(path.dirname(file),capture[fileKey]);assert.equal(hash(artifact),capture[shaKey],artifact);
      captures.set(artifact,{sha256:capture[shaKey],kind});
    }
    const receipt=capture.observation?.paintReceipt;
    if(receipt?.foregroundDrawn)drawnForegroundSources.add(receipt.foregroundSrc);
  }
  checks.push({name:job.id,result:file,sha256:hash(file),captures:report.captures.length,checks:report.checks.length});
}
assert.equal(drawnForegroundSources.size,12,'all twelve new foregrounds must actually be painted');
const captureKinds=Object.fromEntries(['gallery','host-raw','host-viewport'].map(kind=>[kind,[...captures.values()].filter(c=>c.kind===kind).length]));
assert.deepEqual(captureKinds,{gallery:52,'host-raw':8,'host-viewport':6});
assert.equal(captures.size,66);
const reviewPath=`${dir}/visual-review-final.json`,review=read(reviewPath);
assert.equal(review.rawCapturesActuallyViewed.length,12);
for(const sample of review.rawCapturesActuallyViewed){
  assert.equal(sample.actuallyViewed,true);
  assert.equal(captures.get(sample.file)?.sha256,sample.sha256,sample.file);
}
const previewsPath=`${dir}/final/previews/provenance-index.json`, previews=read(previewsPath);
assert.equal(hash(previews.sourceReport),previews.sourceReportSha256);
assert.equal(previews.qualification,qualificationPath);
assert.deepEqual(previews.sheets.map(s=>s.family).sort(),['avp','classic','feral']);
const previewSources=new Set();
for(const sheet of previews.sheets){
  for(const key of ['image','contactSheet','selection'])assert.equal(hash(sheet[key]),sheet[key+'Sha256'],sheet[key]);
  const index=read(sheet.contactSheet);
  assert.equal(index.file,sheet.image);
  assert.equal(index.sha256,sheet.imageSha256);
  assert.equal(index.sourceReportSha256,sheet.selectionSha256);
  assert.equal(index.generatorSha256,hash(index.generator));
  assert.equal(index.sources.length,5);
  for(const source of index.sources){
    assert.equal(source.family,sheet.family);
    assert.equal(captures.get(source.file)?.sha256,source.sha256,source.file);
    previewSources.add(source.file);
  }
}
assert.equal(previewSources.size,15);
assert.equal(previews.chargedViewportsViewed.length,2);
for(const frame of previews.chargedViewportsViewed){
  assert.equal(captures.get(frame.file)?.sha256,frame.sha256,frame.file);
  assert.ok(frame.inkCoverage>=.9);
  assert.deepEqual(frame.domCollisions,[]);
}
let generatedSources=0;
for(const manifestPath of ['production/fps-grips-20261210/generated-assets.json',`${dir}/generated-assets.json`]){
  for(const entry of read(manifestPath).entries){
    assert.equal(hash('public'+entry.src),entry.sha256,entry.src);assert.equal(hash(entry.originalGenerationPath),entry.sha256,entry.src);
    assert.equal(entry.byteIdenticalToGeneration,true);generatedSources++;
  }
}
assert.equal(generatedSources,26);
assert.equal(hash('package-lock.json'),'402954cd546ed76dfb48ef1e7c41685ff882ff943cb58db45cb09a74b1dc2a87');
assert.equal(execFileSync('git',['diff','--name-only','HEAD','--','production','package.json','package-lock.json'],{encoding:'utf8'}).trim(),'','existing committed evidence/dependencies must remain unchanged');
const changed=execFileSync('git',['ls-files','-m','-o','--exclude-standard'],{encoding:'utf8'}).trim().split('\n');
const excluded=new Set([`${dir}/delivery-manifest.json`,`${dir}/final-checks.json`]);
const files=changed.filter(file=>!excluded.has(file)&&fs.existsSync(file)&&fs.statSync(file).isFile());
const manifest={schema:1,sourceBaseCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),files:Object.fromEntries(files.sort().map(file=>[file,{sha256:hash(file),bytes:fs.statSync(file).size}]))};
fs.writeFileSync(`${dir}/delivery-manifest.json`,JSON.stringify(manifest,null,2)+'\n');
const result={schema:1,finishedAt:new Date().toISOString(),technicalReferenceScopePassed:true,catalogueWideCanonicalFidelityCertified:false,
  sourceBaseCommit:manifest.sourceBaseCommit,checks,qualification:qualificationPath,qualificationSha256:hash(qualificationPath),
  staticPresentations:qualification.staticPresentations,actualInputChecks:qualification.actualInputChecks,
  captureFilesVerified:captures.size,uniqueCaptureSha256Count:new Set([...captures.values()].map(c=>c.sha256)).size,
  captureKinds,visualReview:reviewPath,visualReviewSha256:hash(reviewPath),
  authoredForegroundsActuallyPainted:[...drawnForegroundSources].sort(),generatedSourcesVerified:generatedSources,
  dependenciesUnchanged:true,historicalCommittedEvidenceUnchanged:true,
  previews:previewsPath,previewsSha256:hash(previewsPath),previewSourcesVerified:previewSources.size,
  scope:'Four reference compositions across three game families. 52 static presentations and 15 actual input checks. Source-only vinext compilation omits DLC, audio and biome prebuild in this partial checkout.',
  limitations:['Generated original studies retain generated-unvalidated status. No franchise 1:1 certification.','The new rifle foreground is reserved for the Broken Tusk model. Other rifles retain their source and hand fallback.','Portrait framing may crop parts of the weapon, bracers and fingers outside the viewport.','Positive healing GUI witness covers native mobile. Isles positive heal timing has unit coverage, with GUI checks for full-health refusal, charge and fire.'],
  manifest:`${dir}/delivery-manifest.json`,manifestSha256:hash(`${dir}/delivery-manifest.json`)};
fs.writeFileSync(`${dir}/final-checks.json`,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({technicalReferenceScopePassed:true,staticPresentations:result.staticPresentations,actualInputChecks:result.actualInputChecks,captureFilesVerified:result.captureFilesVerified,generatedSourcesVerified:generatedSources,manifestFiles:files.length}));
