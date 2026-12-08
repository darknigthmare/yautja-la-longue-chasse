/** Strict diagnostics for this continuation's TypeScript entrypoints.
 * Uses the repository options and real dependencies; not a full repository tsc. */
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const targets = [
  'app/game/ClanShipHub.tsx', 'app/game/ClanShipInterior.tsx',
  'app/game/GameClient.tsx', 'app/game/HuntCanvas.tsx',
  'app/game/FieldSupplyCaseV3.tsx', 'app/game/FieldSupplyPanelV3.tsx',
  'app/game/HuntSupportFacilityPanelV2.tsx', 'app/game/HuntSupportFacilitySceneV2.tsx',
  'app/game/fieldSupplyCampaignV3.ts', 'app/game/huntSupportCampaignV2.ts',
  'app/game/huntSupportFacilitiesArtV2.ts', 'app/game/huntFieldGadgetBridgeV1.ts',
  'app/game/save.ts', 'app/game/types.ts', 'app/game/systems/activeHuntSave.ts',
  'app/game/systems/clanShipDocking.ts', 'app/game/systems/clanShipInterior.ts',
  'app/game/systems/houndLeashV1.ts', 'app/game/systems/fieldSupplyV3.ts',
  'app/game/systems/huntSupportFacilitiesV2.ts',
  'scripts/qa-hunt-support-facilities-v2.client.tsx',
];
const configPath = path.join(root, 'tsconfig.json');
const config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
const hash = file => createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex');
const hashes = Object.fromEntries(targets.map(file => [file, hash(file)]));
const program = ts.createProgram([...targets.map(file => path.join(root, file)),
  path.join(root, 'node_modules/next/types/global.d.ts')], { ...parsed.options, noEmit: true, incremental: false });
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()];
for (const target of targets) {
  const file = program.getSourceFile(path.join(root, target));
  if (!file) throw new Error(`Missing typecheck target: ${target}`);
  diagnostics.push(...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file));
  console.log(`Checked ${target}`);
}
const changed = targets.filter(file => hash(file) !== hashes[file]);
const result = {
  status: diagnostics.length || changed.length ? 'FAIL' : 'PASS_SCOPED',
  scope: 'Syntactic and semantic diagnostics of all 21 modified TypeScript entrypoints with real dependencies and repository compiler options. Not a full repository tsc or production build.',
  typescript: ts.version, strict: parsed.options.strict,
  targets, sourceSha256: hashes, changedDuringCheck: changed,
  resolvedSourceFiles: program.getSourceFiles().length,
  diagnostics: diagnostics.map(diagnostic => ({
    code: diagnostic.code,
    file: diagnostic.file ? path.relative(root, diagnostic.file.fileName) : null,
    line: diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : null,
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
  })),
};
const output = path.resolve(process.argv[2] ?? path.join(root, 'docs/gameplay/hunt-support-continuation-v3-types.json'));
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, sourceFiles: result.resolvedSourceFiles, diagnostics: result.diagnostics }, null, 2));
if (result.status !== 'PASS_SCOPED') process.exitCode = 1;
