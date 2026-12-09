import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRtsV242, runRts11NativeV242 } from '../scripts/qa-clan-war-rts11-v242.mjs';
const api = await loadRtsV242(), rules = api.DEFAULT_WAR_RULES_V6;
const id = key => 'W242-W3-RTS11-' + key;
const create = () => api.createWarRts25dV242('W3-RTS11', rules);
const ally = s => s.units.filter(u => u.side === 'ally');
const save = s => api.serializeWarRts25dV242(s);
function command(s, value) { const result = api.commandWarRts25dV242(s, value); assert.equal(result.accepted, true, result.message); return result.state; }
function advance(s, seconds, until = () => false) { for (let i = 0; i < Math.ceil(seconds * 10) && s.phase === 'active' && !until(s); i++) s = api.stepWarRts25dV242(s, .1); return s; }
function roundtrip(s) { const raw = save(s), restored = api.restoreWarRts25dV242(raw, rules); assert.ok(restored); assert.deepEqual(JSON.parse(save(restored)), JSON.parse(raw)); return restored; }
let native;
function result() { return native ??= runRts11NativeV242(api); }
function replayTo(time = Infinity) {
  const log = result().receipt.commands; let s = create(), index = 0;
  for (let n = 0; n < 2000 && s.phase === 'active' && s.time + 1e-8 < time; n++) {
    while (index < log.length && log[index].time <= s.time + 1e-8) s = command(s, log[index++].command);
    s = api.stepWarRts25dV242(s, .1);
  }
  return s;
}
function readTraces(s = create()) {
  const people = ally(s);
  s = command(s, { kind: 'mission-action', actionId: id('human-tracks-identify'), unitIds: [people[0].id] });
  s = command(s, { kind: 'mission-action', actionId: id('prey-tracks-identify'), unitIds: [people[1].id] });
  s = advance(s, 20, v => v.missionV242.traces.every(t => t.identifiedAt !== null));
  assert.ok(s.missionV242.traces.every(t => t.identifiedAt !== null)); return s;
}

test('RTS11 source composition is preserved, neutral identities are outside the roster, and all 24 facades round-trip', () => {
  const s = create(); assert.equal(ally(s).length, 5); assert.equal(s.units.filter(u => u.side === 'enemy').length, 7);
  assert.equal(s.missionV242.travelers.length, 2);
  assert.ok(s.missionV242.travelers.every(t => !s.units.some(u => u.id === t.id)));
  assert.equal(api.WAR_RTS_PHYSICAL_MISSION_IDS_V242.length, 15);
  for (let n = 1; n <= 24; n++) roundtrip(api.createWarRts25dV242('W3-RTS' + String(n).padStart(2, '0'), rules));
  assert.equal(s.missionV242.report.campaignApplied, false);
});

test('the old generic RTS11 keeps its existing people and interpretation on V242 import', () => {
  const old = api.createWarRts25dV241('W3-RTS11', rules), current = api.restoreWarRts25dV242(api.serializeWarRts25dV241(old), rules);
  assert.ok(current); assert.equal(current.missionV242, null); assert.equal(current.missionV237.mode, 'legacy');
  assert.deepEqual(current.units, old.units); assert.equal(api.warRtsMissionContractV242(current).ford, null); roundtrip(current);
});

test('native source-only passage returns five people, keeps seven rivals and reproduces the same command replay', () => {
  const { state, receipt } = result();
  assert.equal(receipt.result, 'victory'); assert.equal(receipt.returned.length, 5); assert.deepEqual(receipt.lost, []);
  assert.deepEqual(receipt.fixtureMutations, []); assert.equal(receipt.checkpoints.length, 7);
  assert.equal(receipt.combat.allyShots, 0); assert.equal(receipt.combat.enemyShots, 0);
  assert.ok(state.units.filter(u => u.side === 'enemy').every(u => u.status === 'active'));
  assert.equal(state.missionV242.witnessedCrossings.length, 2);
  assert.ok(state.missionV242.rivalPlans.some(p => p.guardObservedAt !== null));
  assert.deepEqual(JSON.parse(save(replayTo())), JSON.parse(save(state))); roundtrip(state);
});

