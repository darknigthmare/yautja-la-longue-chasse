import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: "export * from './app/game/systems/shipBoardingResolutionV2';",
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const DECKS = [
  { kind: "airlock", label: "Sas d'origine", startX: 0, width: 700 },
  { kind: "corridor", label: "Coursive", startX: 700, width: 900 },
  { kind: "engine-room", label: "Machines", startX: 1600, width: 800 },
  { kind: "exit-airlock", label: "Sas d'extraction", startX: 2400, width: 700 },
];
const base = { outcome: "captured", dishonour: 2 };
const input = { forward: true, sprint: true, interact: true };

test("reactor escape uses real authored decks in reverse without gaps", () => {
  const a = m.prepareBoardingEscapeV2(DECKS, 42, "overload", "stealth");
  const b = m.prepareBoardingEscapeV2(DECKS, 42, "overload", "stealth");
  assert.deepEqual(a, b);
  assert.deepEqual(a.route.map(x => x.kind), ["exit-airlock", "engine-room", "corridor", "airlock"]);
  assert.equal(a.route.at(-1).to, 3100);
  assert.ok(a.hazards.every(h => h.at > a.route[0].to && h.at < a.route.at(-1).from));
  assert.ok(m.prepareBoardingEscapeV2(DECKS, 42, "delayed", "stealth").secondsTotal > a.secondsTotal);
  assert.throws(() => m.prepareBoardingEscapeV2([], 1, "charges", "assault"));
});

test("unopened blast doors physically block the player; interact cuts them", () => {
  const initial = m.prepareBoardingEscapeV2(DECKS, 42, "charges", "assault");
  let s = initial;
  for (let i = 0; i < 120; i++) s = m.stepBoardingEscapeV2(s, { forward: true, sprint: true }, 0.1);
  const gate = s.hazards.find(h => h.kind !== "steam");
  assert.ok(gate);
  assert.ok(s.progress <= gate.at);
  for (let i = 0; i < 30; i++) s = m.stepBoardingEscapeV2(s, input, 0.1);
  assert.ok(s.cleared.includes(gate.id));
});

test("a fully played escape reaches the dock before the explosion", () => {
  let state = m.prepareBoardingEscapeV2(DECKS, 27, "overload", "assault");
  for (let i = 0; i < 1000 && state.status === "running"; i++) state = m.stepBoardingEscapeV2(state, input, 0.1);
  assert.equal(state.status, "docked");
  assert.ok(state.secondsLeft > 0);
  assert.equal(state.progress, state.distance);
  const final = m.resolveBoardingDepartureV2(base, "sabotage", "assault", state);
  assert.deepEqual(final, {
    outcome: "destroyed", dishonour: 2, approach: "assault", shipFate: "destroyed",
    escapeSeconds: Math.round(state.secondsTotal - state.secondsLeft), escapeIntegrity: state.integrity,
    sabotageMethod: "overload", returnedToAirlock: true,
  });
});

test("a real countdown failure is not reported as victory", () => {
  let state = m.prepareBoardingEscapeV2(DECKS, 99, "charges", "stealth");
  // A reactor cannot destroy itself just because the player opened the menu.
  for (let i = 0; i < 200; i++) state = m.stepBoardingEscapeV2(state, {}, 0.1);
  assert.equal(state.sabotageArmed, false);
  assert.equal(state.secondsLeft, state.secondsTotal);
  for (let i = 0; i < 600 && !state.sabotageArmed && state.status === "running"; i++) {
    state = m.stepBoardingEscapeV2(state, input, 0.1);
  }
  assert.equal(state.sabotageArmed, true);
  for (let i = 0; i < 2000 && state.status === "running"; i++) state = m.stepBoardingEscapeV2(state, {}, 0.1);
  assert.equal(state.status, "lost");
  assert.equal(m.resolveBoardingDepartureV2(base, "sabotage", "stealth", state).outcome, "lost");
  assert.throws(() => m.resolveBoardingDepartureV2(base, "sabotage", "stealth",
    m.prepareBoardingEscapeV2(DECKS, 7, "charges", "stealth")));
});

