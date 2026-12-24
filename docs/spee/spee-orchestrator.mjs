#!/usr/bin/env node
// Read-only planning CLI. Never changes status, runs agents, merges or deploys.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=(name)=>readFileSync(new URL(name,import.meta.url));
const raw=read('./SPEE_Ticket_Index_V120.json');
const index=JSON.parse(raw);
const policy=JSON.parse(read('./SPEE_Orchestrator_Policy_V120.json'));
const tickets=index.tickets;
const ids=new Map(tickets.map(t=>[t.id,t]));
const priorities=new Map(policy.priorities.map(t=>[t.id,t.priority]));
const errors=[];
const blob=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
if(blob!==policy.indexBlob)errors.push('Policy index blob mismatch');
if(ids.size!==tickets.length)errors.push('Duplicate ticket ID');
if(index.baseline!==policy.baseline)errors.push('Baseline mismatch');
if(priorities.size!==tickets.length)errors.push('Priority count mismatch');
for(const t of tickets){
 if(!priorities.has(t.id))errors.push('Missing priority '+t.id);
 if(!Object.hasOwn(policy.workflow.allowedTransitions,t.status))errors.push('Unknown status '+t.id);
 for(const d of t.dependencies)if(!ids.has(d))errors.push('Unknown dependency '+t.id+' -> '+d);
}
const seen=new Set(),waves=[];
while(true){
 const wave=tickets.filter(t=>!seen.has(t.id)&&t.dependencies.every(d=>seen.has(d)));
 if(!wave.length)break;
 waves.push(wave.map(t=>t.id));wave.forEach(t=>seen.add(t.id));
}
if(seen.size!==tickets.length)errors.push('Cycle or unresolved dependency');
const accepted=new Set(['ACCEPTED','MERGED','RELEASED']);
const candidates=tickets.filter(t=>t.status==='PROPOSED'&&t.dependencies.every(d=>accepted.has(ids.get(d)?.status)));
const counts={};for(const t of tickets)counts[t.status]=(counts[t.status]||0)+1;
const command=process.argv[2]||'validate';
const outputs={
 validate:()=>({valid:!errors.length,errors,tickets:tickets.length,waves:waves.map(w=>w.length)}),
 next:()=>({candidates:candidates.map(t=>({id:t.id,priority:priorities.get(t.id),work:t.work})),warning:'Candidates only; readiness requires reviewed priority, paths, baseline and PR diff.'}),
 conflicts:()=>({groups:policy.sharedReferenceGroups,warning:'Filename hints, not confirmed write conflicts.'}),
 plan:()=>({waves,warning:'Topological order only, not a schedule or execution authorization.'}),
 status:()=>({counts,priorities:policy.priorityCounts}),
 report:()=>({tickets:tickets.length,counts,priorities:policy.priorityCounts,waves:waves.map(w=>w.length),candidateCount:candidates.length,sharedGroups:policy.sharedReferenceGroups.length,missingReferences:policy.missingReferenceTickets}),
 evidence:()=>({required:policy.workflow.acceptedRequires,warning:'Checklist only; no evidence verification implemented.'}),
 fidelity:()=>({required:['Base ID','source','variant','continuity','rights','human review'],warning:'Checklist only; no asset certification performed.'}),
 'release-check':()=>({authorized:false,warning:'Publication requires explicit user authorization and verified evidence; this CLI cannot grant it.'})
};
if(errors.length){console.error(JSON.stringify({errors},null,2));process.exitCode=1;}
else if(!Object.hasOwn(outputs,command)){console.error('Unknown command');process.exitCode=2;}
else console.log(JSON.stringify(outputs[command](),null,2));
