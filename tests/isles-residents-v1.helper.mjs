// Shared set-up of the tests of the residents of The Isles (islesResidents*V1): the four modules bundled in memory,
// the data, and the zone anchors of the real archipelago. Not a test file itself.
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesResidentsScheduleV1";
export * from "./app/game/isles/islesResidentsReactionsV1";
export * from "./app/game/isles/islesResidentsNotorietyV1";
export * from "./app/game/isles/islesResidentsServicesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});

/** Every export of the four modules, plus createArchipelagoWorldV1. */
export const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async path => JSON.parse(await readFile(path, 'utf8'));
export const source = await json('app/game/data/islesArchipelagoV1.json');
export const living = await json('app/game/data/islesLivingWorldV1.json');
export const models = await json('app/game/data/islesModelsV1.json');
/** The data of the residents, as the game loads it. */
export const R = await json('app/game/data/islesResidentsV1.json');
/** The `people` section the residents must stay compatible with. */
export const people = living.people;
export const SEED = source.seed;
const world = F.createArchipelagoWorldV1(source, 900, living);
/** Zone anchors of the whole archipelago with the id of their island. */
export const sites = F.islesResidentsSitesV1(world);

const rosters = new Map();
/** Roster of a zone for the seed of the archipelago, computed once. */
export function rosterOf(zoneId, seed = SEED) {
  const key = zoneId + '|' + seed;
  if (!rosters.has(key)) rosters.set(key, F.islesResidentsRosterV1(R, sites, zoneId, seed));
  return rosters.get(key);
}
/** Rosters of every zone that has residents. */
export const allRosters = () => sites.map(site => rosterOf(site.id)).filter(roster => roster.residents.length);
/** Entries of a data record that are objects (the `note` strings are skipped). */
export const entries = record => Object.entries(record).filter(([, value]) => typeof value === 'object' && value !== null && !Array.isArray(value));
/** A deep copy of plain data. */
export const clone = value => JSON.parse(JSON.stringify(value));

// Days of the week of the data: day 0 is a Monday.
export const MONDAY = 0, TUESDAY = 1, WEDNESDAY = 2, FRIDAY = 4, SATURDAY = 5, SUNDAY = 6;