test("capturing, leaving and failing respect the existing V1 honour contract", () => {
  let returnDocked = m.prepareBoardingReturnV2(DECKS, 12, "stealth");
  for (let i = 0; i < 2000 && returnDocked.status === "running"; i++) {
    returnDocked = m.stepBoardingEscapeV2(returnDocked, input, 0.1);
  }
  assert.equal(returnDocked.status, "docked");
  assert.deepEqual(m.resolveBoardingDepartureV2(base, "claim", "stealth", returnDocked),
    { outcome: "captured", dishonour: 2, approach: "stealth", shipFate: "prize", returnedToAirlock: true });
  assert.deepEqual(m.resolveBoardingDepartureV2(base, "leave", "assault", returnDocked),
    { outcome: "extracted", dishonour: 2, approach: "assault", shipFate: "spared", returnedToAirlock: true });
  assert.throws(() => m.resolveBoardingDepartureV2(base, "claim", "stealth"));
  assert.throws(() => m.resolveBoardingDepartureV2(base, "leave", "stealth",
    m.prepareBoardingReturnV2(DECKS, 12, "stealth")));
  assert.deepEqual(m.resolveBoardingDepartureV2({ outcome: "lost", dishonour: 5 }, "claim", "assault"),
    { outcome: "lost", dishonour: 5, approach: "assault" });
  assert.equal(m.stepBoardingEscapeV2(m.prepareBoardingEscapeV2(DECKS, 0, "charges", "assault"), input, NaN).progress, 0);
});

test("injury before detonation is not falsely recorded as a confirmed explosion", () => {
  const state = m.prepareBoardingEscapeV2(DECKS, 11, "charges", "stealth");
  const injured = { ...state, status: "lost", integrity: 0, secondsLeft: 12 };
  const report = m.resolveBoardingDepartureV2(base, "sabotage", "stealth", injured);
  assert.equal(report.outcome, "lost");
  assert.equal(report.shipFate, "undetermined");
  assert.equal(report.sabotageMethod, "charges");
  assert.equal(report.returnedToAirlock, false);
});

test("normal extraction and claiming require walking back but never invent an exploding reactor", () => {
  for (const approach of ["stealth", "assault"]) {
    let state = m.prepareBoardingReturnV2(DECKS, 51, approach);
    assert.equal(state.mission, "return");
    assert.equal(state.method, "none");
    assert.equal(state.secondsTotal, 0);
    assert.equal(state.secondsLeft, 0);
    if (approach === "stealth") assert.deepEqual(state.hazards, []);
    for (let i = 0; i < 1000 && state.status === "running"; i++) {
      state = m.stepBoardingEscapeV2(state, input, 0.1);
    }
    assert.equal(state.status, "docked");
    assert.equal(state.secondsLeft, 0);
  }
});

test("real end-of-hunt health and energy are never magically restored on boarding return", () => {
  const vitals = { health: 23, maxHealth: 100, energy: 15, maxEnergy: 100 };
  const initial = m.prepareBoardingEscapeV2(DECKS, 101, "charges", "assault", 2, vitals);
  assert.equal(initial.integrity, 23);
  assert.equal(initial.energyPercent, 15);
  assert.equal(initial.hostileAlerts, 2);
  assert.equal(initial.cloaked, false);
  const running = m.stepBoardingEscapeV2(initial, { cloak: true }, .1);
  assert.equal(running.cloaked, true);
  assert.ok(running.energyPercent < initial.energyPercent);
});
test("security sentry respects cloak and still damages an uncloaked hunter", () => {
  const first = m.prepareBoardingEscapeV2(DECKS, 42, "charges", "assault", 5);
  const gate = { id: "sentry-test", at: 30, kind: "sentry", label: "Tourelle",
    holdSeconds: 0, damage: 22 };
  const initial = { ...first, hazards: [gate], secondsLeft: 500, secondsTotal: 500 };
  const unmasked = m.stepBoardingEscapeV2(initial, { forward: true, sprint: true }, .1);
  const masked = m.stepBoardingEscapeV2(initial, { forward: true, sprint: true, cloak: true }, .1);
  assert.ok(unmasked.cleared.includes(gate.id));
  assert.equal(unmasked.integrity, 78);
  assert.equal(masked.integrity, 100);
  assert.equal(masked.cloaked, true);
});

test("a forged docked flag cannot skip the return route or mint a captured ship", () => {
  const planned = m.prepareBoardingReturnV2(DECKS, 15, "stealth");
  assert.equal(m.boardingEscapeDockedV2({ ...planned, status: "docked" }), false);
  assert.throws(() => m.resolveBoardingDepartureV2(base, "claim", "stealth",
    { ...planned, status: "docked" }));
  const sabotage = m.prepareBoardingEscapeV2(DECKS, 2, "charges", "assault");
  assert.throws(() => m.resolveBoardingDepartureV2(base, "sabotage", "assault",
    { ...sabotage, status: "docked" }));
});

