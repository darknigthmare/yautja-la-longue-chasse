import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const manifest = read('app/game/data/archiveRecoveredSprites20261204.json');
const custom = read('production/archive-recovery-20261204/customisation-lot07.json');
const previousCustom = read('production/archive-recovery-20261204/customisation-lot05.json');
const homeworld = read('production/archive-recovery-20261204/homeworld-batch50.json');
const trophySources = read('app/game/data/archiveRecoveredTrophySources20261204.json');
const trophyReceipt = read('production/archive-recovery-20261204/trophy-gallery.json');
const pitReferences = read('app/game/data/archiveRecoveredPitReferences20261204.json');
const qa = homeworldSceneSsrV78();
const library = qa.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = qa.load('app/game/systems/recentSpriteCodexV85.ts');

test('only current selected sources enter the connected library; archive revisions stay excluded', () => {
  assert.equal(manifest.assets.length, 238);
  assert.equal(custom.importedPngFiles, 88);
  assert.equal(homeworld.importedPngFiles, 150);
  assert.equal(custom.excluded.length, 26);
  assert.equal(new Set(manifest.assets.map(asset => asset.id)).size, 238);
  assert.equal(new Set(manifest.assets.map(asset => asset.sha256)).size, 238);
  const selectedIds = new Set(custom.selected.map(item => item.source.id));
  for (const excluded of custom.excluded) {
    assert(!selectedIds.has(excluded.id));
    assert(!manifest.assets.some(asset => asset.sourcePath === excluded.file));
  }
  for (const excluded of homeworld.excluded) {
    assert(!manifest.assets.some(asset => asset.sourcePath === excluded.file));
  }
  for (const asset of manifest.assets) {
    assert(asset.preferredVersion);
    assert.equal(library.recentSpriteByIdV85(asset.id)?.sha256, asset.sha256);
    assert(library.RECENT_SPRITE_PREFERRED_V85.some(item => item.id === asset.id));
    assert(library.RECENT_SPRITE_LIBRARY_V85.packs.some(pack => pack.id === asset.packId));
  }
});

test('served PNGs preserve selected archive byte hashes, dimensions and alpha-capable format', () => {
  const receipts = new Map([...custom.selected, ...homeworld.selected].map(item => [item.installed.src, item.installed]));
  for (const asset of manifest.assets) {
    assert(asset.src.startsWith('/game/imports/archive-recovery-20261204/'));
    const bytes = fs.readFileSync(path.join('public', asset.src));
    const receipt = receipts.get(asset.src);
    assert(receipt, asset.id);
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
    assert.equal(bytes.length, asset.bytes, asset.id);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), receipt.sha256, asset.id);
    assert.equal(asset.sha256, receipt.sha256, asset.id);
    assert([4, 6].includes(bytes[25]), asset.id + ': expected a native alpha channel');
  }
});

test('lot 07 preserves explicit working preferences and promotes only the documented Feral R3 correction', () => {
  const preferred = custom.selected.find(item => item.source.id === 'feral-hand-pose-a-neca-r3');
  assert(preferred);
  assert.equal(preferred.source.effective_preferred_working_version_id, 'feral-hand-pose-a-neca-r3');
  assert.equal(preferred.source.art_review.previous_preferred_working_version_id, 'feral-hand-pose-a-neca');
  assert(custom.excluded.some(item => item.id === 'feral-hand-pose-a-neca'));
  assert(custom.excluded.some(item => item.id === 'feral-hand-pose-a-neca-r2'));
  assert(!manifest.assets.some(asset => asset.id === 'archive-20261204:feral-hand-pose-a-neca-r2'));
  for (const choice of custom.workingVersionSelections) {
    const chosen = custom.selected.filter(item => item.source.component_or_state_id === choice.component_or_state_id);
    assert.equal(chosen.length, 1);
    assert.equal(chosen[0].source.id, choice.preferred_working_version_id);
  }
});

