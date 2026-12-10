import test from 'node:test';
import assert from 'node:assert/strict';
import socket from '../app/game/data/biomaskSocket.json' with { type: 'json' };
import { build } from 'esbuild';

const bundled = await build({
  stdin: {
    contents: "export { MASK_OPTIONS } from './app/game/hunterLookOptions.ts'; export { EQUIPPABLE_BIOMASK_EDITIONS } from './app/game/biomaskEditions.ts'; export { hunterBodyPartPath, hunterMaskRigPlacement } from './app/game/hunterVisuals.ts';",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
});
const { MASK_OPTIONS, EQUIPPABLE_BIOMASK_EDITIONS, hunterBodyPartPath, hunterMaskRigPlacement } =
  await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

test('every wearable and its laser housing use the measured eye socket of both head families', () => {
  const [cx, cy] = socket.reference.classic;
  for (const { id } of MASK_OPTIONS.filter(item => item.id)) {
    const base = hunterMaskRigPlacement(id, 'classic', 'reference');
    assert.ok(socket.emitters[id], id);
    for (const [style, sockets] of [['reference', socket.reference], ['legacy-clan', socket.clan]]) {
      for (const [morph, [x, y, scaleX, scaleY = scaleX]] of Object.entries(sockets)) {
        const draw = hunterMaskRigPlacement(id, morph, style);
        assert.ok(Math.abs(draw.x - (x + (base.x - cx) * scaleX)) < 1e-8, id);
        assert.ok(Math.abs(draw.y - (y + (base.y - cy) * scaleY)) < 1e-8, id);
        assert.ok(Math.abs(draw.width / base.width - scaleX) < 1e-8, id);
        assert.ok(Math.abs(draw.height / base.height - scaleY) < 1e-8, id);
      }
    }
  }
});

test('full shells fold the mandibles and open visors keep the uncovered head', () => {
  for (const edition of EQUIPPABLE_BIOMASK_EDITIONS) {
    for (const style of ['reference','legacy-clan']) {
      const bare = hunterBodyPartPath('feral','head',style);
      const worn = hunterBodyPartPath('feral','head',style,edition.key);
      assert.equal(worn === bare, Boolean(edition.openMandibles), edition.key);
    }
  }
  assert.equal(hunterBodyPartPath('classic','head','reference','feral'), hunterBodyPartPath('classic','head'));
});

test('both wearable editions preserve byte-identical silhouettes and registered fingerprints', async () => {
  const { default: sharp } = await import('sharp');
  const { createHash } = await import('node:crypto');
  const { readFile } = await import('node:fs/promises');
  const records = JSON.parse(await readFile('production/biomasks-editions/calques-portes.json', 'utf8'));
  const editions = new Map(EQUIPPABLE_BIOMASK_EDITIONS.map(item => [item.key, item]));
  for (const record of records) {
    const game = editions.get('mask-edition-' + record.id + '-jeu');
    const old = editions.get('mask-edition-' + record.id + '-oldschool');
    assert.ok(game && old, record.id);
    assert.deepEqual(game.placement, old.placement, record.id);
    assert.deepEqual(record.placement, game.placement, record.id);
    const [gamePng, oldPng] = await Promise.all([readFile('public' + game.rig), readFile('public' + old.rig)]);
    const [a, b] = await Promise.all([gamePng, oldPng].map(png => sharp(png).extractChannel('alpha').raw().toBuffer({resolveWithObject: true})));
    assert.deepEqual([a.info.width,a.info.height], record.dimensions, record.id);
    assert.equal(a.info.width, b.info.width, record.id);
    assert.equal(a.info.height, b.info.height, record.id);
    assert.ok(a.data.equals(b.data), record.id);
    const digest = createHash('sha1').update('blob ' + gamePng.length + '\0').update(gamePng).digest('hex');
    assert.equal(digest,record.sha,record.id);
  }
});

test('restored comic helmets keep their painted metal instead of a bright chroma matte', async () => {
  const { default: sharp } = await import('sharp');
  for (const name of ['smiley','splitter','springheeled-jack','three-mandibled','top-knot','two-stripes','shorty','predator-x']) {
    const filename = 'public/game/customisation/biomasks/comics/' + name + '/jeu/rig.png';
    const pixels = await sharp(filename).ensureAlpha().raw().toBuffer();
    let material = 0, matte = 0;
    for (let i=0; i<pixels.length; i+=4) {
      if (pixels[i+3] < 128) continue;
      material++;
      if (pixels[i+1] > 160 && pixels[i+1] > pixels[i]+72 && pixels[i+1] > pixels[i+2]+35) matte++;
    }
    assert.ok(material > 100 && matte/material < 0.02, name);
  }
});

test('historical A/B releases retain their own provenance and identical worn alphas', async () => {
  const { default: sharp } = await import('sharp');
  const { readFile } = await import('node:fs/promises');
  const { createHash } = await import('node:crypto');
  const report = JSON.parse(await readFile('production/biomasks-editions/calques-archives.json','utf8'));
  const editions = new Map(EQUIPPABLE_BIOMASK_EDITIONS.map(item => [item.key,item]));
  for (const row of report) {
    const variants = row.editions ?? ['archive-a', 'archive-b'];
    const masks = variants.map(variant => editions.get('mask-edition-' + row.id + '-' + variant));
    const pixels = [];
    for (const [index, mask] of masks.entries()) {
      assert.ok(mask.source && mask.views.length, row.id);
      assert.deepEqual(mask.placement,row.placement,row.id);
      const png = await readFile('public'+mask.rig);
      const expected = index===0 ? row.a : row.b;
      assert.equal(createHash('sha1').update('blob '+png.length+'\0').update(png).digest('hex'),expected,row.id);
      pixels.push(await sharp(png).extractChannel('alpha').raw().toBuffer());
    }
    assert.ok(pixels[0].equals(pixels[1]),row.id);
  }
});


test('every archive record resolves to a wearable model or to its documented edition', async () => {
  const { readFile } = await import('node:fs/promises');
  const load = async path => JSON.parse(await readFile(path, 'utf8'));
  const archive = await load('public/game/customisation/biomasks/archives.json');
  const coverage = await load('production/biomasks-editions/archives-115.json');
  assert.equal(coverage.length, archive.length);
  assert.deepEqual(new Set(archive.map(row => row.id)), new Set(coverage.map(row => row.archiveId)));
  const optionIds = new Set(MASK_OPTIONS.map(option => option.id));
  const modelIds = new Set([...optionIds, ...EQUIPPABLE_BIOMASK_EDITIONS.map(item => item.id)]);
  for (const row of coverage) {
    assert.ok(row.modelIds.length && row.modelIds.every(id => modelIds.has(id)), row.archiveId);
    for (const key of row.editionKeys ?? []) assert.ok(optionIds.has(key), key);
  }
});

test('the six PHG scar finishes keep one shell and twelve distinct paintings', async () => {
  const { default: sharp } = await import('sharp');
  const { createHash } = await import('node:crypto');
  const finishes = EQUIPPABLE_BIOMASK_EDITIONS.filter(item => item.id === 'archive-phg-mask-scars-2021');
  assert.equal(finishes.length, 12);
  const alpha = new Set();
  const color = new Set();
  const digest = buffer => createHash('sha256').update(buffer).digest('hex');
  for (const finish of finishes) {
    assert.deepEqual(finish.placement, finishes[0].placement);
    const image = sharp('public' + finish.rig);
    alpha.add(digest(await image.clone().extractChannel('alpha').raw().toBuffer()));
    color.add(digest(await image.clone().removeAlpha().raw().toBuffer()));
  }
  assert.equal(alpha.size, 1);
  assert.equal(color.size, finishes.length);
});
