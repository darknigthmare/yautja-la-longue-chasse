import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { chromium } from 'playwright-core';

const dlc = new URL('../public/dlc/serment-des-trois-cendres/', import.meta.url);
const window = {};
const globals = { window, URL, document: { baseURI: dlc.href }, Image: class {} };
for (const name of ['terrain', 'field-art', 'contracts', 'sidequests']) {
  const filename = name + '.js';
  runInNewContext(readFileSync(new URL(filename, dlc), 'utf8'), globals, { filename });
}
const { HuntContracts: contracts, CinderContracts, HuntTerrain, CinderFieldArt } = window;

test('neuf contrats, deux jugements par maison et vingt-sept terrains praticables', () => {
  assert.deepEqual(Array.from(contracts, q => q.id), Array.from({ length: 9 }, (_, i) => 'C0' + (i + 1)));
  let objectives = 0;
  for (const [i, q] of contracts.entries()) {
    assert.equal(q.world, Math.floor(i / 3));
    assert.equal(q.unlock, i);
    assert.equal(q.stages.length, 3);
    assert.equal(q.endings.length, 2);
    assert.notEqual(q.endings[0].mark, q.endings[1].mark);
    assert.ok(q.voice.open && q.voice.replies.length === 2 && q.voice.replies.every(Boolean));
    for (const [leg, sector] of q.stages.entries()) {
      const map = CinderContracts.makeMap(q, leg);
      const reach = HuntTerrain.field(map, map.start.x, map.start.y);
      for (const point of [map.exit, map.center, ...map.nodes, ...map.enemies]) {
        assert.ok(reach[Math.floor(point.x) + map.w * Math.floor(point.y)] >= 0, q.id + ' / ' + sector.area);
      }
      objectives += map.nodes.length;
    }
  }
  assert.equal(objectives, 70);
});

test('chaque portrait et chaque objet utilisé par un rite est un WebP complet dans le paquet', () => {
  const assets = new Set();
  for (const q of contracts) {
    assets.add('art/clans/' + q.id.toLowerCase() + '.webp');
    for (const [leg] of q.stages.entries()) {
      const id = CinderFieldArt.contract(q.id, leg);
      assert.ok(CinderFieldArt.ids.includes(id), q.id + ' / ' + leg);
      assets.add('art/field/' + id + '.webp');
    }
  }
  for (const name of assets) {
    const bytes = readFileSync(new URL(name, dlc));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, name);
  }
});

const executablePath = process.env.CHROMIUM_EXECUTABLE;
test('une ancienne chronique terminée accepte les contrats, les reprend et conserve son jugement au rejeu', {
  skip: executablePath ? false : 'Renseigner CHROMIUM_EXECUTABLE pour activer le scénario navigateur.',
  timeout: 60_000
}, async t => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const openDialog = () => page.locator('dialog[open]').last();
  const click = label => openDialog().getByRole('button', { name: label, exact: true }).click();
  const key = 'yautja.trois-cendres.v1.test-contrats';
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  async function board() {
    await click('Reprendre la chronique');
    await click('Journal de l’expédition');
    await click('Contrats des clans');
  }

  await page.goto(new URL('index.html?chronique=test-contrats', dlc).href);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({
    v: 1, q: 8, s: 4, phase: 'ending', ending: 'mercy', elapsed: 4800,
    rewards: ['Anneau des trois cendres', 'Déposition de Keshra']
  })), key);
  await page.reload();
  await board();
  assert.equal(await openDialog().locator('.cc-list button:enabled').count(), 9);
  await click('La lame de rebut · Forge');
  await click('Accepter le contrat');
  await click('Entrer sur le terrain');
  await click('Suspendre le contrat');
  assert.ok((await read()).contracts.records.C07.run);
  await page.reload();
  await board();
  await click('La lame de rebut · en cours');
  await click('Reprendre le contrat');
  await click('Entrer sur le terrain');
  assert.equal(await openDialog().locator('.cc-frame canvas').count(), 1);
  await click('Suspendre le contrat');
  await click('Retour à la chronique');

  // Start at the genuine persisted checkpoint immediately preceding the judgment.
  await page.reload();
  await page.evaluate(k => {
    const save = JSON.parse(localStorage.getItem(k));
    save.contracts.records.C07 = { fieldSeconds: 152, run: { leg: 3 } };
    localStorage.setItem(k, JSON.stringify(save));
  }, key);
  await page.reload();
  await board();
  await click('La lame de rebut · en cours');
  await click('Reprendre le contrat');
  await click('Tailler un poinçon de contrôle');
  await click('Rejouer en reconstitution');
  await click('Entrer sur le terrain');
  await click('Quitter la reconstitution');
  await click('Retour à la chronique');
  await page.reload();
  const saved = await read();
  assert.deepEqual(saved.contracts.records.C07, { ending: 1, fieldSeconds: 152 });
  assert.equal(saved.phase, 'ending');
  assert.equal(saved.ending, 'mercy');
  assert.deepEqual(saved.rewards, ['Anneau des trois cendres', 'Déposition de Keshra']);
  assert.deepEqual(errors, []);
});
