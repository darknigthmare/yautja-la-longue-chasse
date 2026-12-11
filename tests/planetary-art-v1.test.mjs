import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const art = qa.load('app/game/systems/planetaryArtV1.ts');
const registry = qa.load('app/game/galaxyRegistry.ts');
const visuals = qa.load('app/game/galaxyVisuals.ts');
const manifest = JSON.parse(fs.readFileSync('public/game/planetary-v1/manifest-v1.json', 'utf8'));
const bodies = registry.GALAXY_SYSTEM_REGISTRY.flatMap(system => system.bodies);

test('92 identities keep 44 historical portraits, 26 explicit atlas portraits and 22 honest symbols', () => {
  const counts = { 'atlas-original': 0, 'historical-portrait': 0, schematic: 0 };
  for (const body of bodies) counts[art.planetaryBodyVisualKindV1(body.id)]++;
  assert.deepEqual(counts, { 'atlas-original': 26, 'historical-portrait': 44, schematic: 22 });
  for (const id of [...visuals.GALAXY_V10_PLANET_IDS, ...visuals.GALAXY_V10_AUXILIARY_IDS]) {
    assert.equal(art.planetaryBodyArtV1(id), null, `historical image must not be overridden: ${id}`);
    assert.equal(art.planetaryBodyVisualKindV1(id), 'historical-portrait');
  }
  const frames = new Set();
  for (const id of art.PLANETARY_ART_BODY_IDS_V1) {
    assert.ok(bodies.some(body => body.id === id), id);
    const binding = art.planetaryBodyArtV1(id);
    const frame = JSON.stringify([binding.src, binding.sourceRect]);
    assert.ok(!frames.has(frame), `a dedicated portrait cannot be assigned to two identities: ${id}`);
    frames.add(frame);
  }
  assert.equal(art.planetaryBodyArtV1('unknown-body'), null);
  assert.equal(art.planetaryBodyArtV1(null), null);
});

test('source images match the recorded hashes, dimensions and alpha; every used frame contains its visible subject', async () => {
  const pixels = new Map();
  for (const source of manifest.sources) {
    const file = path.join('public', source.path);
    const buffer = fs.readFileSync(file);
    assert.equal(createHash('sha256').update(buffer).digest('hex'), source.sha256, source.filename);
    const metadata = await sharp(buffer).metadata();
    assert.equal(metadata.width, source.width);
    assert.equal(metadata.height, source.height);
    assert.equal(metadata.hasAlpha, true);
    pixels.set(source.path, await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  for (const id of art.PLANETARY_ART_BODY_IDS_V1) {
    const binding = art.planetaryBodyArtV1(id), { sourceRect: r, viewport: v } = binding;
    const { data, info } = pixels.get(binding.src);
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= info.width && r.y + r.height <= info.height, id);
    assert.ok(v.x >= 0 && v.y >= 0 && v.x + v.width <= r.width && v.y + v.height <= r.height, id);
    const center = binding.discEllipse ?? binding.ringMask.disc;
    const x = r.x + Math.round(center.centerX * r.width), y = r.y + Math.round(center.centerY * r.height);
    assert.ok(data[(y * info.width + x) * info.channels + 3] >= 220, `${id}: opaque body center`);
    assert.equal(binding.humanArtValidated, false);
    assert.deepEqual(manifest.bindings.find(row => row.bodyId === id).sourceRect, r);
    assert.deepEqual(manifest.bindings.find(row => row.bodyId === id).viewport, v);
  }
});

test('native clipping remains bounded and preserves the separately measured giant ring', () => {
  for (const id of art.PLANETARY_ART_BODY_IDS_V1) {
    const binding = art.planetaryBodyArtV1(id), ellipse = art.planetaryArtEllipseV1(binding);
    if (binding.shape === 'ringed') {
      assert.equal(ellipse, null);
      assert.ok(binding.ringMask.ring.radiusX > binding.ringMask.disc.radiusX);
    } else {
      assert.ok(ellipse.centerX - ellipse.radiusX >= 0 && ellipse.centerX + ellipse.radiusX <= 1);
      assert.ok(ellipse.centerY - ellipse.radiusY >= 0 && ellipse.centerY + ellipse.radiusY <= 1);
    }
    assert.equal(art.planetaryArtEllipseV1(binding, null), null);
    assert.equal(art.planetaryArtEllipseV1(binding, { centerX: NaN, centerY: .5, radiusX: .4, radiusY: .4 }), null);
  }
});

test('the real component preserves old images and renders new auxiliaries as symbols without a borrowed portrait', () => {
  for (const body of bodies) {
    const html = qa.render('app/game/PlanetaryBodySpriteV1.tsx', {
      bodyId: body.id, bodyKind: body.type, label: body.name, fallback: 'historical-fallback',
    });
    const kind = art.planetaryBodyVisualKindV1(body.id);
    if (kind === 'historical-portrait') assert.equal(html, 'historical-fallback');
    else if (kind === 'schematic') {
      assert.ok(html.includes('data-planetary-body-schematic="' + body.id + '"'));
      assert.ok(!html.includes('<image'));
      assert.ok(!html.includes('historical-fallback'));
    } else {
      assert.ok(html.includes('data-planetary-body-art="' + body.id + '"'));
      assert.ok(html.includes('<clipPath'));
    }
  }
});
