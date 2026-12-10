/** Read-only audit of the actual existing adult sources used by V245 contacts.
 * Restore the required tracked PNGs in a sparse checkout before this check. */
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const { HOMEWORLD_QUESTS_V245: quests } = loader.load('app/game/systems/homeworldQuestCatalogueV245.ts');
const { homeworldNpcVariantV115: variantFor } = loader.load('app/game/systems/homeworldNpcCastingV115.ts');
const manifest = JSON.parse(readFileSync('app/game/data/homeworldNpcVariantsV84.json', 'utf8'));
const contacts = new Map(), sources = new Map(), errors = [];
for (const quest of quests) {
  const id = 'quest-v245:' + quest.regionId + ':' + quest.contact.name;
  const variant = variantFor(id, quest.contact.visualRole);
  if (!variant) { errors.push('Missing actor art: ' + id); continue; }
  contacts.set(id, { id, region: quest.regionId, name: quest.contact.name, role: quest.contact.visualRole, source: variant.src });
  sources.set(variant.src, variant);
}
const results = [];
for (const [source, variant] of sources) {
  const file = 'public' + source, expected = manifest.variants.find(item => item.src === source);
  if (!existsSync(file)) { errors.push('Missing tracked PNG: ' + file); continue; }
  const bytes = readFileSync(file), sha256 = createHash('sha256').update(bytes).digest('hex');
  const gitSha = createHash('sha1').update(Buffer.from('blob ' + bytes.length + '\0')).update(bytes).digest('hex');
  const committedSha = execFileSync('git', ['rev-parse', 'HEAD:' + file], { encoding: 'utf8' }).trim();
  const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const width = png ? bytes.readUInt32BE(16) : 0, height = png ? bytes.readUInt32BE(20) : 0;
  if (sha256 !== expected?.sha256 || gitSha !== committedSha || width !== variant.sourceWidth || height !== variant.sourceHeight
    || !png || variant.role === 'apprentice' || variant.motionStatus !== 'single-pose-static') errors.push('Unexpected source pixels or adult metadata: ' + file);
  results.push({ source, sha256, gitSha, committedSha, width, height, role: variant.role, motionStatus: variant.motionStatus });
}
const report = { status: errors.length ? 'failed' : 'passed', quests: quests.length, contacts: contacts.size,
  distinctAdultSources: sources.size, errors, actors: [...contacts.values()], sources: results,
  scope: 'Exact file hashes and PNG dimensions match the existing V84 manifest and committed Git sources. Static adult poses are reused; this does not certify new animation or franchise-wide artistic fidelity.' };
writeFileSync(resolve(process.argv[2] ?? 'docs/qa/homeworld-v245/contact-assets-result.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, contacts: report.contacts, distinctAdultSources: report.distinctAdultSources, errors }, null, 2));
if (errors.length) process.exitCode = 1;
