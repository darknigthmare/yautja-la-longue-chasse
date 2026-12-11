import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const gameClientUrl = new URL("../app/game/GameClient.tsx", import.meta.url);
const pitCanvasUrl = new URL("../app/game/PitCanvas.tsx", import.meta.url);

function eagerImportModules(source) {
  const file = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  return new Set(file.statements.filter(ts.isImportDeclaration).filter(declaration => {
    const clause = declaration.importClause;
    if (!clause) return true; // Side-effect imports execute the module.
    if (clause.isTypeOnly) return false;
    if (clause.name) return true;
    const bindings = clause.namedBindings;
    return !bindings || !ts.isNamedImports(bindings) || bindings.elements.length === 0 ||
      bindings.elements.some(element => !element.isTypeOnly);
  }).map(declaration => declaration.moduleSpecifier.text));
}


function lazyFactoryFor(source, componentName) {
  const file = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = file.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .filter(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === componentName);
  assert.equal(declarations.length, 1, componentName + " must have one declaration");
  const initializer = declarations[0].initializer;
  assert(initializer && ts.isCallExpression(initializer) &&
    ts.isPropertyAccessExpression(initializer.expression) &&
    ts.isIdentifier(initializer.expression.expression) &&
    initializer.expression.expression.text === "React" && initializer.expression.name.text === "lazy",
  componentName + " must be initialized by React.lazy");
  assert.equal(initializer.arguments.length, 1);
  const factory = initializer.arguments[0];
  assert(ts.isArrowFunction(factory) || ts.isFunctionExpression(factory), "React.lazy needs a deferred factory");
  assert.equal(factory.parameters.length, 0);
  return { file, factory };
}

function factoryImports(file, factory) {
  const modules = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      assert.equal(node.arguments.length, 1);
      assert(ts.isStringLiteral(node.arguments[0]), "Lazy scene imports remain statically resolvable");
      modules.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  }
  visit(factory);
  return modules;
}

/** Run the actual loader body with a controlled module promise. The fixture
 * stands for the module namespace; it never replaces the decoder's gameplay.
 */
function controlledHuntFactory(source, loadHuntModule) {
  const { file, factory } = lazyFactoryFor(source, "HuntCanvas");
  assert.deepEqual(factoryImports(file, factory), ["./HuntCanvas"]);
  const transformed = ts.transform(factory, [context => {
    const visit = node => {
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
        return ts.factory.createCallExpression(ts.factory.createIdentifier("loadHuntModule"), undefined, []);
      return ts.visitEachChild(node, visit, context);
    };
    return node => ts.visitNode(node, visit);
  }]);
  let expression;
  try { expression = ts.createPrinter().printNode(ts.EmitHint.Expression, transformed.transformed[0], file); }
  finally { transformed.dispose(); }
  const compiled = ts.transpileModule("const factory = (" + expression + ");", {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  return new Function("loadHuntModule", `
    let readCompanionDeathsFromCanvasV4 = null;
    ${compiled}
    return { factory, publishedDecoder: () => readCompanionDeathsFromCanvasV4 };
  `)(loadHuntModule);
}

test("TSX import inspection permits types but rejects multiline and side-effect eager modules", () => {
  const imports = eagerImportModules(`
    import type { Props } from "./PitCanvas";
    import { type WrapperProps } from "./PitExperienceV79";
    import {
      Selection
    } from "./PitExperienceV79";
    import "./PitCanvas";
    import type { RegionProps } from "./HomeworldRegionV68";
    import { type RegionProps, Region } from "./HomeworldRegionV68";
    const Canvas = React.lazy(() => import("./HuntCanvas"));
  `);
  assert.deepEqual([...imports].sort(), ["./HomeworldRegionV68", "./PitCanvas", "./PitExperienceV79"]);
  assert.equal(eagerImportModules('import type { Props } from "./PitCanvas";').size, 0);
  assert.equal(eagerImportModules('import { type Props } from "./PitExperienceV79";').size, 0);
});

function hasLazyModuleLoader(source, componentName, moduleName) {
  const file = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = file.statements.filter(ts.isVariableStatement).flatMap(statement =>
    statement.declarationList.declarations).filter(declaration =>
    ts.isIdentifier(declaration.name) && declaration.name.text === componentName);
  if (declarations.length !== 1) return false;
  const initializer = declarations[0].initializer;
  if (!initializer || !ts.isCallExpression(initializer) || initializer.arguments.length !== 1) return false;
  const callee = initializer.expression;
  if (!ts.isPropertyAccessExpression(callee) || !ts.isIdentifier(callee.expression) ||
      callee.expression.text !== "React" || callee.name.text !== "lazy") return false;
  const loader = initializer.arguments[0];
  if (!ts.isArrowFunction(loader) && !ts.isFunctionExpression(loader)) return false;
  function unwrap(expression) {
    while (expression && (ts.isParenthesizedExpression(expression) || ts.isAwaitExpression(expression)))
      expression = expression.expression;
    return expression;
  }
  function importsModule(expression) {
    const call = unwrap(expression);
    return !!call && ts.isCallExpression(call) && call.expression.kind === ts.SyntaxKind.ImportKeyword &&
      call.arguments.length === 1 && ts.isStringLiteral(call.arguments[0]) && call.arguments[0].text === moduleName;
  }
  if (!ts.isBlock(loader.body)) return importsModule(loader.body);
  const importedBindings = new Set();
  for (const statement of loader.body.statements) {
    if (ts.isVariableStatement(statement) && (statement.declarationList.flags & ts.NodeFlags.Const)) {
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name) && importsModule(declaration.initializer))
          importedBindings.add(declaration.name.text);
    }
    if (ts.isReturnStatement(statement)) {
      const returned = unwrap(statement.expression);
      return importsModule(returned) || !!returned && ts.isIdentifier(returned) && importedBindings.has(returned.text);
    }
  }
  return false;
}

