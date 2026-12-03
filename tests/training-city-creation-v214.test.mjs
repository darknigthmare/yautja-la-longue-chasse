import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import test from 'node:test';
import {build} from 'esbuild';

const bundle = await build({
  stdin: {contents: `
    export * from './app/game/systems/campaignSlots';
    export {sealHeritageTestamentV152} from './app/game/systems/heritageV152';
    export * from './app/game/trainingArchetypesV214';
    export {defaultSave, SAVE_STORAGE_KEY} from './app/game/save';
  `, resolveDir: process.cwd()},
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {
  locks: {async request(name, _options, callback) {return callback({name});}},
}});
function storage(initial = []) {
  const values = new Map(initial);
  return {values, getItem(key) {return values.get(key) ?? null;},
    setItem(key, value) {values.set(key, value);}, removeItem(key) {values.delete(key);}};
}
function assertBody(save, expected) {
  assert.equal(save.appearance.bodyMorphId, expected.bodyMorphId);
  assert.equal(save.appearance.bodyBuildIdV180, expected.buildId);
  assert.equal(api.trainingArchetypeV214(save.appearance).key, expected.key);
}
test('les dix-sept silhouettes survivent à la création et au rechargement du point de départ', async () => {
  assert.equal(api.TRAINING_ARCHETYPES_V214.length, 17);
  for (const entry of api.TRAINING_ARCHETYPES_V214) {
    const context = storage();
    const result = await api.createCampaignSlot(1, entry.label, context, null, {trainingBody: entry.key});
    assert.equal(result.ok, true, result.message);
    const savedSlot = JSON.parse(context.getItem(api.campaignSlotStorageKey(1)));
    assertBody(savedSlot.checkpoints[0].archive.campaign, entry);
    const slot = api.loadCampaignSlots(context).slots[0];
    const reloaded = await api.activateCampaignCheckpoint(1, result.checkpoint.id, {expectedRevision: slot.revision}, context);
    assert.equal(reloaded.ok, true, reloaded.message);
    assertBody(reloaded.save, entry);
    assertBody(JSON.parse(context.getItem(api.SAVE_STORAGE_KEY)), entry);
  }
});
test('le choix invalide ne crée pas de campagne et le parcours historique garde son apparence', async () => {
  const context = storage();
  const refused = await api.createCampaignSlot(1, 'Erreur', context, null, {trainingBody: 'jeune-colosse'});
  assert.equal(refused.ok, false);
  assert.equal(context.getItem(api.SAVE_STORAGE_KEY), null);
  const created = await api.createCampaignSlot(1, 'Ordinaire', context);
  assert.equal(created.ok, true, created.message);
  const ordinary = JSON.parse(context.getItem(api.campaignSlotStorageKey(1))).checkpoints[0].archive.campaign;
  assert.deepEqual(ordinary.appearance, api.defaultSave(ordinary.createdAt).appearance);
});
test('un remplacement et une reprise après archive endommagée gardent le nouveau choix', async () => {
  const entry = api.TRAINING_ARCHETYPES_V214.find(entry => entry.key === 'super-colossal');
  assert.ok(entry);
  const context = storage();
  const initial = await api.createCampaignSlot(1, 'Première', context);
  assert.equal(initial.ok, true, initial.message);
  const slot = api.loadCampaignSlots(context).slots[0];
  const replaced = await api.replaceCampaignSlot(1, 'Suite', {
    expectedRevision: slot.revision, expectedOwnerCreatedAt: slot.ownerCreatedAt, trainingBody: entry.key,
  }, context);
  assert.equal(replaced.ok, true, replaced.message);
  assertBody(replaced.save, entry);
  const damaged = storage([[api.SAVE_STORAGE_KEY, '{illisible'], [api.SAVE_STORAGE_KEY + '.backup', '{secours illisible']]);
  const recovered = await api.recoverAsNewCampaignSlot(1, 'Reprise', damaged, null, {trainingBody: entry.key});
  assert.equal(recovered.ok, true, recovered.message);
  assertBody(recovered.save, entry);
});
test('la silhouette du descendant accompagne le legs et le mode Hardcore tout en conservant l’ancêtre', async () => {
  const ancestor = api.defaultSave('2026-11-19T09:00:00.000Z');
  ancestor.profile = {...ancestor.profile, hunterName: 'Ancêtre', honor: 1900, rankId: 'elder'};
  ancestor.appearance = {...ancestor.appearance, biomaskId: 'wolf'};
  const testament = api.sealHeritageTestamentV152(ancestor, {trigger:'elder-retirement', weaponId:'combistick'}, '2026-11-19T10:00:00.000Z');
  assert.equal(testament.ok, true, testament.reason);
  ancestor.heritageV152 = testament.state;
  const context = storage([[api.SAVE_STORAGE_KEY, JSON.stringify(ancestor)]]);
  const migrated = await api.migrateLegacyCampaignSlot(context);
  assert.equal(migrated.ok, true, migrated.message);
  const entry = api.TRAINING_ARCHETYPES_V214.find(entry => entry.key === 'huntress-lean');
  const created = await api.createHeirCampaignSlot(2,'Descendante',migrated.slotId,context,null,{trainingBody:entry.key,hardcore:true});
  assert.equal(created.ok, true, created.message);
  const heir = JSON.parse(context.getItem(api.campaignSlotStorageKey(2))).checkpoints[0].archive.campaign;
  assertBody(heir, entry);
  assert.equal(heir.heritageV152.inheritance.testament.id, testament.state.testament.id);
  assert.ok(heir.hardcoreV155);
  const source = JSON.parse(context.getItem(api.SAVE_STORAGE_KEY));
  assert.deepEqual(source.appearance, ancestor.appearance);
  assert.deepEqual(source.heritageV152, ancestor.heritageV152);
});
function pixelsFromCityPng(bytes) {
  assert.deepEqual([...bytes.subarray(0, 8)], [137,80,78,71,13,10,26,10]);
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  assert.equal(width, 232 * 5);
  assert.equal(height, 236 * 8);
  assert.equal(bytes[24], 8);
  assert.equal(bytes[25], 6);
  const chunks = [];
  for (let at = 8; at < bytes.length;) {
    const size = bytes.readUInt32BE(at);
    if (bytes.toString('ascii', at+4, at+8) === 'IDAT') chunks.push(bytes.subarray(at+8, at+8+size));
    at += size + 12;
  }
  const scanlines = inflateSync(Buffer.concat(chunks));
  const pixels = Buffer.alloc(width * height * 4), pitch = width * 4;
  for (let y=0; y<height; y++) {
    assert.equal(scanlines[y * (pitch+1)], 1, 'le générateur utilise le filtre Sub');
    const row = y * pitch;
    for (let x=0; x<pitch; x++) pixels[row+x] = scanlines[y*(pitch+1)+1+x] + (x<4?0:pixels[row+x-4]);
  }
  return pixels;
}
test('les 640 poses des seize adaptations ont des pixels propres, un canal alpha et des bords libres', async () => {
  const digests = new Set(), w=232, h=236, pitch=w*5*4;
  for (const {key} of api.TRAINING_ARCHETYPES_V214) {
    if (key === 'classic-balanced') continue;
    const png = await readFile('public/game/training/v214/' + key + '/city.png');
    const pixels = pixelsFromCityPng(png);
    for(let row=0; row<8; row++) for(let col=0; col<5; col++) {
      const digest = createHash('sha256');
      let occupied = 0;
      for(let y=0; y<h; y++) {
        const left = (row*h+y)*pitch+col*w*4, part=pixels.subarray(left,left+w*4);
        digest.update(part);
        for(let x=0; x<w; x++) if(part[x*4+3]) {
          assert.ok(x>0&&x<w-1&&y>0&&y<h-1, key+' '+row+','+col);
          occupied++;
        }
      }
      assert.ok(occupied>1500);
      digests.add(digest.digest('hex'));
    }
  }
  assert.equal(digests.size, 640);
});
test('le rendu réel suit le cap et la distance du marcheur pour les 17 silhouettes', () => {
  const scene = homeworldSceneSsrV78();
  for(const {key} of api.TRAINING_ARCHETYPES_V214) for(const direction of ['n','ne','e','se','s','sw','w','nw']) {
    for(let col=0; col<5; col++) {
      const html = scene.render('app/game/HomeworldYouthMotionV74.tsx', {
        trainingKey:key, seconds:0, moving:col>0, lastDirection:direction, distanceWorld: Math.max(0,col-1)*21, height:82,
      });
      assert.ok(html.includes('data-native-direction="'+direction+'"'));
      assert.ok(html.includes('data-native-frame="'+Math.max(0,col-1)+'"'));
      assert.ok(html.includes('data-native-pose="'+(col?'walk-'+(col-1):'idle')+'"'));
      assert.ok(html.includes(key==='classic-balanced'?'/game/homeworld/v74/youth/':'/game/training/v214/'+key+'/city.png'));
    }
  }
});
test('les deux cartes affichent le portrait sélectionné aux coordonnées du joueur', () => {
  const scene = homeworldSceneSsrV78();
  const {createNurseryCampaign} = scene.load('app/game/systems/nurseryCampaign.ts');
  const save = api.defaultSave('2026-12-02T10:00:00.000Z');
  const mapProps = {actor:{x:2800,y:1620}, levelId:'0', open:true, onOpenChange(){}};
  const loop = {version:1, phase:'circuit', reports:[], passage:{
    route:'high', position:1, gateOpen:false, sample:false, still:0, observation:'none',
  }};
  for (const entry of api.TRAINING_ARCHETYPES_V214) {
    save.prologue = createNurseryCampaign(true);
    save.appearance = {...save.appearance,bodyMorphId:entry.bodyMorphId,bodyBuildIdV180:entry.buildId};
    const map = scene.render('app/game/HomeworldWorldMapV77.tsx', {...mapProps,save});
    assert.ok(map.includes('data-map-training-portrait="'+entry.key+'"'));
    assert.ok(map.includes('/'+entry.key+'/portrait-right.png'));
    assert.ok(map.includes('Ta position réelle'));
    const regional = scene.render('app/game/HomeworldRegionalLoopM014.tsx', {
      loop, trainingKey:entry.key, suspended:false, notice:'', onCommand(){}, onCity(){}, onSettings(){},
    });
    assert.ok(regional.includes('data-regional-training-marker="'+entry.key+'"'));
    assert.ok(regional.includes('/'+entry.key+'/portrait-right.png'));
  }
  delete save.prologue;
  const legacy = scene.render('app/game/HomeworldWorldMapV77.tsx', {...mapProps,save});
  assert.ok(!legacy.includes('data-map-training-portrait'));
  assert.ok(legacy.includes('Ta position réelle'));
});
