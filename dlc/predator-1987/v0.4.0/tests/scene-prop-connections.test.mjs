import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Art from '../src/art-runtime.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const source = engine.slice(engine.indexOf('function canopySurfaceY('), engine.indexOf('function drawSceneProps('));
assert.ok(source.includes('function sceneLinkPoint('));
function renderHarness({camera = 0, hidden = new Set()} = {}) {
  const entries = new Map([
    ['guerrilla-pickup', {asset: {}, image: {naturalWidth: 1706, naturalHeight: 849}}],
    ['camp-water-pump', {asset: {}, image: {naturalWidth: 1320, naturalHeight: 990}}],
    ['counterweight-log', {asset: {}, image: {naturalWidth: 310, naturalHeight: 2074}}],
    ['camp-satchel', {asset: {}, image: {naturalWidth: 1461, naturalHeight: 694}}],
    ['helicopter-bench-seat', {asset: {}, image: {naturalWidth: 2123, naturalHeight: 481}}],
    ['dutch-extraction-seated', {asset: {}, image: {naturalWidth: 862, naturalHeight: 1513}}],
    ['anna-extraction-seated', {asset: {}, image: {naturalWidth: 676, naturalHeight: 1499}}],
    ['final-rock-shelter', {asset: {}, image: {naturalWidth: 2146, naturalHeight: 687}}],
    ['spike-trap', {asset: {}, image: {naturalWidth: 2132, naturalHeight: 691}}],
    ['coastal-rowboat', {asset: {}, image: {naturalWidth: 1988, naturalHeight: 325}}],
    ['huey-bell212', {asset: {}, image: {naturalWidth: 1725, naturalHeight: 638}}],
    ['commando-rappel', {asset: {}, image: {naturalWidth: 707, naturalHeight: 1204}}],
    ['trap-net-occupied', {asset: {}, image: {naturalWidth: 1067, naturalHeight: 1178}}],
    ['log-bridge', {asset: {}, image: {naturalWidth: 2100, naturalHeight: 401}}],
    ['helicopter-insertion-background', {asset: {}, image: {naturalWidth: 1672, naturalHeight: 941}}],
  ]);
  const strokes = [], drawnLinks = [];
  const context = {
    Art, SPRITES: {get: id => hidden.has(id) ? null : entries.get(id)},
    worldX: x => x - camera, canvas: {width: 1280, height: 720}, drawnLinks,
    ctx: {save() {}, restore() {}, beginPath() {}, moveTo(x, y) {strokes.push(['start', x, y]);}, lineTo(x, y) {strokes.push(['end', x, y]);}, stroke() {}},
  };
  runInNewContext(source + '\nglobalThis.resolvePoint=sceneLinkPoint;globalThis.geometry=scenePropGeometry;globalThis.drawLinks=drawSceneLinks;', context);
  return {...context, entries, strokes};
}

test('the pump drive belt joins the rear wheel and the pulley in both camp viewpoints', () => {
  for (const id of ['H05', 'P02']) {
    const plan = Art.sceneArtPlan({theme: 'camp'}, {id}, {stepIndex: 0});
    const belt = plan.links.find(link => link.id === 'camp-pump-belt');
    assert.ok(belt);
    const harness = renderHarness({camera: 600});
    const from = harness.resolvePoint(plan, belt.from), to = harness.resolvePoint(plan, belt.to);
    assert.ok(to.x > from.x && to.x - from.x < 300, 'The two machines form one nearby assembly.');
    assert.ok(Math.abs(from.y - to.y) < 20, 'The belt aligns with the low drive points.');
    harness.drawLinks(plan);
    assert.equal(harness.drawnLinks.length, 1);
    assert.equal(harness.strokes.length, 4, 'Two separate belt runs are drawn.');
    assert.ok(!Art.sceneArtPlan({theme: 'base'}, {id: 'A02'}).links.length);
  }
});

test('all insertion pelvis anchors sit on the bench painted into the cabin, with no duplicate bench prop', () => {
  const harness = renderHarness({camera: 1700});
  for (const person of ['dutch', 'hawkins', 'billy', 'mac', 'blain', 'dillon', 'poncho']) {
    const id = person + '-insertion-seated';
    const source = JSON.parse(readFileSync(new URL('../art-source/' + id + '.json', import.meta.url), 'utf8'));
    harness.entries.set(id, {asset: {bounds: source.displayBounds || source.bounds},
      image: {naturalWidth: source.width, naturalHeight: source.height}});
  }
  const image = harness.entries.get('helicopter-insertion-background').image;
  const cover = Math.max(harness.canvas.width / image.naturalWidth, harness.canvas.height / image.naturalHeight);
  const wallHeight = image.naturalHeight * cover, wallWidth = image.naturalWidth * cover;
  for (const stepElapsed of [.2, 1.7, 3.2, 4.7]) {
    const plan = Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 2, stepElapsed});
    assert.ok(!plan.props.some(prop => prop.asset === 'helicopter-bench-seat'));
    const seated = plan.props.filter(prop => prop.asset.endsWith('-insertion-seated'));
    const poses = seated.map(person => {
      const pose = harness.geometry(person, harness.entries.get(person.asset), plan), anchor = person.attachment;
      const seatX = harness.canvas.width / 2 + (anchor.u - .5) * wallWidth;
      const seatY = (harness.canvas.height + wallHeight) / 2 + (anchor.v - 1) * wallHeight;
      assert.ok(Math.abs(pose.x + (anchor.selfU - .5) * pose.width - seatX) < 1e-8);
      assert.ok(Math.abs(pose.y - (1 - anchor.selfV) * pose.height - seatY) < 1e-8);
      assert.ok(pose.y <= 720 && pose.y - pose.height > 100);
      assert.ok(pose.x - pose.width / 2 >= 0 && pose.x + pose.width / 2 <= 1280);
      const missing = renderHarness({hidden: new Set(['helicopter-insertion-background'])});
      assert.equal(missing.geometry(person, harness.entries.get(person.asset), plan), null);
      return pose;
    });
    if (poses.length === 2) assert.ok(poses[0].x + poses[0].width / 2 < poses[1].x - poses[1].width / 2);
  }
});

