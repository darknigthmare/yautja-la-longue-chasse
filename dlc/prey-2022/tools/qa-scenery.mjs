import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { attachPreyScenery } from './attach-scenery.mjs';

const dlc = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, dlc), 'utf8');
const scenicScript = await read('runtime/src/prey-scenery.js');
const game = await read('v0.6.0/src/prey-game-v06.js');
const expected = {
  H12: 'trapper-clearing', F08: 'trapper-clearing', F09: 'trapper-clearing',
  H08: 'bear-river', F04: 'bear-river', H21: 'mud-pit', F14: 'mud-pit', F15: 'mud-pit',
};

test('both campaigns select only the eight matching chapters and read their bundled plates', async () => {
  const content = {};
  vm.runInNewContext(await read('v0.6.0/src/prey-content-v06.js'), { window: content });
  const window = { PREY_SPRITE_DATA: {} };
  const images = [];
  class TestImage {
    constructor() { this.complete = true; this.naturalWidth = 1280; this.naturalHeight = 720; images.push(this); }
  }
  for (const scene of new Set(Object.values(expected))) {
    const name = 'assets/scenery/' + scene + '.webp';
    const bytes = await readFile(new URL('runtime/' + name, dlc));
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    window.PREY_SPRITE_DATA[name] = 'data:image/webp;base64,' + bytes.subarray(0, 12).toString('base64') + scene;
  }
  vm.runInNewContext(scenicScript, { window, Image: TestImage });
  let call;
  const ctx = { canvas: { width: 1280, height: 720 }, drawImage: (...args) => { call = args; } };
  for (const chapter of [...content.PREY_CONTENT.human, ...content.PREY_CONTENT.feral]) {
    call = null;
    const name = expected[chapter.id];
    assert.equal(window.PreyScenery.draw(ctx, chapter.id, 0, 4600), Boolean(name), chapter.id);
    if (name) {
      assert.equal(call[0].src, window.PREY_SPRITE_DATA['assets/scenery/' + name + '.webp']);
      window.PreyScenery.draw(ctx, chapter.id, 9999, 4600);
      const [, x, y, w, h] = call;
      assert(x <= 0 && x + w >= 1280 && y <= 0 && y + h >= 720);
    } else assert.equal(call, null);
  }
  assert.equal(images.length, 3);
  images.forEach(image => { image.naturalWidth = 0; });
  assert.equal(window.PreyScenery.draw(ctx, 'H08', 20, 4600), false);
});

test('the patched engine keeps lanes, props and zone markers when a plate draws, and fails on source drift', () => {
  const transformed = attachPreyScenery(game);
  new vm.Script(transformed);
  const draw = transformed.slice(transformed.indexOf('function drawBackground()'), transformed.indexOf('function drawSceneProps('));
  function render(available) {
    const calls = [];
    const ctx = new Proxy({}, {
      get: (_, key) => key === 'createLinearGradient' ? () => ({ addColorStop() {} }) :
        (...args) => calls.push([key, ...args]),
    });
    vm.runInNewContext(draw + '\ndrawBackground();', {
      ctx, chapter: { id: 'H21', location: 'Marécage — piège final' }, state: { camera: 0, worldW: 4600 },
      window: { PreyScenery: { draw: () => available } }, LANES: [520,585,650],
      drawTrapperCamp: () => calls.push(['camp']), drawSceneProps: () => calls.push(['props']),
      drawZoneSeparators: () => calls.push(['zones']),
    });
    return calls;
  }
  for (const available of [false, true]) {
    const calls = render(available);
    assert.equal(calls.some(c => c[0] === 'fillRect' && c[2] === 455), !available);
    assert.equal(calls.some(c => c[0] === 'camp'), !available);
    for (const y of [560, 625, 690]) assert(calls.some(c => c[0] === 'lineTo' && c[1] === 1280 && c[2] === y));
    assert.deepEqual(calls.slice(-2), [['props'], ['zones']]);
  }
  assert.throws(() => attachPreyScenery(transformed), /anchor/);
});
