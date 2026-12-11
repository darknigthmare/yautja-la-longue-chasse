import { build } from "esbuild";
import { R as Base } from "./isles-shot-runtime-v3.mjs";
export { flatMap, freeWorld, freeRules, reverseRules, reverseSource, living, T, idleFree, idleReverse } from "./isles-shot-runtime-v3.mjs";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesMaterialStrikeV6';
  export * from './app/game/isles/islesFaunaV1';
  export * from './app/game/isles/islesHunterSupportV268';
  export { defaultSave } from './app/game/save';
  export { DEFAULT_SHIP_ID } from './app/game/shipCatalogue';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false,
platform: "node", format: "esm", logLevel: "silent" });
const Extra = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
export const R = { ...Base, ...Extra };