test("three sabotage methods use distinct clocks and hazards on the same original hull", () => {
  const fast = m.prepareBoardingEscapeV2(DECKS, 42, "overload", "assault");
  const planted = m.prepareBoardingEscapeV2(DECKS, 42, "charges", "assault");
  const delayed = m.prepareBoardingEscapeV2(DECKS, 42, "delayed", "assault");
  assert.ok(fast.secondsTotal < planted.secondsTotal);
  assert.ok(planted.secondsTotal < delayed.secondsTotal);
  assert.ok(fast.hazards.some(x => x.id === "reactor-seal"));
  assert.equal(planted.hazards.some(x => x.id === "reactor-seal"), false);
  assert.equal(delayed.hazards.some(x => x.id === "reactor-seal"), false);
  for (const state of [fast, planted, delayed]) {
    assert.equal(new Set(state.hazards.map(x => x.id)).size, state.hazards.length);
    assert.ok(state.hazards.every(x => x.at > state.route[0].to && x.at < state.route.at(-1).from));
  }
});

test("only real surviving enemies generate physical return contacts on their original decks", () => {
  const real = { id: "crew-01", kind: "human", archetype: "crew", x: 1300,
    health: 75, maxHealth: 100, damage: 16 };
  const invalid = [{ ...real, id: "fallen", health: 0 },
    { ...real, id: "outside", x: -40 }, { ...real, id: "crew-01" }];
  const a = m.prepareBoardingReturnV2(DECKS, 7, "stealth", 0, undefined, [real, ...invalid]);
  assert.deepEqual(a.contacts.map(c => c.id), ["crew-01"]);
  assert.equal(a.contacts[0].at, 3100 - real.x);
  assert.equal(a.contacts[0].status, "active");
  assert.equal(m.prepareBoardingReturnV2(DECKS, 7, "stealth").contacts.length, 0,
    "no live testimony means no fabricated rear guard");
});

test("human survivors can be passed under cloak; Yautja survivors are not fooled by optical cloaking alone", () => {
  const target = { id: "survivor", kind: "human", archetype: "crew", x: 1300,
    health: 70, maxHealth: 100, damage: 15 };
  const human = m.prepareBoardingReturnV2(DECKS, 8, "stealth", 0, undefined, [target]);
  const position = human.contacts[0].at - 36;
  const escaped = m.stepBoardingEscapeV2({ ...human, progress: position }, { forward: true, sprint: true, cloak: true }, .1);
  assert.equal(escaped.contacts[0].status, "evaded");
  assert.equal(escaped.integrity, 100);
  const hunter = m.prepareBoardingReturnV2(DECKS, 8, "stealth", 0, undefined,
    [{ ...target, kind: "yautja" }]);
  const blocked = m.stepBoardingEscapeV2({ ...hunter, progress: position }, { forward: true, sprint: true, cloak: true }, .1);
  assert.equal(blocked.contacts[0].status, "active");
  assert.ok(blocked.progress < hunter.contacts[0].at);
});

test("a surviving enemy can be repelled during the retreat without extra trophies or invented kills", () => {
  let state = m.prepareBoardingReturnV2(DECKS, 13, "stealth", 0, undefined,
    [{ id: "human-3", kind: "human", archetype: "crew", x: 1300,
      health: 50, maxHealth: 100, damage: 2 }]);
  for (let frame = 0; frame < 1800 && state.status === "running"; frame++) {
    state = m.stepBoardingEscapeV2(state, { forward: true, sprint: true, repel: true, interact: true }, 0.1);
  }
  assert.equal(state.status, "docked");
  assert.equal(state.contacts[0].status, "repelled");
  assert.equal(m.boardingEscapeDockedV2(state), true);
  assert.deepEqual(m.resolveBoardingDepartureV2(base, "claim", "stealth", state).returnContactsV3,
    { evaded: 0, repelled: 1 });
  const tampered = { ...state, contacts: state.contacts.map(x => ({ ...x, status: "active" })) };
  assert.equal(m.boardingEscapeDockedV2(tampered), false, "an unresolved hostile cannot be skipped");
  assert.throws(() => m.resolveBoardingDepartureV2(base, "claim", "stealth", tampered));
});

