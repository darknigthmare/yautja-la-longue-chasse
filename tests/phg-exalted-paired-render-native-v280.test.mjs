import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(process.env.PHG_V280_SOURCE ?? root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, createEmptyHunterAssetBank, solvePlayerRigFrame, drawHunterLayeredParts,
    drawHunterHandWeapon, HUNTER_BIND_FRAME, HUNTER_BODY_PART_IDS, externalHunterFrames};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export * from './hunterRig';
  export * from './producedArsenal';
  export * from './modularWeapons';
  export * from './userHunterVariants';
  export {HunterRigPreview} from './HunterRigPreview';
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom", "react-dom/server"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, URL, document: {
    baseURI: "https://native-render-fixture.invalid/",
    // These dimensioned image stand-ins carry geometry, not pixel data. Use
    // the production no-context fallback while retaining the real draw calls.
    createElement(tag) {
      assert.equal(tag, "canvas");
      return { width: 0, height: 0, getContext(kind) { assert.equal(kind, "2d"); return null; } };
    },
  } });
const m = loaded.exports;
const MODEL = "exalted-dual-swords-phg";
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const image = (id, width = 256, height = 384) => ({ id, src: id, width, height, naturalWidth: width, naturalHeight: height });

function recorder() {
  let matrix = identity();
  const stack = [], draws = [];
  const context = new Proxy({ globalAlpha: 1, filter: "none",
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha, filter: this.filter }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; this.filter = saved.filter; },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const c = Math.cos(angle), s = Math.sin(angle); this.transform(c, s, -s, c, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(source, x, y, width = source.naturalWidth, height = source.naturalHeight) {
      draws.push({ id: source.id, alpha: this.globalAlpha, matrix: m.multiplyAffine(matrix,
        { a: width / source.naturalWidth, b: 0, c: 0, d: height / source.naturalHeight, e: x, f: y }) });
    },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
  }, { get(target, key) { return key in target ? target[key] : () => {}; } });
  return { context, draws };
}

function fixture({ model = MODEL, body = "native", facing = 1, pose = "idle", parts = true } = {}) {
  const save = m.defaultSave("2026-12-10T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", "sword"]; save.loadout.armorId = "scout"; save.loadout.gearIds = [];
  save.appearance.producedArsenalSelections = { sword: model };
  save.appearance.trophyAdornmentId = "none"; save.appearance.biomaskId = null;
  if (body !== "native") save.appearance = m.selectUserHunterPart(m.selectUserHunterVariant(save.appearance, body), "mask", null);
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.player.activeWeaponSlot = 1;
  const frame = m.solveHunterRig({ pose, facing, phase: .37, speed: pose === "run" ? 200 : 0 });
  m.externalHunterFrames.set(state, frame);
  const visual = m.producedArsenalVisualFor(save.appearance, "sword"), kit = m.modularWeaponKit(visual.id);
  const assets = m.createEmptyHunterAssetBank();
  assets.hunterProducedArsenal[visual.id] = image(visual.id, visual.width, visual.height);
  if (parts) for (const part of kit?.parts ?? []) assets.hunterProducedArsenal[part.src] =
    image(part.src, part.sourceRect.width, part.sourceRect.height);
  for (const id of m.HUNTER_BODY_PART_IDS) assets.hunterBodyParts[id] = image(id);
  for (const part of m.userHunterVariantParts(save.appearance)) assets.hunterUserVariants[part.id] = image(part.id);
  return { save, state, visual, kit, assets, frame, facing, pose, body };
}

