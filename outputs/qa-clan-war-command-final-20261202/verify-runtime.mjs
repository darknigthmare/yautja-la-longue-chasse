import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const directory='outputs/qa-clan-war-command-final-20261202';
const target=directory+'/runtime-inputs.json';
const sourceCommit=process.env.SOURCE_COMMIT;
const git=args=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24*1024*1024}).trim();
assert.equal(git(['rev-parse','HEAD']),sourceCommit);
const selected=JSON.parse(fs.readFileSync(directory+'/test-selection.json','utf8')).files;
const entries=[];
function visit(file){
 if(!fs.existsSync(file))return;
 const stat=fs.lstatSync(file);assert(!stat.isSymbolicLink(),'No runtime symlink: '+file);
 if(stat.isDirectory()){for(const name of fs.readdirSync(file).sort())visit(path.posix.join(file,name));return;}
 assert(stat.isFile(),file);
 const bytes=fs.readFileSync(file);
 entries.push({path:file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
for(const file of ['app','types','scripts','content','build','.openai','public','package.json','package-lock.json','next.config.ts','next.config.mjs','tsconfig.json','tsconfig.clan-war-v147.json','eslint.config.mjs',...selected])visit(file);
const rows=[...new Map(entries.map(row=>[row.path,row])).values()].sort((a,b)=>a.path.localeCompare(b.path));
const snapshot={schema:'yautja.clan-war-runtime-freeze.v1',sourceCommit,sourceAppTree:git(['rev-parse','HEAD:app']),scope:'All physically mounted application, public runtime, recipe and selected-test inputs; sparse checkout omissions are not claimed. Original materializer and native Git-byte receipts remain separate.',files:rows.length,bytes:rows.reduce((sum,row)=>sum+row.bytes,0),entries:rows};
const encoded=JSON.stringify(snapshot,null,2)+'\n';
if(process.argv[2]==='--write')fs.writeFileSync(target,encoded);
else{assert.equal(process.argv[2],'--check');assert.equal(fs.readFileSync(target,'utf8'),encoded,'Runtime or recipe bytes changed after freeze');}
console.log(JSON.stringify({status:process.argv[2]==='--write'?'SNAPSHOT_WRITTEN':'PASS',files:rows.length,bytes:snapshot.bytes,sha256:createHash('sha256').update(encoded).digest('hex')}));
