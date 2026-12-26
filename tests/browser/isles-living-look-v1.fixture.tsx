/** Line-up of the people and the animals of the archipelago in the real Three scene of The Isles (islesSceneV1), on the
 * test island. No simulation: fixed bodies, so a capture shows the looks of islesLivingLookV1 and nothing else. */
import {createIslesSceneV1, type IslesModelSpecV1, type IslesViewEntityV1} from "../../app/game/isles/islesSceneV1";
import {parseIslesMapV1, type IslesMapSourceV1} from "../../app/game/isles/islesMapV1";
import {createIslesLookCacheV1, type IslesLivingLookRulesV1} from "../../app/game/isles/islesLivingLookV1";
import type {IslesCameraTuningV1} from "../../app/game/isles/islesCameraV1";
import testMapJson from "../../app/game/data/islesMapTestV1.json";
import tuningJson from "../../app/game/data/islesTuningV1.json";
import modelsJson from "../../app/game/data/islesModelsV1.json";
import livingJson from "../../app/game/data/islesLivingWorldV1.json";
import lookJson from "../../app/game/data/islesLivingLookV1.json";

const map = parseIslesMapV1(testMapJson as unknown as IslesMapSourceV1), looks = createIslesLookCacheV1(lookJson as IslesLivingLookRulesV1);
const models = modelsJson.models as Record<string, IslesModelSpecV1>, species = livingJson.speciesModels.models as Record<string, string>;
const types = livingJson.people.types as Record<string, {armed: boolean; model?: string}>;
const canvas = document.createElement("canvas"); canvas.style.cssText = "width:100vw;height:100vh;display:block"; document.body.style.margin = "0"; document.body.append(canvas);
const scene = createIslesSceneV1(canvas, map, tuningJson.camera as unknown as IslesCameraTuningV1, {models, decor: true, streamRadius: 3});

/** Rows of the line-up, in metres on the open grass of the test island; each row faces the camera. */
const ROWS: Record<string, {z: number; from: number; step: number; ids: string[]}> = {
  crowd: {z: 35, from: 24, step: 1.5, ids: Array.from({length: 18}, () => "citadin")},
  trades: {z: 39.2, from: 24, step: 1.5, ids: ["touriste", "employe", "ouvrier", "docker", "pecheur", "marin", "villageois", "chercheur", "lyceen", "forain", "randonneur",
    "sans-abri", "routier", "pilote", "policier", "swat", "militaire", "argos", "douanier", "gangster-docks", "cartel", "milice"]},
  borrowed: {z: 42.4, from: 23, step: 3, ids: ["loup", "loup-arctique", "coyote", "hyene", "cerf", "elan", "antilope", "chevre", "cheval-sauvage", "mouton", "sanglier"]},
  cats: {z: 45, from: 23, step: 3.2, ids: ["jaguar", "puma", "guepard", "panthere", "lion", "ours-brun", "ours-polaire", "buffle", "rhinoceros", "crocodile", "alligator"]},
  shapes: {z: 47.4, from: 23, step: 2.6, ids: ["aigle", "vautour", "heron", "mouette", "corbeau", "perroquet", "perroquet", "pigeon", "anaconda", "vipere", "phoque", "tortue", "singe", "renard", "rat"]},
};
const facing = Math.PI / 4;
const entities: IslesViewEntityV1[] = [];
for (const [row, {z, from, step, ids}] of Object.entries(ROWS)) ids.forEach((id, i) => {
  const key = row + "-" + i + "-" + id, x = from + i * step;
  if (row === "crowd" || row === "trades") {
    const kind = types[id], worn = looks.person(id, key, kind.armed);
    entities.push({id: key, kind: "npc", model: row === "crowd" ? undefined : kind.model ?? id, x, y: 0, z, facing, person: worn, scale: worn.scale, color: worn.coat, surrendered: !kind.armed});
  } else {
    const coat = looks.animal(id, key);
    entities.push({id: key, kind: "animal", model: coat.shape ? undefined : species[id], x, y: coat.shape?.kind === "bird" ? 1.2 : 0, z, facing, tint: coat.tint, shape: coat.shape, scale: coat.scale});
  }
});
let view = {x: 37, z: 39, half: 6}, eye: {x: number; z: number; yaw: number; fov: number} | null = null;
const frame = (seconds: number) => {
  scene.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
  scene.render({target: {x: view.x, y: 0, z: view.z}, feet: eye ? {x: eye.x, y: 0, z: eye.z} : {x: view.x, y: 40, z: view.z}, yaw: 0, ...(eye ? {firstPerson: {yaw: eye.yaw, pitch: 0, fovDegrees: eye.fov}} : {}), zoomHalfHeight: view.half, entities, thermal: false, seconds: seconds / 1000});
  requestAnimationFrame(frame);
};
scene.setCutaway(false);
requestAnimationFrame(frame);
Object.assign(window, {__islesLook: {rows: ROWS, entities: () => entities.length, look: (x: number, z: number, half: number) => { view = {x, z, half}; eye = null; }, stand: (x: number, z: number, yaw: number, fov: number) => { view = {x, z, half: 6}; eye = {x, z, yaw, fov}; }, stats: () => scene.stats()}});
