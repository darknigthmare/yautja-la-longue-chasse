import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Les modules SPEE importent des copies sous app/ : les extractions partielles de la CI
// ne contiennent pas public/game/spee. Les copies servies doivent rester identiques.
const pairs = [
  ['app/game/spee/data/stars.json', 'public/game/spee/earth/stars.json'],
  ['app/game/spee/data/solarManifest.json', 'public/game/spee/solar/manifest.json'],
];

test('Les données SPEE importées sont identiques aux fichiers publics servis', () => {
  for (const [bundled, served] of pairs) {
    assert.ok(readFileSync(bundled).equals(readFileSync(served)), `${bundled} ≠ ${served}`);
  }
});
