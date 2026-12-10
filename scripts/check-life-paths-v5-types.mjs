import ts from 'typescript';

// Bounded local semantic check of the actual modified entry points and their
// imported source graph. The workflow retains its complete-project tsc gate.
const targets = [
  'app/game/GameClient.tsx', 'app/game/HuntCanvas.tsx', 'app/game/save.ts', 'app/game/types.ts',
  'app/game/CompanionQuartersScene.tsx',
  'app/game/CampaignFrontEnd.tsx', 'app/game/systems/campaignSlots.ts', 'app/game/systems/completeArchive.ts',
  'app/game/NurseryPrologueScreen.tsx', 'app/game/childhoodChapterRenderingV3.ts', 'app/game/childhoodRouteRenderingV5.ts',
  'app/game/systems/birthOriginsV1.ts', 'app/game/systems/childhoodChaptersV3.ts',
  'app/game/systems/childhoodGestureV4.ts', 'app/game/systems/childhoodRoutesV5.ts', 'app/game/systems/childhoodFieldV5.ts',
  'app/game/ApprenticeMentorshipPanelV2.tsx', 'app/game/ApprenticeTrialPanelV5.tsx', 'app/game/CompanionResidencePanel.tsx',
  'app/game/systems/apprenticeDepartureV3.ts', 'app/game/systems/apprenticeFieldDossierV3.ts',
  'app/game/systems/apprenticeMentorshipV2.ts', 'app/game/systems/apprenticeNativeV3.ts',
  'app/game/systems/apprenticeTrialProfilesV5.ts', 'app/game/systems/apprenticeTrialNativeV5.ts', 'app/game/systems/apprenticeTrialV5.ts',
  'app/game/systems/companionResidence.ts', 'app/game/systems/huntInsertion.ts', 'app/game/systems/lifeActivitiesV2.ts',
  'app/game/systems/huntDepartureIdentityV5.ts',
  'app/game/EnforcerPursuitHuntV5.tsx', 'app/game/systems/enforcerPursuitV5.ts',
];
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
const ambient = parsed.fileNames.filter(file => file.endsWith('.d.ts'));
const program = ts.createProgram([...targets, ...ambient], { ...parsed.options, noEmit: true, incremental: false });
const host = { getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n' };
let errors = 0;
console.log(`Targeted TypeScript: ${targets.length} changed files; ${program.getSourceFiles().length} files in the imported graph.`);
console.log('Compiler options and ambient declarations come from the project tsconfig. Complete-project CI is a separate gate.');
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