test("sabotage cannot start its countdown without actual arming at the authored machines", () => {
  let state = m.prepareBoardingEscapeV2(DECKS, 17, "charges", "assault");
  assert.ok(state.armingAt > state.route[0].to && state.armingAt < state.route.at(-1).from);
  assert.equal(state.sabotageArmed, false);
  const initialTime = state.secondsLeft;
  for (let i = 0; i < 500; i++) state = m.stepBoardingEscapeV2(state, {}, .1);
  assert.equal(state.sabotageArmed, false);
  assert.equal(state.secondsLeft, initialTime);
  // A player can reach the console but cannot trigger a remote detonation
  // merely by sprinting past without completing the interaction.
  for (let i = 0; i < 200; i++) state = m.stepBoardingEscapeV2(state,
    { forward: true, sprint: true }, .1);
  assert.equal(state.sabotageArmed, false);
  assert.ok(state.progress <= state.armingAt);
  for (let i = 0; i < 600 && !state.sabotageArmed; i++) state = m.stepBoardingEscapeV2(state,
    { forward: true, sprint: true, interact: true }, .1);
  assert.equal(state.sabotageArmed, true);
  assert.equal(state.secondsLeft, initialTime);
  const next = m.stepBoardingEscapeV2(state, {}, .1);
  assert.ok(next.secondsLeft < initialTime);
});

test("normal extraction never arms a reactor even while interacting with ship machinery", () => {
  let state = m.prepareBoardingReturnV2(DECKS, 17, "stealth");
  for (let i = 0; i < 1000 && state.status === "running"; i++) state =
    m.stepBoardingEscapeV2(state, { forward: true, sprint: true, interact: true }, .1);
  assert.equal(state.status, "docked");
  assert.equal(state.sabotageArmed, false);
  assert.equal(state.secondsTotal, 0);
});

test("mid-hull abandonment returns from the real position and grants no capture", () => {
  const actual = { x: 1000, worldWidth: 3100 };
  let retreat = m.prepareBoardingReturnV2(DECKS, 20, "assault", 0, undefined, [], actual);
  assert.equal(retreat.progress, actual.worldWidth - actual.x);
  assert.ok(retreat.cleared.every(id => retreat.hazards.find(h => h.id === id)?.at <= retreat.progress));
  for (let i = 0; i < 1500 && retreat.status === "running"; i++) {
    retreat = m.stepBoardingEscapeV2(retreat, { forward: true, sprint: true, interact: true }, .1);
  }
  assert.equal(retreat.status, "docked");
  const report = m.resolveBoardingWithdrawalV3({ outcome: "withdrawn", dishonour: 1 }, "assault", retreat);
  assert.deepEqual(report, {
    outcome: "withdrawn", dishonour: 1, shipFate: "undetermined",
    approach: "assault", returnedToAirlock: true,
  });
  assert.throws(() => m.resolveBoardingWithdrawalV3({ outcome: "captured", dishonour: 0 }, "assault", retreat),
    "a victory cannot be disguised as an abandoned hunt");
});

test("withdrawal killed during the retreat is a real defeat and has no captured ship", () => {
  const initial = m.prepareBoardingReturnV2(DECKS, 18, "stealth", 0, undefined, [],
    { x: 2500, worldWidth: 3100 });
  assert.equal(initial.progress, 600);
  const lost = { ...initial, status: "lost", integrity: 0 };
  const outcome = m.resolveBoardingWithdrawalV3({ outcome: "withdrawn", dishonour: 0 }, "stealth", lost);
  assert.equal(outcome.outcome, "lost");
  assert.equal(outcome.shipFate, "undetermined");
  assert.equal(outcome.returnedToAirlock, false);
  assert.throws(() => m.resolveBoardingWithdrawalV3({ outcome: "withdrawn", dishonour: 0 },
    "stealth", initial));
});

test("a physical live spawn never clears future hazards and rejects a mismatched hull width", () => {
  const future = m.prepareBoardingReturnV2(DECKS, 1, "assault", 0, undefined, [],
    { x: 1800, worldWidth: 3100 });
  assert.equal(future.progress, 1300);
  assert.ok(future.hazards.filter(h => h.at <= future.progress)
    .every(h => future.cleared.includes(h.id)));
  assert.ok(future.hazards.filter(h => h.at > future.progress)
    .every(h => !future.cleared.includes(h.id)));
  const mismatched = m.prepareBoardingReturnV2(DECKS, 1, "assault", 0, undefined, [],
    { x: 1800, worldWidth: 4100 });
  assert.equal(mismatched.progress, 0);
});

