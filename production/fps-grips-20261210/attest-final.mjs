import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const dir='production/fps-grips-20261210';
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const checks=[];
for(const id of ['source-build','typegen','typecheck','lint','regressions']){
  const file=`${dir}/${id}-result.json`,result=read(file);
  assert.equal(result.exitCode,0,file);assert.deepEqual(result.changedInputs,[],file);
  for(const [source,sha]of Object.entries(result.sourceSha256))assert.equal(hash(source),sha,`${file}: ${source}`);
  if(id==='regressions'){assert.ok(result.counts.tests>=334);assert.equal(result.counts.fail,0);assert.equal(result.counts.skipped,0);}
  checks.push({name:id,result:file,sha256:hash(file),...(result.counts?{counts:result.counts}:{})});
}
const groups=['gallery-classic','gallery-anatomies','gallery-portrait','gallery-offset','gallery-released','gallery-bow-charge','gallery-folded','gallery-rifle-attack','native-mobile','native-fixed-portrait','isles'];
let captures=0;
for(const group of groups){
  const file=`${dir}/final/${group}/browser-report.json`,report=read(file);
  assert.equal(report.technicalPass,true,file);assert.equal(report.goalSatisfied,false,file);
  for(const key of ['changedInputs','changedAssets','errors','httpErrors','assetErrors'])assert.deepEqual(report[key],[],`${file}: ${key}`);
  for(const [source,sha]of Object.entries(report.sourceSha256))assert.equal(hash(source),sha,`${file}: ${source}`);
  for(const [source,asset]of Object.entries(report.assets))assert.equal(hash(source),asset.sha256,`${file}: ${source}`);
  for(const capture of report.captures){
    for(const [fileKey,shaKey]of [['file','sha256'],['rawFile','rawSha256'],['viewportFile','viewportSha256']]){
      if(!capture[fileKey])continue;
      const artifact=path.join(path.dirname(file),capture[fileKey]);assert.equal(hash(artifact),capture[shaKey],artifact);captures++;
    }
  }
  checks.push({name:group,result:file,sha256:hash(file),captures:report.captures.length,controls:report.checks.length});
}
const art=read(`${dir}/generated-assets.json`);
for(const entry of art.entries){assert.equal(hash('public'+entry.src),entry.sha256);assert.equal(hash(entry.originalGenerationPath),entry.sha256);assert.equal(entry.byteIdenticalToGeneration,true);
  if(entry.replacesRejectedSourceSha256)assert.equal(hash(entry.referenceSources[0]),entry.replacesRejectedSourceSha256);
}
assert.equal(hash('package-lock.json'),'402954cd546ed76dfb48ef1e7c41685ff882ff943cb58db45cb09a74b1dc2a87');
const historical=['production/fps-lock-arsenal-20261210','production/fps-followup-20261210','production/fps-20261210','package.json','package-lock.json'];
assert.equal(execFileSync('git',['diff','--name-only','HEAD','--',...historical],{encoding:'utf8'}).trim(),'','historical evidence/dependencies remain unchanged');
const changed=execFileSync('git',['ls-files','-m','-o','--exclude-standard'],{encoding:'utf8'}).trim().split('\n');
const excluded=new Set([`${dir}/delivery-manifest.json`,`${dir}/final-checks.json`]);
const files=changed.filter(file=>!excluded.has(file)&&fs.existsSync(file)&&fs.statSync(file).isFile());
const manifest={schema:1,sourceBaseCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),files:Object.fromEntries(files.sort().map(file=>[file,{sha256:hash(file),bytes:fs.statSync(file).size}]))};
fs.writeFileSync(`${dir}/delivery-manifest.json`,JSON.stringify(manifest,null,2)+'\n');
const result={schema:1,finishedAt:new Date().toISOString(),technicalChecksPassed:true,goalSatisfied:false,
  blockedGoals:['No new rear/dorsal cannon POV art was produced; ImageGen refused that output.','235 model classifications are not 235 inspected, canonically faithful grips.','Fugitive support remains unverified; generated hand studies are not artist-certified 1:1.','Emissary manual aim(.72,.39) remains unresolved at390x608/844, idle/attack.5; the49-presentation scope does not qualify those angles.'],
  sourceBaseCommit:manifest.sourceBaseCommit,checks,rawCaptureFilesVerified:captures,activeGeneratedImagesVerified:art.entries.length,
  dependenciesUnchanged:true,historicalEvidenceUnchanged:true,manifest:`${dir}/delivery-manifest.json`,manifestSha256:hash(`${dir}/delivery-manifest.json`),
  scope:'Targeted code, art-source, presentation and host-input checks. Artistic limitations remain explicit; source-only vinext build omits DLC/audio/biome prebuild in this partial checkout.'};
fs.writeFileSync(`${dir}/final-checks.json`,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({technicalChecksPassed:result.technicalChecksPassed,goalSatisfied:result.goalSatisfied,rawCaptureFilesVerified:captures,activeGeneratedImagesVerified:art.entries.length,manifestFiles:files.length}));
