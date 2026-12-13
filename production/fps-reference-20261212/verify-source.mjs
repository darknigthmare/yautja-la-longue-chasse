import fs from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const dir='production/fps-reference-20261212';
const changed=execFileSync('git',['ls-files','-m','-o','--exclude-standard'],{encoding:'utf8'}).trim().split('\n');
const files=[...new Set(['package.json','package-lock.json','next.config.ts','vite.config.ts',...changed.filter(p=>/^(app|tests|scripts)\/.*\.(ts|tsx|css|json|mjs)$/.test(p)),...['production/fps-grips-20261210/generated-assets.json',`${dir}/generated-assets.json`].flatMap(file=>JSON.parse(fs.readFileSync(file)).entries.map(entry=>'public'+entry.src))])].sort();
const hashes=()=>Object.fromEntries(files.map(p=>[p,createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
const jobs=[['source-build','npm',['--ignore-scripts','run','build']],['typegen','node_modules/.bin/next',['typegen']],['typecheck','npm',['run','typecheck']],['lint','node_modules/.bin/eslint',changed.filter(p=>/^(app|tests|scripts)\/.*\.(ts|tsx|mjs)$/.test(p))]];
for(const [id,command,args] of jobs){
  const before=hashes(),startedAt=new Date().toISOString(),fd=fs.openSync(`${dir}/${id}.log`,'w');
  fs.writeSync(fd,`${command} ${args.join(' ')}\n`);
  const child=spawn(command,args,{stdio:['ignore',fd,fd]});
  const result=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',(exitCode,signal)=>resolve({exitCode,signal}));});
  fs.closeSync(fd);
  const after=hashes(),changedInputs=files.filter(p=>before[p]!==after[p]);
  const record={command:[command,...args].join(' '),startedAt,finishedAt:new Date().toISOString(),...result,sourceSha256:before,changedInputs,
    scope:id==='source-build'?'vinext source compiler; DLC/audio/biome prebuild omitted in partial checkout':id==='lint'?'explicit changed/new source/test/script files; production evidence excluded':'project source type checks'};
  fs.writeFileSync(`${dir}/${id}-result.json`,JSON.stringify(record,null,2)+'\n');
  console.log(id,JSON.stringify(result),'changed inputs:',changedInputs.length);
  if(result.exitCode!==0||changedInputs.length){process.exitCode=1;break;}
}