test("lazy module inspection accepts the async decoder bridge and rejects preloaded or unrelated modules", () => {
  for (const loader of [
    '() => import("./HuntCanvas")',
    'async () => { const scene = await import("./HuntCanvas"); readDeaths = scene.readCompanionDeathsV4; return scene; }',
  ]) assert.equal(hasLazyModuleLoader(`const HuntCanvas = React.lazy(${loader});`, "HuntCanvas", "./HuntCanvas"), true);

  for (const source of [
    'const ready = import("./HuntCanvas"); const HuntCanvas = React.lazy(() => ready);',
    'const HuntCanvas = import("./HuntCanvas");',
    'const HuntCanvas = React.lazy(async () => { const scene = await import("./OtherCanvas"); return scene; });',
    'const HuntCanvas = React.lazy(() => { const later = () => import("./HuntCanvas"); return import("./OtherCanvas"); });',
  ]) assert.equal(hasLazyModuleLoader(source, "HuntCanvas", "./HuntCanvas"), false, source);

  const eagerSource = 'import HuntCanvasModule from "./HuntCanvas"; const HuntCanvas = React.lazy(() => Promise.resolve(HuntCanvasModule));';
  assert.equal(hasLazyModuleLoader(eagerSource, "HuntCanvas", "./HuntCanvas"), false);
  assert.equal(eagerImportModules(eagerSource).has("./HuntCanvas"), true);
});