test("reaching the original airlock is not boarding: hatch and pressure cycle require input", () => {
  let state = m.prepareBoardingReturnV2(DECKS, 12, "stealth");
  for(let i=0;i<500 && state.progress < state.distance;i++){
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true},.1);
  }
  assert.equal(state.progress,state.distance);
  assert.equal(state.status,"running");
  assert.equal(state.hatchSealed,false);
  assert.equal(m.boardingEscapeDockedV2(state),false);
  assert.throws(()=>m.resolveBoardingDepartureV2(base,"claim","stealth",state));
  for(let i=0;i<40 && state.status==="running";i++){
    state=m.stepBoardingEscapeV2(state,{interact:true},.1);
  }
  assert.equal(state.status,"running", "closing the hatch is not yet a safe departure");
  assert.equal(state.hatchSealed,true);
  assert.equal(m.boardingEscapeDockedV2(state),false);
  for(let i=0;i<50&&state.status==="running";i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true},.1);
  assert.equal(state.status,"docked");
  assert.equal(m.boardingEscapeDockedV2(state),true);
});

test("letting go during hatch cycle resets interlock and prevents a fake escape",()=>{
  let state={...m.prepareBoardingReturnV2(DECKS,12,"stealth"),progress:3100};
  state=m.stepBoardingEscapeV2(state,{interact:true},.1);
  assert.ok(state.hatchSeconds>0);
  state=m.stepBoardingEscapeV2(state,{},.1);
  assert.equal(state.hatchSeconds,0);
  assert.equal(state.status,"running");
});

test("reactor blast can catch player at the hatch during the last pressure seconds",()=>{
  let state=m.prepareBoardingEscapeV2(DECKS,12,"charges","stealth");
  state={...state,progress:state.distance,sabotageArmed:true,secondsLeft:.2};
  for(let i=0;i<10 && state.status==="running";i++)state=m.stepBoardingEscapeV2(state,{interact:true},.1);
  assert.equal(state.status,"lost");
  assert.equal(state.hatchSealed,false);
  assert.equal(m.resolveBoardingDepartureV2(base,"sabotage","stealth",state).outcome,"lost");
});

test("sabotage creates three differentiated compartment incidents, never fake leaks on an intact withdrawal",()=>{
  const kinds={overload:"vacuum",charges:"fire",delayed:"coolant"};
  for(const [method,kind] of Object.entries(kinds)){
    const state=m.prepareBoardingEscapeV2(DECKS,31,method,"assault");
    assert.equal(state.breaches.length,1);
    assert.equal(state.breaches[0].kind,kind);
    assert.equal(state.oxygenPercent,100);
    assert.equal(state.pressureDamageRemainder,0);
    assert.ok(state.breaches[0].from>state.armingAt);
    assert.ok(state.breaches[0].to<state.distance);
  }
  assert.deepEqual(m.prepareBoardingReturnV2(DECKS,31,"assault").breaches,[]);
});

test("dangerous compartment can be crossed without a hard lock, or isolated at a manual valve",()=>{
  const starting=m.prepareBoardingEscapeV2(DECKS,8,"charges","stealth");
  const zone=starting.breaches[0];
  const clean={...starting,sabotageArmed:true,secondsLeft:500,secondsTotal:500,
    progress:zone.from-45,cleared:starting.hazards.map(h=>h.id),contacts:[]};
  let unsealed=clean;
  for(let i=0;i<30&&unsealed.progress<zone.to+40;i++){
    unsealed=m.stepBoardingEscapeV2(unsealed,{forward:true,sprint:true},.1);
  }
  assert.ok(unsealed.progress>zone.to);
  assert.equal(unsealed.sealedBreaches.length,0);
  assert.ok(unsealed.integrity<clean.integrity);
  let sealed=clean;
  for(let i=0;i<50&&sealed.sealedBreaches.length===0;i++){
    sealed=m.stepBoardingEscapeV2(sealed,{forward:true,sprint:true,interact:true},.1);
  }
  assert.deepEqual(sealed.sealedBreaches,[zone.id]);
  assert.equal(sealed.integrity,100);
  for(let i=0;i<40&&sealed.progress<zone.to+40;i++)
    sealed=m.stepBoardingEscapeV2(sealed,{forward:true,sprint:true},.1);
  assert.ok(sealed.progress>zone.to);
  assert.equal(sealed.integrity,100);
});

