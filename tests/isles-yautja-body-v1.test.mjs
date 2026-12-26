import assert from "node:assert/strict";
import {readFileSync, statSync} from "node:fs";
import test from "node:test";
import * as THREE from "three";
import {build} from "esbuild";
import {ISLES_NEUTRAL_POSE_V1} from "../app/game/isles/islesActorPoseV1.ts";

// The sculpture of the distant hunts is written for a bundler; Three stays the one of this file.
const bundle = await build({entryPoints: [new URL("../app/game/isles/islesYautjaBodyV1.ts", import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", external: ["three"]});
const code = bundle.outputFiles[0].text.replace(/from "(three[^"]*)"/g, (_, name) => `from ${JSON.stringify(import.meta.resolve(name))}`);
const {outcastLookV1, poseYautjaV1, yautjaDetailV1, yautjaLookV1, yautjaMattersV1, yautjaRigV1, yautjaUrlV1} = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));

const root = new URL("../", import.meta.url), text = name => readFileSync(new URL(name, root), "utf8");
const data = JSON.parse(text("app/game/data/islesYautjaV1.json"));
const place = id => new URL("public" + yautjaUrlV1(id), root);
const glb = id => { const bytes = readFileSync(place(id)); return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()); };
/** The tree of a real file, with empty meshes. */
function body(id, actor = "a", finish = material => material) {
  const file = glb(id), made = file.nodes.map(n => {
    const o = n.mesh === undefined ? new THREE.Group() : new THREE.Mesh(new THREE.BufferGeometry()); o.name = n.name ?? ""; Object.assign(o.userData, n.extras);
    if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); return o;
  });
  file.nodes.forEach((n, i) => (n.children ?? []).forEach(k => made[i].add(made[k])));
  const scene = new THREE.Group(); made.filter(o => !o.parent).forEach(o => scene.add(o)); return yautjaRigV1(scene, id, actor, finish);
}
const triangles = (id, level) => { const file = glb(id); let n = 0; for (const node of file.nodes) if (node.mesh !== undefined && [-1, level].includes(node.extras.level)) for (const p of file.meshes[node.mesh].primitives) n += file.accessors[p.indices].count / 3; return n; };

test("each body has its file, its matters and three levels of detail that shrink with distance", () => {
  for (const {id} of data.looks) {
    const [near, middle, far] = [0, 1, 2].map(level => triangles(id, level)), matters = yautjaMattersV1(yautjaLookV1(id));
    assert.ok(near < 160000 && middle < near * 0.55 && far < middle * 0.55, id + " " + [near, middle, far]);
    assert.ok(statSync(place(id)).size < 4.2e6, id);
    for (const node of glb(id).nodes) if (node.mesh !== undefined) assert.ok(matters[node.extras.matter], id + " : " + node.name);
  }
});
test("an outcast always wears the same body and all three are worn", () => {
  const seen = new Set(Array.from({length: 60}, (_, i) => outcastLookV1("banni-" + i)));
  assert.deepEqual([...seen].sort(), [...data.outcasts].sort()); assert.equal(outcastLookV1("banni-7"), outcastLookV1("banni-7"));
  assert.ok(data.outcasts.every(id => yautjaLookV1(id).wrist) && yautjaLookV1("gardienne").staff);
});
test("one fineness is drawn at a time, with slack before the finer one returns", () => {
  const rig = body("dissident-hache"), shown = () => new Set(rig.leaves.filter(l => l.mesh.visible && l.level >= 0).map(l => l.level));
  assert.deepEqual([...shown()], [0]); yautjaDetailV1(rig, 10); assert.deepEqual([...shown()], [1]);
  yautjaDetailV1(rig, 6.8); assert.equal(rig.level, 1); yautjaDetailV1(rig, 6); assert.equal(rig.level, 0); yautjaDetailV1(rig, 60); assert.deepEqual([...shown()], [2]);
});
test("the pose of the islands moves the hunter: steps, crouch, raised blades, and nothing drifts", () => {
  const rig = body("dissident-cotes"), at = (more, cycle = 0.1) => { poseYautjaV1(rig, {...ISLES_NEUTRAL_POSE_V1, ...more}, cycle, 2); return Object.fromEntries([...rig.joints].map(([name, j]) => [name, [...j.rotation.toArray().slice(0, 3), ...j.position.toArray()]])); };
  const rest = at({}), step = at({stride: 0.9}), other = at({stride: 0.9}, 0.6), crouch = at({crouch: 1}), aim = at({aim: 1});
  assert.notDeepEqual(step.hip1, other.hip1); assert.ok(crouch.scout[4] < rest.scout[4] - 0.2); assert.ok(aim.shoulder1[0] > rest.shoulder1[0] + 0.5);
  assert.deepEqual(at({}), rest);
  for (const values of [step, crouch, aim, at({fall: 1})]) for (const v of Object.values(values)) assert.ok(v.every(Number.isFinite));
});
test("every matter goes through the finish of the scene once, and only unpainted hunters take these bodies", () => {
  let dressed = 0; const rig = body("gardienne", "a", material => { dressed++; return material; });
  assert.equal(dressed, new Set(rig.leaves.map(l => l.mesh.userData.matter)).size);
  const scene = text("app/game/isles/islesSceneV1.ts"), mode = text("app/game/IslesModeV1.tsx");
  assert.match(mode, /id: "soeur-de-pierre", kind: "yautja", yautja: "gardienne"/); assert.equal(mode.split("yautja: \"").length, 2);
  assert.match(scene, /if \(!entity\.yautja\) return ownSlot/); assert.match(scene, /matter\.call\(dressed, shader, renderer\); island\.call\(dressed, shader, renderer\)/);
});