test('travelers stop at the physical on-path trap and cannot be selected, attacked or enrolled', () => {
  let s = advance(create(), 40), t = s.missionV242.travelers[0];
  assert.equal(t.waitingReason, 'trap'); assert.ok(t.x <= s.missionV242.trap.x - 55);
  const previous = { x: t.x, y: t.y, motionSeconds: t.motionSeconds };
  s = advance(s, 1); t = s.missionV242.travelers[0];
  assert.deepEqual({ x: t.x, y: t.y, motionSeconds: t.motionSeconds }, previous);
  assert.equal(api.commandWarRts25dV242(s, { kind: 'move', unitIds: [t.id], point: {x: 400, y: 1200} }).accepted, false);
  assert.equal(api.commandWarRts25dV242(s, { kind: 'attack', unitIds: [ally(s)[0].id], targetId: t.id }).accepted, false);
  assert.equal(s.missionV242.defense.securedAt, null); roundtrip(s);
});

test('reading requires the correct role, actual approach and work; pause freezes both reading and travelers', () => {
  let s = create(); const people = ally(s), raw = save(s);
  assert.equal(api.commandWarRts25dV242(s, {kind:'mission-action',actionId:id('human-tracks-identify'),unitIds:[people[3].id]}).accepted,false);
  assert.equal(api.commandWarRts25dV242(s, {kind:'mission-action',actionId:id('disarm'),unitIds:[people[3].id]}).accepted,false);
  assert.equal(save(s),raw); assert.ok(api.warRtsMissionContractV242(s).ford.traces.every(t=>t.trackKind===null));
  s=command(s,{kind:'mission-action',actionId:id('human-tracks-identify'),unitIds:[people[0].id]});
  s=advance(s,15,v=>v.missionV242.traces[0].progress>0); assert.ok(s.time>3); assert.ok(s.missionV242.traces[0].progress<3);
  s=command(s,{kind:'pause',paused:true}); const paused=save(s); s=api.stepWarRts25dV242(s,.2);assert.equal(save(s),paused);roundtrip(s);
  s=command(s,{kind:'pause',paused:false});s=advance(s,5,v=>v.missionV242.traces[0].identifiedAt!==null);
  assert.equal(api.warRtsMissionContractV242(s).ford.traces[0].trackKind,'human');assert.equal(api.warRtsMissionContractV242(s).ford.observation.current,false);roundtrip(s);
});

test('a prior ford sighting becomes dated immediately after the observer is reassigned', () => {
  let s = create(); const observer = ally(s)[2].id;
  s=command(s,{kind:'mission-action',actionId:id('watch-ford'),unitIds:[observer]});
  s=advance(s,20,v=>api.warRtsMissionContractV242(v).ford.observation.current);
  const seenAt=s.missionV242.observedAt;assert.ok(seenAt!==null);
  s=command(s,{kind:'move',unitIds:[observer],point:{x:252,y:1260}});
  assert.equal(api.warRtsMissionContractV242(s).ford.observation.current,false);
  s=advance(s,4);assert.equal(s.missionV242.observedAt,seenAt);assert.equal(s.missionV242.defense.progress,0);roundtrip(s);
});

