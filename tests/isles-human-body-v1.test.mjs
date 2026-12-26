import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import test from "node:test";
import * as THREE from "three";
import {armHumanV1, humanBodiesV1, humanBodyForV1, humanDetailV1, humanMotionV1, humanRigV1, humanWeaponForV1, poseHumanV1} from "../app/game/isles/islesHumanBodyV1.ts";
import {ISLES_NEUTRAL_POSE_V1} from "../app/game/isles/islesActorPoseV1.ts";

const root = new URL("../", import.meta.url), data = JSON.parse(readFileSync(new URL("app/game/data/humanBodiesV1.json", root)));
/** The JSON part of a GLB. */
const glb = name => { const bytes = readFileSync(new URL("public/game/models/humains/" + name + ".glb", root)); return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()); };
/** A body with the bones of a real file, without its skin. */
function body(name = "homme-chemise") {
  const {nodes} = glb(name), made = nodes.map(n => { const o = new THREE.Object3D(); o.name = n.name; if (n.translation) o.position.fromArray(n.translation); return o; });
  nodes.forEach((n, i) => (n.children ?? []).forEach(k => made[i].add(made[k])));
  const scene = new THREE.Group(); made.filter(o => !o.parent).forEach(o => scene.add(o));
  for (const n of ["corps", "corps_1", "corps_2", "poils", "poils_1"]) { const old = scene.getObjectByName(n); old?.removeFromParent(); const mesh = new THREE.Mesh(); mesh.name = n; scene.add(mesh); }
  return {scene, rig: humanRigV1(scene)};
}
const at = (scene, o) => { scene.updateMatrixWorld(true); return o.getWorldPosition(new THREE.Vector3()); };

test("every body and weapon of the data has its file, with joints, regions and three levels of detail", () => {
  for (const name of humanBodiesV1()) {
    assert.ok(existsSync(new URL("public/game/models/humains/" + name + ".glb", root)), name);
    const file = glb(name), names = file.nodes.map(n => n.name);
    for (const part of ["pelvis", "upper", "head", "handL", "handR", "footL", "footR", "corps", "corps_1", "corps_2"]) assert.ok(names.includes(part), name + " " + part);
    const sizes = ["corps", "corps_1", "corps_2"].map(n => file.accessors[file.meshes[file.nodes.find(k => k.name === n).mesh].primitives[0].indices].count / 3);
    assert.ok(sizes[0] <= 13000 && sizes[1] < sizes[0] / 2 && sizes[2] < sizes[1] / 2, name + " " + sizes);
    for (const mesh of file.meshes) for (const p of mesh.primitives) assert.ok("COLOR_0" in p.attributes, name + " regions");
  }
  const weapons = glb("armes").nodes.map(n => n.name);
  for (const name of [data.weapon, ...Object.values(data.weapons)]) for (const end of ["", "-avant", "-bouche"]) assert.ok(weapons.includes(name + end), name + end);
});

test("a person keeps its body, the trade decides it and a crowd is varied", () => {
  assert.equal(humanBodyForV1("ouvrier", "a", false), "ouvrier"); assert.equal(humanBodyForV1("citadin", "p7", false), humanBodyForV1("citadin", "p7", false));
  assert.ok(new Set(Array.from({length: 60}, (_, i) => humanBodyForV1("citadin", "p" + i, false))).size >= 7);
  assert.ok(data.armed.includes(humanBodyForV1(undefined, "h1", true))); assert.equal(humanWeaponForV1("policier"), "pistolet"); assert.equal(humanWeaponForV1("inconnu"), data.weapon);
});

test("levels of detail follow the distance and hair goes last", () => {
  const {scene, rig} = body(), shown = () => ["corps", "corps_1", "corps_2", "poils", "poils_1"].filter(n => scene.getObjectByName(n).visible);
  humanDetailV1(rig, 3); assert.deepEqual(shown(), ["corps", "poils"]); humanDetailV1(rig, 30); assert.deepEqual(shown(), ["corps_1", "poils_1"]); humanDetailV1(rig, 90); assert.deepEqual(shown(), ["corps_2"]);
});

