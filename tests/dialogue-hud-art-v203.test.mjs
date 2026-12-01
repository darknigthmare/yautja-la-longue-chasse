import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';

const citizens = ['dock-officer', 'market-artisan', 'forge-artisan', 'undercity-witness',
  'trophy-herald', 'terrace-instructor', 'clan-healer', 'enforcer-captain',
  'memory-keeper', 'arena-steward', 'rite-keeper', 'hunt-king'];
const crew = ['ash-scar', 'star-watch', 'iron-claw', 'cold-trace', 'black-suture', 'threshold-guard'];
const portraits = [...citizens, ...crew.map(id => 'crew-' + id)].sort();
const root = new URL('../', import.meta.url);
const encoded = path => readFile(new URL(path, root));

test('each dialogue ID has its own 384 × 464 portrait and pixel-identical source', async () => {
  const directory = 'public/game/portraits/v200/';
  assert.deepEqual((await readdir(new URL(directory, root))).sort(), portraits.map(id => id + '.webp'));
  const hashes = new Set();
  for (const id of portraits) {
    const source = sharp(await encoded('art-source/v200/portraits/' + id + '.png'));
    const sprite = sharp(await encoded(directory + id + '.webp'));
    const { data, info } = await sprite.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [384, 464], id);
    assert.deepEqual(data, await source.ensureAlpha().raw().toBuffer(), id);
    hashes.add(createHash('sha256').update(data).digest('hex'));
  }
  assert.equal(hashes.size, portraits.length);
});

test('the diegetic HUD exports its frame, wheel, drawer and fifteen transparent glyphs', async () => {
  const actions = ['parler', 'examiner', 'echanger', 'offrir', 'menacer', 'saluer', 'suivre', 'partir'];
  const objectives = ['traquer', 'scanner', 'eliminer', 'recuperer', 'extraire', 'duel', 'rite'];
  const ui = 'public/game/interface/v200/';
  const images = [
    [ui + 'frame.webp', 512, 256], [ui + 'wheel.webp', 768, 768], [ui + 'drawer.webp', 480, 1080],
    ...actions.map(id => [ui + 'actions/' + id + '.webp', 128, 128]),
    ...objectives.map(id => ['public/game/hud/v202/objective-' + id + '.webp', 128, 128]),
  ];
  for (const [path, width, height] of images) {
    const image = sharp(await encoded(path));
    const metadata = await image.metadata();
    assert.deepEqual([metadata.format, metadata.width, metadata.height, metadata.hasAlpha], ['webp', width, height, true], path);
    const { min, max } = (await image.stats()).channels[3];
    assert.deepEqual([min, max], [0, 255], path);
    if (path === ui + 'frame.webp' || path === ui + 'wheel.webp') {
      const center = await image.extract({ left: width / 2, top: height / 2, width: 1, height: 1 }).raw().toBuffer();
      assert.equal(center[3], 0, path);
    }
  }
});
