import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/fps/fpsGripGestureV1';
  export { drawFpsHandsV1, resolveFpsHandsLayoutV1, projectFpsHandsPointV1 } from './app/game/fps/fpsHandsV1';
  export { fpsHandsDiagnosticsV1 } from './app/game/fps/fpsHandsDiagnosticsV1';`,
  resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const { observeFpsGripV1: observe, clearFpsGripV1: clear, sampleFpsGripV1: sample,
  resolveFpsHandsLayoutV1: layout, projectFpsHandsPointV1: project, drawFpsHandsV1: paint,
  fpsHandsDiagnosticsV1: inspect } = await import("data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64"));

const resting = { kind: "weapon", id: "wristblades", state: "folded" };
const long = { kind: "weapon", id: "rifle", modelId: "broken-tusk-rifle-neca" };
const bow = { kind: "weapon", id: "yautja-bow" };
const thrown = { kind: "weapon", id: "shuriken", modelId: "alpha-bone-shuriken" };
const gear = { kind: "gear", id: "netgun" };
const appearance = family => ({ presetId: "jungle-hunter", armorStyleId: family === "avp" ? "avp" : "classic",
  bodyMorphId: family === "feral" ? "feral" : "classic" });
const frame = (activeItem, seconds, extra) => ({ appearance: appearance("classic"),
  weaponId: activeItem.kind === "weapon" ? activeItem.id : resting.id, modelId: activeItem.modelId,
  activeItem, held: true, seconds, charge: 0, attack: 0, bladeExtension: 0, ...extra });
function equip(after = long) {
  const owner = {};
  observe(owner, frame(after === resting ? gear : resting, 0));
  const gesture = observe(owner, frame(after, 1));
  return (elapsed, extra) => frame(after, 1 + elapsed, { gesture, ...extra });
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " != " + b);

test("only committed selections and possession affect the gesture on the simulation clock", () => {
  const owner = {};
  assert.equal(observe(owner, frame(resting, 0)), null);
  assert.equal(observe(owner, frame({ ...resting, state: "extended" }, .2)), null);
  const event = observe(owner, frame(long, 1));
  assert.equal(event.trigger, "equip");
  assert.equal(observe(owner, frame(long, 1.17)), event);
  assert.equal(observe(owner, frame(long, 1.17)), event);
  assert.equal(observe({}, frame(long, 1.17)), null);
  assert.equal(observe(owner, frame(long, 1.48)), null);
  assert.equal(observe(owner, frame({ ...long, modelId: "emissary-neca-rifle" }, 2)).trigger, "equip");
  assert.equal(observe(owner, frame(gear, 1)), null);
  clear(owner);
  assert.equal(observe(owner, frame(long, 2)), null);
  assert.equal(observe(owner, frame(resting, 2.1), true), null);
  assert.equal(observe(owner, frame(long, 2.2)), null);
  assert.deepEqual(owner, {});
});

test("cycling slots during withdrawal never displays the unsighted intermediate item", () => {
  const owner = {};
  observe(owner, frame(resting, 0));
  observe(owner, frame(long, 1));
  const gesture = observe(owner, frame(gear, 1.05));
  assert.equal(gesture.startedAt, 1);
  assert.equal(gesture.selected, gear);
  const first = inspect(frame(gear, 1.05, { gesture }), 640, 480);
  assert.match(first.foreground.src, /classic-rest/);
  const second = inspect(frame(gear, 1.38, { gesture }), 640, 480);
  assert.equal(second.foreground.src, inspect(frame(gear, 1.38), 640, 480).foreground.src);
  assert.equal(observe(owner, frame(gear, 1.48)), null);
});

test("aim, active combat, treatment, ceremonies and reduced motion interrupt without replay", () => {
  for (const extra of [{ aim: { locked: true } }, { targetingPose: { phase: "searching" } },
    { attack: .4 }, { charge: .5 }, { medicalAction: { kind: "medicomp" } },
    { immersion: { kind: "rite" } }, { immersion: { kind: "memory" } }, { surface: { reducedMotion: true } }]) {
    const owner = {};
    observe(owner, frame(resting, 0));
    const gesture = observe(owner, frame(long, 1));
    const stopped = frame(long, 1.2, { ...extra, gesture });
    assert.equal(sample(stopped, 640, 480), null);
    assert.equal(observe(owner, stopped), null);
    assert.equal(observe(owner, frame(long, 1.21)), null);
  }
  assert.equal(sample(equip()(.22, { activeItem: resting }), 640, 480), null);
});

test("a departed last item does not reappear before possession actually returns", () => {
  const owner = {};
  observe(owner, frame(thrown, 0));
  const departure = observe(owner, frame(thrown, 1, { held: false, attack: .1 }));
  assert.equal(departure.trigger, "release");
  for (const dt of [0, .04, .15, .26, .31, .32]) {
    const current = frame(thrown, 1 + dt, { held: false, attack: .2 });
    current.gesture = observe(owner, current);
    const plan = layout(current, 640, 480);
    assert.equal(plan.foreground, null);
    assert.equal(plan.items.length, 0);
    if (dt === .15) assert.deepEqual(plan.gesture.poses, { left: "open", right: "open" });
    if (dt === .32) assert.equal(current.gesture, null);
  }
  assert.equal(sample(frame(thrown, 1.1, { gesture: departure }), 640, 480), null);
  const recovery = observe(owner, frame(thrown, 2));
  assert.equal(recovery.trigger, "recover");
  assert.equal(layout(frame(thrown, 2.1, { gesture: recovery }), 640, 480).foreground, null);
  assert.ok(layout(frame(thrown, 2.31, { gesture: recovery }), 640, 480).foreground);
  assert.equal(observe(owner, frame(thrown, 2.38)), null);
});

test("independent finger closures match the selected hand tasks", () => {
  const grip = (item, dt) => sample(equip(item)(dt), 640, 480);
  assert.deepEqual(grip(long, .192).poses, { left: "open", right: "open" });
  assert.deepEqual(grip(long, .234).poses, { left: "open", right: "pinch" });
  assert.deepEqual(grip(long, .266).poses, { left: "pinch", right: "grip" });
  assert.deepEqual(grip(long, .297).poses, { left: "grip", right: "grip" });
  assert.deepEqual(grip(gear, .266).poses, { left: "open", right: "grip" });
  assert.deepEqual(grip(resting, .266).poses, { left: "open", right: "fist" });
  assert.equal(grip(bow, .234).lead, "left");
  assert.deepEqual(grip(bow, .266).poses, { left: "grip", right: "pinch" });
});

test("atlas contacts stay registered and all sleeve cuts remain below the viewport", () => {
  const distinct = new Set();
  for (const family of ["classic", "avp", "feral"]) {
    for (const item of [resting, long, bow, { kind: "weapon", id: "wrist-shield", state: "extended" }]) {
      const current = equip(item);
      for (const [width, height] of [[320, 568], [390, 638], [640, 480], [1280, 720]]) {
        for (let i = 106; i < 326; i += 5) {
          const plan = layout(current(i / 1000, { appearance: appearance(family) }), width, height);
          assert.equal(plan.items.length, 0);
          assert.equal(plan.foreground, null);
          for (const port of [plan.left, plan.right]) {
            const { art, quad } = port;
            assert.equal(port.artSource, "gesture-atlas");
            assert.equal(art.family, family);
            assert.equal(art.side, port.side);
            assert.equal(art.pose, plan.gesture.poses[port.side]);
            distinct.add(art.src + ":" + art.crop.join(","));
            for (const point of port.cutBoundary) assert.ok(project(point, plan.camera).y >= height + 3);
            for (const name of ["wrist", "grip"]) {
              const [u, v] = art[name];
              for (const axis of ["x", "y", "z"]) {
                const a = quad[0][axis];
                near(port[name][axis], a + (quad[1][axis] - a) * u + (quad[3][axis] - a) * v);
              }
            }
          }
        }
      }
    }
  }
  assert.equal(distinct.size, 24);
});

test("changing finger cells keeps wrist placement continuous and the final registration unchanged", () => {
  const current = equip(), transition = (.22 + .46 * .49) * .48;
  const before = inspect(current(transition - 1e-7), 640, 480);
  const after = inspect(current(transition + 1e-7), 640, 480);
  assert.notDeepEqual(before.right.crop, after.right.crop);
  const a = before.right.wrist, b = after.right.wrist;
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < .001);
  for (const [dt, item] of [[.06, resting], [.40, long]]) {
    const drawing = inspect(current(dt), 640, 480);
    const settled = inspect(frame(item, 1 + dt), 640, 480).foreground;
    const drop = drawing.gesture.dropPixels;
    assert.ok(drop > 0);
    assert.equal(drawing.foreground.src, settled.src);
    near(drawing.foreground.transform.translateY, settled.transform.translateY + drop);
    for (const side of ["left", "right"]) {
      near(drawing.foreground.hands[side].wrist.x, settled.hands[side].wrist.x);
      near(drawing.foreground.hands[side].wrist.y, settled.hands[side].wrist.y + drop);
    }
  }
  assert.deepEqual(inspect(current(.48), 640, 480), inspect(frame(long, 1.48), 640, 480));
});

test("painter uses two measured atlas crops, falls back to the selected view while loading", () => {
  const calls = [], canvas = { width: 640, height: 480 };
  const ctx = new Proxy({ canvas, drawImage: (...args) => calls.push(args) },
    { get: (target, key) => key in target ? target[key] : () => {} });
  const pose = equip()(.234), plan = layout(pose, 640, 480);
  const pixels = (src, width, height) => ({ src, naturalWidth: width, naturalHeight: height, complete: true });
  const atlas = plan.left.art;
  const result = paint(ctx, pose, src => src === atlas.src ? pixels(src, atlas.width, atlas.height) : null);
  assert.equal(result.foregroundDrawn, false);
  assert.deepEqual(calls.map(call => call.slice(1, 5)), [plan.left.art.crop, plan.right.art.crop]);
  calls.length = 0;
  const fg = layout(frame(long, 1.234), 640, 480).foreground;
  const fallback = paint(ctx, pose, src => src === fg.src ? pixels(src, fg.width, fg.height) : null);
  assert.equal(fallback.foregroundDrawn, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0].src, fg.src);
});