function render(f) {
  const canvas = recorder();
  m.drawHunterLayeredParts(canvas.context, f.state, f.save.loadout, f.save.appearance, f.assets, .73);
  return canvas.draws;
}
function weaponDraws(f, draws) {
  return draws.filter(draw => draw.id === f.visual.id || f.kit?.parts.some(part => draw.id === part.src));
}
function closePoint(actual, expected, message, tolerance = .00001) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < tolerance,
    `${message}: ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
}
function markup(f, visibility = "all") {
  return renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: f.save.appearance,
    armorId: "scout", weaponIds: f.save.loadout.weaponIds, gearIds: [], rigFrame: f.frame,
    pose: f.pose, facing: f.facing, maskWorn: false, layerVisibility: visibility }));
}
function domMatrix(html, slot, part) {
  const layer = html.match(new RegExp(`<span\\b[^>]*data-rig-placement="${slot}"[^>]*><img\\b[^>]*>`));
  assert.ok(layer, `${slot}: native preview layer`);
  const [outer, img] = layer[0].split("><img");
  const transform = outer.match(/transform:translate\(([-\d.e]+)%, ([-\d.e]+)%\) matrix\(([^)]+)\)/);
  assert.ok(transform); const [a, b, c, d] = transform[3].split(",").map(Number);
  const percent = key => Number(img.match(new RegExp(`(?:[;" ])${key}:([-\\d.e]+)%`))?.[1]);
  return { matrix: m.multiplyAffine({ a, b, c, d, e: Number(transform[1]) * 256 / 100, f: Number(transform[2]) * 384 / 100 }, {
    a: percent("width") * 256 / 100 / part.sourceRect.width, b: 0, c: 0,
    d: percent("height") * 384 / 100 / part.sourceRect.height, e: percent("left") * 256 / 100, f: percent("top") * 384 / 100,
  }), z: Number(outer.match(/z-index:([-\d.]+)/)?.[1]) };
}


/** Source-piece z is local to the exact modular owner's stacking context. */
function modularOwnerDepth(html, slot, visual, modelId) {
  const ancestors = [];
  for (const [tag] of html.matchAll(/<\/?span\b[^>]*>/g)) {
    if (tag.startsWith("</")) { ancestors.pop(); continue; }
    if (tag.includes(`data-rig-placement="${slot}"`)) {
      const parent = [...ancestors].reverse().find(ancestor =>
        ancestor.includes("data-modular-visual=") || ancestor.includes("data-modular-model="));
      assert.ok(parent?.includes(`data-modular-visual="${visual.src}"`) &&
        parent.includes(`data-modular-model="${modelId}"`), slot + ": exact native modular owner");
      const depth = Number(parent.match(/z-index:([-\d.]+)/)?.[1]);
      assert.ok(Number.isInteger(depth), slot + ": integer owner depth");
      return depth;
    }
    ancestors.push(tag);
  }
  assert.fail(slot + ": native placement is missing");
}

test("the actual Exalted native renderer attaches one complete sword to each independently moving hand", () => {
  for (const body of ["native", "ref01-comic-blue-dreads"]) for (const facing of [-1, 1])
    for (const pose of ["idle", "run", "jump", "climb", "extract"]) {
      const f = fixture({ body, facing, pose, parts: false }), before = JSON.stringify(f.state);
      const draws = weaponDraws(f, render(f));
      assert.equal(draws.length, 2, `${body}/${facing}/${pose}: two actual weapon instances`);
      const frame = body === "native" ? f.frame : m.retargetUserHunterRigFrame(f.save.appearance, f.frame);
      const rear = m.transformPoint(frame.bones.handBack, { x: 2, y: 12 });
      const front = m.transformPoint(m.relativeBoneMatrix(frame, m.HUNTER_BIND_FRAME, "handFront"), f.visual.registration.rigPivot);
      closePoint(m.transformPoint(draws[0].matrix, f.visual.pivot), rear, "rear hilt stays inside its own hand");
      closePoint(m.transformPoint(draws[1].matrix, f.visual.pivot), front, "front hilt keeps its existing registration");
      assert.ok(Math.hypot(rear.x - front.x, rear.y - front.y) > 5, "the two bones never collapse to a duplicated front draw");
      for (const draw of draws) assert.equal(draw.alpha, .73);
      assert.equal(JSON.stringify(f.state), before, "rendering never changes damage, charges or the combat ledger");
    }
});

test("the Exalted back blade opens outward at rest and preserves that grip orientation throughout native arm motion", () => {
  for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "run"]) {
    const f = fixture({ facing, pose, parts: false }), rear = weaponDraws(f, render(f))[0];
    const grip = m.transformPoint(rear.matrix, f.visual.pivot);
    // Visible tip of the retained source; a different orientation must still
    // preserve that source's complete blade and its exact hand contact.
    const tip = m.transformPoint(rear.matrix, { x: 1710, y: 317 });
    const localTip = m.transformPoint(m.invertAffine(f.frame.bones.handBack), tip);
    assert.ok(localTip.x < -12 && localTip.y < -20,
      `${facing}/${pose}: the blade opens away from the back grip rather than retaining the front hand's orientation`);
    if (pose === "idle") {
      assert.ok((tip.x - grip.x) * facing < -12, `${facing}: the resting far blade opens outside the torso`);
      assert.ok(tip.y < grip.y - 20, `${facing}: its rising tip remains above the rear grip`);
    }
  }
});

