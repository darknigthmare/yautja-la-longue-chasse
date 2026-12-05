import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
export async function loadRtsV242() {
  const modules = ['clanWarRtsPassageMissionsV242', 'clanWarRtsBeaconMissionsV241', 'clanWarRtsTacticsV236', 'clanWarRtsLogisticsV235', 'clanWarRts25dV234', 'clanWarBibleV6'];
  const result = await build({ stdin: { contents: modules.map(name => `export * from './app/game/systems/${name}';`).join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
}
/** The initial source roster is unchanged. Every later mutation comes from a
 * public command or the production simulation. No health/position fixtures. */
export function runRts11NativeV242(api) {
  const rules = api.DEFAULT_WAR_RULES_V6; let state = api.createWarRts25dV242('W3-RTS11', rules);
  const people = state.units.filter(u => u.side === 'ally').map(u => u.id), original = state.units.map(u => ({ id: u.id, side: u.side, unitId: u.unitId, maxHp: u.maxHp }));
  const id = name => 'W242-W3-RTS11-' + name, commands = [], checkpoints = [], milestones = []; let allyShots = 0, enemyShots = 0;
  function command(value) { const result = api.commandWarRts25dV242(state, value); assert.equal(result.accepted, true, result.message); commands.push({ time: state.time, command: structuredClone(value) }); state = result.state; }
  function advance(limit, until) { for (let i = 0; i < Math.ceil(limit * 10) && state.phase === 'active' && !until(state); i++) { const first = state.nextEffect; state = api.stepWarRts25dV242(state, .1); allyShots += state.effects.filter(e => e.id >= first && e.kind === 'shot' && e.side === 'ally').length; enemyShots += state.effects.filter(e => e.id >= first && e.kind === 'shot' && e.side === 'enemy').length; } assert.equal(until(state), true, `Native route stopped at ${state.time.toFixed(2)}: ${state.lastMessage}\n${JSON.stringify({defense:state.missionV242.defense,people:state.units.filter(u=>u.side==='ally').map(u=>({id:u.id,hp:u.hp,x:u.x,y:u.y})),orders:state.missionV242.orders,travelers:state.missionV242.travelers,rivals:state.missionV242.rivalPlans})}`); }
  function checkpoint(label) { const saved = api.serializeWarRts25dV242(state), restored = api.restoreWarRts25dV242(saved, rules); assert.ok(restored, `Checkpoint rejected: ${label}`); assert.deepEqual(JSON.parse(api.serializeWarRts25dV242(restored)), JSON.parse(saved)); state = restored; checkpoints.push({ label, time: state.time, sha256: createHash('sha256').update(saved).digest('hex') }); assert.equal(api.warRtsLogisticsBalanceV235(state).balanced, true); }
  function milestone(label) { checkpoint(label); milestones.push({ label, time: state.time, trap: state.missionV242.trap.placement, witnessedCrossings: [...state.missionV242.witnessedCrossings], returned: state.missionV242.extraction.extractedUnitIds.length }); }
  checkpoint('source-start');
  command({kind:'mission-action',actionId:id('human-tracks-identify'),unitIds:[people[0]]});
  command({kind:'mission-action',actionId:id('prey-tracks-identify'),unitIds:[people[1]]});
  command({kind:'mission-action',actionId:id('watch-ford'),unitIds:[people[2]]});
  advance(20,s=>s.missionV242.traces.every(t=>t.identifiedAt!==null)); milestone('both-tracks-read-on-site');
  command({kind:'mission-action',actionId:id('disarm'),unitIds:[people[3]]});
  command({kind:'mission-action',actionId:id('defend-bank'),unitIds:[people[0],people[4]]});
  advance(20,s=>s.missionV242.trap.placement==='carried'); milestone('same-trap-folded-and-carried');
  command({kind:'mission-drop',objectId:id('trap')}); milestone('trap-deposited-at-real-position');
  command({kind:'mission-action',actionId:id('pickup'),unitIds:[people[3]]});
  advance(8,s=>s.missionV242.trap.placement==='carried');
  command({kind:'mission-action',actionId:id('arm-bank'),unitIds:[people[3]]});
  advance(20,s=>s.missionV242.trap.placement==='armed'); milestone('same-trap-reinstalled-outside-human-route');
  advance(50,s=>s.missionV242.defense.securedAt!==null); milestone('crossings-witnessed-and-rival-approach-diverted');
  assert.ok(state.missionV242.rivalPlans.some(p=>p.guardObservedAt!==null));
  const sightings = api.warRtsMissionContractV242(state).ford;
  assert.ok(sightings.lastSeen.length>0 || sightings.travelers.length>0);
  command({kind:'mission-evacuate',unitIds:state.units.filter(u=>u.side==='ally'&&u.status==='active').map(u=>u.id)});
  advance(35,s=>s.phase!=='active'); milestone('physical-return');
  assert.equal(state.phase,'victory'); assert.equal(state.missionV242.extraction.extractedUnitIds.length,5);
  assert.deepEqual(state.units.map(u=>({id:u.id,side:u.side,unitId:u.unitId,maxHp:u.maxHp})),original);
  assert.equal(state.missionV242.report.campaignApplied,false);
  return {state,receipt:{version:242,scenario:'W3-RTS11',fixtureMutations:[],sourcePeople:original,commands,checkpoints,milestones,result:state.phase,time:state.time,
    returned:[...state.missionV242.extraction.extractedUnitIds],lost:[...state.missionV242.extraction.lostUnitIds],trap:{...state.missionV242.trap},
    travelers:structuredClone(state.missionV242.travelers),knownTravelers:api.warRtsMissionContractV242(state).ford,
    combat:{allyShots,enemyShots,people:state.units.map(u=>({id:u.id,side:u.side,hp:u.hp,status:u.status,x:u.x,y:u.y}))},
    rivalPlans:structuredClone(state.missionV242.rivalPlans),logistics:api.warRtsLogisticsBalanceV235(state),campaignApplied:false,
    limits:['Headless production engine route, not a browser playthrough or a frame-rate measurement.','Two unnamed adult travelers and all timings are original exercise tuning.','Crossing is witnessed locally; arrivals outside line of sight are not revealed by the interface.','No campaign territory, common rank, trophy or XP transaction is applied.']}};
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {receipt}=runRts11NativeV242(await loadRtsV242()); const out=resolve('docs/qa/clan-war-rts-v242/native-rts11.json'); await mkdir(dirname(out),{recursive:true}); await writeFile(out,JSON.stringify(receipt,null,2)+'\n'); console.log(JSON.stringify({result:receipt.result,time:receipt.time,returned:receipt.returned.length,lost:receipt.lost.length,checkpoints:receipt.checkpoints.length,shots:[receipt.combat.allyShots,receipt.combat.enemyShots],out},null,2));
}
