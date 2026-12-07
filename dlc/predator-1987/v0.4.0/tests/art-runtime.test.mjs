import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeArtManifest, createSpriteBank, spriteRect, characterArtId, sceneArtPlan, mayRenderSceneProp } from '../src/art-runtime.mjs';

test('only unique local art paths are loadable', () => {
  const assets = normalizeArtManifest({ assets: [
    { id: 'huey-bell212', path: 'assets/huey-bell212.png' },
    { id: 'huey-bell212', path: 'assets/duplicate.png' },
    { id: 'remote', path: 'https://example.test/a.png' },
    { id: 'escape', path: 'assets/../../secret.png' },
  ] });
  assert.deepEqual(assets.map(x => x.id), ['huey-bell212']);
});

test('a failed image remains unavailable while other sprites finish loading', async () => {
  class ImageMock {
    set src(value) { queueMicrotask(() => { if (value.includes('bad')) this.onerror(); else { this.naturalWidth=400;this.naturalHeight=200;this.onload(); } }); }
  }
  const bank = createSpriteBank({ assets: [
    { id: 'good', path: 'assets/good.png' }, { id: 'bad', path: 'assets/bad.png' },
  ] }, {}, ImageMock);
  assert.equal(bank.get('good'), null);
  await bank.ready;
  assert.equal(bank.get('good').image.naturalWidth, 400);
  assert.equal(bank.get('bad'), null);
  assert.deepEqual(bank.summary().map(x=>x.status), ['ready', 'error']);
});

test('content bounds preserve proportions and invalid crops fall back to the full image', () => {
  const entry = { image: { naturalWidth: 1024, naturalHeight: 768 }, asset: { bounds: { x: 12, y: 30, width: 900, height: 600 } } };
  assert.deepEqual(spriteRect(entry), entry.asset.bounds);
  entry.asset.bounds.width = 2000;
  assert.deepEqual(spriteRect(entry), { x: 0, y: 0, width: 1024, height: 768 });
});

test('civilian costumes cannot substitute for combat or the mud-covered finale', () => {
  assert.deepEqual(characterArtId('dutch', {civilian: true}), ['dutch-civilian']);
  assert.deepEqual(characterArtId('dutch'), ['dutch-combat']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H13', stepIndex: 0}), ['dutch-river']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H13', stepIndex: 2}), ['dutch-mud-vest']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'P10'}), ['dutch-mud-vest']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H14'}), ['dutch-mud']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H15', stepIndex: 2}), ['dutch-duel-wet', 'dutch-extraction']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H16'}), ['dutch-extraction']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H07'}), ['dutch-hunt']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'H10'}), ['dutch-hunt-late']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'P05'}), ['dutch-hunt']);
  assert.deepEqual(characterArtId('dutch', {chapterId: 'P09'}), ['dutch-hunt-late']);
  assert.deepEqual(characterArtId('anna', {chapterId: 'H06'}), ['anna-captured']);
  assert.deepEqual(characterArtId('anna', {chapterId: 'H10'}), ['anna']);
  assert.deepEqual(characterArtId('anna', {chapterId: 'P03'}), ['anna-captured']);
  assert.deepEqual(characterArtId('anna', {chapterId: 'P06'}), ['anna']);
  assert.deepEqual(characterArtId('billy', {chapterId: 'H11', stepIndex: 1}), ['billy-challenge']);
  assert.deepEqual(characterArtId('billy', {chapterId: 'H05'}), ['billy-hunt']);
  assert.deepEqual(characterArtId('blain', {chapterId: 'H05'}), ['blain-combat']);
  assert.deepEqual(characterArtId('blain', {chapterId: 'P04'}), ['blain-hunt']);
  assert.deepEqual(characterArtId('mac', {chapterId: 'H08', stepIndex: 0}), ['mac-combat']);
  assert.deepEqual(characterArtId('mac', {chapterId: 'H08', stepIndex: 1}), ['mac-minigun']);
  assert.deepEqual(characterArtId('mac', {chapterId: 'P05'}), ['mac-minigun']);
  assert.deepEqual(characterArtId('mac', {chapterId: 'P07'}), ['mac-hunt']);
  assert.deepEqual(characterArtId('dillon', {chapterId: 'P07'}), ['dillon-hunt']);
  assert.deepEqual(characterArtId('dillon', {chapterId: 'P07', stepIndex: 2}), ['dillon-hunt']);
  assert.deepEqual(characterArtId('dillon', {chapterId: 'P07', stepIndex: 3}), ['dillon-wounded-r2']);
  assert.deepEqual(characterArtId('poncho', {chapterId: 'H09', stepIndex: 3}), ['poncho-hunt']);
  assert.deepEqual(characterArtId('poncho', {chapterId: 'H09', stepIndex: 4}), ['poncho-wounded']);
  assert.deepEqual(characterArtId('poncho', {chapterId: 'H12'}), ['poncho-wounded']);
  assert.deepEqual(characterArtId('poncho', {chapterId: 'P09'}), ['poncho-wounded']);
  assert.deepEqual(characterArtId('jungle-hunter', {chapterId: 'P12', stepIndex: 2}), ['jungle-hunter']);
  assert.deepEqual(characterArtId('jungle-hunter', {chapterId: 'P12', stepIndex: 3}), ['jungle-hunter-unmasked']);
});

