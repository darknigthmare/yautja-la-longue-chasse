import ts from 'typescript';

// Bounded local semantic check of the actual modified entry points and their
// imported source graph. The workflow retains its complete-project tsc gate.
const allTargets = [
  'app/game/GameClient.tsx', 'app/game/HuntCanvas.tsx', 'app/game/save.ts', 'app/game/types.ts',
  'app/game/CompanionQuartersScene.tsx', 'app/game/InsertionPlanPanel.tsx',
  'app/game/CampaignMainMenu.tsx', 'app/game/SuccessionReviewPanelV6.tsx',
  'app/game/systems/successionV6.ts', 'app/game/LifeMemoryV2.tsx',
  'app/game/HunterRigPreview.tsx', 'app/game/systems/heritageV152.ts',
  'app/game/CampaignFrontEnd.tsx', 'app/game/systems/campaignSlots.ts', 'app/game/systems/completeArchive.ts',
  'app/game/NurseryPrologueScreen.tsx', 'app/game/childhoodChapterRenderingV3.ts', 'app/game/childhoodRouteRenderingV5.ts',
  'app/game/systems/birthOriginsV1.ts', 'app/game/systems/childhoodChaptersV3.ts',
  'app/game/systems/childhoodGestureV4.ts', 'app/game/systems/childhoodRoutesV5.ts', 'app/game/systems/childhoodFieldV5.ts',
  'app/game/ApprenticeMentorshipPanelV2.tsx', 'app/game/ApprenticeTrialPanelV5.tsx', 'app/game/CompanionResidencePanel.tsx',
  'app/game/systems/apprenticeDepartureV3.ts', 'app/game/systems/apprenticeFieldDossierV3.ts',
  'app/game/systems/apprenticeMentorshipV2.ts', 'app/game/systems/apprenticeNativeV3.ts',
  'app/game/systems/apprenticeTrialProfilesV5.ts', 'app/game/systems/apprenticeTrialNativeV5.ts', 'app/game/systems/apprenticeTrialV5.ts',
  'app/game/systems/apprenticeTrialGuidanceV7.ts', 'app/game/ApprenticeTrialFieldHudV7.tsx',
  'tests/browser/apprentice-guidance-v7.fixture.tsx',
  'app/game/systems/companionResidence.ts', 'app/game/systems/huntInsertion.ts', 'app/game/systems/lifeActivitiesV2.ts',
  'app/game/systems/huntDepartureIdentityV5.ts',
  'app/game/EnforcerPursuitHuntV5.tsx', 'app/game/systems/enforcerPursuitV5.ts',
  'app/game/LifePathsPanelV1.tsx', 'app/game/GalacticChronologyPanelV1.tsx', 'app/game/systems/lifePathsV1.ts',
  'app/game/systems/apprenticeLifeReadoutV8.ts', 'app/game/systems/spaceRoutesV159.ts',
  'app/game/systems/galacticChronologyV1.ts', 'app/game/systems/chronologyArrivalClockV8.ts',
  'tests/browser/life-memory-v8.fixture.tsx',
];
const requestedScope = process.argv[2];
if (process.argv.length > 3 || requestedScope && !['--scope=v7', '--scope=v8', '--scope=v8-domain'].includes(requestedScope))
  throw Error('Supported optional scopes: --scope=v7, --scope=v8, --scope=v8-domain');
// V7 changes no domain/save schema outside these entry points. This bounded
// local pass is additional; the default V4–V8 check and the complete CI gate
// keep their original coverage when this option is not supplied.
const v8Targets = [
  'app/game/GameClient.tsx', 'app/game/save.ts', 'app/game/LifePathsPanelV1.tsx',
  'app/game/GalacticChronologyPanelV1.tsx',
  'app/game/systems/lifePathsV1.ts', 'app/game/systems/apprenticeLifeReadoutV8.ts',
  'app/game/systems/successionV6.ts', 'app/game/systems/spaceRoutesV159.ts',
  'app/game/systems/galacticChronologyV1.ts', 'app/game/systems/chronologyArrivalClockV8.ts',
  'tests/browser/life-memory-v8.fixture.tsx',
];
// An explicitly narrower fallback for a constrained local host. It cannot
// qualify GameClient or campaign persistence, and is never the CI gate.
const targets = requestedScope === '--scope=v8-domain'
  ? v8Targets.filter(file => !['app/game/GameClient.tsx', 'app/game/save.ts'].includes(file))
  : requestedScope === '--scope=v8' ? v8Targets : requestedScope === '--scope=v7' ? [
  'app/game/HuntCanvas.tsx', 'app/game/systems/apprenticeTrialNativeV5.ts',
  'app/game/systems/apprenticeTrialGuidanceV7.ts', 'app/game/ApprenticeTrialFieldHudV7.tsx',
  'tests/browser/apprentice-guidance-v7.fixture.tsx',
] : allTargets;
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
const ambient = parsed.fileNames.filter(file => file.endsWith('.d.ts'));
const program = ts.createProgram([...targets, ...ambient], { ...parsed.options, noEmit: true, incremental: false });
const host = { getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n' };
let errors = 0;
console.log(`Targeted TypeScript: ${targets.length} changed files; ${program.getSourceFiles().length} files in the imported graph.`);
console.log('Compiler options and ambient declarations come from the project tsconfig. Complete-project CI is a separate gate.');
if (requestedScope === '--scope=v8-domain') console.log('Narrow scope: GameClient.tsx and save.ts are not semantically checked by this pass.');
for (const file of targets) {
  const source = program.getSourceFile(file);
  if (!source) throw Error(`Missing target ${file}`);
  const diagnostics = [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
  errors += diagnostics.filter(item => item.category === ts.DiagnosticCategory.Error).length;
  console.log(`${file}: ${diagnostics.length} diagnostic(s)`);
  if (diagnostics.length) console.log(ts.formatDiagnostics(diagnostics, host));
  global.gc?.();
}
console.log(`Targeted errors: ${errors}`);
process.exitCode = errors ? 1 : 0;
