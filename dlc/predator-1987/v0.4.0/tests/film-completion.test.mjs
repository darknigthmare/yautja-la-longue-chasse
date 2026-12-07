import test from 'node:test';
import assert from 'node:assert/strict';
import {completeFilmArtPlan, advanceVultureFlight, MEDICAL_DETAILS} from '../src/film-completion.mjs';
import {sceneArtPlan} from '../src/art-runtime.mjs';

const complete = (location, chapter, state = {}) => completeFilmArtPlan(sceneArtPlan(location,chapter,state),location,chapter,state);

test('pump wheel, satchel and belt all bind to the same corrected truck', () => {
  const plan=complete({id:'L10',theme:'camp',width:3200},{id:'H05'},{stepIndex:0});
  assert.ok(plan.props.some(p=>p.asset==='guerrilla-pickup-on-blocks'));
  assert.ok(!plan.props.some(p=>p.asset==='guerrilla-pickup'));
  assert.equal(plan.links.find(l=>l.id==='camp-pump-belt').from.asset,'guerrilla-pickup-on-blocks');
  assert.equal(plan.props.find(p=>p.asset==='camp-satchel').attachment.asset,'guerrilla-pickup-on-blocks');
  assert.equal(plan.props.find(p=>p.asset==='camp-pump-outflow').attachment.asset,'camp-water-pump');
  assert.ok(!plan.props.some(p=>p.asset==='camp-fuel-jerrycan-red'),'unidentified red object stays outside the film scene');
});

test('missing truck asset keeps the original working belt and pump', () => {
  const plan=complete({theme:'camp'},{id:'H05'},{hasAsset:id=>id!=='guerrilla-pickup-on-blocks'});
  assert.equal(plan.links.find(l=>l.id==='camp-pump-belt').from.asset,'guerrilla-pickup');
  assert.ok(plan.props.some(p=>p.asset==='guerrilla-pickup'));
});

test('burned aircraft and inactive pump belong to the aftermath', () => {
  const location={theme:'camp'},chapter={id:'H05'};
  const before=complete(location,chapter,{stepIndex:0}),after=complete(location,chapter,{stepIndex:1});
  assert.ok(!before.props.some(p=>p.asset==='camp-helicopter-burned'));
  assert.ok(after.props.some(p=>p.asset==='camp-helicopter-burned'));
  assert.ok(!after.props.some(p=>p.asset==='camp-pump-outflow'));
});

test('briefing objects attach to cleared surfaces without duplicate painted originals', () => {
  const location={theme:'briefing'},chapter={id:'H01'},state={stepIndex:0};
  const base=sceneArtPlan(location,chapter,state),copy=structuredClone(base);
  const plan=completeFilmArtPlan(base,location,chapter,state);
  assert.deepEqual(base,copy,'extending a plan does not mutate base placements');
  assert.equal(plan.background,'briefing-modular-background');
  assert.ok(!plan.props.some(p=>p.asset==='command-desk'));
  for(const asset of ['briefing-green-lamp','briefing-bottles']) {
    const placements=plan.props.filter(p=>p.asset===asset);
    assert.equal(placements.length,1);
    assert.equal(placements[0].attachment.asset,'command-desk-empty');
    assert.notEqual(placements[0].depth,'detail');
  }
  assert.equal(plan.props.find(p=>p.asset==='briefing-ceiling-fan').attachment.asset,plan.background);
  assert.equal(plan.props.find(p=>p.asset==='briefing-hanging-cable').attachment.asset,plan.background);
  const fallback=complete(location,chapter,{hasAsset:id=>!['command-desk-empty','briefing-modular-background'].includes(id)});
  assert.equal(fallback.background,'briefing-interior-background');
  assert.ok(fallback.props.some(p=>p.asset==='command-desk'));
  assert.ok(!fallback.props.some(p=>p.asset==='briefing-green-lamp'),'keep the complete desk until its empty base is ready');
});

test('all four medical instruments share the empty case in the world and its close insert', () => {
  for(const state of [{stepIndex:1},{cinematic:'hunter-treatment'}]) {
    const plan=complete({id:'L16',theme:'jungle'},{id:'P05'},state);
    assert.ok(!plan.props.some(p=>p.asset==='medical-kit-open'));
    for(const [id] of MEDICAL_DETAILS) {
      const tools=plan.props.filter(p=>p.asset===id);
      assert.equal(tools.length,1);
      assert.equal(tools[0].attachment.asset,'medical-kit-empty');
      assert.notEqual(tools[0].depth,'detail');
    }
  }
  const plan=complete({id:'L16',theme:'jungle'},{id:'P05'},{stepIndex:1});
  assert.equal(plan.props.find(p=>p.asset==='medical-kit-empty').attachment.asset,'medical-tree-perch');
  const fallback=complete({id:'L16',theme:'jungle'},{id:'P05'},{stepIndex:1,hasAsset:id=>id!=='medical-surgical-clamp'});
  assert.ok(fallback.props.some(p=>p.asset==='medical-kit-open'),'a missing tool keeps the complete original case');
  assert.ok(!fallback.props.some(p=>p.asset==='medical-kit-empty'));
  for(const [elapsed,asset] of [[.9,'hunter-healing-prep'],[1.6,'hunter-healing-apply']]) {
    const treatment=complete({id:'L16',theme:'jungle'},{id:'P05'},{cinematic:'hunter-treatment',cinematicElapsed:elapsed});
    assert.ok(treatment.props.some(p=>p.asset===asset));
    assert.ok(!treatment.props.some(p=>p.asset==='medical-kit-empty'),'the close equipment insert ends before application');
  }
});