test('waterfall and mud-bank art follow the actual two parts of H13', () => {
  assert.equal(sceneArtPlan({theme:'mud'},{id:'H13'},{stepIndex:0}).background, 'waterfall-background');
  assert.equal(sceneArtPlan({theme:'mud'},{id:'H13'},{stepIndex:1}).background, 'river-background');
  assert.equal(sceneArtPlan({theme:'night'},{id:'H15'}).background, 'night-jungle-background');
  assert.equal(sceneArtPlan({theme:'mud'},{id:'H14'}).background, 'night-jungle-background');
});

test('the collective net is made and triggered in daylight after the night rest', () => {
  assert.equal(sceneArtPlan({id:'L18',theme:'trap'},{id:'H09'},{stepIndex:0}).background,'night-jungle-background');
  assert.equal(sceneArtPlan({id:'L18',theme:'trap'},{id:'H09'},{stepIndex:1}).background,'jungle-background');
  assert.equal(sceneArtPlan({id:'L18',theme:'trap'},{id:'P06'},{stepIndex:0}).background,'jungle-background');
});

test('the vertical counterweight uses height and only changes orientation after release', () => {
  const hanging=sceneArtPlan({theme:'night'},{id:'H15'},{stepIndex:3}).props.find(x=>x.asset==='counterweight-log');
  const fallen=sceneArtPlan({theme:'night'},{id:'H15'},{stepIndex:4}).props.find(x=>x.asset==='counterweight-log');
  assert.equal(hanging.height,340);assert.equal(hanging.width,null);assert.equal(hanging.rotation,0);
  assert.equal(fallen.rotation,Math.PI/2);assert.equal(fallen.y,565);
});

test('Twin Huey and JetRanger are attached to their own scenes, not substituted', () => {
  for (const theme of ['beach', 'dawn']) assert.ok(sceneArtPlan({theme}).props.some(x=>x.asset==='huey-bell212'));
  assert.ok(sceneArtPlan({theme:'base'}).props.some(x=>x.asset==='bell206-jetranger'));
  assert.ok(sceneArtPlan({theme:'briefing'},{},{stepIndex:1}).props.some(x=>x.asset==='bell206-jetranger'));
  const interior=sceneArtPlan({theme:'briefing'},{},{stepIndex:0});
  assert.equal(interior.background,'briefing-interior-background');
  assert.ok(interior.props.every(x=>!['bell206-jetranger','huey-bell212','canvas-truck','military-jeep'].includes(x.asset)));
  assert.ok(!sceneArtPlan({theme:'jungle'}).props.some(x=>x.asset==='huey-bell212'));
  assert.equal(sceneArtPlan({theme:'camp'}).props.filter(x=>x.asset==='guerrilla-hut').length, 2);
  assert.ok(sceneArtPlan({theme:'camp'}).props.some(x=>x.asset==='guerrilla-pickup'));
  assert.ok(sceneArtPlan({theme:'camp'}).props.every(x=>!['canvas-truck','military-jeep'].includes(x.asset)));
});

