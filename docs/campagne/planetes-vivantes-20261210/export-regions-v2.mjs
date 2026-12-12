import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const project = fileURLToPath(new URL('../../../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: project, contents: `
export * from './app/game/systems/planetaryDestinationsV1';
export * from './app/game/systems/planetaryRegionsV2';
export * from './app/game/systems/planetaryExpeditionV2';
export { validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rows = [];
// This constructs definitions through legal domain transitions. The generated
// success objects only unlock the next definition; they are not native play evidence.
for (const destination of api.PLANETARY_DESTINATIONS_V1.filter(d => d.access === 'survey-expedition')) {
  const owner = 'region-catalogue-export-v2'; let journal;
  for (const region of api.planetaryRegionsV2(destination.bodyId)) {
    const routes = [];
    for (const routeId of ['low', 'high']) {
      const start = api.beginPlanetaryExpeditionV2(journal, owner, { bodyId: destination.bodyId, regionId: region.id, routeId });
      if (!start.accepted) throw new Error(start.message);
      const level = api.buildPlanetaryExpeditionLevelV2(start.state.active);
      const errors = api.validateHuntCustomLevelV1(level);
      if (errors.length) throw new Error(region.id + '/' + routeId + ': ' + errors.join(', '));
      routes.push({ routeId, levelId: level.id, worldWidth: level.world.width, floorY: level.world.floorY,
        spawn: level.world.spawn, extraction: level.world.extraction, platforms: level.world.platforms,
        climbables: level.world.climbables, backdrop: level.backdrop,
        objectiveIds: level.authoredScene.objectives.map(o => o.id),
        allowReturnExtraction: level.authoredScene.allowReturnExtraction === true,
        extractionObjectiveId: level.authoredScene.extractionObjectiveId, props: level.authoredScene.props.length });
      const finish = api.settlePlanetaryExpeditionV2(start.state, owner, start.state.active.runId, {
        missionId: level.world.missionId, outcome: 'success', elapsedSeconds: 120,
        completedObjectiveIds: [...level.authoredScene.objectives.map(o => o.id), level.authoredScene.extractionObjectiveId],
      });
      if (!finish.accepted) throw new Error(finish.message);
      journal = finish.state;
    }
    rows.push({ ...region, bodyName: destination.name, routes });
  }
}
const paths = ['app/game/systems/planetaryRegionsV2.ts', 'app/game/systems/planetaryExpeditionV2.ts',
  'app/game/systems/planetaryDestinationsV1.ts', 'app/game/huntCustomBackdropV1.ts',
  'app/game/systems/huntCustomLevelV1.ts', 'app/game/systems/huntAuthoredObjectivesV1.ts',
  'app/game/systems/planetarySceneCheckpointV1.ts'];
const sourceSha256 = Object.fromEntries(await Promise.all(paths.map(async path => [path,
  createHash('sha256').update(await readFile(new URL('../../../' + path, import.meta.url))).digest('hex')])));
const counts = { worlds: new Set(rows.map(r => r.bodyId)).size, regions: rows.length,
  surfaces: rows.filter(r => r.kind === 'surface').length, interiors: rows.filter(r => r.kind === 'interior').length,
  routes: rows.reduce((n, r) => n + r.routes.length, 0), terrainFamilies: new Set(rows.map(r => r.terrain)).size };
const report = { schemaVersion: 2, generator: 'export-regions-v2.mjs', sourceSha256, counts,
  scope: 'Validated definitions, not execution evidence. Three parameterized regions per world, using twelve terrain families.',
  nativeEvidence: 'native-scene-validation-v2.json',
  logistics: { maxCachesPerWorld: 3, kitsPerReturnedCache: 1, kitsPerCamp: 1, installationSeconds: 8,
    establishedShelterSeconds: 2, knownShelterSeconds: 4, campArrivalX: 720, landingX: 160,
    medicalRestoration: false, weaponSupplies: false, campaignCurrency: false }, rows };
await writeFile(new URL('catalogue-regions-v2.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
const cell = text => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ');
let md = '# Régions et camps — catalogue V2\n\n' +
  `Export calculé : **${counts.worlds} mondes, ${counts.regions} régions, ${counts.routes} voies, ${counts.interiors} intérieurs**. ` +
  'Les douze familles de terrain fournissent des recettes paramétrées ; ce comptage ne représente pas 120 décors dessinés indépendamment.\n\n' +
  'La première région conserve le nom du relevé V1. Une extraction réussie ouvre la suivante. La troisième comporte un plafond solide, une entrée et un retour par le même porche ; sa zone de pose reste dehors. Les trois régions sont des sorties distinctes.\n\n' +
  '## Matériel et camps\n\n' +
  'Chaque région contient une cache créditée une seule fois après extraction. Les deux voies partagent cette cache. Un kit réservé est consommé à la confirmation de son installation dans l’abri (8 s). Une réservation inutilisée est libérée à la clôture ; un camp installé reste établi même après abandon. Lors des revisites, il permet une arrivée plus proche et une vérification de l’abri en 2 s. Trois camps au maximum par monde.\n\n' +
  'Les kits ne soignent pas, ne rechargent pas les armes et ne versent pas de monnaie. Le dépôt libre d’objets, les réparations, le commerce local, les PNJ, la faune propre et les compagnons dans ces nouvelles régions restent à produire.\n\n' +
  '## Les trois régions de chaque monde\n\n| Monde | Terrain | Région 1 | Région 2 | Région 3 : intérieur |\n|---|---|---|---|---|\n';
for (let i = 0; i < rows.length; i += 3) {
  const [a,b,c] = rows.slice(i,i+3);
  md += '| ' + [a.bodyName,a.terrain,a.name,b.name,c.name].map(cell).join(' | ') + ' |\n';
}
md += '\n## Preuves distinctes\n\n' +
  'Le JSON conserve les identités, seuils, dimensions, plateformes, grimpe et objectifs de chaque voie. Le générateur valide les définitions. Les extractions de cette génération sont des objets de déverrouillage de catalogue ; elles ne sont jamais annoncées comme des parcours joués.\n\n' +
  'Les parcours physiques et les reprises sont consignés séparément dans [native-scene-validation-v2.json](native-scene-validation-v2.json). Les contrôles navigateur et les images sont sous `art-verification/v2/`. Les rapports V1 restent les preuves de leur version d’origine.\n';
await writeFile(new URL('REGIONS_ET_CAMPS_V2.md', import.meta.url), md);
console.log(JSON.stringify(counts));
