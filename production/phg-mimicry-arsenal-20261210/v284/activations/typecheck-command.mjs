import ts from "typescript";
import path from "node:path";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";

const root=process.cwd(),targets=["app/game/isles/islesEquipmentV268.ts","app/game/isles/islesWeaponActivationsV284.ts"];
const hash=file=>createHash("sha256").update(readFileSync(path.join(root,file))).digest("hex");
const pins=Object.fromEntries(targets.map(file=>[file,hash(file)]));
const configPath=path.join(root,"tsconfig.json"),config=ts.readConfigFile(configPath,ts.sys.readFile);
if(config.error)throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText,"\n"));
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root,undefined,configPath);
const program=ts.createProgram(targets.map(file=>path.join(root,file)),{...parsed.options,noEmit:true,incremental:false});
const diagnostics=[...parsed.errors,...program.getOptionsDiagnostics(),...program.getGlobalDiagnostics()];
for(const target of targets){const file=program.getSourceFile(path.join(root,target));if(!file)throw new Error("Missing target: "+target);
  diagnostics.push(...program.getSyntacticDiagnostics(file),...program.getSemanticDiagnostics(file));}
const result={recordedAtUtc:new Date().toISOString(),command:["node","--max-old-space-size=512",path.relative(root,import.meta.filename)],
  scope:"Syntax and semantic diagnostics of two explicit production roots, repository options and real imports; not whole-project typechecking.",
  typescript:ts.version,strict:parsed.options.strict,targets,resolvedSourceFiles:program.getSourceFiles().length,sourceSha256:pins,
  changedDuringCheck:targets.filter(file=>hash(file)!==pins[file]),diagnostics:diagnostics.map(d=>({code:d.code,file:d.file?path.relative(root,d.file.fileName):null,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,message:ts.flattenDiagnosticMessageText(d.messageText,"\n")}))};
writeFileSync(path.join(root,"production/phg-mimicry-arsenal-20261210/v284/activations/typecheck.json"),JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result,null,2));process.exitCode=diagnostics.length||result.changedDuringCheck.length?1:0;
