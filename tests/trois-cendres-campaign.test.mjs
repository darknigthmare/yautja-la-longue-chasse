import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const root = new URL('../public/dlc/serment-des-trois-cendres/', import.meta.url);
const window = {};
for (const name of ['campaign', 'dialogues', 'echoes', 'procedures', 'evidence', 'terrain', 'transit']) {
  runInNewContext(readFileSync(new URL(name + '.js', root), 'utf8'), { window }, { filename: name + '.js' });
}

test('ensemble des secteurs, relevés, preuves et sorties accessibles depuis leur point d’arrivée', () => {
  const { CAMPAIGN, HuntTerrain } = window;
  assert.equal(CAMPAIGN.length, 9);
  let discoveries = 0;
  for (const [q, mission] of CAMPAIGN.entries()) {
    assert.equal(mission.world, Math.floor(q / 3));
    assert.equal(mission.sectors.length, 5);
    assert.ok(window.SCENES[mission.id].intro.length && window.SCENES[mission.id].outro.length);
    for (const [s, sector] of mission.sectors.entries()) {
      const map = HuntTerrain.build(q, s, sector, mission.world);
      const flood = HuntTerrain.field(map, map.start.x, map.start.y);
      const sites = [map.exit, ...map.nodes, ...map.enemies];
      for (const node of map.nodes) {
        if (node.finalX !== undefined) sites.push({ x: node.finalX, y: node.finalY });
      }
      if (map.echo) { discoveries++; sites.push(map.echo.source, map.echo.terminal); }
      for (const { x, y } of sites) {
        assert.ok(flood[Math.floor(y) * map.w + Math.floor(x)] >= 0, mission.title + ' / ' + sector.name);
      }
      if (map.boss) {
        assert.equal(mission.id, 'Q09');
        assert.equal(s, 4);
        assert.deepEqual(Array.from(map.enemies, e => e.type), ['vharak', 'keshra']);
      }
    }
  }
  assert.equal(discoveries, 15);
  assert.equal(CAMPAIGN.reduce((total, m) => total + m.minutes, 0), 148);
  assert.equal(window.CinderEvidence.dossiers.length, 8);
  assert.deepEqual(Object.keys(window.CinderTransit.lanes), ['2', '5']);
  assert.ok(window.SCENES.mercy.length && window.SCENES.custody.length);
});

test('le paquet embarque chaque script, feuille de style, illustration et texture', () => {
  const html = readFileSync(new URL('index.html', root), 'utf8');
  for (const [, src] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
    assert.ok(readFileSync(new URL(src, root)).length > 0, src);
  }
  for (const name of ['saren', 'keshra', 'vharak', 'hunter', 'terrain', 'orun-kel', 'nemethis', 'varkhess']) {
    const image = readFileSync(new URL('art/' + name + '.webp', root));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP', name);
  }
});
