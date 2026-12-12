import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const versionArgument = process.argv.find(argument => argument.startsWith('--version='));
const version = versionArgument ? Number(versionArgument.slice('--version='.length)) : 258;
assert.ok(Number.isSafeInteger(version) && version >= 258 && version <= 9999, 'Invalid report version');
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 } from './app/game/hunterOfficialVariantsV181';
  export { HUNTER_OFFICIAL_PART_ART_STUDIES_V215 } from './app/game/hunterOfficialPartArtV215';
  export * from './app/game/hunterCustomizationCoverageV249';
  export * from './app/game/hunterOfficialModularPartsV250';
  export * from './app/game/hunterOfficialArsenalLinksV251';
  export * from './app/game/hunterOfficialEquipmentV258';
  export * from './app/game/hunterFeralBackpackV253';
  export * from './app/game/feralMedicompV258';
  export * from './app/game/hunterKneeGuardsV259';
  export * from './app/game/hunterOfficialArsenalReferencesV260';
  export * from './app/game/homeworldCanopyGliderV260';
  export * from './app/game/canopyWingRigV261';
  export * from './app/game/hunterOfficialCitySupportV261';
  export {default as UTILITY_STATIONS_V261} from './app/game/data/homeworldUtilityStationsV261.json';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const catalogue = [...new Map(m.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.map(entry => [entry.id, entry])).values()];
const studies = new Set(m.HUNTER_OFFICIAL_PART_ART_STUDIES_V215.map(study => study.referenceId));
const entries = catalogue.map(entry => {
  const modular = m.hunterOfficialModularPartV250(entry.id);
  const arsenal = m.hunterOfficialArsenalLinksV251(entry.id);
  const accessory = m.feralBackpackReferenceV253(entry.id) || m.feralMedicompReferenceV258(entry.id)
    || m.hunterOfficialEquipmentV258(entry.id);
  const linked = !!modular || arsenal.length > 0 || !!accessory;
  const missing = entry.integration === 'reference-a-illustrer' && !linked && !studies.has(entry.id);
  const status = modular ? 'piece-modulaire-raccordee' : arsenal.length ? 'arsenal-raccorde' : accessory ? 'accessoire-raccorde'
    : studies.has(entry.id) ? 'etude-fixe' : missing ? 'a-illustrer-ou-relier' : entry.integration;
  return { referenceId: entry.id, slot: entry.slot, label: entry.label, status,
    integrationHistorique: entry.integration, sourceTitle: entry.sourceTitle, sourceUrl: entry.sourceUrl,
    modelIds: arsenal.map(link => link.entry.id), missingArtOrLink: missing,
    canonicalFidelity: 'not-certified-1-to-1', noteHistorique: entry.note ?? '',
    noteActuelle: arsenal.find(link => link.sourceLinkV260)?.sourceLinkV260.note
      ?? m.HUNTER_OFFICIAL_CITY_SUPPORT_V261.find(source => source.id === entry.id)?.note ?? '' };
}).sort((a, b) => a.slot.localeCompare(b.slot) || a.label.localeCompare(b.label));
const totals = m.hunterCustomizationCoverageTotalsV258();
const remaining = entries.filter(entry => entry.missingArtOrLink);
assert.equal(entries.length, totals.referenceCount);
assert.equal(remaining.length, totals.missingArtCount);
const output = root + `production/freeroam-continuation-v${version}/catalogue`;
await mkdir(output, { recursive: true });
const note = 'Disponibilité dans le catalogue actif. Une référence non reliée peut avoir une image dans une autre archive. Aucun statut ne certifie la fidélité artistique 1:1. noteHistorique et integrationHistorique conservent le texte initial ; status indique le raccord actuel. runtimeModuleCount compte les références réutilisant un module local, pas les cibles natives distinctes.';
await writeFile(output + '/coverage.json', JSON.stringify({ version, date: '2026-12-10', note,
  totals, categories: m.hunterCustomizationCoverageV249(), entries }, null, 2) + '\n');
await writeFile(output + '/remaining-references.json', JSON.stringify({ version, note,
  count: remaining.length, references: remaining }, null, 2) + '\n');
