import { build } from "esbuild";
import { fileURLToPath } from "node:url";

// The production canvas now reaches the V264 pigment modules, whose imports
// are resolved by the application bundler. Use that same real module closure
// here; native Node strip-types does not resolve extensionless TS imports.
// ESM keeps the test realm's Image/document boundaries and exact draw receipts.
const bundle = await build({
  stdin: {
    contents: `export { chromaticCanvasSourceV113, chromaticCanvasDescriptorV113, prepareBiomaskTextureV113 } from "./hunterChromaticCanvasV113";
export { biomaskZoneColorsV148 } from "./hunterPieceZonesV148";`,
    resolveDir: fileURLToPath(new URL("../../app/game/", import.meta.url)), loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const runtime = await import("data:text/javascript;base64," +
  Buffer.from(bundle.outputFiles[0].text + "\n//# sourceURL=chromatic-canvas-runtime-v113.mjs").toString("base64"));
export const { chromaticCanvasSourceV113, chromaticCanvasDescriptorV113, prepareBiomaskTextureV113, biomaskZoneColorsV148 } = runtime;
