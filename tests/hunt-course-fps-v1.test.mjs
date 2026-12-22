/** Danger zones of hunts 4 to 8 in the subjective view: nothing may hurt unseen. */
import test from "node:test";
import assert from "node:assert/strict";
import { huntCourseVolumesV1, huntCourseWarningsV1 } from "../app/game/huntCourseDrawV1.ts";

const eye = { x: 1000, eyeY: 400, facing: 1, width: 1280, height: 720, focal: 660, horizon: 317, near: 24, far: 2800 };
const zone = (x, width, phase = "active") => ({ id: `${x}`, kind: "swell", x, y: 380, width, height: 120, phase, progress: 0.5 });
const player = { x: 980, width: 40, facing: 1 };

test("une zone devant l’œil donne un volume peint, une zone derrière donne une alerte", () => {
  const seen = huntCourseVolumesV1(eye, { zones: [zone(1300, 200), zone(700, 150)], water: [] }, 500, 1, false);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].depth, 300);
  let filled = 0;
  const context = new Proxy({}, { get: (_, key) => key === "fill" ? () => { filled += 1; } : () => undefined, set: () => true });
  seen[0].paint(context);
  assert.ok(filled >= 3);
  assert.deepEqual(huntCourseWarningsV1(player, [zone(1300, 200)]), []);
  assert.deepEqual(huntCourseWarningsV1(player, [zone(700, 150)]), ["DANGER DERRIÈRE VOUS"]);
});

test("une zone sous les pieds est toujours signalée, dans les deux sens de marche", () => {
  for (const facing of [-1, 1]) {
    assert.match(huntCourseWarningsV1({ ...player, facing }, [zone(900, 300, "telegraph")]).join(), /SUR VOUS/);
    assert.equal(huntCourseVolumesV1({ ...eye, facing }, { zones: [zone(900, 300)], water: [] }, 500, 1, true).length, 1);
  }
});

test("la marée est peinte sauf quand elle est à sec", () => {
  const water = depth => huntCourseVolumesV1(eye, { zones: [], water: [{ id: "w", x: 1100, width: 300, depth }] }, 500, 0, true).length;
  assert.equal(water(60), 1); assert.equal(water(0), 0);
});
