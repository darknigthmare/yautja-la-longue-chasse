import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";

/** Inspect actual JSX boundaries without depending on formatting or obsolete
 * data attributes. Callback execution retains every production guard; only
 * React setters and external I/O observations are supplied by each test. */
export function boardingSourceContractV14(file = "app/game/ShipBoardingV1.tsx") {
  const source = fs.readFileSync(file, "utf8");
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const all = [];
  function visit(node) { all.push(node); ts.forEachChild(node, visit); }
  visit(tree);
  function variable(name) {
    const node = all.find(node => ts.isVariableDeclaration(node) &&
      (node.name.getText(tree) === name || ts.isArrayBindingPattern(node.name) &&
        node.name.elements[0]?.getText(tree) === name));
    assert.ok(node?.initializer, `production binding ${name} in ${file}`);
    return node.initializer;
  }
  function evaluate(expression, bindings = {}) {
    const code = ts.transpileModule(`(${expression})`, { fileName: file,
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
    return runInNewContext(code, bindings);
  }
  function elements(tag) {
    return all.filter(node => (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
      node.tagName.getText(tree) === tag).map(node => {
      const props = new Map(), spreads = [];
      for (const prop of node.attributes.properties) {
        if (ts.isJsxSpreadAttribute(prop)) { spreads.push(prop.expression.getText(tree)); continue; }
        const value = prop.initializer;
        props.set(prop.name.getText(tree), !value ? "true" : ts.isStringLiteral(value)
          ? JSON.stringify(value.text) : value.expression?.getText(tree));
      }
      return { props, spreads };
    });
  }
  return {
    source, elements, evaluate,
    initializer: name => variable(name).getText(tree),
    callback(name, bindings) {
      const node = variable(name);
      const expression = ts.isCallExpression(node) ? node.arguments[0] : node;
      assert.ok(ts.isArrowFunction(expression) || ts.isFunctionExpression(expression), name);
      return evaluate(expression.getText(tree), bindings);
    },
    stateValue(name, bindings) {
      const node = variable(name);
      assert.ok(ts.isCallExpression(node) && node.expression.getText(tree) === "useState", name);
      const initial = node.arguments[0];
      assert.ok(initial, name);
      const value = evaluate(initial.getText(tree), bindings);
      return typeof value === "function" ? value() : value;
    },
  };
}

let nativeRuntime;
/** Bundle the unmodified native engine once per test process. No movement,
 * combat, world, save or return helper is replaced with a successful stub. */
export function boardingNativeRuntimeV14() {
  nativeRuntime ??= (async () => {
    const { build } = await import("esbuild");
    const canvasPath = path.resolve("app/game/HuntCanvas.tsx");
    const source = fs.readFileSync(canvasPath, "utf8");
    const built = await build({ stdin: {
      contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
        export { makeGameState, beginBoardingDecisionV13, beginBoardingReturnV13,
          boardingDecisionReportV13, captureCheckpoint, stepHuntCustomTerrainV1 };
        export { defaultSave } from "./save";
        export { createIntegratedShipBoardingV14 } from "./systems/shipBoardingLayoutV14";
        export { shipBoardingOutcomeV1 } from "./systems/shipBoardingV1";
        export { prepareBoardingReturnV2, prepareBoardingEscapeV2 } from "./systems/shipBoardingResolutionV2";
        export { createHuntTerrainStateV1 } from "./systems/huntCustomRuntimeV1";
      `,
      resolveDir: path.dirname(canvasPath), sourcefile: canvasPath, loader: "tsx",
    }, bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
    loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
    const mod = { exports: {} };
    runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports,
      require: createRequire(import.meta.url),
      document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
    const r = mod.exports;
    const save = r.defaultSave("2026-12-08T10:00:00.000Z");
    const ship = r.createIntegratedShipBoardingV14({ direction: "attack",
      shipClassId: "escorte-coloniale", seed: 42, approach: "stealth" });
    assert.equal(ship.errors.length, 0);
    function make() {
      const state = r.makeGameState(ship.mission, save.loadout, save.inventory, "hunter", save.appearance,
        false, false, ship.encounterRun, save.exploration, undefined, undefined, undefined,
        ship.level, undefined, ship.captivesV10);
      state.nativeBoardingV13 = true;
      return state;
    }
    function plan(state, decision = "withdraw") {
      const report = r.boardingDecisionReportV13(state, ship.mission, "hunter");
      const base = r.shipBoardingOutcomeV1(report, "attack");
      const args = [ship.briefing.decks, 42, "stealth", base.hostileAlertsV2 ?? 0, base.exitVitalsV2,
        base.survivingHostilesV3 ?? [], base.exitPositionV3, 100, report.boardingWorldHazardsV5,
        report.boardingHazardElapsedV5, base.boardingCrewWitnessV6, report.boardingWorldGeometryV7,
        base.boardingCaptivesWitnessV10];
      return decision === "sabotage"
        ? r.prepareBoardingEscapeV2(args[0], args[1], "overload", ...args.slice(2))
        : r.prepareBoardingReturnV2(...args);
    }
    return { r, save, ship, make, plan };
  })();
  return nativeRuntime;
}