test('same finite trap occupies the actual U16 hands, drops in place and keeps ownership through a checkpoint', () => {
  let s = readTraces();const porter=ally(s)[3].id;
  s=command(s,{kind:'mission-action',actionId:id('disarm'),unitIds:[porter]});s=advance(s,20,v=>v.missionV242.trap.placement==='carried');
  assert.equal(s.missionV242.trap.carrierId,porter);assert.equal(s.scenarioControl.movementScale[porter],.72);
  assert.equal(api.commandWarRts25dV242(s,{kind:'attack-move',unitIds:[porter],point:{x:1200,y:1020}}).accepted,false);
  const p=s.units.find(u=>u.id===porter);s=command(s,{kind:'mission-drop',objectId:id('trap')});
  assert.equal(s.missionV242.trap.x,p.x);assert.equal(s.missionV242.trap.y,p.y);assert.equal(s.missionV242.trap.carrierId,null);roundtrip(s);
  s=command(s,{kind:'mission-action',actionId:id('pickup'),unitIds:[porter]});s=advance(s,5,v=>v.missionV242.trap.carrierId===porter);assert.equal(s.missionV242.objects.length,1);roundtrip(s);
});

test('the bridge enforces physical single occupancy and all three crossings have navigable widths', () => {
  let s=create();const m=s.missionV242;
  for(const r of m.routes){assert.ok(api.findPathWarRts25dV234(s.terrain,r.entry,r.exit,8));assert.ok(r.height>16);}
  assert.equal(api.canStandWarRts25dV234(s.terrain,{x:1100,y:800},8),false);
  // Boundary fixture: move two existing source people to the approach, without
  // changing their statistics or the production movement/capacity code.
  const people=ally(s).slice(0,2);for(const[i,u]of people.entries())Object.assign(u,{x:950,y:544+i*24});
  s=command(s,{kind:'move',unitIds:people.map(u=>u.id),point:{x:1290,y:556},formation:'column'});
  let maximum=0;
  for(let n=0;n<200;n++){s=api.stepWarRts25dV242(s,.1);const bridge=s.missionV242.routes[0];const count=s.units.filter(u=>u.status==='active'&&u.x>=bridge.x-8&&u.x<=bridge.x+bridge.width+8&&u.y>=bridge.y-8&&u.y<=bridge.y+bridge.height+8).length;maximum=Math.max(maximum,count);assert.ok(count<=1);if(people.every(u=>s.units.find(v=>v.id===u.id).x>1230))break;}
  assert.equal(maximum,1);assert.ok(people.every(u=>s.units.find(v=>v.id===u.id).x>1230));
});

test('neutral bodies physically stop approach and block a line of fire without becoming combat targets', () => {
  let s=create(); const a=ally(s)[0], e=s.units.find(u=>u.side==='enemy'),t=s.missionV242.travelers[0];
  // Explicit geometry fixture to exercise collision and firing envelopes.
  Object.assign(a,{x:800,y:1014});Object.assign(e,{x:1000,y:1014});Object.assign(t,{x:900,y:1014,phase:'walking',waitingReason:null,distanceTravelled:360,motionSeconds:360/34});s.time=30;
  s=command(s,{kind:'attack',unitIds:[a.id],targetId:e.id});const hp=[a.hp,e.hp];s=advance(s,1);
  assert.deepEqual([s.units.find(u=>u.id===a.id).hp,s.units.find(u=>u.id===e.id).hp],hp);
  assert.ok(!s.effects.some(v=>v.kind==='shot'&&[a.id,e.id].includes(v.sourceId)));
  assert.equal(s.missionV242.travelers[0].waitingReason,'danger');
});

test('out-of-view traveler arrivals and trap consumption never update the player’s dated observations', () => {
  const s=result().state,f=api.warRtsMissionContractV242(s).ford;
  assert.ok(s.missionV242.travelers.every(t=>t.phase==='arrived'));
  assert.equal(f.travelers.length,0);assert.deepEqual(f.observedArrivals,[]);assert.ok(f.lastSeen.every(t=>t.phase==='walking'&&t.observedAt<40));
  assert.equal(s.missionV242.trap.placement,'spent');assert.equal(f.trap.placement,'armed');assert.equal(f.trapVisible,false);assert.equal(f.trap.triggeredAt,null);assert.ok(f.trapObservedAt<s.missionV242.trap.triggeredAt);
  assert.ok(f.rivals.every(r=>!('approach'in r)&&!('guardObservedAt'in r)));
  const before=JSON.stringify(f.lastSeen);roundtrip(s);assert.equal(JSON.stringify(api.warRtsMissionContractV242(s).ford.lastSeen),before);
});

