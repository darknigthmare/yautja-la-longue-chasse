import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { after, test } from "node:test";
import { build } from "esbuild";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "hunter-projectile-weapon-skins-v6-"));
after(() => rm(temporary, { recursive: true, force: true }));
const outfile = join(temporary, "projectile-dependencies.mjs");
await build({
  stdin: { contents: [
    'export * from "./app/game/hunterRig.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export * from "./app/game/hunterEquipmentColors.ts";',
    'export * from "./app/game/hunterWeaponSkinsV5.ts";',
    'export { normalizeHunterChromaticsV113 } from "./app/game/hunterChromaticsV113.ts";',
    'export * from "./app/game/modularWeapons.ts";',
    'export * from "./app/game/systems/phgCrossboltV282.ts";',
    'export { hunterEffectIsMuzzleV258 } from "./app/game/hunterMuzzleFlashV258.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", outfile, logLevel: "silent",
});
const api = await import(pathToFileURL(outfile).href);
const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["applyAffine", "drawHunterProjectilePayloadV276"];
const declarations = names.map(name => {
  const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(declaration, `actual production function ${name} exists`);
  return declaration.getText(ast);
});
const compiled = ts.transpileModule(declarations.join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const plain = value => JSON.parse(JSON.stringify(value));
const initialMatrix = () => ({ a: 1.2, b: 0, c: 0, d: .9, e: 4, f: -3 });

// Exercise the actual projectile painter with the real production catalog,
// modular solver and palette owners. Only the pixel compositor and Canvas API
// are observed boundaries; these checks do not claim new image/art validation.
function painter() {
  const colors = [], draws = [], operations = [], stack = [];
  let matrix = initialMatrix();
  const context = {
    globalAlpha: .65,
    save() { stack.push({ matrix, alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; },
    transform(a,b,c,d,e,f) { matrix = api.multiplyAffine(matrix, { a,b,c,d,e,f }); },
    translate(x,y) { this.transform(1,0,0,1,x,y); },
    rotate(angle) { this.transform(Math.cos(angle),Math.sin(angle),-Math.sin(angle),Math.cos(angle),0,0); },
    scale(x,y) { this.transform(x,0,0,y,0,0); },
    drawImage(image, ...args) { draws.push({ image, args, matrix: { ...matrix }, alpha: this.globalAlpha }); },
    beginPath() {},
    arc(...args) { operations.push({ kind: "arc", args }); },
    fill() { operations.push({ kind: "fill", color: this.fillStyle }); },
    moveTo(...args) { operations.push({ kind: "moveTo", args }); },
    lineTo(...args) { operations.push({ kind: "lineTo", args }); },
    stroke() { operations.push({ kind: "stroke", color: this.strokeStyle }); },
  };
  const runtime = runInNewContext(`${compiled}\n({${names.join(",")}})`, {
    ...api,
    nativeHunterColorCanvasSource(image, options) {
      colors.push({ src: image.src, options: plain(options) });
      return options.colors ? { ...image, painted: true } : null;
    },
  });
  return { ...runtime, context, colors, draws, operations,
    assertRestored() {
      assert.equal(stack.length, 0);
      assert.deepEqual(matrix, initialMatrix());
      assert.equal(context.globalAlpha, .65);
    } };
}

const appearance = () => ({
  presetId: "custom", bodyMorphId: "classic", skinId: "jungle", biomaskId: "jungle",
  dreadStyleId: "classic", dreadTintId: "obsidian", armorStyleId: "classic", armorTintId: "gunmetal",
  trophyAdornmentId: "none", chromaticsV113: api.normalizeHunterChromaticsV113({}),
  producedArsenalSelections: { "yautja-bow": "dek-bow-badlands" },
  weaponSkinsV5: { "yautja-bow": "clan-ochre", "plasma-caster": "field-patina" },
});
const state = () => ({ elapsed: 2.75, player: { height: 194, aiming: false, aimAngle: 0 } });
const projectile = (extra = {}) => ({
  weaponId: "yautja-bow", weaponModelId: "dek-bow-badlands", hostile: false,
  x: 312, y: 145, velocityX: 120, velocityY: -28, radius: 3, color: "#11aaff",
  returning: false, spentPickup: false, ...extra,
});
const visual = api.producedArsenalVisualFor(appearance(), "yautja-bow");
assert.equal(visual.id, "dek-bow-badlands");
const kit = api.modularWeaponKit(visual.id);
assert.ok(kit, "the published Dek bow has an actual modular kit");
const projectileParts = api.solveModularWeapon(kit).filter(({ part }) => part.role === "projectile");
assert.deepEqual(projectileParts.map(({ part }) => part.id), ["bolt-rear", "bolt-front"]);
const assets = () => ({ hunterProducedArsenal: Object.fromEntries(kit.parts.map(part => [part.src, {
  src: part.src, naturalWidth: part.sourceRect.width, naturalHeight: part.sourceRect.height,
}])) });
function render(a, payload, bank = assets()) {
  const result = painter(), game = state(), before = JSON.stringify({ a, payload, game });
  result.drawHunterProjectilePayloadV276(result.context, game, a, bank, payload);
  assert.equal(JSON.stringify({ a, payload, game }), before, "rendering cannot mutate appearance or projectile motion");
  result.assertRestored();
  return result;
}
const geometry = draws => draws.map(({ image, ...draw }) => ({ ...draw, src: image.src,
  width: image.naturalWidth, height: image.naturalHeight }));

test("the actual Dek modular bolts retain their weapon skin in flight and as recoverable spent pickups", () => {
  const a = appearance();
  for (const payload of [projectile(), projectile({ velocityX: -87, velocityY: 19 }),
    projectile({ spentPickup: true, velocityX: 0, velocityY: 0 })]) {
    const baseline = render({ ...a, weaponSkinsV5: undefined }, payload);
    const painted = render(a, payload);
    assert.equal(painted.colors.length, 2);
    assert.equal(painted.draws.length, 2);
    for (const call of painted.colors) {
      assert.deepEqual(call.options.colors, api.hunterWeaponSkinV5("clan-ochre").colors);
      assert.equal(call.options.channel, "armor");
      assert.deepEqual(call.options.chromatics, a.chromaticsV113);
    }
    assert.ok(painted.draws.every(draw => draw.image.painted === true));
    assert.deepEqual(geometry(painted.draws), geometry(baseline.draws), "skin retains each native source size, matrix and alpha");
    assert.deepEqual(painted.draws.map(draw => draw.image.src), projectileParts.map(({ part }) => part.src));
  }
});

test("manual weapon pigment, finish and light remain authoritative on both actual modular bolts", () => {
  const a = appearance();
  a.piecesV146 = { weapons: { primary: "#224466", secondary: null, accent: null, light: "#667788", finish: "matte" } };
  const rendered = render(a, projectile());
  assert.equal(rendered.colors.length, 2);
  for (const { options } of rendered.colors) {
    assert.equal(options.colors.primary, "#224466");
    assert.equal(options.colors.secondary, api.hunterWeaponSkinV5("clan-ochre").colors.secondary);
    assert.equal(options.colors.accent, api.hunterWeaponSkinV5("clan-ochre").colors.accent);
    assert.equal(options.colors.light, "#667788");
    assert.equal(options.colors.finish, "matte");
  }
});

test("explicit no-skin and inherited weapon colors retain unpainted source objects without another weapon's skin", () => {
  for (const weaponSkinsV5 of [{ "yautja-bow": null, "plasma-caster": "clan-ochre" }, { "plasma-caster": "clan-ochre" }]) {
    const bank = assets(), result = render({ ...appearance(), weaponSkinsV5 }, projectile(), bank);
    assert.equal(result.draws.length, 2);
    for (const draw of result.draws) assert.equal(draw.image, bank.hunterProducedArsenal[draw.image.src]);
    assert.ok(result.colors.every(call => call.options.colors === null));
  }
});

test("hostile shots never acquire the player's modular bow or its cosmetic palette", () => {
  const result = render(appearance(), projectile({ hostile: true }));
  assert.equal(result.colors.length, 0);
  assert.equal(result.draws.length, 0);
  assert.deepEqual(result.operations.find(operation => operation.kind === "fill"), { kind: "fill", color: "#11aaff" });
});

test("a missing modular projectile image preserves the existing fallback without drawing half the bolt", () => {
  const bank = assets();
  delete bank.hunterProducedArsenal[projectileParts[0].part.src];
  const result = render(appearance(), projectile(), bank);
  assert.equal(result.draws.length, 0);
  assert.equal(result.colors.length, 0);
  assert.equal(result.operations.filter(operation => operation.kind === "arc").length, 1);
});

test("the existing monobloc disc keeps its skin, native registration and alpha outbound, returning and on the ground", () => {
  const model = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "smart-disc" &&
    !entry.visuals.some(candidate => candidate.role === "effect") &&
    !api.modularWeaponKit(entry.defaultAssetId));
  assert.ok(model, "real nonmodular disc model available");
  const a = appearance();
  a.producedArsenalSelections["smart-disc"] = model.id;
  a.weaponSkinsV5["smart-disc"] = "tempered-steel";
  const disc = api.producedArsenalVisualFor(a, "smart-disc");
  const bank = { hunterProducedArsenal: { [disc.id]: { src: disc.src, naturalWidth: disc.width, naturalHeight: disc.height } } };
  for (const flags of [{}, { returning: true }, { spentPickup: true, velocityX: 0, velocityY: 0 }]) {
    const payload = projectile({ weaponId: "smart-disc", weaponModelId: model.id, ...flags });
    const baseline = render({ ...a, weaponSkinsV5: undefined }, payload, bank);
    const painted = render(a, payload, bank);
    assert.equal(painted.colors.length, 1);
    assert.deepEqual(painted.colors[0].options.colors, api.hunterWeaponSkinV5("tempered-steel").colors);
    assert.deepEqual(geometry(painted.draws), geometry(baseline.draws));
  }
});
