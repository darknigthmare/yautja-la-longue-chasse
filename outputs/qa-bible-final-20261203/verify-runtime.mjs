
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process'; import {createHash} from 'node:crypto';
const entries=[],roots=['app','scripts','public','content','desktop','types','build','.openai','art-source/official-parts-v215','docs/customisation-yautja-v181-source-inventory.csv','package.json','package-lock.json','next.config.ts','tsconfig.json'];
function visit(file){if(!fs.existsSync(file))return;const stat=fs.lstatSync(file);assert(!stat.isSymbolicLink(),'Unexpected runtime symlink: '+file);if(stat.isDirectory()){for(const name of fs.readdirSync(file).sort())visit(path.posix.join(file,name));}else{assert(stat.isFile());const bytes=fs.readFileSync(file);entries.push({path:file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}}
for(const root of roots)visit(root);
const git=args=>execFileSync('git',args,{encoding:'utf8'}).trim();assert.equal(git(['rev-parse','HEAD']),process.env.SOURCE_COMMIT);
const value={schema:'yautja.bible-runtime-freeze.v1',sourceCommit:process.env.SOURCE_COMMIT,sourceAppTree:git(['rev-parse','HEAD:app']),scope:'All physically mounted runtime sources, native art, generated DLC runtime and actual recipes. Generated Prey resources are separately prepared from their committed source pack. Sparse omissions are not claimed.',files:entries.length,bytes:entries.reduce((sum,row)=>sum+row.bytes,0),entries};
const encoded=JSON.stringify(value,null,2)+'\n',file='outputs/qa-bible-final-20261203/runtime-inputs.json';
if(process.argv[2]==='--write')fs.writeFileSync(file,encoded);else{assert.equal(process.argv[2],'--check');assert.equal(fs.readFileSync(file,'utf8'),encoded,'Runtime bytes changed during browser verification');}
console.log(JSON.stringify({status:process.argv[2]==='--write'?'SNAPSHOT_WRITTEN':'PASS',files:entries.length,sha256:createHash('sha256').update(encoded).digest('hex')}));