test("pressure damage and oxygen reserve only start after sabotage is truly armed",()=>{
  const initial=m.prepareBoardingEscapeV2(DECKS,14,"overload","stealth");
  const zone=initial.breaches[0];
  const atZone={...initial,progress:zone.from+40,cleared:initial.hazards.map(x=>x.id)};
  // An honest handoff can already be beyond the console. It must not be
  // dragged backwards or harmed by sabotage that has never been armed.
  const unarmed=m.stepBoardingEscapeV2(atZone,{},.1);
  assert.equal(unarmed.progress,atZone.progress);
  assert.equal(unarmed.sabotageArmed,false);
  assert.equal(unarmed.oxygenPercent,100);
  assert.equal(unarmed.integrity,100);
  // A legitimately armed hunter can then move into the damaged compartment.
  let armed={...atZone,sabotageArmed:true};
  for(let i=0;i<30;i++)armed=m.stepBoardingEscapeV2(armed,{},.1);
  assert.ok(armed.oxygenPercent<100);
  assert.ok(armed.integrity<100);
  assert.ok(armed.pressureDamageRemainder>=0);
});

test("an unarmed sabotage can be abandoned without restarting the actual escape or awarding damage", () => {
  let active = m.prepareBoardingEscapeV2(DECKS, 9, "overload", "assault");
  for(let i=0;i<18;i++)active=m.stepBoardingEscapeV2(active,{forward:true,sprint:true},.1);
  const converted=m.cancelBoardingSabotageV3(active);
  assert.equal(converted.mission,"return");
  assert.equal(converted.method,"none");
  assert.equal(converted.progress,active.progress);
  assert.equal(converted.integrity,active.integrity);
  assert.equal(converted.energyPercent,active.energyPercent);
  assert.equal(converted.secondsTotal,0);
  assert.equal(converted.secondsLeft,0);
  assert.deepEqual(converted.breaches,[]);
  assert.equal(converted.hazards.some(x=>x.id==="reactor-seal"),false);
  assert.deepEqual(converted.contacts,active.contacts);
  let returnTrip=converted;
  for(let i=0;i<1000&&returnTrip.status==="running";i++)
    returnTrip=m.stepBoardingEscapeV2(returnTrip,{forward:true,sprint:true,interact:true,repel:true},.1);
  assert.equal(returnTrip.status,"docked");
  const report=m.resolveBoardingDepartureV2(base,"leave","assault",returnTrip);
  assert.equal(report.outcome,"extracted");
  assert.equal(report.shipFate,"spared");
  assert.equal(report.sabotageMethod,undefined);
});

test("cancelled sabotage cannot be misreported as a fired reactor; armed reactor cannot be cancelled",()=>{
  const plan=m.prepareBoardingEscapeV2(DECKS,5,"charges","stealth");
  assert.throws(()=>m.resolveBoardingDepartureV2(base,"sabotage","stealth",
    {...m.cancelBoardingSabotageV3(plan),status:"docked"}));
  assert.throws(()=>m.cancelBoardingSabotageV3({...plan,sabotageArmed:true}));
  assert.throws(()=>m.cancelBoardingSabotageV3({...plan,status:"lost"}));
});



test("V5.2 return uses real HuntCanvas floor hazards, not fabricated security gates",()=>{
  const actual=[
    {id:"vent-deck-7",kind:"steam-vent",x:1700,y:575,width:80,height:70,
      damagePerSecond:30,cycle:null},
    {id:"upper-deck-only",kind:"laser-grid",x:1930,y:90,width:45,height:25,
      damagePerSecond:90,cycle:null},
  ];
  const state=m.prepareBoardingReturnV2(DECKS,18,"assault",0,undefined,[],
    undefined,100,actual,14);
  assert.deepEqual(state.hazards,[],"no phantom blast doors may be added after a factual source report");
  assert.equal(state.nativeHazardsV5.length,1,"upper deck hazards cannot be flattened onto the floor");
  assert.deepEqual(state.nativeHazardsV5[0],{
    id:"vent-deck-7",kind:"steam-vent",from:1320,to:1400,damagePerSecond:30,cycle:null,
  });
  assert.equal(state.nativeElapsedV5,14);
  const started={...state,progress:1310};
  const exposed=m.stepBoardingEscapeV2(started,{forward:true,sprint:true},.1);
  assert.ok(exposed.progress>1320);
  assert.ok(exposed.integrity<started.integrity);
  assert.ok(exposed.nativeElapsedV5>started.nativeElapsedV5);
  assert.equal(m.stepBoardingEscapeV2(exposed,{},0),exposed,
    "suspended browser ticks must not damage the hunter or advance a hazard cycle");
  const noHazards=m.prepareBoardingReturnV2(DECKS,18,"assault",0,undefined,[],
    undefined,100,[],14);
  assert.deepEqual(noHazards.nativeHazardsV5,[]);
  assert.deepEqual(noHazards.hazards,[]);
  const legacy=m.prepareBoardingReturnV2(DECKS,18,"assault");
  assert.equal(legacy.nativeHazardsV5,undefined);
  assert.ok(legacy.hazards.length>0,"old sessions remain compatible with V2's prior layout");
});

