import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {homeworldSceneSsrV78} from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const F = qa.load("app/game/systems/earthFieldContracts.ts");
const J = qa.load("app/game/systems/earthFieldJournal.ts");
const P = qa.load("app/game/systems/earthPackOuting.ts");
const right = {kind:"move", direction:"right"}, left = {kind:"move", direction:"left"};
const interact = {kind:"interact"}, wait = {kind:"wait"}, extract = {kind:"extract"};
const signal = order => ({kind:"pack-order", order});

function returnPack(site) {
  const contract = J.earthFieldContract(site.id);
  let view = F.createEarthFieldView(contract);
  const commands = [];
  const apply = command => {
    view = F.advanceEarthField(contract, view, command);
    assert.ok(view, JSON.stringify(command));
    commands.push(command);
  };
  const until = pred => {
    for (let i=0; i<12 && !pred(); i++) apply(wait);
    assert.ok(pred());
  };
  assert.equal(F.advanceEarthField(contract, view, signal("encercler")), null);
  apply(right); apply(signal("cacher")); apply(signal("attendre"));
  const stayed = structuredClone(view.pack.members);
  apply(right);
  assert.deepEqual(view.pack.members, stayed);
  apply(interact); apply(signal("suivre")); apply(right); apply(right); apply(signal("encercler"));
  until(() => P.earthPackInteraction(site, view));
  assert.equal(new Set(view.pack.members.map(member => member.station)).size, 2);
  for (let i=0; i<site.size; i++) apply(interact);
  assert.ok(view.pack.members.every(member => member.trophy));
  assert.equal(F.advanceEarthField(contract, view, extract), null);
  apply(signal("suivre")); for (let i=0; i<4; i++) apply(left);
  until(() => P.earthPackAtHome(view));
  apply(extract);
  return {view, commands};
}

test("The six pack outings share the four hand signals and require individual wildlife trophies and a full return", () => {
  assert.deepEqual(P.PACK_SITES.map(s=>s.id),Array.from({length:6},(_,i)=>"T-CT-P"+(i+1)));
  for (const site of P.PACK_SITES) {
    const {view, commands} = returnPack(site);
    assert.equal(view.stage,"archived");
    assert.equal(view.pack.members.length,site.size);
    const route = J.earthFieldContract(site.id);
    assert.ok(J.earthFieldAdmissionBlocker(route,{rank:"blooded", era:"E1"}));
    assert.equal(J.earthFieldAdmissionBlocker(route,{rank:"adjutant",era:"E1"}),null);
    const replayed = commands.reduce((v,c)=>F.advanceEarthField(route,v,F.readEarthFieldCommand(c)),F.createEarthFieldView(route));
    assert.deepEqual(replayed,view);
    assert.equal(readFileSync("public/game/interface/v212/terre-pack/"+site.id.slice(5)+".webp").toString("ascii",8,12),"WEBP");
  }
  const regular=J.earthFieldContract("T-CT-09A");
  assert.equal(F.readEarthFieldCommand(signal("disperser")),null);
  assert.equal(F.advanceEarthField(regular,F.createEarthFieldView(regular),signal("cacher")),null);
});

test("An armed encounter opens a two-turn intervention, and an unprevented breach survives a retry", () => {
  const site = P.PACK_SITES[2];
  let state=J.advanceEarthFieldJournal(J.createEarthFieldJournal(),{kind:"field-prepare",contractId:site.id},[]);
  const step=(s,command)=>J.advanceEarthFieldJournal(s,{kind:"field-act",command},[]);
  state=step(step(state,right),right);
  for(let i=0;i<8 && state.active.view.pack.disobedient===null;i++) state=step(state,wait);
  const offender=state.active.view.pack.disobedient;
  assert.notEqual(offender,null);
  assert.equal(state.active.view.pack.warning,2);
  const intervened=step(state,interact);
  assert.equal(intervened.active.view.pack.disobedient,null);
  assert.equal(intervened.active.view.pack.safePassage,true);
  state=step(step(state,wait),wait);
  assert.equal(state.last.view.stage,"withdrawn");
  assert.equal(state.packIncidents[site.id],offender+1);
  assert.equal(state.archives[site.id],undefined);
  const next=J.advanceEarthFieldJournal(state,{kind:"field-prepare",contractId:site.id},[]);
  assert.equal(next.packIncidents[site.id],offender+1);
});