test('one trap charge cannot be picked up or armed again after a real rival triggers it', () => {
  const s=replayTo(59),porter=ally(s).find(u=>u.unitId==='W3-U16'&&u.status==='active');
  assert.equal(s.missionV242.trap.placement,'spent');assert.ok(s.missionV242.trap.triggeredBy);assert.equal(s.missionV242.objects.length,1);
  assert.equal(api.commandWarRts25dV242(s,{kind:'mission-action',actionId:id('pickup'),unitIds:[porter.id]}).accepted,false);
  assert.equal(api.commandWarRts25dV242(s,{kind:'mission-action',actionId:id('arm-bank'),unitIds:[porter.id]}).accepted,false);roundtrip(s);
});

test('the reader rejects invented crossings, teleportation, future knowledge and duplicated or replaced cargo', () => {
  const initial=JSON.parse(save(create())),done=JSON.parse(save(result().state));
  const rejects=(source,edit)=>{const copy=structuredClone(source);edit(copy);assert.equal(api.restoreWarRts25dV242(copy,rules),null);};
  rejects(initial,x=>{x.missionV242.defense={choice:'bank',progress:16,securedAt:0};});
  rejects(initial,x=>{x.missionV242.travelers[0].x=1500;});
  rejects(initial,x=>{x.missionV242.observedAt=20;x.missionV242.crossingCount=0;});
  rejects(done,x=>{x.missionV242.lastSeen[0].observedAt=999;});
  rejects(done,x=>{x.missionV242.trap.placement='folded';x.missionV242.trap.triggeredAt=null;x.missionV242.trap.triggeredBy=null;});
  rejects(done,x=>{x.missionV242.trapSighting.trap.triggeredBy=x.missionV242.trap.triggeredBy;x.missionV242.trapSighting.trap.triggeredAt=x.missionV242.trap.triggeredAt;x.missionV242.trapSighting.trap.placement='spent';});
  rejects(done,x=>{x.missionV242.travelers.push({...x.missionV242.travelers[0],id:'invented'});});
  rejects(done,x=>{x.missionV242.extraction.extractedUnitIds=[];});
});

test('a physical partial withdrawal keeps source survivors and cannot award the passage objective', () => {
  let s=create();const person=ally(s)[0].id;s=command(s,{kind:'mission-evacuate',unitIds:[person]});s=advance(s,15,v=>v.missionV242.extraction.extractedUnitIds.includes(person));
  s=command(s,{kind:'retreat'});assert.equal(s.phase,'retreat');assert.deepEqual(s.missionV242.extraction.extractedUnitIds,[person]);assert.equal(s.missionV242.extraction.leftBehindUnitIds.length,4);assert.equal(s.missionV242.defense.securedAt,null);assert.equal(s.missionV242.trap.placement,'on-path');roundtrip(s);
});

test('rival contact memory stops moving when the real target leaves every hostile line of sight', () => {
  let s=replayTo(52);const people=ally(s).filter(u=>u.status==='active').map(u=>u.id);
  assert.ok(s.missionV242.rivalPlans.some(p=>p.lastContact!==null));
  s=command(s,{kind:'move',unitIds:people,point:{x:120,y:1600},formation:'line'});
  s=advance(s,25);
  const contactNow=s.units.some(e=>e.side==='enemy'&&e.status==='active'&&ally(s).some(a=>a.status==='active'&&Math.hypot(a.x-e.x,a.y-e.y)<=api.visionWarRts25dV234(s,e)&&api.sightWarRts25dV234(s,e,a)));
  assert.equal(contactNow,false);
  const before=structuredClone(s.missionV242.rivalPlans.map(p=>p.lastContact));
  s=advance(s,3);assert.deepEqual(s.missionV242.rivalPlans.map(p=>p.lastContact),before);roundtrip(s);
});
