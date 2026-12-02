import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {auditHomeworldOcclusionV113} from '../scripts/audit-homeworld-occlusion-v113.mjs';
import {collectHomeworldSolidsV113, auditHomeworldOverlapsV113} from '../scripts/audit-homeworld-overlaps-v113.mjs';
import {solveVisiblePlacementsV113} from '../scripts/solve-homeworld-visible-placement-v113.mjs';

const moved = [
  'life-v69-brazier-temple', 'beacon-v64-rite-sanctum',
  'exterior-v76-047', 'exterior-v76-055', 'exterior-v76-015',
  'beacon-v64-convoy-workshop', 'beacon-v64-undercity-refuge',
  'v75-frontage:rite-sanctum:1', 'exterior-v76-039', 'exterior-v76-040',
  'connection-furniture-v72:storm-chain:1', 'urban-v81:lower-maintenance:case',
];
const qa = homeworldSceneSsrV78(), load = name => qa.load('app/game/systems/' + name + '.ts');
const world = load('homeworldWorldV77');
load('homeworldCivicWorldV80');
const city = load('homeworldCity'), exterior = load('homeworldExteriorDecorV76');
const frontage = load('homeworldArchitectureV75'), connections = load('homeworldRegionConnectionsV72');
const street = load('homeworldStreetModulesV78'), terrain = street.homeworldUrbanTerrainV78;
const all = [...world.HOMEWORLD_PROPS_V77, ...world.HOMEWORLD_EXTERIOR_V77,
  ...world.HOMEWORLD_FRONTAGE_V77, ...world.HOMEWORLD_CONNECTION_FURNITURE_V77, ...street.HOMEWORLD_URBAN_PROPS_V78];
const originals = [...city.HOMEWORLD_PROPS, ...exterior.HOMEWORLD_EXTERIOR_MODULES_V76,
  ...frontage.HOMEWORLD_FRONTAGE_ITEMS_V75, ...connections.HOMEWORLD_CONNECTION_FURNITURE_V72, ...street.HOMEWORLD_URBAN_PROP_CANDIDATES_V78];

test('the relocated ornaments retain their sources, dimensions and native supported contacts on five floors', () => {
  const solids = collectHomeworldSolidsV113();
  assert.deepEqual(new Set(moved.map(id => all.find(item => item.id === id)?.levelId)), new Set(['0', '+1', '-1A', '-1B', '-1C']));
  for (const id of moved) {
    const current = all.find(item => item.id === id), original = originals.find(item => item.id === id);
    assert(current && original, id + ' retains its source identity');
    for (const key of ['artId', 'scale', 'height', 'width', 'solid']) assert.equal(current[key], original[key], id + ' retains ' + key);
    const solid = solids.find(item => item.id === id);
    assert(solid, id + ' remains a physical volume');
    for (const point of solid.polygon) assert(terrain(current.levelId, point, {halfWidth: 10, halfDepth: 8}), id + ' native base has supported clearance');
  }
  const introduced = auditHomeworldOverlapsV113().overlaps.filter(pair => moved.includes(pair.a.id) || moved.includes(pair.b.id));
  assert.deepEqual(introduced, [], 'none of the relocated contacts intersects another current solid');
});

test('the actual scene no longer covers the moved ornaments and the proposal sampler agrees across floor elevations', async () => {
  const audit = await auditHomeworldOcclusionV113({minCover: .001});
  const hidden = audit.findings.filter(row => moved.includes(row.id) && row.cover >= .3);
  assert.deepEqual(hidden, [], 'previously hidden sources remain readable below 30% sampled bounding-box cover');
  const proposals = await solveVisiblePlacementsV113(moved.filter(id => !id.startsWith('urban-v81:')), {radius: 0, limit: 0});
  for (const proposal of proposals) {
    const rendererCover = Math.max(0, ...audit.findings.filter(row => row.id === proposal.id).map(row => row.cover));
    assert(Math.abs(proposal.currentCover - rendererCover) <= .1,
      proposal.id + ' proposal and projected renderer disagree: ' + proposal.currentCover + '/' + rendererCover);
  }
});
