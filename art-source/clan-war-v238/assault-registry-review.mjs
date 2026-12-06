import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const repo=process.cwd();
const require=createRequire(join(repo,'package.json')),{build,transform}=require('esbuild'),ts=require('typescript');
const moduleNames=['clanWarBibleV6','clanWarOperationsV115','clanWarAssaultMapsV238','clanWarAssaultNavigationV238','clanWarAssaultMissionsV238','clanWarAssaultCareV237','clanWarAssaultTerrainV236','clanWarParallelModesV137','clanWarParallelModesV138','clanWarParallelModesV139','clanWarFocusV142'];
const bundle=await build({stdin:{contents:moduleNames.map(name=>`export * from './app/game/systems/${name}';`).join('\n'),resolveDir:repo},bundle:true,write:false,format:'esm',platform:'node',target:'node22',logLevel:'silent'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const testPath=join(repo,'tests/clan-war-assault-maps-v238.test.mjs'),testSource=await readFile(testPath,'utf8');
const ast=ts.createSourceFile(testPath,testSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const helperNames=['patch','save','begin','deployed','actor','place','atNode','rivalAt','command','close','carriedPatient'];
const helperNodes=ast.statements.filter(node=>ts.isFunctionDeclaration(node)?helperNames.includes(node.name?.text):ts.isVariableStatement(node)&&node.declarationList.declarations.some(item=>helperNames.includes(item.name.getText(ast))));
assert.equal(helperNodes.length,helperNames.length);
// Test fixtures are copied from the committed review target, not from rewritten
// simulation logic. Their teleports and forced outcome are fixture setup only.
const helperCode=`export function helpers(api,assert){const rules=api.DEFAULT_WAR_RULES_V6;${helperNodes.map(node=>node.getText(ast)).join('\n')};return {${helperNames.join(',')}};}`;
const transformed=await transform(helperCode,{loader:'js',format:'esm',target:'es2022'});
const {helpers}=await import('data:text/javascript;base64,'+Buffer.from(transformed.code).toString('base64'));
const h=helpers(api,assert),rules=api.DEFAULT_WAR_RULES_V6;
const read=s=>api.readWarOperationsV115(JSON.stringify(s),rules);
const results=[];
function mutation(name,state,alter){const changed=structuredClone(state);alter(changed);const restored=read(changed);results.push({name,acceptedInvalidArchive:!!restored});return restored;}
function recovery(state,free,lot){const result=api.beginWarOperationV115(state,'assault',state.strandedAssaultSitesV238[0].territoryId,[free],rules,state.clock+20,'recon',null,undefined,'CW120-A-OR-019',undefined,lot);assert(result.accepted,result.message);assert(read(result.state),'baseline recovery must be valid');return result.state;}

let state=h.deployed('CW120-A-OR-004',['W3-U07','W3-U01'],1),id=h.actor(state).teamId;
state=h.atNode(state,id,'threshold');
state=h.command(state,s=>api.commandWarAssaultSkillV236(s,id,rules));
state=h.patch(state,{actors:[...state.active.assault.actors,h.rivalAt(state,'threshold','review-target','W3-U08',45)]});
state=h.command(state,s=>api.issueWarAssaultSpecialV117(s,id,rules));
state=h.patch(state,{actors:state.active.assault.actors.map(actor=>actor.teamId===id?{...actor,hp:actor.hp-2,assaultCloak:{active:false,energy:2}}:actor)});
assert(read(state));
const free=state.teams[1].id;state=h.close(state);state=recovery(state,free);
assert(state.active.assault.mapV238.origins[0].specialSpent);assert.equal(state.active.assault.mapV238.origins[0].skill,'lock');
mutation('original special consumption erased',state,s=>{s.active.assault.usedSpecials=[];});
mutation('original skill consumption erased',state,s=>{s.active.assault.tacticsV236.skillUses={};});
mutation('isolated original HP increased without a possible medical intervention',state,s=>{s.active.assault.actors.find(actor=>actor.teamId===id).hp++;});
mutation('isolated original cloak energy increased away from extraction',state,s=>{s.active.assault.actors.find(actor=>actor.teamId===id).assaultCloak.energy=5;});
mutation('isolation removed without rendezvous status',state,s=>{s.active.assault.mapV238.isolatedTeamIds=[];});
mutation('rendezvous granted at tick zero without rescuer deployed',state,s=>{s.active.assault.mapV238.isolatedTeamIds=[];s.active.assault.mapV238.recoveredTeamIds=[id];});
const vanished=mutation('origin actor removed with no fall or extraction',state,s=>{s.active.assault.actors=[];s.active.assault.mapV238.isolatedTeamIds=[];});
if(vanished){const retreat=api.requestWarAssaultRetreatV237(vanished,rules);assert(retreat.accepted,retreat.message);const out=api.stepAssaultV115(retreat.state,rules).state;
 results.push({name:'missing-origin settlement',activeEnded:out.active===null,originStillRegistered:out.strandedFormationsV238.some(record=>record.actor.teamId===id),assignment:out.assignments[id]??null,teamFitMembers:out.teams.find(team=>team.id===id).members.filter(member=>member.status==='fit').length,archiveReadable:!!read(out)});
}

let loaded=h.carriedPatient(),carrierId=h.actor(loaded,1).teamId,medic=loaded.teams[2].id;
loaded=h.close(loaded);loaded=recovery(loaded,medic);
mutation('carried patient dropped while its origin carrier remains isolated',loaded,s=>{const p=s.active.assault.supportV237.patients[0];p.phase='waiting';p.carrierTeamId=null;delete s.active.assault.supportV237.rescueOrders[carrierId];});

let medical=h.deployed('CW120-A-OR-004',['W3-U18','W3-U07','W3-U01'],2),medicId=h.actor(medical).teamId,targetId=h.actor(medical,1).teamId;
medical=h.atNode(medical,medicId,'approach');medical=h.atNode(medical,targetId,'approach');
medical=h.patch(medical,{actors:medical.active.assault.actors.map(actor=>actor.teamId===targetId?{...actor,hp:actor.hp-3}:actor)});
medical=h.command(medical,s=>api.commandWarAssaultStabilizeV237(s,medicId,targetId,rules));
medical=h.command(medical,s=>api.cancelWarAssaultSupportV237(s,medicId,rules));
const medicalFree=medical.teams[2].id;medical=h.close(medical);medical=recovery(medical,medicalFree);
assert(medical.active.assault.mapV238.origins.find(o=>o.actor.teamId===medicId).medicalSpent);
mutation('original medical consumption erased',medical,s=>{s.active.assault.supportV237.medicalUsedIds=[];});

const sources={};for(const name of ['clanWarAssaultRegistryV238','clanWarAssaultMissionsV238','clanWarAssaultCareV237','clanWarOperationsV115']){const path='app/game/systems/'+name+'.ts';sources[path]=createHash('sha256').update(await readFile(join(repo,path))).digest('hex');}
const proof={reviewDate:'2026-12-04',scope:'Real begin/commands/reader/settlement. Existing test fixtures supply positions and forced closure. Input corruption probes are independent changes to otherwise accepted archives.',sources,results,acceptedInvalidArchives:results.filter(x=>x.acceptedInvalidArchive).length};
const proofPath=join(repo,'art-source/clan-war-v238/assault-registry-review-proof.json');await writeFile(proofPath,JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify({proof:proofPath,...proof}));
if(process.argv.includes('--expect-fixed'))assert.equal(proof.acceptedInvalidArchives,0,'The archive reader accepted invalid inherited state');
