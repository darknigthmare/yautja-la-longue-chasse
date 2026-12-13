import { build } from "esbuild";
import { fileURLToPath } from "node:url";

// Keep the real livery/pigment/canvas dependency closure. Native strip-types
// does not resolve its extensionless TS imports; production uses a bundler.
const bundle = await build({
  stdin: {
    contents: `export { gauntletRigSpriteV139, GAUNTLET_RIG_REGISTRATION_V139, gauntletRigColorsV139,
  isGauntletRigSpriteV139, gauntletRigArmFitMatrixV139, gauntletFrontArmMatrixV145 } from "./gauntletRigSpritesV139";
export { loadGauntletRigPartV141 } from "./gauntletMissionVisualV141";
export { HUNTER_EQUIPMENT_V3, HUNTER_GAUNTLET_HINGE, HUNTER_GAUNTLET_FIT_BY_MORPH,
  HUNTER_WRISTBLADE_REGISTRATION, hunterWristbladeRegistrationMatrix, hunterShoulderPlateMatrixV145,
  hunterGreaveMatrixV145, HUNTER_ARMOR_KEEP_CLIP_V145 } from "../hunterVisuals";
export { registeredHunterVisionPartV269, withHunterVisionPartV269 } from "../hunterVisionV269";`,
    resolveDir: fileURLToPath(new URL("../../app/game/systems/", import.meta.url)), loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const runtime = await import("data:text/javascript;base64," +
  Buffer.from(bundle.outputFiles[0].text + "\n//# sourceURL=gauntlet-visual-runtime-v141.mjs").toString("base64"));
export const { gauntletRigSpriteV139, GAUNTLET_RIG_REGISTRATION_V139, gauntletRigColorsV139,
  isGauntletRigSpriteV139, gauntletRigArmFitMatrixV139, gauntletFrontArmMatrixV145, loadGauntletRigPartV141,
  HUNTER_EQUIPMENT_V3, HUNTER_GAUNTLET_HINGE, HUNTER_GAUNTLET_FIT_BY_MORPH,
  HUNTER_WRISTBLADE_REGISTRATION, hunterWristbladeRegistrationMatrix, hunterShoulderPlateMatrixV145,
  hunterGreaveMatrixV145, HUNTER_ARMOR_KEEP_CLIP_V145, registeredHunterVisionPartV269,
  withHunterVisionPartV269 } = runtime;