test('the insertion flight passes from the supported cockpit to the separate troop cabin after boarding', () => {
  const boarding = sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 1});
  assert.ok(boarding.props.some(prop => prop.asset === 'huey-bell212'));
  const cockpit = sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 2});
  assert.equal(cockpit.background, 'insertion-cockpit-background');
  assert.equal(cockpit.insertionView, 'cockpit');
  assert.ok(cockpit.props.some(prop => prop.asset === 'insertion-pilot-back' && prop.attachment.background));
  const flight = sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 2, stepElapsed: 1.7});
  assert.equal(flight.background, 'helicopter-insertion-background');
  assert.deepEqual(flight.props.filter(prop => prop.attachment).map(prop => prop.asset), ['hawkins-insertion-seated', 'dutch-insertion-seated']);
  assert.ok(flight.props.every(prop => prop.screenSpace && prop.depth === 'cabin'));
  assert.ok(!flight.props.some(prop => prop.asset.includes('extraction')));
  assert.equal(sceneArtPlan({id: 'L02', theme: 'helicopter'}, {id: 'REVIEW-L02'}).background, cockpit.background);
});

test('civilian scenery requires an on-screen reference and is never placed in combat themes', () => {
  const civilian = sceneArtPlan({theme:'base'}).props.find(x=>x.asset==='civilian-young');
  assert.equal(mayRenderSceneProp({ id:'civilian-young' }, civilian), false);
  assert.equal(mayRenderSceneProp({ id:'civilian-young',onscreenVerified:true }, civilian), true);
  assert.equal(mayRenderSceneProp({ id:'civilian-young',onscreenVerified:true,runtimeUsage:'gallery-only' }, civilian), false);
  for(const theme of ['camp','jungle','trap','river','night']) assert.ok(sceneArtPlan({theme}).props.every(x=>!x.asset.startsWith('civilian-')));
});

test('a missing cockpit component preserves the existing cabin view, without an unsupported pilot', () => {
  for (const missing of ['insertion-cockpit-background', 'insertion-pilot-back']) {
    const plan = sceneArtPlan({theme: 'briefing'}, {id: 'H01'},
      {stepIndex: 2, stepElapsed: .3, hasAsset: id => id !== missing});
    assert.equal(plan.background, 'helicopter-insertion-background');
    assert.equal(plan.insertionView, 'cabin');
    assert.equal(plan.insertionShot, 0);
    assert.ok(plan.props.some(prop => prop.asset === 'dutch-insertion-seated'));
    assert.ok(!plan.props.some(prop => prop.asset === 'insertion-pilot-back'));
  }
});

test('the low watchpost replaces redundant camp structures and preserves the earlier scenery if unavailable', () => {
  for (const chapterId of ['H05', 'P02']) {
    const native = sceneArtPlan({theme: 'camp'}, {id: chapterId}, {stepIndex: 0});
    assert.equal(native.props.filter(prop => prop.asset === 'camp-watchpost').length, 1);
    assert.equal(native.props.filter(prop => prop.asset === 'guerrilla-hut').length, 2);
    assert.equal(native.props.filter(prop => prop.asset === 'sandbag-barricade').length, 1);
    const fallback = sceneArtPlan({theme: 'camp'}, {id: chapterId},
      {stepIndex: 0, hasAsset: id => !id.startsWith('camp-')});
    assert.equal(fallback.props.filter(prop => prop.asset === 'guerrilla-hut').length, 3);
    assert.equal(fallback.props.filter(prop => prop.asset === 'sandbag-barricade').length, 2);
    assert.ok(!fallback.props.some(prop => ['camp-watchpost', 'camp-footbridge', 'camp-supply-sacks'].includes(prop.asset)));
  }
  assert.ok(!sceneArtPlan({theme: 'base'}, {id: 'A02'}).props.some(prop => prop.asset === 'camp-watchpost'));
});

test('the escaped net replaces the intact net after the escape in both viewpoints', () => {
  for (const [chapterId, before, after] of [['H09', 3, 4], ['P06', 1, 2]]) {
    const ids = stepIndex => sceneArtPlan({id: 'L18', theme: 'trap'}, {id: chapterId}, {stepIndex}).props.map(x => x.asset);
    assert.ok(ids(before).includes('trap-net'));
    assert.ok(!ids(before).includes('trap-net-torn'));
    assert.ok(ids(after).includes('trap-net-torn'));
    assert.ok(!ids(after).includes('trap-net'));
  }
});