test("V5.2 original periodic hazard cycle remains aligned after departure",()=>{
  const fixture=[{id:"laser",kind:"laser-grid",x:1700,y:570,width:80,height:70,
    damagePerSecond:40,cycle:{periodSeconds:10,activeSeconds:1,phaseSeconds:0}}];
  let inactive=m.prepareBoardingReturnV2(DECKS,24,"stealth",0,undefined,[],
    undefined,100,fixture,5);
  inactive={...inactive,progress:1350};
  for(let i=0;i<5;i++)inactive=m.stepBoardingEscapeV2(inactive,{},.1);
  assert.equal(inactive.integrity,100,"the exact source cycle is inactive at elapsed 5s");
  const active={...inactive,nativeElapsedV5:10};
  const hit=m.stepBoardingEscapeV2(active,{},.1);
  assert.ok(hit.integrity<active.integrity,"the same source hazard is active again at 10s");
  assert.equal(hit.nativeHazardsV5[0].cycle.periodSeconds,10);
});

test("armed reactor can be manually disarmed ONLY at its console with uninterrupted R/Y hold", () => {
  let state = m.prepareBoardingEscapeV2(DECKS, 47, "charges", "assault");
  for (let i=0; i<700 && !state.sabotageArmed; i++)
    state = m.stepBoardingEscapeV2(state, {forward:true,sprint:true,interact:true,repel:true},.1);
  assert.equal(state.sabotageArmed,true);
  const startedAt=state.secondsLeft;
  for (let i=0;i<20;i++)state=m.stepBoardingEscapeV2(state,{disarm:true},.1);
  assert.ok(state.disarmHoldSecondsV5>1.8);
  state=m.stepBoardingEscapeV2(state,{},.1);
  assert.equal(state.disarmHoldSecondsV5,0,"releasing R must interrupt the operation");
  for (let i=0;i<70&&state.mission==="sabotage";i++)
    state=m.stepBoardingEscapeV2(state,{disarm:true},.1);
  assert.equal(state.mission,"return");
  assert.equal(state.reactorDisarmedV5,true);
  assert.equal(state.disarmHoldSecondsV5,m.BOARDING_REACTOR_DISARM_SECONDS_V5);
  assert.equal(state.sabotageArmed,false);
  assert.ok(startedAt>state.secondsLeft || state.secondsLeft===0);
  assert.equal(state.secondsTotal,0);
  assert.equal(state.breaches.length,1,"damaged piping must survive the shutdown");
  assert.equal(state.breaches[0].kind,"fire");
  assert.equal(state.oxygenPercent,100,"stopping a reactor does not fabricate new oxygen");
  const damaged=state;
  for(let i=0;i<5;i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true},.1);
  assert.ok(state.oxygenPercent < damaged.oxygenPercent,
    "already burning compartments must remain dangerous without an explosion");
  for (let i=0;i<1300&&state.status==="running";i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true,repel:true},.1);
  assert.equal(state.status,"docked");
  const result=m.resolveBoardingDepartureV2(base,"leave","assault",state);
  assert.equal(result.shipFate,"spared");
  assert.equal(result.outcome,"extracted");
  assert.equal(result.reactorDisarmedV5,true);
  assert.equal(result.sabotageMethod,undefined);
  assert.throws(()=>m.resolveBoardingDepartureV2(base,"claim","assault",state),
    /disarmed reactor/);
});

test("remote controls cannot disarm, and the original detonation countdown can still kill", () => {
  let state=m.prepareBoardingEscapeV2(DECKS,99,"overload","stealth");
  for(let i=0;i<700&&!state.sabotageArmed;i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true},.1);
  assert.equal(state.sabotageArmed,true);
  // Simulated later position beyond the console; the input itself must not
  // invent remote reactor controls even when the door record was cleared.
  state={...state,progress:state.armingAt+200,cleared:state.hazards.map(x=>x.id)};
  for(let i=0;i<25;i++)state=m.stepBoardingEscapeV2(state,{disarm:true},.1);
  assert.equal(state.disarmHoldSecondsV5,0);
  assert.equal(state.sabotageArmed,true);
  const doomed={...state,secondsLeft:.25};
  let failed=doomed;
  for(let i=0;i<10&&failed.status==="running";i++)
    failed=m.stepBoardingEscapeV2(failed,{disarm:true},.1);
  assert.equal(failed.status,"lost");
  assert.notEqual(failed.reactorDisarmedV5,true);
});

