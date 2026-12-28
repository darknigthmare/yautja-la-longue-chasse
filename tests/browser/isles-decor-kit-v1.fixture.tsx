/** The props of the Blender kit (islesDecorKitV1) in the real Three scene of The Isles, on a small flat world laid out like its
 * places: a street, a camp, a yard, a room, and the tall structures. `?volumes` keeps the simple volumes, for comparison.
 * `?flotte`: the trains, aircraft, ships, lorries, lights and road signs instead, on a shore. */
import {createIslesSceneV1, type IslesModelSpecV1, type IslesViewEntityV1} from "../../app/game/isles/islesSceneV1";
import {decorKitDataV1} from "../../app/game/isles/islesDecorKitV1";
import {islesTrainCarsV1, type IslesTransportNetworkV1, type IslesVehicleV1} from "../../app/game/isles/islesTransportV1";
import type {IslesMapV1} from "../../app/game/isles/islesMapV1";
import type {IslesCameraTuningV1} from "../../app/game/isles/islesCameraV1";
import tuningJson from "../../app/game/data/islesTuningV1.json";

const SIZE = 128, placed = new Map<number, {prop: string; facing: number}>(), W = -Math.PI / 2, E = Math.PI / 2, S = 0, N = Math.PI;
const put = (tx: number, tz: number, prop: string, facing = 0) => { placed.set(tz * SIZE + tx, {prop, facing}); };
const row = (tz: number, from: number, step: number, facing: number, props: string[]) => props.forEach((prop, i) => put(from + i * step, tz, prop, facing));
// Street: a carriageway along x (rows 18 to 21), its pavements, a park to the north.
row(18, 8, 4, W, ["car", "van", "taxi", "bus", "motorbike", "car", "truck", "car", "school-bus", "car"]);
row(21, 6, 4, E, ["car", "fire-truck", "car", "bike", "wreck-car", "car", "barrier", "cone", "cone", "tractor"]);
row(16, 7, 3, S, ["lamp", "street-tree", "bench", "bin", "lamp", "bus-stop", "hydrant", "street-tree", "lamp", "kiosk", "mailbox", "street-tree", "lamp", "metro-entrance", "sign", "traffic-light"]);
row(23, 7, 3, N, ["street-tree", "ev-charger", "lamp", "bike-rack", "recycling-bin", "street-tree", "dumpster", "lamp", "planter", "bench", "street-tree", "market-stall", "lamp", "bollard", "bollard", "traffic-light"]);
row(12, 8, 4, S, ["fountain", "statue", "hedge", "flower-bed", "playground", "picnic-table", "hedge", "goal", "flagpole", "umbrella", "deckchair", "lifeguard-tower"]);
// Camp and countryside.
row(38, 8, 3, S, ["tent", "campfire", "logs", "drying-rack", "stump", "fallen-log", "net-rack", "bones", "trap", "tent"]);
row(42, 8, 3, S, ["well", "trough", "hay", "fence", "fence", "scarecrow", "beehive", "trellis", "cart", "grave", "amphora"]);
row(46, 8, 3, S, ["boulder", "rock-pile", "termite", "buoy", "canoe", "boat", "column", "snowmobile"]);
// Yard.
row(56, 8, 4, S, ["container", "container", "forklift", "crate-stack", "pallet", "cable-reel", "pipe-stack", "generator", "tank", "tire-stack", "barrel", "sandbags", "solar-panel", "antenna"]);
// Rooms.
row(66, 8, 2, S, ["bed", "wardrobe", "sofa", "dining-table", "kitchen-counter", "bathtub", "reception-desk", "office-desk", "filing-cabinet", "shelf", "checkout", "indoor-stall", "machine", "conveyor"]);
row(70, 8, 2, S, ["school-desk", "blackboard", "locker", "hospital-bed", "curtain", "trolley", "cell-bars", "cell-bunk", "locker-bench", "station-bench", "ticket-counter", "departure-board", "platform-edge"]);
// Tall structures.
row(90, 10, 14, S, ["water-tower", "hunting-stand", "billboard", "wind-turbine", "relay-mast", "power-pylon-end"]); put(96, 90, "tower-crane", S);