const columns = ['referenceId', 'slot', 'label', 'status', 'integrationHistorique', 'modelIds', 'sourceTitle', 'sourceUrl', 'canonicalFidelity', 'noteHistorique', 'noteActuelle'];
const quote = value => '"' + String(Array.isArray(value) ? value.join(' | ') : value ?? '').replaceAll('"', '""') + '"';
await writeFile(output + `/catalogue-v${version}.csv`, '\ufeff' + [columns, ...entries.map(entry => columns.map(key => entry[key]))]
  .map(row => row.map(quote).join(';')).join('\n') + '\n');
if (version >= 259) {
  const archiveEntries = m.HUNTER_KNEE_GUARDS_V259.map(spec => ({ sourceId: spec.source.id,
    label: spec.label, src: spec.source.src, sha256: spec.source.sha256,
    width: spec.source.width, height: spec.source.height, bytes: spec.source.bytes,
    sourceManifest: spec.source.provenanceManifest,
    status: 'accessoire-raccorde-selection-independante', slots: ['back', 'front'],
    artStatus: spec.source.artStatus, canonicalFidelity: spec.source.canonicalFidelity,
    note: spec.note, limits: spec.limits }));
  await writeFile(output + '/archive-equipment.json', JSON.stringify({ version,
    note: 'Archives raccordées séparément des références officielles. Ces deux sources ne sont pas ajoutées au total du catalogue officiel.',
    count: archiveEntries.length, entries: archiveEntries }, null, 2) + '\n');
}
if (version >= 260) {
  await writeFile(output + '/reference-bridges.json', JSON.stringify({ version,
    count: m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V260.length,
    note: 'Raccords explicites de références aux modèles conservés. Les sources et états artistiques restent ceux des fichiers existants.',
    links: m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V260 }, null, 2) + '\n');
  await writeFile(output + '/recovered-mobility-art.json', JSON.stringify({ version,
    modelId: 'canopy_glider', count: m.CANOPY_GLIDER_FRAMES_V260.length,
    note: version >= 261
      ? 'Quatre poses historiques du Canopy conservées. V261 anime uniquement le master déployé ; les trois autres poses restent des études archivées. Ce sous-catalogue ne réduit pas le nombre de références officielles restantes ; le sac dorsal demeure ouvert.'
      : 'Quatre poses du harnais original Canopy récupérées et raccordées. Ce sous-catalogue ne réduit pas le nombre de références officielles restantes ; le sac dorsal demeure ouvert.',
    artStatus: 'generated-unvalidated', canonicalFidelity: 'original-not-franchise-replica',
    entries: m.CANOPY_GLIDER_FRAMES_V260 }, null, 2) + '\n');
}
if (version >= 261) {
  await writeFile(output + '/original-utility-stations.json', JSON.stringify({ version,
    note: 'Trois nouveaux postes de conduite illustrés sur les utilitaires originaux du projet. Les contacts et le pilote sont actifs uniquement avec la nouvelle image décodée ; les anciennes sources restent des secours complets sans poste inventé.',
    count: m.UTILITY_STATIONS_V261.profiles.length, source: m.UTILITY_STATIONS_V261 }, null, 2) + '\n');
  await writeFile(output + '/canopy-presentation.json', JSON.stringify({ version, modelId: 'canopy_glider',
    mode: 'single-source-continuous-2d-deformation', runtimeSourceCount: 1,
    source: m.CANOPY_WING_RIG_V261.source, sha256: m.CANOPY_WING_RIG_V261.sourceSha256,
    limits: m.CANOPY_WING_RIG_V261.limits }, null, 2) + '\n');
  await writeFile(output + '/city-short-support-study.json', JSON.stringify({ version,
    count: m.HUNTER_OFFICIAL_CITY_SUPPORT_V261.length,
    note: 'Étude générée distincte du modèle HCG historique. Source de figurine, vue trois-quarts, joints fixes ; aucune certification 1:1 ni mécanisme caché déduit.',
    entries: m.HUNTER_OFFICIAL_CITY_SUPPORT_V261 }, null, 2) + '\n');
}
console.log(JSON.stringify({ version, references: entries.length, remaining: remaining.length, totals }));