test('belt endpoints follow camera and sprite scale instead of using stale absolute coordinates', () => {
  const plan = Art.sceneArtPlan({theme: 'camp'}, {id: 'H05'}), endpoint = plan.links[0].to;
  const original = renderHarness(), shifted = renderHarness({camera: 275});
  const before = original.resolvePoint(plan, endpoint), after = shifted.resolvePoint(plan, endpoint);
  assert.equal(after.x, before.x - 275);
  assert.equal(after.y, before.y);
  const pump = plan.props.find(prop => prop.asset === endpoint.asset);
  pump.width *= 2;
  const larger = original.resolvePoint(plan, endpoint);
  assert.ok(Math.abs((larger.x - pump.x) - 2 * (before.x - pump.x)) < 1e-8);
  assert.ok(Math.abs((larger.y - pump.y) - 2 * (before.y - pump.y)) < 1e-8);
});

test('a failed or disabled endpoint never leaves a floating belt', () => {
  const plan = Art.sceneArtPlan({theme: 'camp'}, {id: 'H05'});
  for (const id of ['guerrilla-pickup', 'camp-water-pump']) {
    const missing = renderHarness({hidden: new Set([id])});
    missing.drawLinks(plan);
    assert.equal(missing.strokes.length, 0);
    const archived = renderHarness();
    archived.entries.get(id).asset.runtimeUsage = 'gallery-only';
    archived.drawLinks(plan);
    assert.equal(archived.strokes.length, 0);
  }
});

test('the satchel is supported by the pickup bed and leaves the scene after the assault', () => {
  const before = Art.sceneArtPlan({theme: 'camp'}, {id: 'H05'}, {stepIndex: 0});
  const bag = before.props.find(prop => prop.asset === 'camp-satchel');
  const harness = renderHarness({camera: 600});
  const pose = harness.geometry(bag, harness.entries.get(bag.asset), before);
  const truck = before.props.find(prop => prop.asset === 'guerrilla-pickup');
  const support = harness.geometry(truck, harness.entries.get(truck.asset), before);
  assert.ok(pose.x > support.x && pose.x < support.x + support.width / 2);
  assert.ok(pose.y > support.y - support.height && pose.y < support.y - support.height / 2);
  const missing = renderHarness({hidden: new Set(['guerrilla-pickup'])});
  assert.equal(missing.geometry(bag, missing.entries.get(bag.asset), before), null);
  assert.ok(!Art.sceneArtPlan({theme: 'camp'}, {id: 'H05'}, {stepIndex: 1}).props.some(prop => prop.asset === bag.asset));
  assert.ok(!Art.sceneArtPlan({theme: 'jungle'}, {id: 'H06'}).props.some(prop => prop.asset === bag.asset));
});