// Town: buildings of every height along a street [first tile, width, height in metres].
const town = [[4, 6, 4], [12, 7, 6.8], [21, 6, 10], [29, 9, 13.2], [40, 7, 6.8], [49, 8, 22.8], [59, 9, 35.6], [70, 7, 10], [79, 6, 6.8], [87, 8, 16.4], [97, 7, 4], [106, 8, 29.2]];
const tower = (tx: number, tz: number) => tz >= 106 && tz <= 112 ? town.find(([from, wide]) => tx >= from && tx < from + wide) : undefined;
const paved = (tx: number, tz: number) => tz >= 15 && tz <= 24 || tz >= 52 && tz <= 60 || tz >= 64 && tz <= 72 || tz >= 113 && tz <= 118;
const query = new URLSearchParams(location.search), fleet = query.has("flotte");
const sample = (tx: number, tz: number) => {
  if (fleet) return tz < 44 ? {kind: "water" as const, height: 0} : {kind: tz >= 58 && tz <= 62 ? "road" as const : "grass" as const, height: 0};
  const ground = paved(tx, tz) ? "road" as const : "grass" as const, prop = placed.get(tz * SIZE + tx);
  const built = tower(tx, tz);
  if (built) return {kind: "building" as const, height: built[2]};
  return prop ? {kind: "crate" as const, height: 0, base: 0, ground, ...prop} : {kind: ground, height: 0};
};
const map: IslesMapV1 = {id: "isles-decor-kit", name: "Décor", width: SIZE, depth: SIZE, tileMeters: 2, kinds: [], heights: new Float32Array(0), markers: {}, sample};
const canvas = document.createElement("canvas"); canvas.style.cssText = "width:100vw;height:100vh;display:block"; document.body.style.margin = "0"; document.body.append(canvas);
const volumes = query.has("volumes"), models = decorKitDataV1.vehicles as Record<string, IslesModelSpecV1>;
const scene = createIslesSceneV1(canvas, map, tuningJson.camera as unknown as IslesCameraTuningV1, {models: volumes ? undefined : models, decor: !volumes, streamRadius: 2});
const machine = (model: string, x: number, z: number, facing = E, more: Partial<IslesViewEntityV1> = {}): IslesViewEntityV1 => ({id: model + x + ":" + z, kind: "vehicle", model, x, y: 0, z, facing, size: [6, 2, 2], color: "#8d949c", ...more});
/** The trains, laid on a track that turns at its end like those of the islands. */
const trains = () => Object.entries(decorKitDataV1.trains).flatMap(([kind, cars], i) => {
  const z = 98 + i * 7, path = [{x: 20, y: 0, z, s: 0}, {x: 200, y: 0, z, s: 180}, {x: 250, y: 0, z: z + 30, s: 180 + Math.hypot(50, 30)}], length = cars.reduce((sum, car) => sum + car.length, 0);
  const network = {lines: [{id: kind, loop: false, path}]} as unknown as IslesTransportNetworkV1, train = {lineId: kind, s: 225 - length / 2} as IslesVehicleV1;
  return islesTrainCarsV1(network, train, cars).map((car, index) => machine(car.model, car.x, car.z, car.yaw, {id: kind + index, moving: true, color: car.color ?? "#7d8794"}));
});
const fleetEntities = (): IslesViewEntityV1[] => [machine("cargo", 110, 18), machine("caboteur", 60, 46), machine("ferry", 150, 46), ...["bateau", "chalutier", "caseyeur", "voilier", "vedette-promenade", "patrouilleur", "go-fast", "barge"].map((model, i) => machine(model, 20 + i * 27, 72, 0.5)), ...trains(),
  machine("camion", 30, 121.6, E), machine("poids-lourd", 48, 121.6, E, {color: "#2f5f9a"}), machine("pickup", 60, 121.6, E), machine("bus", 72, 121.6, E),
  ...["#3ee06a", "#ffb02e", "#ff3b30"].map((color, i) => machine("feu", 82 + i * 2.5, 126, 0, {kind: "decor", color})), ...["cedez", "priorite-a-droite", "limite-20", "limite-30", "limite-50"].map((sign, i) => machine("panneau-" + sign, 91 + i * 2, 126, 0, {kind: "decor"})),
  machine("helicoptere", 40, 146, 0.6), machine("helicoptere-militaire", 62, 146, 0.6, {moving: true, y: 3}), machine("helicoptere-argos", 84, 146, 0.6), machine("telepherique", 104, 144, 0.6, {y: 2}), machine("avion-brousse", 126, 146, 0.6), machine("avion", 170, 160, 0.6), machine("avion", 210, 190, 0.6, {id: "vol", moving: true, y: 25})];
const entities: IslesViewEntityV1[] = fleet ? fleetEntities() : ["voiture", "utilitaire", "taxi", "moto", "secours", "depanneuse", "bus", "motoneige"].map((model, i) => ({id: "road:" + model, kind: "vehicle", model, x: 14 + i * 12, y: 0, z: i % 2 ? 39.2 : 40.8, facing: i % 2 ? W : E, size: [4.4, 1.8, 1.5], color: ["#8c2f2f", "#2f4f7a", "#c8c4b8", "#3a3d40"][i % 4]}));
let eye = {x: 20, y: 0, z: 41, yaw: Math.PI, pitch: 0, fov: 70}, above: {x: number; z: number; half: number} | null = null;
const frame = (now: number) => {
  scene.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
  const at = above ?? eye;
  scene.render({target: {x: at.x, y: above ? 0 : eye.y, z: at.z}, feet: {x: at.x, y: above ? 40 : eye.y, z: at.z}, yaw: 0, quality: "high", ...(above ? {} : {firstPerson: {yaw: eye.yaw, pitch: eye.pitch, fovDegrees: eye.fov}}), zoomHalfHeight: above?.half ?? 8, entities, thermal: false, seconds: now / 1000});
  requestAnimationFrame(frame);
};
scene.setCutaway(false); requestAnimationFrame(frame);
Object.assign(window, {__islesDecor: {stand: (next: Partial<typeof eye>) => { above = null; eye = {...eye, y: 0, pitch: 0, fov: 70, ...next}; }, look: (x: number, z: number, half: number) => { above = {x, z, half}; }, stats: () => scene.stats()}});
