#!/usr/bin/env node
/** Strict semantic diagnostics for the 8 December consolidation follow-up.
 * The targets are explicit: this is not a full-repository build or tsc claim. */
import ts from "typescript";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const availableTargets = [
  "app/game/systems/shipBoardingCampaignSettlementV15.ts",
  "app/game/systems/huntScoutV1.ts",
  "app/game/systems/huntScoutTargetV4.ts",
  "app/game/systems/houndTrackingV4.ts",
  "app/game/huntSupportArtV1.ts",
  "app/game/huntHoundTrackingBridgeV4.ts",
  "app/game/huntHoundMotionV4.ts",
  "app/game/huntHoundArtV1.ts",
  "app/game/houndLeashRenderingV1.ts",
  "app/game/HuntScoutTargetV4.tsx",
  "app/game/HuntScoutOrdersV1.tsx",
  "app/dev/face-fx/lab.tsx",
  "app/game/BiomaskAudioCaptureHudV270.tsx",
  "app/game/ConservationPanelV112.tsx",
  "app/game/EarthCongoVoiceBank.tsx",
  "app/game/EarthFieldPanel.tsx",
  "app/game/GameClient.tsx",
  "app/game/HuntCanvas.tsx",
  "app/game/HuntRitesMenuV77.tsx",
  "app/game/HunterRigPreview.tsx",
  "app/game/IslesModeV1.tsx",
  "app/game/ModularWeaponInspector.tsx",
  "app/game/ProducedArsenalSection.tsx",
  "app/game/ReserveHuntCommandV1.tsx",
  "app/game/ReserveHuntFieldV2.tsx",
  "app/game/ReserveHuntTacticalMapV2.tsx",
  "app/game/ReserveHuntTerrainMapV2.tsx",
  "app/game/biomaskOpticsV270.ts",
  "app/game/biomaskStealthEffectsV267.ts",
  "app/game/huntFacePerformance.ts",
  "app/game/hunterCloakCanvas.ts",
  "app/game/isles/islesFieldcraftV268.ts",
  "app/game/isles/islesHunterPresentationV269.ts",
  "app/game/isles/islesNetClientV1.ts",
  "app/game/isles/islesRealtimeV1.ts",
  "app/game/isles/islesRemoteAudioV270.ts",
  "app/game/isles/islesRemoteHunterV269.ts",
  "app/game/isles/islesRenderResourcesV270.ts",
  "app/game/isles/islesRoomV1.ts",
  "app/game/isles/islesSceneV1.ts",
  "app/game/isles/islesVocalProtocolV270.ts",
  "app/game/modularWeaponInspection.ts",
  "app/game/modularWeapons.ts",
  "app/game/save.ts",
  "app/game/systems/anatomyHarvestV112.ts",
  "app/game/systems/biomaskAudioCaptureV270.ts",
  "app/game/systems/companionMasteryV22.ts",
  "app/game/systems/companionResidence.ts",
  "app/game/systems/earthCongoVoice.ts",
  "app/game/systems/harvestInventoryV112.ts",
  "app/game/systems/huntBloodV270.ts",
  "app/game/systems/huntFieldPresentationV112.ts",
  "app/game/systems/huntRitesRuntimeV77.ts",
  "app/game/systems/huntRitualPresentationV270.ts",
  "app/game/systems/medicompPresentationV270.ts",
  "app/game/systems/modularWeaponActionPreview.ts",
  "app/game/systems/modularWeaponMeleePose.ts",
  "app/game/systems/playerProstheticsCombatV1.ts",
  "app/game/systems/playerProstheticsV1.ts",
  "app/game/systems/reserveHuntSimulationV1.ts",
  "app/game/systems/reserveHuntSimulationV2.ts",
  "app/game/systems/reserveHuntTacticsV1.ts",
  "app/game/systems/reserveHuntV1.ts",
  "app/game/systems/reserveHuntWorldsV2.ts",
  "app/game/systems/ritesOfHuntV77.ts",
  "app/game/systems/sceneAudio.ts",
  "app/game/systems/weaponModelGameplay.ts",
  "app/game/systems/yautjaVocalAudio.ts",
  "app/game/types.ts",
  "app/game/userHunterColors.ts",
  "tests/browser/biomask-audio-v270.fixture.tsx",
  "tests/browser/hunt-feedback-v270.fixture.tsx",
  "tests/browser/isles-vocal-peer-v270.fixture.ts",
  "tests/browser/modular-weapons.fixture.tsx",
  "tests/browser/reserve-hunt-v2.fixture.tsx",
  "tests/browser/yautja-audio-v270.fixture.ts",
  "tests/browser/yautja-effects-lifecycle-v270.fixture.tsx"
];
// Optional explicit file arguments permit isolated checks under constrained memory.
// Every requested file is still checked strictly against its actual dependencies.
const requestedTargets = process.argv.slice(2);
if (requestedTargets.some(file => !availableTargets.includes(file))) throw Error("Unknown consolidation target");
const targets = requestedTargets.length ? [...new Set(requestedTargets)] : availableTargets;
const configPath = path.join(root, "tsconfig.json");
const config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent({ ...config.config,
  files: [...targets, "node_modules/next/types/global.d.ts"], include: [], exclude: [],
  compilerOptions: { ...config.config.compilerOptions, incremental: false, plugins: [], allowJs: false,
    types: ["node", "react", "react-dom"], typeRoots: [path.join(root, "node_modules/@types")] },
}, ts.sys, root, undefined, configPath);
const hash = file => createHash("sha256").update(readFileSync(path.join(root, file))).digest("hex");
const sourceSha256 = Object.fromEntries(targets.map(file => [file, hash(file)]));
const program = ts.createProgram(parsed.fileNames, parsed.options);
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics()];
for (const target of targets) {
  const file = program.getSourceFile(path.join(root, target));
  if (!file) throw Error("Missing target " + target);
  diagnostics.push(...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file));
  console.log("Checked " + target);
}
const changedDuringCheck = targets.filter(file => hash(file) !== sourceSha256[file]);
const result = {
  status: diagnostics.length || changedDuringCheck.length ? "FAIL" : "PASS",
  strict: parsed.options.strict, typescript: ts.version, targets, sourceSha256, changedDuringCheck,
  sourceFiles: program.getSourceFiles().length,
  diagnostics: diagnostics.map(d => ({ code: d.code, file: d.file ? path.relative(root, d.file.fileName) : null,
    line: d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null,
    message: ts.flattenDiagnosticMessageText(d.messageText, "\n") })),
  scope: "Strict syntax and semantics for the listed consolidation targets, resolving real dependencies. Not a complete repository tsc or production build.",
};
const output = path.resolve(process.env.YAUTJA_INTEGRATION_TYPE_OUTPUT ?? path.join(root, "outputs/reprise-20261208/typescript.json"));
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ status: result.status, checkedFiles: targets.length, diagnostics: result.diagnostics, changedDuringCheck }, null, 2));
process.exitCode = result.status === "PASS" ? 0 : 1;