test('the medical kit follows the retreat after suppression, and is also inspectable in L19', () => {
  const ids = (id, stepIndex) => sceneArtPlan({theme: 'jungle'}, {id}, {stepIndex}).props.map(x => x.asset);
  assert.ok(!ids('P05', 0).includes('medical-kit-open'));
  assert.ok(ids('P05', 1).includes('medical-kit-open'));
  assert.ok(!ids('H08', 1).includes('medical-kit-open'));
  assert.ok(sceneArtPlan({id: 'L19', theme: 'jungle'}, {id: 'REVIEW-L19'}).props.some(x => x.asset === 'medical-kit-open'));
});

test('camp cover and Dutch’s assembled spikes stay in their corresponding scenes', () => {
  assert.ok(sceneArtPlan({theme: 'camp'}, {id: 'H05'}).props.some(x => x.asset === 'sandbag-barricade'));
  assert.ok(sceneArtPlan({theme: 'camp'}, {id: 'P02'}).props.some(x => x.asset === 'sandbag-barricade'));
  assert.ok(!sceneArtPlan({theme: 'mud'}, {id: 'H14'}, {stepIndex: 1}).props.some(x => x.asset === 'spike-trap'));
  assert.ok(sceneArtPlan({theme: 'mud'}, {id: 'H14'}, {stepIndex: 2}).props.some(x => x.asset === 'spike-trap'));
  assert.ok(sceneArtPlan({theme: 'night'}, {id: 'P12'}).props.some(x => x.asset === 'spike-trap'));
  assert.ok(!sceneArtPlan({theme: 'base'}, {id: 'A02'}).props.some(x => ['spike-trap', 'sandbag-barricade'].includes(x.asset)));
});

test('the camp switches to burned structures after the assault and retains the dry pump', () => {
  const props = stepIndex => sceneArtPlan({theme: 'camp'}, {id: 'H05'}, {stepIndex}).props.map(x => x.asset);
  assert.ok(props(0).includes('guerrilla-hut'));
  assert.ok(!props(0).includes('guerrilla-hut-burned'));
  assert.ok(props(1).includes('guerrilla-hut-burned'));
  assert.ok(!props(1).includes('guerrilla-hut'));
  assert.ok(props(0).includes('camp-water-pump'));
  assert.ok(props(1).includes('camp-water-pump'));
  assert.ok(sceneArtPlan({theme: 'jungle'}, {id: 'H06'}).props.some(x => x.asset === 'guerrilla-hut-burned'));
});

test('binoculars are a contextual inspection detail, not an item placed on the ground', () => {
  const before = sceneArtPlan({theme: 'ridge'}, {id: 'H04'}, {stepIndex: 0}).props.find(x => x.asset === 'dutch-binoculars');
  assert.equal(before.depth, 'detail');
  assert.equal(before.x, 1600);
  assert.equal(before.proximity, 190);
  assert.ok(!sceneArtPlan({theme: 'ridge'}, {id: 'H04'}, {stepIndex: 1}).props.some(x => x.asset === 'dutch-binoculars'));
});

test('the boar belongs to the night watch and disappears when daytime construction starts', () => {
  const ids = stepIndex => sceneArtPlan({id: 'L18', theme: 'trap'}, {id: 'H09'}, {stepIndex}).props.map(x => x.asset);
  assert.ok(ids(0).includes('boar'));
  assert.ok(!ids(1).includes('boar'));
});

test('collected skulls leave the local scene without inventing new trophy rewards', () => {
  const props = stepIndex => sceneArtPlan({id: 'L29', theme: 'jungle'}, {id: 'P11'}, {stepIndex}).props.map(x => x.asset);
  assert.ok(props(0).includes('hunter-trophy-skulls'));
  assert.ok(!props(1).includes('hunter-trophy-skulls'));
});

