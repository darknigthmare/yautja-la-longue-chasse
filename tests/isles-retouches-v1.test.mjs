import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

// Retouches de rendu des Isles (6 décembre 2026) : le glacier 13.3 se lit en neige, les souterrains restent lisibles.
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const bosses = JSON.parse(await readFile('app/game/data/islesBossesV1.json', 'utf8'));
const look = JSON.parse(await readFile('app/game/data/islesUndergroundLookV1.json', 'utf8'));
const world = A.createArchipelagoWorldV1(source, 900, living);

test('glacier 13.3: the ground around Hale\'s helicopter and the snowmobile track read as snow, never as brown mud', () => {
  const heli = bosses.heat.sources.find(s => s.model === 'helicoptere-militaire');
  assert.equal(heli.zone, '13.3');
  const site = world.sites.find(s => s.id === '13.3');
  const [cx, cz] = A.tileAtV1(world.map, site.x + heli.offset[0], site.z + heli.offset[1]);
  const kinds = {};
  for (let z = cz - 120; z <= cz + 120; z += 2) for (let x = cx - 120; x <= cx + 120; x += 2) {
    const t = world.tileAt(x, z), place = world.placeAt(x * world.map.tileMeters, z * world.map.tileMeters);
    if (place?.islandId !== 'frost-isle') continue;
    kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
  }
  assert.equal(kinds.mud ?? 0, 0, 'pas de piste brune sur le glacier : ' + JSON.stringify(kinds));
  assert.ok((kinds.snow ?? 0) > 0, JSON.stringify(kinds));
});

test('Frost Isle tracks and trails are packed snow on the whole island', () => {
  let mud = 0, n = 0;
  const frost = world.sites.filter(s => s.island === 'frost-isle' || s.id.startsWith('13.'));
  for (const site of frost) {
    const [cx, cz] = A.tileAtV1(world.map, site.x, site.z);
    for (let z = cz - 200; z <= cz + 200; z += 4) for (let x = cx - 200; x <= cx + 200; x += 4) {
      if (world.placeAt(x * world.map.tileMeters, z * world.map.tileMeters)?.islandId !== 'frost-isle') continue;
      n++; if (world.tileAt(x, z).kind === 'mud') mud++;
    }
  }
  assert.ok(n > 0);
  assert.equal(mud, 0, mud + ' tuiles de boue sur ' + n);
});

test('underground light: lava tubes and Verdant caves meet the minimum readable levels', () => {
  const min = look.readability;
  assert.ok(min, 'seuils de lisibilité dans islesUndergroundLookV1.json');
  for (const kind of ['cave', 'lava']) {
    const k = look.kinds[kind];
    assert.ok(k.ambientIntensity >= min.ambientIntensity, kind + ' ambiant ' + k.ambientIntensity);
    assert.ok(k.hemi >= min.hemi, kind + ' hémisphère ' + k.hemi);
    assert.ok(k.lampDistance >= min.lampDistance, kind + ' portée de lampe ' + k.lampDistance);
    // The fill must not be pure black: some channel of the ambient and of the sky hemisphere reaches the floor.
    for (const key of ['ambient', 'hemiSky']) {
      const c = parseInt(k[key].slice(1), 16), peak = Math.max(c >> 16, (c >> 8) & 255, c & 255);
      assert.ok(peak >= min.fillPeak, kind + ' ' + key + ' ' + k[key]);
    }
  }
  // Lava seams glow in the tubes; the caves carry their own light (bioluminescence or shafts).
  assert.ok(look.kinds.lava.lavaEmissive >= min.lavaEmissive);
  assert.ok(look.kinds.lava.glowIntensity > 0);
  assert.ok(look.kinds.cave.accentIntensity > 0, 'lueur propre aux grottes');
  assert.match(look.kinds.cave.accent, /^#[0-9a-f]{6}$/i);
});