test("GameClient lazily loads every heavyweight game surface", async () => {
  const source = await readFile(gameClientUrl, "utf8");
  const eagerModules = eagerImportModules(source);

  const huntFactory = lazyFactoryFor(source, "HuntCanvas");
  assert.deepEqual(factoryImports(huntFactory.file, huntFactory.factory), ["./HuntCanvas"]);
  assert(hasLazyModuleLoader(source, "HuntCanvas", "./HuntCanvas"),
    "HuntCanvas must import and return its native module inside the React.lazy loader");
  assert.match(
    source,
    /const ShipHub = React\.lazy\(\(\) => import\("\.\/ShipHub"\)\)/,
  );
  assert.doesNotMatch(source, /import HuntCanvas from "\.\/HuntCanvas"/);
  assert.doesNotMatch(source, /import ShipHub from "\.\/ShipHub"/);
  assert(!eagerModules.has("./HuntCanvas"));
  assert(!eagerModules.has("./ShipHub"));
  for (const componentName of [
    "PitCanvas",
    "PitNarrativeTrials",
    "GalaxyMapPanel",
    "ShipInterior25D",
    "TrophyWorkshop",
    "EnemyBestiaryV8",
    "HomeworldHub",
    "Mausoleum",
    "HomeworldExpedition",
    "GlassDesertExpedition",
    "JusticePanel",
    "ClanChroniclePanel",
    "NurseryPrologueScreen",
    "YouthTrainingScreen",
    "FirstTracksSoloV66",
    "FirstHuntSoloV67",
    "FirstHuntSoloV68",
    "FirstHuntSoloV69", "FirstHuntSoloV70",
    "HomeworldPassageV67",
    "HomeworldRegionV68",
    "GameReserveV66",
    "ClanWarPanelV85",
    "WarpEpochsPanelV165",
    "RecentSpriteLibraryV85",
    "QueenHuntPanelV163",
  ]) {
    const moduleName = componentName === "PitCanvas" ? "PitExperienceV79" : componentName;
    assert.match(
      source,
      new RegExp(
        `const ${componentName} = React\\.lazy\\(\\(\\) => import\\("\\.\\/${moduleName}"\\)\\)`,
      ),
    );
    assert.doesNotMatch(
      source,
      new RegExp(`import ${componentName} from "\\.\\/${componentName}"`),
    );
    for (const forbidden of new Set([componentName, moduleName])) {
      assert(!eagerModules.has(`./${forbidden}`), `${forbidden} must not be imported eagerly`);
    }
  }
  assert.match(
    source,
    /const CatalogueHunterBrowser = React\.lazy\(\(\) =>[\s\S]*?default: module\.CatalogueHunterBrowser/,
  );
  assert(!eagerModules.has("./CatalogueHunterBrowser"));
  assert.equal(source.match(/<ShipHub/g)?.length, 2);
  assert.equal(source.match(/<HuntCanvas/g)?.length, 1);
  assert.equal(source.match(/<PitCanvas/g)?.length, 1);
  assert.equal(source.match(/<PitNarrativeTrials/g)?.length, 1);
  // Check the actual loading boundary of every asynchronous surface instead
  // of a historical total that becomes stale when another screen is added.
  const file = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const lazyNames = new Set(file.statements.filter(ts.isVariableStatement).flatMap(statement =>
    statement.declarationList.declarations.filter(declaration => declaration.initializer &&
      ts.isCallExpression(declaration.initializer) && declaration.initializer.expression.getText(file) === "React.lazy")
      .map(declaration => declaration.name.getText(file))));
  const renders = new Set();
  function inspect(node, ancestors = []) {
    const element = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
    const name = element?.tagName.getText(file);
    if (lazyNames.has(name)) {
      renders.add(name);
      assert(ancestors.some(parent => ts.isJsxElement(parent) &&
        ["Suspense", "React.Suspense"].includes(parent.openingElement.tagName.getText(file))),
      `${name} must render inside a Suspense boundary`);
    }
    ts.forEachChild(node, child => inspect(child, [...ancestors, node]));
  }
  inspect(file);
  for (const name of lazyNames) assert(renders.has(name), `${name} has a mounted asynchronous screen`);
  assert.match(
    source,
    /className="loading-mark" role="status" aria-live="polite"/,
  );
});


test("HuntCanvas publishes its recovery decoder only after its deferred module resolves", async () => {
  const source = await readFile(gameClientUrl, "utf8");
  let resolveModule, imports = 0;
  const modulePromise = new Promise(resolve => { resolveModule = resolve; });
  const controlled = controlledHuntFactory(source, () => { imports++; return modulePromise; });
  assert.equal(imports, 0, "Creating the lazy factory must not start a scene import");
  assert.equal(controlled.publishedDecoder(), null);
  const pending = controlled.factory();
  assert.equal(imports, 1, "Mounting starts exactly one scene import");
  assert.equal(controlled.publishedDecoder(), null, "An unresolved module cannot publish a decoder");
  const decoder = () => assert.fail("The factory publishes the decoder without executing it");
  const component = () => assert.fail("The factory returns a module without mounting its component");
  const scene = { default: component, readCompanionDeathsV4: decoder };
  resolveModule(scene);
  assert.strictEqual(await pending, scene, "React.lazy must receive the original namespace and default component");
  assert.strictEqual(controlled.publishedDecoder(), decoder, "Recovery uses the decoder exported by that same module");

  const failure = new Error("controlled scene import failure");
  const rejected = controlledHuntFactory(source, () => Promise.reject(failure));
  await assert.rejects(rejected.factory(), error => error === failure);
  assert.equal(rejected.publishedDecoder(), null, "A failed import cannot install a fabricated recovery decoder");
});

test("THE PIT terminal results stay isolated from campaign rewards", async () => {
  const [gameClientSource, pitCanvasSource] = await Promise.all([
    readFile(gameClientUrl, "utf8"),
    readFile(pitCanvasUrl, "utf8"),
  ]);
  const callbackStart = gameClientSource.indexOf("const recordPitMatch");
  const callbackEnd = gameClientSource.indexOf("const recordPitRunTransition", callbackStart);
  assert.ok(callbackStart >= 0 && callbackEnd > callbackStart);
  const callbackSource = gameClientSource.slice(callbackStart, callbackEnd);

  assert.match(callbackSource, /loadPitSave/);
  assert.match(callbackSource, /applyPitResult/);
  assert.match(callbackSource, /writePitSave/);
  assert.match(callbackSource, /expectedOwnerSaveCreatedAt/);
  assert.match(callbackSource, /id: result\.resultId/);
  assert.match(callbackSource, /withPitWriteLock\(\{/);
  const lockStart = gameClientSource.indexOf("function withPitWriteLock");
  const lockEnd = gameClientSource.indexOf("export default function GameClient", lockStart);
  assert.ok(lockStart >= 0 && lockEnd > lockStart);
  const lockSource = gameClientSource.slice(lockStart, lockEnd);
  assert.match(lockSource, /navigator\.locks/);
  assert.match(lockSource, /runWithFallbackLease/);
  assert.match(lockSource, /\.write-lock/);
  assert.match(callbackSource, /pitSaveStorageKey/);
  assert.doesNotMatch(callbackSource, /applyMissionResult|writeSaveWithStatus/);
  assert.match(gameClientSource, /onMatchComplete=\{recordPitMatch\}/);
  assert.match(gameClientSource, /clearPitSave\(previousOwnerSaveCreatedAt\)/);

  assert.match(
    pitCanvasSource,
    /playbackReplay \|\|[^;]*combat\.phase !== "match-over"/,
  );
  assert.match(pitCanvasSource, /reportedMatchFrameRef\.current !== null/);
  assert.match(pitCanvasSource, /leftRoundsWon: combat\.fighters\[0\]\.roundsWon/);
  assert.doesNotMatch(pitCanvasSource, /applyMissionResult|writeSaveWithStatus/);
});