test("both modular Exalted swords agree between the native canvas and menu preview in either facing", () => {
  for (const body of ["native", "ref01-comic-blue-dreads"]) for (const facing of [-1, 1]) for (const pose of ["idle", "run", "jump"]) {
    const f = fixture({ body, facing, pose }), draws = weaponDraws(f, render(f)), html = markup(f);
    assert.equal(draws.length, f.kit.parts.length * 2);
    assert.ok(!draws.some(draw => draw.id === f.visual.id), "complete modular parts replace both masters");
    for (const part of f.kit.parts) {
      const instances = draws.filter(draw => draw.id === part.src); assert.equal(instances.length, 2);
      for (const [index, slot] of ["produced-weapon-sword-back", "produced-weapon-sword"].entries()) {
        const dom = domMatrix(html, `${slot}-${part.id}`, part);
        for (const key of ["a", "b", "c", "d", "e", "f"]) assert.ok(Math.abs(dom.matrix[key] - instances[index].matrix[key]) < .0005,
          `${body}/${facing}/${pose}/${slot}/${part.id}/${key}: same source-pixel registration`);
        assert.equal(dom.z, Math.round(part.z), "source pieces retain their exact integer order inside the owner");
        assert.equal(modularOwnerDepth(html, `${slot}-${part.id}`, f.visual, f.kit.modelId), index === 0 ? 24 : 49,
          "each complete sword keeps its own body depth, including custom torsos at z=25");
      }
    }
  }
});

test("the rear sword is occluded by its own hand and torso while the front hand covers its front hilt", () => {
  for (const body of ["native", "ref01-comic-blue-dreads"]) {
    const f = fixture({ body, parts: false }), draws = render(f);
    const blades = draws.flatMap((draw, index) => draw.id === f.visual.id ? [index] : []);
    assert.equal(blades.length, 2);
    const bodyId = slot => body === "native" ? slot : `${body}-${slot}`;
    const torso = draws.findIndex(draw => draw.id === bodyId("torso"));
    const rearHand = draws.findLastIndex(draw => draw.id === bodyId("hand-back"));
    const frontHand = draws.findLastIndex(draw => draw.id === bodyId("hand-front"));
    assert.ok(blades[0] < rearHand, "rear fingers cover the rear hilt");
    assert.ok(blades[0] < torso && torso < blades[1], "torso occludes the far sword, not the near sword");
    assert.ok(blades[1] < frontHand, "front fingers cover the front hilt");
  }
});

test("preview split passes retain the rig's grip-hand visibility for both Exalted swords", () => {
  const f = fixture();
  const near = markup(f, "near"), far = markup(f, "far"), grip = markup(f, "grip");
  for (const part of f.kit.parts) {
    for (const slot of ["produced-weapon-sword", "produced-weapon-sword-back"]) {
      assert.ok(grip.includes(`data-rig-placement="${slot}-${part.id}"`));
      assert.ok(!near.includes(`data-rig-placement="${slot}-${part.id}"`));
      assert.ok(!far.includes(`data-rig-placement="${slot}-${part.id}"`));
    }
  }
});

test("a partial modular load falls back to two masters without mixing duplicated blade parts", () => {
  const f = fixture(); delete f.assets.hunterProducedArsenal[f.kit.parts.at(-1).src];
  const draws = weaponDraws(f, render(f));
  assert.deepEqual(draws.map(draw => draw.id), [f.visual.id, f.visual.id]);
});

test("single swords stay single and both Exalted hands yield to an actual medicomp treatment", () => {
  const single = fixture({ model: "bad-blood-deluxe-sword-neca", parts: false });
  assert.equal(single.visual.id, "bad-blood-deluxe-sword-neca");
  assert.equal(weaponDraws(single, render(single)).length, 1);
  for (const body of ["native", "ref01-comic-blue-dreads"]) {
    const f = fixture({ body }); f.state.player.medicompTreatment = { phase: "preparation", remainingSeconds: .5, interrupted: false };
    assert.equal(weaponDraws(f, render(f)).length, 0, "medical work suppresses both held instances together");
  }
});