test('the torch, arrow and spear are preparation props, with no nonexistent bow selected', () => {
  for (const id of ['H14', 'H15', 'P12']) {
    const props = sceneArtPlan({theme: 'night'}, {id}, {stepIndex: 0}).props;
    assert.ok(props.some(x => x.asset === 'dutch-torch'));
    assert.ok(props.some(x => x.asset === 'dutch-explosive-arrow'));
    assert.ok(props.some(x => x.asset === 'dutch-improvised-spear'));
    assert.ok(props.every(x => !['dutch-improvised-bow', 'hunter-biomask-detached'].includes(x.asset)));
  }
});

test('Hopper’s identification plaque is a nearby inspection detail in the discovery step', () => {
  const props = stepIndex => sceneArtPlan({theme: 'trophy'}, {id: 'H03'}, {stepIndex}).props;
  assert.ok(!props(0).some(x => x.asset === 'dog-tags-hopper'));
  const plaque = props(1).find(x => x.asset === 'dog-tags-hopper');
  assert.equal(plaque.depth, 'detail');
  assert.equal(plaque.proximity, 180);
  assert.equal(plaque.x, 1710);
  assert.ok(!props(2).some(x => x.asset === 'dog-tags-hopper'));
});

test('the recovered mask is placed at the removal location only after the final unmasking', () => {
  for (const [id, x] of [['H15', 1780], ['P12', 1650]]) {
    const props = stepIndex => sceneArtPlan({theme: 'night'}, {id}, {stepIndex}).props;
    assert.ok(!props(2).some(x => x.asset === 'hunter-biomask-existing-v62'));
    const mask = props(3).find(x => x.asset === 'hunter-biomask-existing-v62');
    assert.equal(mask.x, x);
    assert.equal(mask.y, 570);
    assert.equal(mask.depth, 'back');
  }
});

test('the open wrist device is a close-up at the final beat, never a ground prop', () => {
  for (const [id, threshold] of [['H15', 4], ['P12', 5]]) {
    const props = stepIndex => sceneArtPlan({theme: 'night'}, {id}, {stepIndex}).props;
    assert.ok(!props(threshold - 1).some(x => x.asset === 'hunter-wristbomb-open-r2'));
    assert.equal(props(threshold).find(x => x.asset === 'hunter-wristbomb-open-r2').depth, 'detail');
    assert.ok(props(threshold).every(x => x.asset !== 'hunter-wristbomb-open'));
  }
});

test('boarding switches to a cabin composition with the seated pilot, away from the outdoor scene', () => {
  const outside = sceneArtPlan({theme: 'dawn'}, {id: 'H16'}, {stepIndex: 1});
  assert.ok(outside.props.some(x => x.asset === 'huey-bell212'));
  const inside = sceneArtPlan({theme: 'dawn'}, {id: 'H16'}, {stepIndex: 2});
  assert.equal(inside.background, 'helicopter-cabin-background');
  assert.deepEqual(inside.props.map(x => x.asset), ['helicopter-bench-seat', 'dutch-extraction-seated', 'anna-extraction-seated', 'extraction-pilot']);
  assert.ok(inside.props.every(prop => prop.screenSpace && prop.depth === 'cabin'));
  assert.ok(!outside.props.some(prop => prop.asset.endsWith('-seated')));
});

test('arrival and camp props appear at the documented kind of scene and disappear when their scene changes', () => {
  const beach = sceneArtPlan({theme: 'beach'}, {id: 'A01'});
  assert.ok(beach.props.some(prop => prop.asset === 'coastal-rowboat' && prop.waterline < 1));
  assert.ok(beach.props.some(prop => prop.asset === 'duffel-bag'));
  const briefing = sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 0});
  assert.ok(briefing.props.some(prop => prop.asset === 'command-chair'));
  assert.ok(!sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 1}).props.some(prop => prop.asset === 'command-chair'));
  const camp = sceneArtPlan({theme: 'camp'}, {id: 'H05'}, {stepIndex: 0});
  assert.ok(camp.props.some(prop => prop.asset === 'camp-palm-screen'));
  assert.ok(camp.props.some(prop => prop.asset === 'camp-metal-drum'));
  assert.ok(!camp.props.some(prop => prop.asset === 'camp-wood-crate'));
  const orders = sceneArtPlan({theme: 'camp'}, {id: 'H05'}, {stepIndex: 1});
  const crate = orders.props.find(prop => prop.asset === 'camp-wood-crate');
  assert.equal(crate.depth, 'detail');
  assert.equal(crate.x, 2780);
  assert.ok(crate.proximity < 200);
  assert.ok(!orders.props.some(prop => prop.asset === 'camp-palm-screen'));
  for (const id of ['coastal-rowboat', 'duffel-bag', 'command-chair', 'camp-palm-screen', 'camp-wood-crate', 'camp-metal-drum']) {
    assert.ok(!sceneArtPlan({theme: 'jungle'}, {id: 'H08'}).props.some(prop => prop.asset === id));
  }
});

