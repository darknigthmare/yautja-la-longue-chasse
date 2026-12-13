// Shared loader of the ecosystem tests: bundles the modules in memory and builds the rules from the two data files.
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesEcosystemV1";
export * from "./app/game/isles/islesEcosystemPopulationV1";
export * from "./app/game/isles/islesEcosystemSensesV1";
export * from "./app/game/isles/islesEcosystemTracksV1";
export {islesAnimalLookV1} from "./app/game/isles/islesLivingLookV1";
export {islesFaunaProfileV1} from "./app/game/isles/islesFaunaV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
export const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
export const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
export const eco = JSON.parse(await readFile('app/game/data/islesEcosystemV1.json', 'utf8'));
export const look = JSON.parse(await readFile('app/game/data/islesLivingLookV1.json', 'utf8'));
export const rules = F.createIslesEcosystemRulesV1(living, eco);
export const YEAR = eco.calendar.yearDays, SEASON = YEAR / eco.calendar.seasons.length;
/** First day of a season, by name. */
export const dayOf = name => eco.calendar.seasons.indexOf(name) * SEASON;
