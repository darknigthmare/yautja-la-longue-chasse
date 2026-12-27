import assert from "node:assert/strict";
import {existsSync, readFileSync, statSync} from "node:fs";
import test from "node:test";
import * as THREE from "three";
import {animalCoatV1, animalDetailV1, animalHasBodyV1, animalRigV1, animalSpeciesV1, animalUrlV1, poseAnimalV1} from "../app/game/isles/islesAnimalBodyV1.ts";
import {ISLES_NEUTRAL_POSE_V1} from "../app/game/isles/islesActorPoseV1.ts";

const root = new URL("../", import.meta.url), read = name => JSON.parse(readFileSync(new URL("app/game/data/" + name, root)));
const data = read("animalBodiesV1.json"), looks = read("islesLivingLookV1.json").animals.species, forms = read("islesEcosystemV1.json").forms.species;
const place = species => new URL("public" + animalUrlV1(species), root);
/** The JSON part of a GLB. */
const glb = species => { const bytes = readFileSync(place(species)); return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()); };
/** The joints of a real file with three empty meshes. */
function body(species) {
  const {nodes, skins} = glb(species), made = nodes.map((n, i) => { const o = skins[0].joints.includes(i) ? new THREE.Bone() : new THREE.Group(); o.name = n.name; if (n.translation) o.position.fromArray(n.translation); return o; });
  nodes.forEach((n, i) => (n.children ?? []).forEach(k => made[i].add(made[k])));
  const scene = new THREE.Group(); made.filter(o => !o.parent).forEach(o => scene.add(o));
  for (const level of [0, 1, 2]) { const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); mesh.name = "corps_" + level; scene.add(mesh); }
  return {scene, rig: animalRigV1(scene, species, "a")};
}
const pose = more => ({...ISLES_NEUTRAL_POSE_V1, ...more});

test("every species without a model of its own has a sculpted body at the size of the data, with joints and three levels", () => {
  const files = new Set();
  for (const species of [...Object.keys(looks).filter(id => looks[id].shape), ...Object.keys(forms)]) assert.ok(animalHasBodyV1(species), species);
  for (const species of animalSpeciesV1()) {
    assert.ok(looks[species] || forms[species], species + " is a species of the archipelago");
    assert.ok(existsSync(place(species)), species); files.add(place(species).pathname);
    const file = glb(species), named = file.nodes.map(n => n.name), triangles = [0, 1, 2].map(level => { const mesh = file.meshes.find(m => m.name?.endsWith("_" + level)) ?? file.meshes[level]; return file.accessors[mesh.primitives[0].indices].count / 3; });
    assert.ok(named.includes("root") && named.includes("head") || species === "meduse", species);
    assert.ok(triangles[0] <= 16000 && triangles[1] < triangles[0] * 0.65 && triangles[2] < triangles[1] * 0.8, species + " " + triangles);
    const need = {fly: ["wingL", "wingR"], walk: ["leg0", "leg1", "leg2", "leg3"], two: ["legL", "legR"], fish: ["tail", "tail1"], whale: ["tail", "tail1"], snake: ["s0", "s6"], ray: ["wingL", "tipR"], pulse: ["bell"], many: ["leg0", "leg3", "armL"], haul: ["neck"], arms: ["arm0L"]}[data.species[species].gait ?? "walk"];
    for (const joint of need) assert.ok(named.includes(joint), species + " " + joint);
  }
  const weight = [...files].reduce((sum, file) => sum + statSync(file).size, 0) / 1048576;
  assert.ok(weight < 60, "all the animals weigh " + weight.toFixed(1) + " MB");
});

test("an animal keeps its coat and a herd is varied", () => {
  assert.deepEqual(animalCoatV1("cheval", "h4"), animalCoatV1("cheval", "h4")); assert.equal(animalCoatV1("zebre", "z"), undefined);
  assert.ok(new Set(Array.from({length: 40}, (_, i) => String(animalCoatV1("cheval", "h" + i)))).size >= 3);
});

test("levels of detail follow the distance, sooner for a small body", () => {
  const {rig} = body("renard"), shown = () => rig.levels.findIndex(mesh => mesh.visible);
  animalDetailV1(rig, 2); assert.equal(shown(), 0); animalDetailV1(rig, 25); assert.equal(shown(), 1); animalDetailV1(rig, 120); assert.equal(shown(), 2);
  rig.size = 6; animalDetailV1(rig, 25); assert.equal(shown(), 0);
});

test("each kind of body moves its own way and lies still once dead", () => {
  const horse = body("cheval").rig; poseAnimalV1(horse, pose({swing: 0.5}), 0.5, 0, false);
  assert.ok(Math.abs(horse.joints.get("shin0").rotation.x) + Math.abs(horse.joints.get("shin1").rotation.x) > 0.1);
  poseAnimalV1(horse, pose({lean: 0.35}), 0, 0, false); assert.ok(horse.joints.get("neck").rotation.x > 0.6, "it grazes with its neck");
  const eagle = body("aigle").rig, wing = eagle.joints.get("wingL"); poseAnimalV1(eagle, pose({}), 0, 0, false); assert.ok(wing.rotation.y > 1 && wing.scale.x < 1, "folded on the ground");
  const beats = [0, 0.1, 0.2, 0.3].map(t => { poseAnimalV1(eagle, pose({}), 0, t, true); return wing.rotation.z; }); assert.equal(wing.rotation.y, 0); assert.equal(wing.scale.x, 1); assert.ok(new Set(beats).size === 4);
  const shark = body("requin-marteau").rig, whale = body("orque").rig; for (const rig of [shark, whale]) poseAnimalV1(rig, pose({swing: 0.4}), 0, 0.4, false);
  assert.ok(shark.joints.get("tail").rotation.y !== 0 && shark.joints.get("tail").rotation.x === 0); assert.ok(whale.joints.get("tail").rotation.x !== 0 && whale.joints.get("tail").rotation.y === 0);
  const python = body("python").rig, rest = python.rest.get("s3").x; poseAnimalV1(python, pose({swing: 0.4}), 0.2, 0, false); assert.notEqual(python.joints.get("s3").position.x, rest);
  poseAnimalV1(python, pose({fall: 1}), 0.2, 3, false); assert.equal(python.joints.get("s3").position.x, rest);
});
