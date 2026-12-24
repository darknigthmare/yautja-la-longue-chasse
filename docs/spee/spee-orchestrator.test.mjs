import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('.',import.meta.url));
const names=['spee-orchestrator.mjs','SPEE_Ticket_Index_V120.json','SPEE_Orchestrator_Policy_V120.json'];
function fixture(t,mutate){
 const root=mkdtempSync(join(tmpdir(),'spee-cli-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const n of names)copyFileSync(join(dir,n),join(root,n));
 if(mutate){
 const index=JSON.parse(readFileSync(join(root,names[1])));
 const policy=JSON.parse(readFileSync(join(root,names[2])));
 mutate(index,policy);
 const raw=Buffer.from(JSON.stringify(index,null,2));
 policy.indexBlob=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
 writeFileSync(join(root,names[1]),raw);
 writeFileSync(join(root,names[2]),JSON.stringify(policy));
 }
 return root;
}
function run(root,command){return spawnSync(process.execPath,[join(root,names[0]),command],{encoding:'utf8'});}
test('baseline validates 202 unique tickets in ten waves',t=>{
 const r=run(fixture(t),'validate');assert.equal(r.status,0,r.stderr);
 const j=JSON.parse(r.stdout);assert.equal(j.valid,true);assert.equal(j.tickets,202);assert.equal(j.waves.length,10);
});
test('four initial candidates, no readiness claim',t=>{
 const r=run(fixture(t),'next');assert.equal(r.status,0,r.stderr);
 assert.deepEqual(JSON.parse(r.stdout).candidates.map(x=>x.id).sort(),['COMBAT-001','CORE-001','HUNTER-001','PERSIST-001']);
});
test('duplicate ID rejected',t=>{const r=run(fixture(t,j=>j.tickets.push(j.tickets[0])),'validate');assert.equal(r.status,1);assert.match(r.stderr,/Duplicate ticket ID/);});
test('unknown dependency rejected',t=>{const r=run(fixture(t,j=>j.tickets[0].dependencies=['UNKNOWN-001']),'validate');assert.equal(r.status,1);assert.match(r.stderr,/Unknown dependency/);});
test('cycle rejected',t=>{const r=run(fixture(t,j=>j.tickets[0].dependencies=[j.tickets[0].id]),'validate');assert.equal(r.status,1);assert.match(r.stderr,/Cycle/);});
test('unknown status rejected',t=>{const r=run(fixture(t,j=>j.tickets[0].status='FAKE'),'validate');assert.equal(r.status,1);assert.match(r.stderr,/Unknown status/);});
test('tampered index rejected',t=>{const root=fixture(t);const p=join(root,names[1]);writeFileSync(p,readFileSync(p,'utf8')+' ');const r=run(root,'validate');assert.equal(r.status,1);assert.match(r.stderr,/blob mismatch/);});
test('release never authorized',t=>{const r=run(fixture(t),'release-check');assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).authorized,false);});
test('unknown command rejected',t=>{assert.equal(run(fixture(t),'invalid').status,2);});
