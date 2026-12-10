import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {runInNewContext} from "node:vm";
import ts from "typescript";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readSource = (relativePath) =>
  readFile(resolve(projectRoot, relativePath), "utf8");

test("V18 secondary claims are wired from kill through checkpoint and success result", async () => {
  const source = await readSource("app/game/HuntCanvas.tsx");

  assert.match(source, /regularTrophyDrops: RegularTrophyDrop\[\]/);
  assert.match(source, /regularTrophyDrops: state\.regularTrophyDrops\.map/);
  assert.match(source, /regularTrophyDrops: checkpoint\.regularTrophyDrops\.map/);
  assert.match(source, /const trophy = enemyTrophyGameplayForEnemyId\(enemy\.archetype\)/);
  assert.match(source, /\.\.\.trophyHarvestPoint\(enemy\)/);
  assert.match(source, /syncSecondaryTrophyAnchorsV111/);
  assert.match(source, /definitionId: trophy\.id/);
  assert.match(source, /sourceEnemyId: enemy\.archetype/);
  assert.match(source, /createTrophyRitual\([\s\S]*nearbyDrop[\s\S]*,\s*3,\s*\)/);
  // Execute the current result's claim projection. A physical retreat may
  // return collected secondary cargo, but cannot award the unfinished boss.
  const tree = ts.createSourceFile('HuntCanvas.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const result = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'resultFor');
  assert(result);
  const projections = [];
  const visit = node => {
    if (ts.isPropertyAssignment(node) && node.name.getText(tree) === 'trophyClaims') projections.push(node.initializer);
    ts.forEachChild(node, visit);
  };
  visit(result); assert.equal(projections.length, 1);
  const projection = projections[0].getText(tree);
  const state = { trophyClaim: { id: 'boss' }, regularTrophyDrops: [
    { collected: true, claim: { id: 'collected-secondary' } },
    { collected: false, claim: { id: 'uncollected-secondary' } },
  ] };
  const claims = (outcome, cargoDelivered) => runInNewContext('(' + projection + ')', { state, outcome, cargoDelivered });
  assert.deepEqual(Array.from(claims('success', true), claim => claim.id), ['boss', 'collected-secondary']);
  assert.deepEqual(Array.from(claims('abandoned', true), claim => claim.id), ['collected-secondary']);
  for (const outcome of ['success', 'abandoned', 'failed']) assert.equal(claims(outcome, false).length, 0);
  assert.notEqual(claims('success', true)[1], state.regularTrophyDrops[0].claim, 'The return receives a copied secondary claim');
});

test("V18 claims have a visible Canvas object, trophy-wall art and workshop preview", async () => {
  const [canvas, client, workshop] = await Promise.all([
    readSource("app/game/HuntCanvas.tsx"),
    readSource("app/game/GameClient.tsx"),
    readSource("app/game/TrophyWorkshop.tsx"),
  ]);

  assert.match(canvas, /assets\.enemyTrophies\[drop\.claim\.definitionId\]/);
  assert.match(canvas, /drop\.name\.toUpperCase\(\).*?\[E\]/s);
  assert.match(client, /enemyTrophyGameplayForDefinitionId\(trophy\.definitionId\)/);
  assert.match(client, /enemyTrophyGameplayForEnemyId\(trophy\.sourceEnemyId\)/);
  assert.match(client, /trophyImageUrl=\{trophyWorkshop\.trophyImageUrl\}/);
  assert.match(workshop, /trophyImageUrl\?: string/);
  assert.match(workshop, /Prise physique en cours de préparation/);
});

test("full QA rebuilds and audits the V18 gameplay derivatives", async () => {
  const packageData = JSON.parse(await readSource("package.json"));
  assert.equal(
    packageData.scripts["enemy-trophies:gameplay-build"],
    "node scripts/build-enemy-trophy-gameplay-v18.mjs",
  );
  assert.equal(
    packageData.scripts["enemy-trophies:gameplay-audit"],
    "node scripts/audit-enemy-trophy-gameplay-v18.mjs",
  );
  assert.match(packageData.scripts.qa, /enemy-trophies:gameplay-build/);
  assert.match(packageData.scripts.qa, /enemy-trophies:gameplay-audit/);
});