test("A returned Earth pack supplies the Adjutant proof only after an authenticated Earth save is replayed", async () => {
  const {admittedEarthArgosFixture}=await import("./helpers/earth-argos-fixture.mjs");
  const {SHIP,saves}=await import("./helpers/earth-okavango-fixture-v171.mjs");
  const earth=qa.load("app/game/systems/earthOkavangoV171.ts");
  const {save}=admittedEarthArgosFixture();
  const access=earth.earthOkavangoAccessV171(save,SHIP);
  const site=P.PACK_SITES[0];
  const commands=returnPack(site).commands;
  let record=earth.commitEarthOkavangoV171(null,{kind:"field-prepare",contractId:site.id},access).state;
  const reload=()=>{
    const restored=saves.parseSaveImport(JSON.stringify({...save,earthV171:record}));
    assert.equal(restored.failure,null);
    record=restored.save.earthV171;
    return restored.save;
  };
  for(const command of commands.slice(0,-1)) {
    const result=earth.commitEarthOkavangoV171(record,{kind:"field-act",command},access);
    assert.ok(result.accepted,result.reason);
    record=result.state;
  }
  assert.equal(earth.earthReturnedPackProof(reload()),false);
  record=earth.commitEarthOkavangoV171(record,{kind:"field-act",command:extract},access).state;
  assert.equal(earth.earthReturnedPackProof(reload()),true);
  assert.equal(earth.earthReturnedPackProof({...save,earthV171:{...record,hullInstanceId:"foreign"}}),false);

  const dangerSite = P.PACK_SITES[2];
  const play = order => {
    const result = earth.commitEarthOkavangoV171(record, order, access);
    assert.ok(result.accepted, result.reason);
    record = result.state;
    return result.view.field;
  };
  play({kind:"field-prepare",contractId:dangerSite.id});
  play({kind:"field-act",command:right});
  let current = play({kind:"field-act",command:right});
  while (current.active.view.pack.disobedient === null || current.active.view.pack.warning === 2)
    current = play({kind:"field-act",command:wait});
  const memory = new Map();
  const storage = {getItem:k=>memory.get(k)??null, setItem:(k,v)=>memory.set(k,v), removeItem:k=>memory.delete(k)};
  const initial = saves.replaceSaveWithStatus({...save, earthV171:record}, storage);
  assert.ok(initial.persisted, initial.failure);
  current = play({kind:"field-act",command:wait});
  assert.equal(current.last.view.stage, "withdrawn");
  const written = saves.writeSaveWithStatus({...initial.save, earthV171:record}, storage);
  assert.ok(written.persisted, written.failure);
  const infraction=written.save.tribunalV147.infractions.at(-1);
  assert.equal(infraction.kind, "unblooded-hunts-humans");
  assert.equal(infraction.traces.length,2);
  assert.equal(infraction.source.owner, "earth-pack");
  assert.equal(infraction.source.orderNumber, record.orders.length);
  assert.equal(infraction.source.contractId, dangerSite.id);
  assert.equal(infraction.source.member, current.last.view.pack.disobedient+1);
  assert.equal(infraction.source.turn, current.last.view.turn);
  assert.equal(infraction.witnesses[0].role,"pack");
  const same=saves.writeSaveWithStatus(written.save, storage);
  assert.equal(same.save.tribunalV147.infractions.length, written.save.tribunalV147.infractions.length);
});

test("An Earth pack departure keeps its historical admission if honor drops after departure", async () => {
  const {okavangoAdmissionV171, SHIP, saves} = await import("./helpers/earth-okavango-fixture-v171.mjs");
  const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
  const {admitEliteCampaign} = await import("./helpers/elite-recognition-played-v175.mjs");
  const coordination = qa.load("app/game/systems/homeworldCoordinationM028.ts");
  const seed = admitEliteCampaign();
  const dock = {...coordination.COORDINATION_OFFICER_M028, actor:{x:1,y:1}, suspended:false};
  const workshop = {roomId:coordination.COORDINATION_WORKSHOP_M028.roomId, pointId:null,
    actor:coordination.COORDINATION_WORKSHOP_M028.position, suspended:false};
  for (const op of [{kind:"begin",role:"field"},{kind:"dispatch"},{kind:"clear"},{kind:"signal"},{kind:"recall"}]) {
    const result=coordination.actHomeworldCoordinationM028(seed.homeworld.coordinationM028,seed,op,op.kind==="clear"?workshop:dock);
    assert.ok(result.state,result.message);
    seed.homeworld.coordinationM028=result.state;
  }
  const {save} = okavangoAdmissionV171({seed});
  const eligible = {...save, profile:{...save.profile, honor:3000}};
  const access = earth.earthOkavangoAccessV171(eligible,SHIP);
  assert.deepEqual(access.fieldAdmission,{rank:"blooded",era:"E1",packCandidate:true});
  const launch = {kind:"field-prepare",contractId:"T-CT-P1"};
  const sortie = earth.commitEarthOkavangoV171(null,launch,access);
  assert.ok(sortie.accepted);
  assert.equal(sortie.state.orders[0].packTrial,true);
  assert.equal(earth.earthOkavangoSuccessorV171(null,{...sortie.state,orders:[launch]},access.fieldAdmission),false);
  const later = {...eligible, earthV171:sortie.state, profile:{...eligible.profile, honor:2999}};
  assert.equal(earth.commitEarthOkavangoV171(null,launch,earth.earthOkavangoAccessV171(later,SHIP)).accepted,false);
  assert.ok(earth.earthOkavangoHistoryMatchesV171(later,sortie.state),"a docked sortie does not lose its original clearance");
  assert.equal(saves.parseSaveImport(JSON.stringify(later)).failure,null);
  assert.equal(earth.earthOkavangoHistoryMatchesV171({...later,homeworld:{...later.homeworld,coordinationM028:undefined}},sortie.state),false);
});

