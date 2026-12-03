import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { collectBiomaskEditionImageFilesV216, BIOMASK_EDITION_REGISTRIES_V216 } from '../scripts/materialize-biomask-edition-inputs-20261203.mjs';

test('all current editions and archive views select their exact historical files without whole directories', async () => {
  const registries = await Promise.all(BIOMASK_EDITION_REGISTRIES_V216.map(async file => JSON.parse(await readFile(file, 'utf8'))));
  const files = collectBiomaskEditionImageFilesV216(...registries);
  assert.equal(files.length, 1393);
  assert.equal(files.filter(file => !file.startsWith('public/game/customisation/')).length, 345);
  assert.ok(files.includes('public/game/biomasks-lots40-20261113/originals/neca-lasershot-ultimate-2019.png'));
  assert.ok(files.includes('public/game/biomasks-dual-20261113/originals/concept-v133-glypic.webp'));
  assert.ok(files.includes('public/game/customisation/biomasks/phg/apercu-2019/portrait-04.jpg'));
  assert.equal(new Set(files).size, files.length);
  assert.ok(files.every(file => /\.(?:png|webp|jpg)$/.test(file)));
});

test('external URLs, sparse patterns, traversal and missing views cannot enlarge the input selection', () => {
  const file = '/game/customisation/biomasks/example/rig.png';
  const base = [{ views: [{ file }], rig: file }], archive = [{ editions: [{ file }] }];
  assert.deepEqual(collectBiomaskEditionImageFilesV216(base, base, archive), ['public' + file]);
  for (const unsafe of ['https://example.test/mask.png', '/game/customisation/biomasks/../mask.png',
    '/game/customisation/biomasks/*/rig.png', '/game/customisation/biomasks/rig.png?alternate=true',
    '/game/customisation/biomasks//rig.png', '/game/private/mask.png', '/game/customisation/biomasks/rig.exe']) {
    assert.throws(() => collectBiomaskEditionImageFilesV216([{ views: [{ file: unsafe }] }], base, archive), { name: 'AssertionError' }, 'Reject unsafe view: ' + unsafe);
  }
  assert.throws(() => collectBiomaskEditionImageFilesV216([{ views: [] }], base, archive));
  assert.throws(() => collectBiomaskEditionImageFilesV216(base, base, [{ editions: [] }]));
});
