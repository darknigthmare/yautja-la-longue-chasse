import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { attachPreyScenery } from './attach-scenery.mjs';

const dlc = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, dlc), 'utf8');
const scenicScript = await read('runtime/src/prey-scenery.js');
const game = await read('v0.6.0/src/prey-game-v06.js');
const chaptersByLocation = {
  'great-plains': 'H01 H17 F01 F11',
  'dry-prairie': 'F02 F03',
  'bison-trail': 'F07',
  'forest-day': 'H02 H06 H10 H13 H18 F05',
  'cougar-lookout-day': 'H03',
  'cougar-lookout-night': 'H04',
  'forest-night': 'H20 F12 F13',
  'red-woods': 'H09 F06',
  'comanche-village': 'H05 H22',
  'day-bog': 'H07',
  'bear-river': 'H08 F04',
  'trapper-camp': 'H11 H14',
  'trapper-camp-ruined': 'H15 H16 H19 F10',
  'trapper-clearing': 'H12 F08 F09',
  'mud-pit': 'H21 F14 F15',
};
const expected = new Map(Object.entries(chaptersByLocation).flatMap(
  ([scene, chapters]) => chapters.split(' ').map(id => [id, scene])
));
test('all 37 chapters select the matching bundled location, including daylight and moonlight', async () => {
  const content = {};
  vm.runInNewContext(await read('v0.6.0/src/prey-content-v06.js'), { window: content });
  const window = { PREY_SPRITE_DATA: {} };
  const images = [];
  class TestImage {
    constructor() { this.complete = true; this.naturalWidth = 1280; this.naturalHeight = 720; images.push(this); }
  }
  for (const scene of Object.keys(chaptersByLocation)) {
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
    const name = expected.get(chapter.id);
    assert.ok(name, chapter.id);
    assert.equal(window.PreyScenery.draw(ctx, chapter.id, 0, 4600), true, chapter.id);
    assert.equal(call[0].src, window.PREY_SPRITE_DATA['assets/scenery/' + name + '.webp']);
    window.PreyScenery.draw(ctx, chapter.id, 9999, 4600);
    const [, x, y, w, h] = call;
    assert(x <= 0 && x + w >= 1280 && y <= 0 && y + h >= 720);
  }
  assert.equal(expected.size, 37);
  assert.equal(images.length, Object.keys(chaptersByLocation).length);
  assert.equal(window.PreyScenery.draw(ctx, undefined, 0, 4600), false);
  images.forEach(image => { image.naturalWidth = 0; });
  assert.equal(window.PreyScenery.draw(ctx, 'H08', 20, 4600), false);
});

test('the patched engine keeps lanes, props and zone markers when a plate draws, and fails on source drift', () => {
  const transformed = attachPreyScenery(game);
  new vm.Script(transformed);
  const draw = transformed.slice(transformed.indexOf('function drawBackground()'), transformed.indexOf('function drawSceneProps('));
  function render(available, location) {
    const calls = [];
    const ctx = new Proxy({}, {
      get: (_, key) => key === 'createLinearGradient' ? () => ({ addColorStop() {} }) :
        (...args) => calls.push([key, ...args]),
    });
    vm.runInNewContext(draw + '\ndrawBackground();', {
      ctx, chapter: { id: 'H21', location }, state: { camera: 0, worldW: 4600 },
      window: { PreyScenery: { draw: () => available } }, LANES: [520,585,650],
      drawTrapperCamp: () => calls.push(['camp']), drawVillage: () => calls.push(['village']), drawSceneProps: () => calls.push(['props']),
      drawZoneSeparators: () => calls.push(['zones']),
    });
    return calls;
  }
  for (const available of [false, true]) {
    const calls = render(available, 'Marécage — piège final');
    assert.equal(calls.some(c => c[0] === 'ellipse'), !available);
    const village = render(available, 'Village comanche');
    assert.equal(village.some(c => c[0] === 'village'), !available);
    assert.equal(calls.some(c => c[0] === 'fillRect' && c[2] === 455), !available);
    assert.equal(calls.some(c => c[0] === 'camp'), !available);
    for (const y of [560, 625, 690]) assert(calls.some(c => c[0] === 'lineTo' && c[1] === 1280 && c[2] === y));
    assert.deepEqual(calls.slice(-2), [['props'], ['zones']]);
  }
  assert.throws(() => attachPreyScenery(transformed), /anchor/);
});