test('the released counterweight rests on its ground line after rotation', () => {
  const plan = Art.sceneArtPlan({theme: 'night'}, {id: 'H15'}, {stepIndex: 4});
  const log = plan.props.find(prop => prop.asset === 'counterweight-log');
  const harness = renderHarness(), pose = harness.geometry(log, harness.entries.get(log.asset));
  const corners = [[-.5, -1], [.5, -1], [-.5, 0], [.5, 0]].map(([x, y]) =>
    pose.y + x * pose.width * Math.sin(pose.rotation) + y * pose.height * Math.cos(pose.rotation));
  assert.ok(Math.abs(Math.max(...corners) - 575) < 1e-8);
  assert.ok(Math.min(...corners) >= 500, 'The log lies on the ground, without sinking below it.');
});

test('the counterweight is suspended after arming and its rope disappears on release', () => {
  for (const stepIndex of [0, 1, 2]) {
    assert.ok(!Art.sceneArtPlan({theme: 'night'}, {id: 'H14'}, {stepIndex}).props.some(prop => prop.asset === 'counterweight-log'));
  }
  const armed = Art.sceneArtPlan({theme: 'night'}, {id: 'H14'}, {stepIndex: 3});
  assert.equal(armed.props.find(prop => prop.asset === 'counterweight-log').x, 1860);
  const harness = renderHarness({camera: 1300}), rope = armed.links.find(link => link.id === 'counterweight-suspension');
  const from = harness.resolvePoint(armed, rope.from), to = harness.resolvePoint(armed, rope.to);
  assert.ok(to.y < 0 && from.y > 0 && from.y < 410, 'The line runs from the visible binding to the offscreen canopy.');
  harness.drawLinks(armed);
  assert.equal(harness.drawnLinks.length, 1);
  const missing = renderHarness({camera: 1300, hidden: new Set(['counterweight-log'])});
  missing.drawLinks(armed);
  assert.equal(missing.strokes.length, 0);
  for (const [id, stepIndex] of [['H15', 4], ['P12', 5]]) {
    assert.ok(!Art.sceneArtPlan({theme: 'night'}, {id}, {stepIndex}).links.some(link => link.id === rope.id));
  }
});

test('the explosion aftermath is used after the blast while the final cabin remains separate', () => {
  assert.equal(Art.sceneArtPlan({id: 'L35', theme: 'blast'}, {id: 'REVIEW-L35'}).background, 'blast-aftermath-background');
  assert.equal(Art.sceneArtPlan({id: 'L36', theme: 'dawn'}, {id: 'H16'}, {stepIndex: 0}).background, 'blast-aftermath-background');
  assert.equal(Art.sceneArtPlan({id: 'L36', theme: 'dawn'}, {id: 'H16'}, {stepIndex: 2}).background, 'helicopter-cabin-background');
  assert.equal(Art.sceneArtPlan({id: 'L16', theme: 'jungle'}, {id: 'H08'}).background, 'jungle-background');
});

test('the seated survivors rest on their bench, remain in the cabin frame, and follow the support', () => {
  const plan = Art.sceneArtPlan({theme: 'dawn'}, {id: 'H16'}, {stepIndex: 2});
  const harness = renderHarness({camera: 1550});
  const bench = plan.props.find(prop => prop.asset === 'helicopter-bench-seat');
  const seated = plan.props.filter(prop => prop.attachment?.asset === bench.asset);
  const positions = seated.map(person => {
    const pose = harness.geometry(person, harness.entries.get(person.asset), plan);
    const seat = harness.resolvePoint(plan, person.attachment);
    assert.ok(Math.abs((pose.y - pose.height * (1 - person.attachment.selfV)) - seat.y) < 1e-8);
    assert.ok(Math.abs(pose.x - seat.x) < 1e-8);
    assert.ok(pose.y <= 720 && pose.y - pose.height >= 100, 'Boots and head fit the cabin composition.');
    assert.ok(pose.x - pose.width / 2 >= 0 && pose.x + pose.width / 2 <= 1280);
    return pose;
  });
  assert.ok(positions[0].x + positions[0].width / 2 < positions[1].x - positions[1].width / 2, 'The seated bodies do not overlap.');
  bench.x += 40; bench.y -= 30;
  seated.forEach((person, index) => {
    const moved = harness.geometry(person, harness.entries.get(person.asset), plan);
    assert.ok(Math.abs(moved.x - positions[index].x - 40) < 1e-8);
    assert.ok(Math.abs(moved.y - positions[index].y + 30) < 1e-8);
    const missing = renderHarness({hidden: new Set([bench.asset])});
    assert.equal(missing.geometry(person, missing.entries.get(person.asset), plan), null);
  });
});