test("safely undocking requires actual pilot thrust beyond the enemy hull",()=>{
  let state={...m.prepareBoardingReturnV2(DECKS,12,"stealth"),
    progress:3100,hatchSeconds:1.65,hatchSealed:true};
  for(let i=0;i<100;i++)state=m.stepBoardingEscapeV2(state,{},.1);
  assert.equal(state.status,"running");
  assert.equal(state.shipSeparation,0);
  assert.equal(m.boardingEscapeDockedV2(state),false);
  for(let i=0;i<100&&state.status==="running";i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true},.1);
  assert.equal(state.status,"docked");
  assert.ok(state.shipSeparation>=state.requiredSeparation);
  assert.equal(m.boardingEscapeDockedV2(state),true);
});

test("sabotage may detonate alongside an already sealed hunter ship before its safe escape burn",()=>{
  let state=m.prepareBoardingEscapeV2(DECKS,12,"charges","stealth");
  state={...state,sabotageArmed:true,progress:state.distance,
    hatchSeconds:1.65,hatchSealed:true,secondsLeft:.14};
  state=m.stepBoardingEscapeV2(state,{},.1);
  assert.equal(state.status,"running");
  assert.equal(state.shipSeparation,0);
  state=m.stepBoardingEscapeV2(state,{},.1);
  assert.equal(state.status,"lost");
  assert.equal(state.secondsLeft,0);
  assert.equal(m.boardingEscapeDockedV2(state),false);
});

test("damaged player hull from real space battle slows but never hard-locks safe escape",()=>{
  let strong=m.prepareBoardingReturnV2(DECKS,19,"stealth",0,undefined,[],undefined,100);
  let damaged=m.prepareBoardingReturnV2(DECKS,19,"stealth",0,undefined,[],undefined,15);
  strong={...strong,progress:strong.distance,hatchSeconds:1.65,hatchSealed:true};
  damaged={...damaged,progress:damaged.distance,hatchSeconds:1.65,hatchSealed:true};
  const a=m.stepBoardingEscapeV2(strong,{forward:true,sprint:true},.1);
  const b=m.stepBoardingEscapeV2(damaged,{forward:true,sprint:true},.1);
  assert.ok(a.shipSeparation>b.shipSeparation);
  assert.equal(damaged.playerHullPercent,15);
  for(let i=0;i<100&&damaged.status==="running";i++)
    damaged=m.stepBoardingEscapeV2(damaged,{forward:true,sprint:true},.1);
  assert.equal(damaged.status,"docked");
  assert.ok(damaged.shipSeparation>=damaged.requiredSeparation);
});

test("300 complete sabotage escape paths remain solvable across hull damage, approach, method and layout seeds",()=>{
  const larger=[
    {kind:"airlock",width:700,label:"Sas",startX:0},
    {kind:"corridor",width:900,label:"Coursive",startX:700},
    {kind:"cargo-bay",width:900,label:"Soute",startX:1600},
    {kind:"engine-room",width:1000,label:"Machines",startX:2500},
    {kind:"exit-airlock",width:700,label:"Sortie",startX:3500},
  ];
  let cases=0;
  for(let seed=0;seed<25;seed++)
    for(const method of ["overload","charges","delayed"])
      for(const approach of ["stealth","assault"])
        for(const playerHullPercent of [12,100]){
          let state=m.prepareBoardingEscapeV2(larger,seed,method,approach,
            seed%5===0?3:0,undefined,[],undefined,playerHullPercent);
          assert.equal(state.breaches.length,1,"an armed sabotage needs a real damaged compartment");
          for(let frame=0;frame<2000&&state.status==="running";frame++)
            state=m.stepBoardingEscapeV2(state,
              {forward:true,sprint:true,interact:true,repel:true},.1);
          assert.equal(state.status,"docked",seed+"/"+method+"/"+approach+"/"+playerHullPercent);
          assert.equal(m.boardingEscapeDockedV2(state),true);
          assert.equal(state.hatchSealed,true);
          assert.ok(state.shipSeparation>=state.requiredSeparation);
          assert.ok(state.secondsLeft>0);
          assert.ok(state.integrity>0);
          cases++;
        }
  assert.equal(cases,300);
});
