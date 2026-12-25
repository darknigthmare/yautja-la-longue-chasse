/** Relevé de progression du jeu, compté dans le dépôt : `node scripts/progression.mjs`.
 * Les pourcentages portent sur les écarts listés dans docs/progression.json, jamais sur « le jeu » entier. */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = execFileSync('git', ['ls-files', '-z'], {cwd: root, maxBuffer: 1 << 28}).toString().split('\0').filter(Boolean);
const count = re => files.filter(f => re.test(f)).length;
const {outputFiles} = await build({stdin: {resolveDir: root + 'app/game/spee/', contents: `
  export {lineages, ecologyOf} from './exoLineages'; export {STAR_SYSTEMS, starSystem} from './starCatalog'; export {exoHuntBody} from './exoBestiary';
`}, bundle: true, format: 'esm', platform: 'node', write: false});
const spee = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const all = spee.lineages(), names = {beast: 'animaux', people: 'peuples humanoïdes', plant: 'plantes', snare: 'plantes chasseuses', titan: 'colosses'};
const bodies = spee.STAR_SYSTEMS.flatMap(({id}) => spee.starSystem(id).bodies.filter(b => b.kind === 'planet').map(b => ({system: id, body: b.id})));
const alive = bodies.flatMap(w => { const b = spee.exoHuntBody(w); return b ? [spee.ecologyOf(w, b.biome)] : []; });
console.log('SPEE · espèces : ' + Object.values(all).reduce((n, l) => n + l.length, 0));
for (const [k, list] of Object.entries(all)) console.log('  ' + (names[k] ?? k) + ' : ' + list.length);
console.log(`SPEE · systèmes : ${spee.STAR_SYSTEMS.length} · planètes : ${bodies.length} · mondes de chasse : ${alive.length} · avec colosses : ${alive.filter(e => e.titans?.length).length}`);
console.log(`Code · modules du jeu : ${count(/^app\/game\/.*\.tsx?$/)} (dont SPEE ${count(/^app\/game\/spee\/.*\.tsx?$/)}) · fichiers de tests : ${count(/^tests\/.*\.test\.(mjs|ts)$/)} (dont SPEE ${count(/^tests\/spee[^/]*\.test\.mjs$/)})`);
for (const {nom, mesure = 'écarts de bible comblés', ecarts} of JSON.parse(readFileSync(root + 'docs/progression.json', 'utf8')).parties) {
  const done = ecarts.filter(e => e.etat === 'fait').length;
  console.log(`${nom} · ${mesure} : ${done}/${ecarts.length} (${Math.round(done / ecarts.length * 100)} %)`);
}