test('cumulative lot 07 keeps 65 prior selections byte-identical with stable links and adds 23 chosen originals', () => {
  const current = new Map(custom.selected.map(item => [item.source.id, item]));
  let retained = 0;
  for (const previous of previousCustom.selected) {
    const active = current.get(previous.source.id);
    if (previous.source.id === 'feral-hand-pose-a-neca') {
      assert.equal(active, undefined);
      assert.equal(fs.existsSync(path.join('public', previous.installed.src)), false);
      const superseded = custom.compatibility.supersededPublicCopiesNotShipped.find(item => item.id === previous.source.id);
      assert.equal(superseded.sha256, previous.installed.sha256);
      assert.equal(superseded.replacedBy, 'feral-hand-pose-a-neca-r3');
    } else {
      assert(active, previous.source.id);
      assert.deepEqual(active.installed, previous.installed, previous.source.id);
      retained++;
    }
  }
  assert.equal(retained, 65);
  assert.equal(current.size - retained, 23);
  const pack = manifest.packs.find(item => item.id === previousCustom.packId);
  assert.equal(pack.label, 'Customisation · sélection lot 07');
  assert.equal(pack.archive, 'YAUTJA_CUSTOMISATION_LOT07_20261204.zip');
  assert.equal(pack.sha256, 'fa12248bf8d36baf07c056ee1d64f3f77908a98bfbc67b88a833d65977d032eb');
  assert.equal(custom.sourceArchiveMembers, 382);
  assert.equal(custom.archivePngHashesVerified, 114);
  assert.equal(custom.selected.filter(item => item.source.production_batch === 'lot07').length, 8);
  const pngNames = fs.readdirSync('public/game/imports/archive-recovery-20261204/customisation-lot05').filter(name => name.endsWith('.png'));
  assert.deepEqual(pngNames.sort(), custom.selected.map(item => path.basename(item.installed.src)).sort());
});

test('body studies and isolated components cannot become NPC bodies, rig equipment or granted items', () => {
  const bodies = manifest.assets.filter(asset => asset.nativeNature === 'costumed-reference-study');
  assert.equal(bodies.length, 2);
  assert(bodies.every(asset => asset.kind === 'reference'));
  for (const asset of manifest.assets) {
    assert.equal(asset.rigReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
    const record = codex.RECENT_SPRITE_CODEX_V85.find(item => item.source.id === asset.id);
    assert(record);
    assert(record.constraints.some(item => item.includes('Seule la version de travail retenue')));
  }
});

test('all three Homeworld sectors remain separately identifiable and browseable', () => {
  const entries = manifest.assets.filter(asset => asset.kind === 'decor');
  for (const area of ['market', 'mounts', 'kennels']) {
    assert.equal(entries.filter(asset => asset.groupId === 'homeworld-' + area).length, 50);
  }
  assert.equal(homeworld.previousSourceCount, 83);
  assert(library.RECENT_SPRITE_KINDS_V85.some(kind => kind.id === 'decor'));
});

test('the existing in-game source panel exposes both latest pack shortcuts and original-file access', () => {
  const html = qa.render('app/game/RecentSpriteLibraryV85.tsx', { onClose() {} });
  assert(html.includes('data-recovered-pack="customisation"'));
  assert(html.includes('data-recovered-pack="homeworld"'));
  assert(html.includes('Customisation · 88 sélections'));
  assert(html.includes('Customisation · sélection lot 07'));
  assert(html.includes('Homeworld · 150 décors'));
  assert(html.includes('Galerie des trophées · 128 décors'));
  assert(html.includes('The PIT · 12 références'));
  assert(html.includes(manifest.assets[0].src));
  assert(html.includes('Image originale'));
});

test('the 12 native PIT references remain source images without becoming playable fighter bodies', () => {
  assert.equal(pitReferences.assets.length, 12);
  assert.equal(new Set(pitReferences.assets.map(asset => asset.id)).size, 12);
  for (const asset of pitReferences.assets) {
    const bytes = fs.readFileSync(path.join('public', asset.src));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.id);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
    assert.equal(asset.kind, 'reference');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.rigReady, false);
    assert.equal(library.recentSpriteByIdV85(asset.id)?.sha256, asset.sha256);
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
  }
});

test('all 128 small trophy-gallery originals are connected as source decor without awarding or equipping trophies', () => {
  assert.equal(trophySources.assets.length, 128);
  assert.equal(trophyReceipt.selected.length, 128);
  assert.equal(new Set(trophySources.assets.map(asset => asset.id)).size, 128);
  for (const asset of trophySources.assets) {
    const bytes = fs.readFileSync(path.join('public', asset.src));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.id);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
    assert(asset.width <= 212 && asset.height <= 195, asset.id);
    assert.equal(asset.kind, 'decor');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.animationReady, false);
    assert.equal(library.recentSpriteByIdV85(asset.id)?.sha256, asset.sha256);
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
  }
});
