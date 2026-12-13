import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// Run from any directory with this repository's locked dependencies installed.
const project = fileURLToPath(new URL('../../../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: project, contents: `
export * from './app/game/galaxyRegistry';
export * from './app/game/galaxyVisuals';
export * from './app/game/systems/planetaryDestinationsV1';
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetaryArtV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const errors = api.validatePlanetaryDestinationsV1(api.GALAXY_SYSTEM_REGISTRY, api.GALAXY_SECTOR_REGISTRY);
if (errors.length) throw new Error(errors.join('\n'));
const sectorBySystem = new Map(api.GALAXY_SECTOR_REGISTRY.flatMap(sector => sector.systems.map(item => [item.systemId, sector])));
const bodyById = new Map(api.GALAXY_SYSTEM_REGISTRY.flatMap(system => system.bodies.map(body => [body.id, body])));
const roles = { 'campaign-hunt': 'Chasse historique', 'survey-expedition': 'Reconnaissance locale', 'orbital-only': 'Consultation orbitale' };
const types = { planet: 'Planète', moon: 'Lune', station: 'Station', 'asteroid-belt': 'Ceinture', 'gas-giant': 'Géante gazeuse', anomaly: 'Anomalie' };
const rows = api.GALAXY_SYSTEM_REGISTRY.flatMap(system => system.bodies.map(body => {
  const destination = api.planetaryDestinationV1(body.id), sector = sectorBySystem.get(system.id);
  const definition = api.planetaryExpeditionDefinitionV1(body.id);
  const art = api.planetaryBodyArtV1(body.id), visualKind = api.planetaryBodyVisualKindV1(body.id);
  const parentBodyId = body.orbitalMotion?.parentBodyId ?? null;
  return { bodyId: body.id, name: body.name, type: body.type, typeLabel: types[body.type], biome: body.biome,
    systemId: system.id, systemName: system.name, sectorId: sector.id, sectorName: sector.name,
    role: destination.access, roleLabel: roles[destination.access], missionId: destination.missionId,
    parentBodyId, parentName: parentBodyId ? bodyById.get(parentBodyId).name : null,
    terrain: destination.surface?.terrain ?? null, site: destination.surface?.region ?? null,
    landmark: destination.surface?.landmark ?? null, surface: destination.surface,
    routes: definition?.routes ?? [], sites: definition?.sites ?? [],
    origin: destination.origin, accessReason: destination.accessReason,
    environment: body.environment, summary: body.summary, population: body.population,
    signal: body.signal, hazard: body.hazard, authoredOrbit: body.orbit, orbitalMotion: body.orbitalMotion,
    visual: visualKind === 'atlas-original' ? { kind: visualKind, ...art }
      : visualKind === 'historical-portrait' ? { kind: visualKind, src: api.galaxyBodyVisualPath({ id: body.id, bodyKind: body.type }) }
      : { kind: visualKind, bodyKind: body.type, src: null, dedicatedPortrait: false },
  };
}));
const count = predicate => rows.filter(predicate).length;
const counts = { bodies: rows.length, systems: new Set(rows.map(row => row.systemId)).size,
  sectors: new Set(rows.map(row => row.sectorId)).size,
  planets: count(row => row.type === 'planet'), moons: count(row => row.type === 'moon'),
  stations: count(row => row.type === 'station'), asteroidBelts: count(row => row.type === 'asteroid-belt'),
  gasGiants: count(row => row.type === 'gas-giant'), anomalies: count(row => row.type === 'anomaly'),
  historicHunts: count(row => row.role === 'campaign-hunt'), reconnaissanceDestinations: count(row => row.role === 'survey-expedition'),
  reconnaissanceApproaches: rows.reduce((total, row) => total + row.routes.length, 0),
  orbitalOnly: count(row => row.role === 'orbital-only'),
  terrainFamilies: new Set(rows.filter(row => row.terrain).map(row => row.terrain)).size,
  atlasPortraits: count(row => row.visual.kind === 'atlas-original'),
  historicalPortraits: count(row => row.visual.kind === 'historical-portrait'),
  schematicSymbols: count(row => row.visual.kind === 'schematic') };
const inputPaths = ['app/game/galaxyRegistry.ts', 'app/game/galaxyVisuals.ts', 'app/game/systems/planetaryDestinationsV1.ts',
  'app/game/systems/planetaryExpeditionV1.ts', 'app/game/systems/planetaryOrbitCatalogueV1.ts', 'app/game/systems/planetaryArtV1.ts'];
const sourceSha256 = Object.fromEntries(await Promise.all(inputPaths.map(async path => [path,
  createHash('sha256').update(await readFile(new URL('../../../' + path, import.meta.url))).digest('hex')])));
// Native coverage comes from the saved evidence, never from a hard-coded
// promise. Validate its identities against the current catalogue and keep its
// source fingerprints unchanged even when the working tree has since evolved.
const nativeReportText = await readFile(new URL('native-scene-validation-v1.json', import.meta.url), 'utf8');
const nativeReport = JSON.parse(nativeReportText);
if (nativeReport.schemaVersion !== 1 || nativeReport.scope !== 'native-engine-and-JSON-checkpoint' ||
    !Array.isArray(nativeReport.results) || !Array.isArray(nativeReport.physicalRoutes) ||
    !Array.isArray(nativeReport.completedTerrainFamilies) || !Array.isArray(nativeReport.limits) ||
    !Array.isArray(nativeReport.failures) || typeof nativeReport.success !== 'boolean')
  throw new Error('Rapport natif absent ou de structure inconnue ; aucune couverture ne peut être publiée.');
const expectedNativeRoutes = new Map(rows.flatMap(row => row.routes.map(route => [`${row.bodyId}:${route.id}`, row])));
const completedNativeCases = nativeReport.results.filter(item => item.case === 'native-complete-approach');
const completedNativeRoutes = new Set();
for (const item of completedNativeCases) {
  const key = `${item.bodyId}:${item.routeId}`, row = expectedNativeRoutes.get(key);
  if (!row || row.terrain !== item.terrain || item.extraction !== 'complete' || item.ledgerAccepted !== true ||
      completedNativeRoutes.has(key)) throw new Error(`Preuve native non concordante : ${key}`);
  completedNativeRoutes.add(key);
}
const coveredBodyIds = new Set(completedNativeCases.map(item => item.bodyId));
const coveredTerrains = [...new Set(completedNativeCases.map(item => item.terrain))].sort();
const sorted = values => JSON.stringify([...values].sort());
if (nativeReport.completedApproaches !== completedNativeRoutes.size || nativeReport.completedDestinations !== coveredBodyIds.size ||
    sorted(nativeReport.physicalRoutes) !== sorted(completedNativeRoutes) ||
    sorted(nativeReport.completedTerrainFamilies) !== sorted(coveredTerrains) ||
    !Number.isInteger(nativeReport.attemptedApproaches) || nativeReport.attemptedApproaches < completedNativeRoutes.size ||
    nativeReport.attemptedApproaches > expectedNativeRoutes.size)
  throw new Error('Les totaux du rapport natif ne concordent pas avec ses parcours enregistrés.');
const fullyCoveredBodies = rows.filter(row => row.routes.length &&
  row.routes.every(route => completedNativeRoutes.has(`${row.bodyId}:${route.id}`)));
const nativeSourceComparisons = Object.fromEntries(await Promise.all([
  ['huntCanvas', 'app/game/HuntCanvas.tsx'], ['test', 'tests/planetary-native-scene-v1.test.mjs'],
].map(async ([key, path]) => {
  const recordedSha256 = nativeReport.sourceSha256?.[key] ?? null;
  const currentSha256 = createHash('sha256').update(await readFile(new URL('../../../' + path, import.meta.url))).digest('hex');
  return [key, { path, recordedSha256, currentSha256, matches: recordedSha256 === currentSha256 }];
})));
const nativeLimitTranslations = {
  'fixed departure conditions; no exhaustive weather-cycle coverage': 'Conditions de départ fixes ; les cycles météorologiques ne sont pas explorés exhaustivement.',
  'no browser storage or GameClient UI test': 'Ce rapport natif ne teste pas le stockage du navigateur ni l’interface GameClient.',
  'no physical device': 'Aucun appareil physique n’est couvert par ce rapport.',
  'no manual 1:1 art calibration': 'La calibration artistique manuelle à l’échelle 1:1 reste distincte.',
  'native visual dreadlock drive restarts on resume': 'Le pilotage visuel natif des dreadlocks redémarre à la reprise.',
};
const nativeEvidence = {
  report: 'native-scene-validation-v1.json',
  reportSha256: createHash('sha256').update(nativeReportText).digest('hex'),
  reportDate: nativeReport.date, coverage: nativeReport.coverage, success: nativeReport.success,
  attemptedApproaches: nativeReport.attemptedApproaches,
  completedApproaches: completedNativeRoutes.size, catalogueApproaches: expectedNativeRoutes.size,
  touchedDestinations: coveredBodyIds.size, fullyCompletedDestinations: fullyCoveredBodies.length,
  catalogueDestinations: counts.reconnaissanceDestinations,
  terrainFamilies: coveredTerrains, catalogueTerrainFamilies: counts.terrainFamilies,
  physicalRoutes: [...completedNativeRoutes], failureCount: nativeReport.failures.length,
  limits: nativeReport.limits.map(value => nativeLimitTranslations[value] ?? value),
  sourceComparisons: nativeSourceComparisons,
  matchesCurrentSources: Object.values(nativeSourceComparisons).every(item => item.matches),
};
const nativeSummary = `Le rapport natif enregistre ${nativeEvidence.completedApproaches}/${nativeEvidence.catalogueApproaches} voies complètes, ` +
  `${nativeEvidence.fullyCompletedDestinations}/${nativeEvidence.catalogueDestinations} mondes parcourus sur leurs deux voies et ` +
  `${nativeEvidence.terrainFamilies.length}/${nativeEvidence.catalogueTerrainFamilies} familles de terrain. ` +
  `Ces parcours comprennent les déplacements, les relevés, la persistance/reprise et l’extraction physique. ` +
  `Le rapport est marqué ${nativeEvidence.success ? 'réussi' : 'incomplet'} et signale ${nativeEvidence.failureCount} échec(s).`;
const nativeSourceStatement = nativeEvidence.matchesCurrentSources
  ? 'Les empreintes du moteur et du test enregistrées dans le rapport concordent avec les fichiers courants.'
  : 'Au moins une empreinte de moteur ou de test diffère du fichier courant. La couverture ci-dessus reste la preuve du code enregistré dans le rapport ; elle ne recertifie pas les modifications ultérieures.';

const reconstruction = [
  'Les 44 identités historiques, leurs noms, biomes et ponts de missions sont préservés.',
  'Les 40 profils de reconnaissance reprennent les données récupérées avant interruption, dont 16 mondes déjà cartographiés et 24 nouveaux.',
  'Les géométries des nouveaux systèmes et les descriptions des objets orbitaux annexes sont une reconstruction explicite, pas une récupération intégrale des anciens 92 enregistrements.',
  'Tous ces noms et profils sont des créations du projet ; aucune origine canonique de franchise n’est revendiquée.',
];
const report = { schemaVersion: 1, date: '2026-12-10', generator: 'export-catalogue-v1.mjs', sourceSha256,
  counts, reconstruction, nativeEvidence,
  scope: { reconnaissanceVersion: 'Les définitions et preuves de parcours de cet export restent V1. Les trois régions courantes figurent dans catalogue-regions-v2.json.',
    orbitalOnlyMeaning: 'Aucun parcours de reconnaissance de surface ; les services historiques de station restent distincts.',
    observations: 'Les profils décrivent des relevés locaux ; ils ne créent pas de proie, de trophée ou de contrat historique.',
    nativeTraversalEvidence: nativeSummary, nativeSourceStatement,
    artEvidence: 'Les cellules dédiées sont raccordées ; les symboles schématiques ne sont pas comptés comme portraits uniques. Calibration artistique 1:1 non attestée.' },
  rows };
await writeFile(new URL('catalogue-planetaire-v1.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
const escape = value => String(value ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ');
const visualLabel = row => row.visual.kind === 'atlas-original'
  ? `${row.visual.atlasId} · cellule ${row.visual.sourceRect.x},${row.visual.sourceRect.y},${row.visual.sourceRect.width},${row.visual.sourceRect.height}`
  : row.visual.kind === 'historical-portrait' ? row.visual.src : `Symbole ${row.type} · aucun portrait dédié`;
let markdown = `# Catalogue et identités — Planètes vivantes V1\n\n` +
  `Cet export conserve le registre orbital et les définitions de reconnaissance V1. La progression régionale courante est détaillée dans [Régions et camps V2](REGIONS_ET_CAMPS_V2.md). Les preuves natives V1 restent rattachées à leurs empreintes enregistrées.\n\n` +
  `Export du 10 décembre 2026 depuis le registre réellement assemblé et ses sources de destinations, d’orbites et de visuels. Les nombres ci-dessous sont calculés par le générateur ; la validation d’intégrité du catalogue ne signale aucune erreur.\n\n` +
  `## Périmètre calculé\n\n` +
  `| Mesure | Nombre |\n|---|---:|\n` +
  [['Corps',counts.bodies],['Systèmes',counts.systems],['Secteurs',counts.sectors],['Planètes',counts.planets],['Lunes',counts.moons],
    ['Stations',counts.stations],['Ceintures',counts.asteroidBelts],['Géantes gazeuses',counts.gasGiants],['Anomalies',counts.anomalies],
    ['Chasses historiques',counts.historicHunts],['Destinations de reconnaissance',counts.reconnaissanceDestinations],
    ['Approches de reconnaissance',counts.reconnaissanceApproaches],['Familles de terrain',counts.terrainFamilies],
    ['Autres corps sans parcours de reconnaissance',counts.orbitalOnly],['Portraits sur atlas originaux',counts.atlasPortraits],
    ['Portraits historiques conservés',counts.historicalPortraits],['Symboles schématiques',counts.schematicSymbols]]
    .map(([label,value]) => `| ${label} | ${value} |`).join('\n') + '\n\n' +
  `Les **${counts.reconnaissanceDestinations} destinations de reconnaissance** proposent chacune une approche basse et une approche haute du même terrain : préparation d’un abri, relevés, retour puis embarquement. Elles sont distinctes des **${counts.historicHunts} chasses historiques** ; aucun nouveau contrat de chasse, trophée ou gain de campagne ne résulte automatiquement d’un relevé.\n\n` +
  `« Consultation orbitale » décrit ici l’absence de parcours de reconnaissance de surface. Les ports et services historiques du reste du jeu gardent leurs propres règles. Les ${counts.schematicSymbols} nouveaux objets sans portrait dédié utilisent un symbole de leur type ; le portrait d’un autre monde ne leur est pas attribué.\n\n` +
  `## Provenance et limites\n\n` + reconstruction.map(text => '- ' + text).join('\n') + '\n\n' +
  `## Couverture native enregistrée\n\n` +
  `Les tests de domaine construisent et valident les ${counts.reconnaissanceApproaches} approches. ${nativeSummary} Ces chiffres sont recalculés depuis les résultats détaillés de [native-scene-validation-v1.json](native-scene-validation-v1.json), puis confrontés aux identités du catalogue.\n\n` +
  `${nativeSourceStatement} Les empreintes enregistrées et courantes figurent dans le JSON du catalogue.\n\n` +
  nativeEvidence.limits.map(limit => '- ' + limit).join('\n') + '\n\n' +
  `## Identités complètes\n\n` +
  `Les ${rows.length} lignes correspondent à ${rows.length} identifiants uniques. Un tiret signifie qu’aucun profil de reconnaissance ou parent satellite ne s’applique à ce corps. Le JSON joint contient aussi les repères, relevés, écologies, routes, coordonnées et paramètres orbitaux complets.\n\n` +
  `| ID | Nom | Type | Système | Secteur | Rôle | Parent | Terrain | Site de reconnaissance | Visuel |\n` +
  `|---|---|---|---|---|---|---|---|---|---|\n` +
  rows.map(row => [row.bodyId,row.name,row.typeLabel,row.systemName,row.sectorName,row.roleLabel,
    row.parentBodyId,row.terrain,row.site,visualLabel(row)].map(escape).map(value => value).join(' | ')).map(line => '| ' + line + ' |').join('\n') + '\n\n' +
  `## Répartition par terrain\n\n| Terrain | Destinations | Approches |\n|---|---:|---:|\n` +
  [...new Set(rows.filter(row => row.terrain).map(row => row.terrain))].sort().map(terrain => {
    const group=rows.filter(row=>row.terrain===terrain);return `| ${terrain} | ${group.length} | ${group.reduce((n,row)=>n+row.routes.length,0)} |`;
  }).join('\n') + '\n\n' +
  `## Reproduction\n\nDepuis la racine du dépôt :\n\n\`\`\`sh\nnode docs/campagne/planetes-vivantes-20261210/export-catalogue-v1.mjs\n\`\`\`\n\n` +
  `Le générateur refuse un registre incohérent avant de produire le Markdown et [catalogue-planetaire-v1.json](catalogue-planetaire-v1.json). Les empreintes SHA-256 des six modules du catalogue et du rapport natif sont enregistrées dans le JSON, avec la comparaison des sources du moteur et du test. Le générateur ne lance aucun test et ne modifie pas les preuves.\n`;
await writeFile(new URL('CATALOGUE_ET_IDENTITES.md', import.meta.url), markdown);
console.log(JSON.stringify({ counts, rows: rows.length, integrityErrors: errors.length,
  nativeCoverage: { completed: nativeEvidence.completedApproaches, total: nativeEvidence.catalogueApproaches,
    worlds: nativeEvidence.fullyCompletedDestinations, terrains: nativeEvidence.terrainFamilies.length,
    matchesCurrentSources: nativeEvidence.matchesCurrentSources },
  outputs: ['CATALOGUE_ET_IDENTITES.md', 'catalogue-planetaire-v1.json'] }, null, 2));
