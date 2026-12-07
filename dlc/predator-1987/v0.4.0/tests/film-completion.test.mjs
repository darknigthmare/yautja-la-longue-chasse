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

test('modular briefing details never duplicate the three objects on the world desk', () => {
  const location={theme:'briefing'},chapter={id:'H01'},state={stepIndex:0};
  const base=sceneArtPlan(location,chapter,state),copy=structuredClone(base);
  const plan=completeFilmArtPlan(base,location,chapter,state);
  assert.deepEqual(base,copy,'extending a plan does not mutate base placements');
  const details=plan.props.filter(p=>p.detailGroup==='briefing-objects');
  assert.equal(details.length,4);
  assert.ok(details.every(p=>p.depth==='detail'&&p.proximity===190));
});

test('all four medical instruments have a near-kit view and a treatment view', () => {
  for(const state of [{stepIndex:1},{cinematic:'hunter-treatment'}]) {
    const plan=complete({id:'L16',theme:'jungle'},{id:'P05'},state);
    assert.deepEqual(plan.props.filter(p=>p.detailGroup==='medical-tools').map(p=>p.asset),MEDICAL_DETAILS.map(p=>p[0]));
  }
  const plan=complete({id:'L16',theme:'jungle'},{id:'P05'},{stepIndex:1});
  assert.equal(plan.props.find(p=>p.asset==='medical-kit-open').attachment.asset,'medical-tree-perch');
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
