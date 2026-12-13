/** Follow-up sparse materialization. Separate ledger; previous qualified evidence stays immutable. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const commit='47e43fe35612d761af98f25980b3b424db43290c';
const repository='darknigthmare/yautja-la-longue-chasse';
const oldRoot='/workspace/yautja-la-longue-chasse';
const requested=[...new Set(process.argv.slice(2))];
assert.ok(requested.length>0,'Pass explicit public paths to materialize');
for(const file of requested)assert.ok(/^public\/[a-zA-Z0-9._/-]+$/.test(file)&&!file.split('/').some(part=>part==='.'||part==='..'),'Only literal public paths are accepted');
const tree=execFileSync('git',['ls-tree','-z',commit,'--',...requested],{cwd:root,encoding:'utf8'});
const entries=new Map(tree.split('\0').filter(Boolean).map(line=>{
  const parsed=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);assert.ok(parsed,'Expected a regular Git blob');return[parsed[3],parsed[2]];
}));
const digest=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
const blobId=bytes=>digest(Buffer.concat([Buffer.from(`blob ${bytes.length}\0`),bytes]),'sha1');
const optionalRead=async file=>{try{return await fs.readFile(file);}catch(error){if(error.code==='ENOENT')return null;throw error;}};
const reportFile=path.join(root,'production/fps-followup-20261210/native-materialization.json');
const existing=await optionalRead(reportFile),report=existing?JSON.parse(existing):{commit,repository,scope:'Exact native Git bytes only; no generated or missing-image substitute.',files:[]};
assert.equal(report.commit,commit);
for(const file of requested){
  const expected=entries.get(file);assert.ok(expected,`Not a committed native blob: ${file}`);
  const destination=path.join(root,file);let bytes=await optionalRead(destination),transport='already-materialized';
  if(bytes)assert.equal(blobId(bytes),expected,`Existing file differs; refusing overwrite: ${file}`);
  else{
    const old=await optionalRead(path.join(oldRoot,file));
    if(old&&blobId(old)===expected){bytes=old;transport='old-checkout-copy-with-identical-git-blob';}
    else{bytes=execFileSync('curl',['--fail','--silent','--show-error','--max-time','60',`https://raw.githubusercontent.com/${repository}/${commit}/${file}`],{maxBuffer:40*1024*1024});transport='raw-github-pinned-commit';}
    assert.equal(blobId(bytes),expected,`Downloaded bytes differ from Git: ${file}`);
    await fs.mkdir(path.dirname(destination),{recursive:true});await fs.writeFile(destination,bytes);
  }
  const entry={path:file,gitBlob:expected,sha256:digest(bytes),bytes:bytes.length,transport};
  report.files=report.files.filter(item=>item.path!==file);report.files.push(entry);console.log(JSON.stringify(entry));
}
report.files.sort((a,b)=>a.path.localeCompare(b.path));
await fs.mkdir(path.dirname(reportFile),{recursive:true});await fs.writeFile(reportFile,JSON.stringify(report,null,2)+'\n');