test('the green blood clue and Mac’s razor are close details at their own moments', () => {
  for (const [chapterId, theme, asset, selectedStep] of [
    ['H08', 'jungle', 'green-blood-leaf', 2],
    ['H09', 'trap', 'mac-razor', 3],
  ]) {
    for (let stepIndex = 0; stepIndex < 5; stepIndex++) {
      const prop = sceneArtPlan({theme}, {id: chapterId}, {stepIndex}).props.find(item => item.asset === asset);
      assert.equal(!!prop, stepIndex === selectedStep);
      if (prop) {
        assert.equal(prop.depth, 'detail');
        assert.ok(prop.proximity <= 240, 'The clue needs an actual nearby inspection.');
      }
    }
  }
  assert.ok(!sceneArtPlan({theme: 'jungle'}, {id: 'P07'}, {stepIndex: 0}).props.some(prop => prop.asset === 'mac-razor'));
});

test('understory plants keep their supports and do not enter the coast, cabin, camp or blast', () => {
  const jungle = sceneArtPlan({theme: 'ridge'}, {id: 'H04'});
  const vines = jungle.props.filter(prop => prop.asset === 'hanging-vines');
  assert.ok(vines.length > 0);
  assert.ok(vines.every(prop => prop.y - prop.height < 0), 'Every hanging stem continues above the visible frame.');
  const ferns = jungle.props.filter(prop => prop.asset === 'fern-cluster');
  assert.ok(ferns.length > 0 && ferns.every(prop => prop.y >= 570 && prop.y < 590));
  for (const theme of ['beach', 'base', 'briefing', 'helicopter', 'camp', 'blast', 'dawn']) {
    assert.ok(!sceneArtPlan({theme}).props.some(prop => ['fern-cluster', 'hanging-vines'].includes(prop.asset)));
  }
});

test('cinematic plans replace the walking scene instead of mixing its props into the wide shot', () => {
  for (const [cinematic, background, expectedProps] of [
    ['orbital-prologue', 'orbital-earth-background', ['orbital-hunter-ship']],
    ['insertion-rappel', 'insertion-canopy-background', ['huey-bell212', 'commando-rappel']],
    ['blast-panorama', 'blast-mushroom-background', ['extraction-cockpit-overlay']],
    ['camp-office-insert', 'camp-office-background', []],
  ]) {
    const plan = sceneArtPlan({theme: 'camp'}, {id: 'H15'}, {cinematic, cinematicElapsed: 2, stepIndex: 4});
    assert.equal(plan.background, background);
    assert.deepEqual(plan.props.map(prop => prop.asset), expectedProps);
    assert.ok(plan.props.every(prop => prop.screenSpace));
  }
});

test('the net becomes occupied at capture, then torn after escape in both viewpoints', () => {
  const net = (id, stepIndex, extra = {}) => sceneArtPlan({id: 'L18', theme: 'trap'}, {id}, {stepIndex, ...extra}).props.find(prop => prop.asset.startsWith('trap-net')).asset;
  assert.equal(net('H09', 3, {stepElapsed: 7.9}), 'trap-net');
  assert.equal(net('H09', 3, {stepElapsed: 8}), 'trap-net-occupied');
  assert.equal(net('H09', 4, {stepElapsed: 0}), 'trap-net-torn');
  assert.equal(net('P06', 1), 'trap-net');
  assert.equal(net('P06', 1, {netCaptured: true}), 'trap-net-occupied');
  assert.equal(net('P06', 2, {netCaptured: false}), 'trap-net-torn');
});
