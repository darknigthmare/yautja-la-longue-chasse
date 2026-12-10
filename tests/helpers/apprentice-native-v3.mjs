import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const files = [
  'app/game/systems/apprenticeNativeV3.ts',
  'app/game/systems/apprenticeDepartureV3.ts',
  'app/game/systems/apprenticeMentorshipV2.ts',
  'app/game/systems/apprenticeFieldDossierV3.ts',
  'app/game/systems/apprenticeRosterV2.ts',
  'app/game/systems/badBloodNativeV3.ts',
  'app/game/systems/planetInsertion.ts',
  'app/game/systems/companionResidence.ts',
  'app/game/systems/companionDepartureV29.ts',
  'app/game/systems/companionMasteryV22.ts',
  'app/game/systems/companionWardrobeV21.ts',
  'app/game/systems/companionCloseCombatV27.ts',
  'app/game/systems/huntInsertion.ts',
  'app/game/systems/worldBlueprints.ts',
  'app/game/systems/acolyteProfilesV1.ts',
  'app/game/systems/clanShipDocking.ts',
  'app/game/systems/shipInterior25d.ts',
  'app/game/save.ts',
  'app/game/data.ts',
  'app/game/ApprenticeMentorshipPanelV2.tsx',
  'app/game/CompanionQuartersScene.tsx',
];

/** Bundle each production module once. The optional Canvas exports are appended
 * only to this in-memory test entry; no production function is replaced.
 * SSR checks records and rig composition, not decoded images or browser pixels. */
export async function nativeApprenticeQaV3({ canvas = false, canvasExports = [], modules = [] } = {}) {
  const moduleFiles = [...new Set([...files, ...modules])];
  const exports = moduleFiles.map((file, index) => `export * as module${index} from './${file.slice('app/game/'.length)}';`).join('\n');
  const symbols = [...new Set(['makeGameState', 'makeEnemy', 'stepGame', 'interact',
    'commandHuntCompanion', 'companionPlayerState', 'updateHuntInsertionCompanions',
    'updateRegularEnemy', 'createAiBrain', 'resultFor', 'orderHuntRetreatV1',
    'completeObjective', 'createDropShipArrival', 'snapshot', 'captureCheckpoint', ...canvasExports])];
  if (symbols.some(name => !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name))) throw Error('Invalid Canvas test export name');
  const source = canvas
    ? (await readFile(root + 'app/game/HuntCanvas.tsx', 'utf8'))
      .replace('export default function HuntCanvas', 'function HuntCanvas') +
      `\nexport const nativeCanvasV3 = { ${symbols.join(', ')} };\n`
    : '';
  const bundle = await build({ stdin: { contents: source + '\n' + exports,
    resolveDir: root + 'app/game', sourcefile: root + 'app/game/apprentice-native-test-entry.tsx', loader: 'tsx' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    logLevel: 'silent' });
  const require = createRequire(import.meta.url), compiled = { exports: {} };
  new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, compiled, compiled.exports);
  const loaded = new Map(moduleFiles.map((file, index) => [file, compiled.exports['module' + index]]));
  const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
  const load = file => {
    if (!loaded.has(file)) throw Error('Unlisted apprentice QA module: ' + file);
    return loaded.get(file);
  };
  return { load, canvas: compiled.exports.nativeCanvasV3,
    render: (file, props) => renderToStaticMarkup(React.createElement(load(file).default, props)) };
}