test("a crouch bends the knees with the feet on the ground, a stride swings the legs apart", () => {
  const {scene, rig} = body(), stand = {...ISLES_NEUTRAL_POSE_V1};
  poseHumanV1(rig, stand, 0, 0, false); const foot = at(scene, rig.joints.footL).y, head = at(scene, rig.joints.head).y;
  poseHumanV1(rig, {...stand, crouch: 1}, 0, 0, false);
  assert.ok(head - at(scene, rig.joints.head).y > 0.3); for (const s of ["footL", "footR"]) assert.ok(Math.abs(at(scene, rig.joints[s]).y - foot) < 0.09, s);
  poseHumanV1(rig, {...stand, swing: 0.45}, 0.25, 0, false); const apart = at(scene, rig.joints.footL).z - at(scene, rig.joints.footR).z; assert.ok(Math.abs(apart) > 0.4);
  poseHumanV1(rig, {...stand, swing: 0.45}, 0.75, 0, false); assert.ok(Math.sign(at(scene, rig.joints.footL).z - at(scene, rig.joints.footR).z) === -Math.sign(apart));
});

test("both hands stay on a long gun, lowered or at the shoulder, and an unarmed person hides it", () => {
  const {scene, rig} = body("soldat"), gun = new THREE.Group(), fore = new THREE.Vector3().fromArray(glb("armes").nodes.find(n => n.name === "carabine-avant").translation);
  armHumanV1(rig, gun, fore, false);
  for (const aim of [0, 0.5, 1]) {
    poseHumanV1(rig, {...ISLES_NEUTRAL_POSE_V1, aim}, 0, 0, true);
    assert.ok(at(scene, rig.joints.handL).distanceTo(at(scene, gun)) < 0.13, "grip " + aim);
    assert.ok(at(scene, rig.joints.handR).distanceTo(gun.localToWorld(fore.clone())) < 0.14, "fore " + aim);
  }
  const muzzle = new THREE.Vector3(0, 0, 1).applyQuaternion(gun.getWorldQuaternion(new THREE.Quaternion())); assert.ok(muzzle.z > 0.98);
  poseHumanV1(rig, ISLES_NEUTRAL_POSE_V1, 0, 0, false); assert.equal(gun.visible, false);
});

test("without a pose of the rules, the pace is read from the ground covered; a jump of place is not a run", () => {
  const motion = {}; let pose = humanMotionV1(motion, {x: 0, z: 0}, 0.05); assert.equal(pose.swing, 0);
  for (let i = 1; i < 40; i++) pose = humanMotionV1(motion, {x: i * 0.2, z: 0}, 0.05); assert.ok(pose.swing > 0.5 && pose.stride > 1);
  const still = {x: 0, z: 0, speed: 0}; assert.equal(humanMotionV1(still, {x: 90, z: 0}, 0.05).swing, 0); assert.equal(humanMotionV1({}, {x: 0, z: 0, downed: true}, 0.05).fall, 1);
});

test("each human prey of the reserve has a body, a weapon with its grips and a full skeleton", () => {
  const roster = JSON.parse(readFileSync(new URL("app/game/spee/data/exoPrey.json", root))), text = JSON.stringify(roster), guns = glb(data.preysModel).nodes.map(n => n.name);
  for (const [id, who] of Object.entries(data.preys)) {
    assert.ok(text.includes(`"${id}"`), id + " is no prey");
    const names = glb(who.body).nodes.map(n => n.name);
    for (const part of ["pelvis", "neck", "head", ...["arm", "fore", "hand", "leg", "shin", "foot"].flatMap(n => [n + "L", n + "R"]), "corps", "corps_1", "corps_2"]) assert.ok(names.includes(part), `${who.body} ${part}`);
    for (const part of ["", "-avant", "-bouche"]) assert.ok(guns.includes(who.weapon + part), who.weapon + part);
  }
});