test('the medical panel opens only with treatment and keeps its fork contact', () => {
  const location={id:'L16',theme:'jungle'},chapter={id:'P05'};
  const closed=complete(location,chapter,{stepIndex:1,medicalTreated:false});
  const open=complete(location,chapter,{stepIndex:1,medicalTreated:true});
  const before=closed.props.find(p=>p.asset==='medical-kit-panel-closed');
  const after=open.props.find(p=>p.asset==='medical-kit-empty');
  assert.ok(before&&after);
  assert.equal(before.attachment.asset,after.attachment.asset);
  assert.equal(before.attachment.u,after.attachment.u);
  assert.equal(before.attachment.v,after.attachment.v);
  assert.ok(!closed.props.some(p=>MEDICAL_DETAILS.some(([id])=>id===p.asset)));
  assert.ok(!open.props.some(p=>p.asset==='medical-kit-panel-closed'));
  const fallback=complete(location,chapter,{stepIndex:1,medicalTreated:false,hasAsset:id=>id!=='medical-kit-panel-closed'});
  assert.ok(fallback.props.some(p=>p.asset==='medical-kit-empty'),'an unavailable state variant must not hide the usable kit');
});

test('reconnaissance sees the camp before damage, and the abandoned hat follows the assault', () => {
  const recon=complete({theme:'ridge'},{id:'H04'},{stepIndex:0});
  assert.ok(recon.props.some(p=>p.asset==='guerrilla-bearded-leader'&&p.depth==='distant'));
  assert.ok(recon.props.some(p=>p.asset==='guerrilla-straw-hat'&&p.depth==='distant'));
  const belt=recon.links.find(p=>p.id==='camp-pump-belt-recon');
  for(const endpoint of [belt.from,belt.to])assert.ok(recon.props.some(p=>p.asset===endpoint.asset));
  assert.ok(!recon.props.some(p=>p.asset==='camp-helicopter-burned'));
  const camp={theme:'camp'},chapter={id:'H05'};
  assert.ok(!complete(camp,chapter,{stepIndex:0}).props.some(p=>p.asset==='camp-straw-hat-resting'));
  const after=complete(camp,chapter,{stepIndex:1});
  assert.equal(after.props.find(p=>p.asset==='camp-straw-hat-resting').attachment.asset,'camp-watchpost');
});

test('vultures leave once, stay gone after step changes, and use no real-time clock', () => {
  assert.equal(advanceVultureFlight(null,{chapterId:'H03',playerX:1039,dt:1}),null);
  let elapsed=advanceVultureFlight(null,{chapterId:'H03',playerX:1040,dt:1});
  assert.equal(elapsed,0);
  elapsed=advanceVultureFlight(elapsed,{chapterId:'H03',playerX:600,dt:.8});
  assert.equal(elapsed,.8);
  assert.equal(advanceVultureFlight(elapsed,{chapterId:'H03',playerX:600,dt:0}),.8);
  const location={theme:'trophy'},chapter={id:'H03'};
  const perched=complete(location,chapter,{vultureFlightElapsed:null});
  const flying=complete(location,chapter,{vultureFlightElapsed:.8});
  const gone=complete(location,chapter,{vultureFlightElapsed:3,stepIndex:1});
  assert.equal(perched.props.filter(p=>p.asset==='vulture-perched').length,2);
  assert.equal(flying.props.filter(p=>p.asset==='vulture-flight').length,2);
  assert.ok(!gone.props.some(p=>p.asset.startsWith('vulture-')));
});

test('native ground aspect ratio determines a shallow continuous placement', () => {
  const plan=complete({theme:'camp',width:3200},{id:'H05'},{assetBounds:()=>({width:2000,height:100})});
  const tiles=plan.props.filter(p=>p.asset==='camp-earth-ground');
  assert.equal(tiles[0].width,700);
  assert.equal(tiles[1].x-tiles[0].x,698);
  assert.equal(tiles[0].y,600);
  assert.ok(!complete({theme:'river'},{id:'H13'}).props.some(p=>p.depth==='ground'));
});

test('scorpion insert follows the camp departure and trap leaves follow construction', () => {
  assert.ok(!complete({theme:'jungle'},{id:'H06'},{stepIndex:0}).props.some(p=>p.asset==='scorpion-yellow'));
  assert.equal(complete({theme:'jungle'},{id:'H06'},{stepIndex:2}).props.find(p=>p.asset==='scorpion-yellow').depth,'detail');
  assert.ok(!complete({theme:'trap'},{id:'H09'},{stepIndex:1}).props.some(p=>p.asset==='trap-leaf-cover'));
  assert.ok(complete({theme:'trap'},{id:'H09'},{stepIndex:2}).props.some(p=>p.asset==='trap-leaf-cover'));
});
