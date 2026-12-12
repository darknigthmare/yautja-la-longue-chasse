/** Restore historical assets for the grips iteration; no former evidence is changed. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url)),execute=promisify(execFile);
const commit='304340431fb143bdad4a5c0a8c1d98c317162744',repository='darknigthmare/yautja-la-longue-chasse';
const args=process.argv.slice(2),manifestAt=args.indexOf('--manifest');
const manifest=manifestAt>=0?JSON.parse(await fs.readFile(path.resolve(root,args[manifestAt+1]),'utf8')):null;
const records=manifest?manifest.requests:args.map(file=>({path:file}));
assert.ok(Array.isArray(records)&&records.length>0,'Pass explicit public paths or --manifest');
const requested=[...new Map(records.map(record=>{const file=record.path.startsWith('/')?'public'+record.path:record.path;assert.ok(/^public\/[a-zA-Z0-9._/-]+$/.test(file)&&!file.split('/').some(part=>part==='.'||part==='..'));return[file,{...record,file}];})).values()];
const tree=execFileSync('git',['ls-tree','-z',commit,'--',...requested.map(r=>r.file)],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
const entries=new Map(tree.split('\0').filter(Boolean).map(line=>{const match=/^(?:100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);assert.ok(match,'A regular committed public blob is required');return[match[2],match[1]];}));
const digest=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
const blobId=bytes=>digest(Buffer.concat([Buffer.from(`blob ${bytes.length}\0`),bytes]),'sha1');
const read=async file=>{try{return await fs.readFile(file);}catch(error){if(error.code==='ENOENT')return null;throw error;}};
const reportFile=path.join(root,'production/fps-reference-20261212/historical-materialization.json');
const existing=await read(reportFile),report=existing?JSON.parse(existing):{commit,repository,scope:'Exact closed registry sources, Git blob plus catalogue SHA256/bytes/dimensions. No image substitute.',files:[]};assert.equal(report.commit,commit);
const ledger=new Map(report.files.map(r=>[r.path,r])),errors=[];let cursor=0,done=0;
async function worker(){
  while(cursor<requested.length){const record=requested[cursor++],file=record.file;
    try{
      const expected=entries.get(file);assert.ok(expected,`Not a committed source: ${file}`);const destination=path.join(root,file);let bytes=await read(destination),transport='already-materialized';
      if(!bytes){const old=await read(path.join('/workspace/yautja-la-longue-chasse',file));if(old&&blobId(old)===expected){bytes=old;transport='old-checkout-copy-with-identical-git-blob';}else{bytes=(await execute('curl',['--fail','--silent','--show-error','--retry','1','--retry-delay','1','--max-time','60',`https://raw.githubusercontent.com/${repository}/${commit}/${file}`],{encoding:'buffer',maxBuffer:40*1024*1024})).stdout;transport='raw-github-pinned-commit';}}
      assert.equal(blobId(bytes),expected,`Git blob mismatch: ${file}`);if(record.sha256)assert.equal(digest(bytes),record.sha256,`Catalogue SHA mismatch: ${file}`);if(record.bytes!==undefined)assert.equal(bytes.length,record.bytes,`Catalogue byte count mismatch: ${file}`);
      let dimensions=null;if(record.width!==undefined||record.height!==undefined){const info=await sharp(bytes).metadata();if(record.width!==undefined)assert.equal(info.width,record.width);if(record.height!==undefined)assert.equal(info.height,record.height);dimensions={width:info.width,height:info.height};}
      if(transport!=='already-materialized'){await fs.mkdir(path.dirname(destination),{recursive:true});await fs.writeFile(destination,bytes);}
      ledger.set(file,{path:file,gitBlob:expected,sha256:digest(bytes),bytes:bytes.length,...(dimensions??{}),kind:record.kind??null,transport});
    }catch(error){errors.push({path:file,error:String(error)});}
    done++;if(done%25===0||done===requested.length)console.log(JSON.stringify({verifiedOrAttempted:done,total:requested.length,errors:errors.length}));
  }
}
await Promise.all(Array.from({length:Math.min(4,requested.length)},()=>worker()));
report.files=[...ledger.values()].sort((a,b)=>a.path.localeCompare(b.path));report.errors=errors;report.completedAt=new Date().toISOString();await fs.mkdir(path.dirname(reportFile),{recursive:true});await fs.writeFile(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({commit,requested:requested.length,verified:requested.length-errors.length,errors,report:path.relative(root,reportFile)}));if(errors.length)process.exitCode=1;
