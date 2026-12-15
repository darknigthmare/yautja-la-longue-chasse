/** Strict diagnostics for the changed V245 entrypoints, using real dependencies. */
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const targets=[
'app/game/HomeworldQuestPanelV245.tsx','app/game/homeworldQuestRendererV245.ts',
'app/game/HomeworldOpenWorldV225.tsx','app/game/MobilityGarage.tsx',
'app/game/homeworldTraversalRendererV231.ts','app/game/homeworldInstanceRendererV241.ts','app/game/homeworldEliteRendererV242.ts',
'app/game/systems/homeworldQuestTypesV245.ts','app/game/systems/homeworldQuestCatalogueV245.ts','app/game/systems/homeworldQuestsV245.ts','app/game/systems/homeworldQuestsV244.ts',
'app/game/systems/homeworldOpenWorldV225.ts','app/game/systems/homeworldTraversalCheckpointV236.ts',
'app/game/systems/homeworldSurfaceGuidanceV245.ts','app/game/systems/homeworldInstanceAwareNavigationV242.ts',
'app/game/systems/homeworldInstanceNavigationV241.ts',
'app/game/systems/homeworldInstancesV241.ts','app/game/systems/homeworldHuntIntegrationV242.ts','app/game/systems/homeworldHuntsV242.ts',
'app/game/save.ts','app/game/types.ts','app/dev/campaign-exercise.tsx','app/dev/updates.ts','tests/browser/homeworld-quests-v245.fixture.tsx'];
const configPath=path.join(root,'tsconfig.json'), config=ts.readConfigFile(configPath,ts.sys.readFile);
const parsed=ts.parseJsonConfigFileContent({...config.config,files:[...targets,'types/clan-war-v120-css.d.ts'],include:[],exclude:[],compilerOptions:{...config.config.compilerOptions,incremental:false,plugins:[],allowJs:false,types:['node','react','react-dom'],typeRoots:[path.join(root,'node_modules/@types')]}},ts.sys,root,undefined,configPath);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const hashes=Object.fromEntries(targets.map(p=>[p,hash(readFileSync(path.join(root,p)))]));
const program=ts.createProgram(parsed.fileNames,parsed.options), diagnostics=[...parsed.errors,...program.getOptionsDiagnostics()];
for(const target of targets){const file=program.getSourceFile(path.join(root,target));if(!file)throw Error('Missing target '+target);diagnostics.push(...program.getSyntacticDiagnostics(file),...program.getSemanticDiagnostics(file));console.log('Checked '+target);}
const changed=targets.filter(p=>hash(readFileSync(path.join(root,p)))!==hashes[p]);
const result={status:diagnostics.length||changed.length?'failed':'passed-scoped',strict:parsed.options.strict,typescript:ts.version,targets,sourceSha256:hashes,changedDuringCheck:changed,sourceFiles:program.getSourceFiles().length,diagnostics:diagnostics.map(d=>({code:d.code,file:d.file?path.relative(root,d.file.fileName):null,line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')})),scope:'Current listed target syntactic and semantic diagnostics with real dependency resolution. Not a full repository tsc or production build.'};
writeFileSync(path.resolve(process.argv[2] ?? path.join(root,'docs/qa/homeworld-v245/typecheck-result.json')),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,sourceFiles:result.sourceFiles,diagnostics:result.diagnostics},null,2));
if(result.status!=='passed-scoped')process.exitCode=1;