for (const site of P.PACK_SITES) test(site.id + " recall checks the recruit, range and first turn; clearing the passage is separate", () => {
  const contract = J.earthFieldContract(site.id);
  const move = (v, command) => F.advanceEarthField(contract, v, command);
  let view = move(move(F.createEarthFieldView(contract), right), right);
  for (let i=0; i<8 && view.pack.disobedient===null; i++) view = move(view,wait);
  const choice = P.earthPackRecall(view);
  assert.ok(choice);
  const command = F.readEarthFieldCommand({kind:"interact", choice});
  const held = structuredClone(view);
  const late = move(view,wait);
  assert.equal(P.earthPackRecall(late),null);
  assert.equal(move(late,command),null);
  assert.equal(move({...view,x:0},command),null);
  assert.equal(move(view,{...command,choice:choice+"-1"}),null);
  const recalled = move(view,command);
  assert.deepEqual(view,held);
  assert.equal(recalled.pack.members[view.pack.disobedient].station,1);
  assert.equal(recalled.pack.safePassage,false);
  assert.equal(recalled.pack.disobedient,null);
  assert.equal(recalled.pack.warning,0);
  assert.equal(recalled.pack.order,"cacher");
  assert.equal(recalled.turn,view.turn+1);
  assert.equal(move(recalled,command),null);
  assert.equal(move(recalled,right),null);
  assert.equal(move(recalled,interact).pack.safePassage,true);
  assert.equal(P.earthPackInfraction({contractId:site.id,view:recalled},"2026-12-11T00:01:00Z",17,true), null);
});

test("An autonomous pack act stays on the record without a conviction, even after a second chance", () => {
  const m = qa.load("app/game/systems/honorTribunalV147.ts");
  const site = P.PACK_SITES[2], contract = J.earthFieldContract(site.id);
  let view = F.createEarthFieldView(contract);
  for (const command of [right,right]) view = F.advanceEarthField(contract,view,command);
  for (let i=0;i<10 && view.stage==="field";i++) view=F.advanceEarthField(contract,view,wait);
  assert.equal(view.stage,"withdrawn");
  const now = "2026-12-11T00:01:00Z", visit = {contractId:site.id,view};
  const context = {now, honor:3200, rankId:"elite", currentRankThreshold:1800, declaration:"recognized", missionsCompleted:4};
  for (const masked of [false,true]) {
    const evidence = P.earthPackInfraction(visit,now,17,masked);
    assert.equal(evidence.traces.length, masked ? 2 : 0);
    assert.equal(evidence.source.member,view.pack.disobedient+1);
    const record = m.recordInfractionV147(null,evidence);
    assert.equal(m.recordInfractionV147(record.tribunal,{...evidence,recordedAt:"2026-12-11T00:02:00Z"}),null);
    let tribunal = {...record.tribunal,secondChanceUsed:true}, result;
    for (const action of [{type:"open-trial",infractionId:record.infractionId},{type:"hear-accusation"},
      {type:"close-evidence"},{type:"close-witnesses"},{type:"hear-verdict"}]) {
      result=m.applyTribunalActionV147(tribunal,action,context);
      assert.ok(result.ok,result.message);
      tribunal=m.normalizeHonorTribunalV147(structuredClone(result.tribunal));
    }
    assert.equal(result.verdict.outcome,"acquitted");
    assert.equal(result.honor,3200);
    assert.equal(tribunal.exile,null);
    assert.equal(tribunal.freeze,null);
    assert.equal(tribunal.secondChanceUsed,true);
    assert.equal(tribunal.infractions[0].source.orderNumber,17);
    const tampered = structuredClone(tribunal);
    tampered.infractions[0].source.member = site.size+1;
    assert.equal(m.normalizeHonorTribunalV147(tampered),null);
  }
});
