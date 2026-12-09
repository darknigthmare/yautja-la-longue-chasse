import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { Script, runInNewContext } from 'node:vm';
import { AVP_RECOVERED_VISUALS, adaptAvpFilmVisuals } from '../scripts/lib/avp-film-visuals-20261204.mjs';

const root = new URL('../dlc/avp-2004-predator/v0.5.0/', import.meta.url);

test('AVP codex shows the complete delivered visual set with original files and provisional-art disclosure', async () => {
  const source = await readFile(new URL('src/game.js', root), 'utf8');
  const adapted = adaptAvpFilmVisuals(source);
  new Script(adapted);
  const original = source.split('\n').find(line => line.startsWith('function buildCodex(){'));
  const codex = adaptAvpFilmVisuals(original);
  let html = '';
  const context = {
    LOADOUTS: {}, CODEX: [], QA: true, CAMPAIGN: { chapters: [] }, state: { unlockedChapter: 0 },
    feats: () => [], ui: { codexGrid: {
      set innerHTML(value) { html = value; },
      insertAdjacentHTML(where, value) { assert.equal(where, 'beforeend'); html += value; },
    } },
  };
  runInNewContext(codex + ';buildCodex()', context);
  assert.equal(AVP_RECOVERED_VISUALS.length, 68);
  assert.equal(new Set(AVP_RECOVERED_VISUALS.map(item => item.path)).size, 68);
  assert.equal((html.match(/<figure /g) || []).length, 68);
  assert.match(html, /Dessins provisoires, sans validation de fidélité au film/);
  for (const asset of AVP_RECOVERED_VISUALS) {
    const bytes = await readFile(new URL(asset.path, root));
    assert.match(bytes.toString(), /<svg/);
    assert.ok(html.includes('src="' + asset.path + '"'));
  }
  // Rendering, game state, progression and equipment selection are not silently replaced by cards.
  for (const fn of ['drawPredator', 'drawEnemy', 'drawAlly', 'drawBackground', 'attack', 'save']) {
    const originalLine = source.split('\n').find(line => line.startsWith('function ' + fn + '('));
    if (originalLine) assert.ok(adapted.includes(originalLine));
  }
});

test('AVP adapter refuses a changed insertion point or a second application and ignores unrelated source', () => {
  assert.equal(adaptAvpFilmVisuals('window.test = true;'), 'window.test = true;');
  assert.throws(() => adaptAvpFilmVisuals('function buildCodex(){ }'), /insertion point changed/);
  const once = adaptAvpFilmVisuals("function buildCodex(){ui.codexGrid.innerHTML=cards.join('')}");
  assert.throws(() => adaptAvpFilmVisuals(once), /already applied/);
});
