/** Compare diagnostics in changed/new source files with the exact V244 base.
 * Existing diagnostics remain reported; only newly introduced ones fail. */
import { ESLint } from 'eslint';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
const root=process.cwd(), base=process.argv[2]??'4cf6730892774c20d75b8b4a4e376c7f7a7f8141';
const output=path.resolve(process.argv[3]??'docs/qa/homeworld-v245/lint-result.json');
const changed=execFileSync('git',['diff','--name-only',base],{cwd:root,encoding:'utf8'}).trim().split('\n');
const added=execFileSync('git',['ls-files','--others','--exclude-standard'],{cwd:root,encoding:'utf8'}).trim().split('\n');
const files=[...new Set([...changed,...added])].filter(f=>/\.(tsx?|mjs)$/.test(f)&&!f.startsWith('docs/')).sort();
const eslint=new ESLint({cwd:root}), current=await eslint.lintFiles(files.map(f=>path.join(root,f)));
const excerpt=(src,m)=>{const lines=src.split('\n');if(!m.line)return '';return lines.slice(m.line-1,m.endLine??m.line).join('\n').slice(m.column-1,(m.endLine??m.line)===m.line?(m.endColumn??m.column)-1:undefined);};
const key=(src,m)=>JSON.stringify([m.ruleId,m.severity,m.message.split('\n')[0],excerpt(src,m)]);
const entries=[];let newErrors=0,newWarnings=0;
for(const r of current){const file=path.relative(root,r.filePath),src=readFileSync(r.filePath,'utf8');let previous='';try{previous=execFileSync('git',['show',base+':'+file],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{}
 const original=previous?await eslint.lintText(previous,{filePath:r.filePath}):[];
 const counts=new Map();for(const m of original[0]?.messages??[]){const k=key(previous,m);counts.set(k,(counts.get(k)??0)+1);}
 const messages=r.messages.map(m=>{const k=key(src,m),existing=(counts.get(k)??0)>0;if(existing)counts.set(k,counts.get(k)-1);else if(m.severity===2)newErrors++;else newWarnings++;return {line:m.line,column:m.column,rule:m.ruleId,severity:m.severity,message:m.message.split('\n')[0],source:excerpt(src,m),unchangedDiagnostic:existing};});
 entries.push({file,sourceSha256:createHash('sha256').update(src).digest('hex'),errors:r.errorCount,warnings:r.warningCount,diagnostics:messages});}
const result={status:newErrors||newWarnings?'new-diagnostics':'no-new-diagnostics',base,files:files.length,errors:entries.reduce((n,r)=>n+r.errors,0),warnings:entries.reduce((n,r)=>n+r.warnings,0),newErrorsAgainstBase:newErrors,newWarningsAgainstBase:newWarnings,method:'ESLint on all changed/new TypeScript and MJS files; diagnostics compared to exact base using rule, severity, heading and flagged source span, preserving multiplicity.',entries};
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,entries:entries.filter(r=>r.diagnostics.length)},null,2));
if(newErrors||newWarnings)process.exitCode=1;