test('the spike trap is held by the rocky shelter only after construction', () => {
  const preparation = Art.sceneArtPlan({theme: 'night'}, {id: 'H14'}, {stepIndex: 1});
  assert.ok(preparation.props.some(prop => prop.asset === 'final-rock-shelter'));
  assert.ok(!preparation.props.some(prop => prop.asset === 'spike-trap'));
  for (const id of ['H14', 'H15', 'P12']) {
    const plan = Art.sceneArtPlan({theme: 'night'}, {id}, {stepIndex: 2});
    const trap = plan.props.find(prop => prop.asset === 'spike-trap');
    const harness = renderHarness({camera: 900});
    const pose = harness.geometry(trap, harness.entries.get(trap.asset), plan);
    const top = harness.resolvePoint(plan, trap.attachment);
    assert.ok(Math.abs(pose.y - pose.height - top.y) < 1e-8);
    assert.ok(pose.y < 575 && pose.y > 500, 'The spike tips hang above the ground.');
    const missing = renderHarness({hidden: new Set(['final-rock-shelter'])});
    assert.equal(missing.geometry(trap, missing.entries.get(trap.asset), plan), null);
  }
});

test('the boat hull is clipped by the scene waterline before it is drawn', () => {
  const plan = Art.sceneArtPlan({theme: 'beach'}, {id: 'A01'});
  const harness = renderHarness(), calls = [];
  harness.ctx.rect = (...args) => calls.push(['rect', ...args]);
  harness.ctx.clip = () => calls.push(['clip']);
  harness.sprite = (...args) => calls.push(['sprite', ...args]);
  harness.loc = () => ({theme: 'beach'});
  harness.chapter = () => ({id: 'A01'});
  harness.S = {stepIndex: 0};
  harness.currentArtPlan = () => plan;
  runInNewContext(engine.slice(engine.indexOf('function drawSceneProps('), engine.indexOf('function drawSceneDetails(')) + '\ndrawSceneProps();', harness);
  const boat = plan.props.find(prop => prop.asset === 'coastal-rowboat');
  const pose = harness.geometry(boat, harness.entries.get(boat.asset), plan);
  assert.deepEqual(calls.slice(0, 3).map(call => call[0]), ['rect', 'clip', 'sprite']);
  assert.equal(calls[2][1], boat.asset);
  const waterY = calls[0][4];
  assert.ok(waterY < pose.y && waterY > pose.y - pose.height, 'The complete dry hull cannot appear above the water.');
});

test('the rappel rope stays between the aircraft and the actual hand while the body descends', () => {
  const harness = renderHarness({camera: 1500});
  let firstHand;
  for (const cinematicElapsed of [0, 3, 6]) {
    const plan = Art.sceneArtPlan({}, {}, {cinematic: 'insertion-rappel', cinematicElapsed});
    const rope = plan.links[0], from = harness.resolvePoint(plan, rope.from), hand = harness.resolvePoint(plan, rope.to);
    assert.ok(Math.abs(from.x - hand.x) < 1e-8, 'The grip remains on the hanging rope.');
    assert.ok(hand.y > from.y);
    if (!firstHand) firstHand = hand;
    else assert.ok(hand.y > firstHand.y, 'The same pose descends rather than inventing animation frames.');
    const person = plan.props.find(prop => prop.asset === 'commando-rappel');
    const pose = harness.geometry(person, harness.entries.get(person.asset), plan);
    assert.ok(pose.y < 680 && pose.y - pose.height > 100);
    const missing = renderHarness({hidden: new Set(['huey-bell212'])});
    assert.equal(missing.geometry(person, missing.entries.get(person.asset), plan), null);
  }
});

test('the two ears of the occupied net remain suspended from the offscreen canopy without a crossbar', () => {
  const plan = Art.sceneArtPlan({id: 'L18', theme: 'trap'}, {id: 'P06'}, {stepIndex: 1, netCaptured: true});
  for (const camera of [700, 950, 1200]) {
    const harness = renderHarness({camera});
    assert.equal(plan.links.length, 2);
    for (const rope of plan.links) {
      const ear = harness.resolvePoint(plan, rope.from), branch = harness.resolvePoint(plan, rope.to);
      assert.equal(ear.x, branch.x);
      assert.ok(branch.y < 0 && ear.y > 0);
    }
  }
});
