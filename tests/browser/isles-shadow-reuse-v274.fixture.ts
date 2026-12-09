import {
  AnimationClip, AnimationMixer, BoxGeometry, Mesh, MeshLambertMaterial, NumberKeyframeTrack,
  type Camera, type DirectionalLight, type Material, type Scene, type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from "three";
import {createModularHunterCanvasRenderer, type ModularHunterCanvasFrame} from "../../app/game/HuntCanvas";
import {defaultSave} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import {createIslesSceneV1, type IslesViewStateV1} from "../../app/game/isles/islesSceneV1";
import type {IslesMapV1} from "../../app/game/isles/islesMapV1";
import {solvePredatorLeapRig} from "../../app/game/hunterLeapPose";
import islesTuning from "../../app/game/data/islesTuningV1.json";

/** Real production scene, painters and assets. The extra animated caster is
 * explicitly fixture-owned Three geometry with a real AnimationMixer. It is not
 * a replacement GLTF, character, native asset or production renderer. */
type Uniforms = Record<string, {value: unknown}>;
type TextureRecord = {texture: Texture; updates: number; disposed: number};
type Pass = {target: "background" | "main"; shadowCalls: number; shadowUpdates: number; shadowDraws: number;
  shadowObjects: Record<string, number>; calls: number; triangles: number; autoBefore: boolean; needsBefore: boolean;
  autoAfter?: boolean; needsAfter?: boolean; error?: string};
type Observation = {renderer: WebGLRenderer; scene: Scene; camera: Camera; passes: Pass[];
  textures: TextureRecord[]; uniforms: WeakMap<Material, Uniforms>; backgroundTarget?: WebGLRenderTarget;
  afterPass: ((pass: Pass) => void) | null};
type Pixels = {width: number; height: number; data: Uint8Array | Uint8ClampedArray};
type Options = {seconds: number; includeLocal?: boolean; includeRemote?: boolean; cloaked?: boolean; remoteCloaked?: boolean;
  fromAmount?: number; changedAt?: number; flash?: boolean; move?: boolean; yaw?: number;
  leap?: "flight" | "land"; vision?: "normal" | "thermal"; night?: boolean; underground?: boolean};
const observation = () => (globalThis as unknown as Record<symbol, Observation>)[Symbol.for("isles-shadow-reuse-v274")];
const pictures = new Map<string, string>();
const dimensions = {width: 640, height: 480};
function expect(condition: unknown, message: string): asserts condition {if (!condition) throw Error(message);}

function kit(mask: "jungle" | "city") {
  const campaign = defaultSave("2026-12-09T00:00:00Z");
  campaign.appearance = {...campaign.appearance, userVariant: undefined, bodyMorphId: "classic", headStyleId: "reference",
    biomaskId: mask, lightsV146: {...campaign.appearance.lightsV146, lenses: "#ff3020"},
    effectsV267: {cloakProfile: "classic-1987", automaticEyeFlash: false, eyeFlashIntensity: .85},
    piecesV146: {...campaign.appearance.piecesV146,
      skin: {primary: "#a6bd6d", secondary: null, accent: null, light: null},
      chest: {primary: "#277e87", secondary: null, accent: null, light: null}}};
  campaign.loadout = {...campaign.loadout, weaponIds: ["combistick", "wristblades"]};
  return islesHunterLoadoutV268(campaign);
}
const frame = (seconds: number, extra: Partial<ModularHunterCanvasFrame> = {}): ModularHunterCanvasFrame =>
  ({seconds, pose: "idle", phase: 0, speed: 0, verticalVelocity: 0, facing: 1, maskWorn: true, alive: true, maskFlashAt: -100, ...extra});

function nativePixels(canvas: HTMLCanvasElement): Pixels {
  const copy = document.createElement("canvas"); copy.width = canvas.width; copy.height = canvas.height;
  const context = copy.getContext("2d", {willReadFrequently: true})!;
  context.imageSmoothingEnabled = false; context.globalCompositeOperation = "copy";
  context.drawImage(canvas, 0, 0);
  return {width: copy.width, height: copy.height, data: context.getImageData(0, 0, copy.width, copy.height).data};
}
async function framebuffer(): Promise<Pixels> {
  const gl = observation().renderer.getContext();
  expect(gl instanceof WebGL2RenderingContext, "Production WebGL2 context required");
  const bytes = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
  const previous = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) as WebGLBuffer | null;
  const buffer = gl.createBuffer(); expect(buffer, "Pixel pack buffer allocation failed");
  let sync: WebGLSync | null = null;
  try {
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes.byteLength, gl.STREAM_READ);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); expect(sync, "Pixel readback fence allocation failed");
    gl.flush(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, previous);
    const deadline = performance.now() + 15000;
    for (;;) {
      const state = gl.clientWaitSync(sync, 0, 0);
      expect(state !== gl.WAIT_FAILED, "GPU pixel readback fence failed");
      if (state === gl.ALREADY_SIGNALED || state === gl.CONDITION_SATISFIED) break;
      expect(performance.now() < deadline, "GPU pixel readback fence timed out");
      await new Promise(resolve => setTimeout(resolve, 4));
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes);
  } finally {
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, previous); if (sync) gl.deleteSync(sync); gl.deleteBuffer(buffer);
  }
  const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight, topDown = new Uint8Array(bytes.length);
  for (let y = 0; y < height; y++) topDown.set(bytes.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
  return {width, height, data: topDown};
}
async function pixelHash(pixels: Pixels) {
  const bytes = new Uint8Array(pixels.data.length); bytes.set(pixels.data);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
function save(name: string, pixels: Pixels) {
  const copy = document.createElement("canvas"); copy.width = pixels.width; copy.height = pixels.height;
  const context = copy.getContext("2d")!, image = context.createImageData(pixels.width, pixels.height);
  image.data.set(pixels.data); context.putImageData(image, 0, 0); pictures.set(name, copy.toDataURL("image/png"));
}
function opticalPixels(pixels: Pixels) {
  let visiblePixels = 0, redPixels = 0;
  for (let i = 0; i < pixels.data.length; i += 4) if (pixels.data[i + 3] > 0) {
    visiblePixels++;
    if (pixels.data[i] > pixels.data[i + 1] * 1.15 && pixels.data[i] > pixels.data[i + 2] * 1.15) redPixels++;
  }
  return {visiblePixels, redPixels};
}
function nativePlanes() {
  const planes: Mesh[] = [];
  observation().scene.traverse(node => {if (node.name === "native-modular-hunter" && (node as Mesh).isMesh) planes.push(node as Mesh);});
  return planes;
}
function planeFor(canvas: HTMLCanvasElement) {
  return nativePlanes().find(mesh => {
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    return "map" in material && (material.map as Texture | null)?.image === canvas;
  });
}
function sun() {
  let result: DirectionalLight | undefined;
  observation().scene.traverse(node => {if ((node as DirectionalLight).isDirectionalLight && node.castShadow) result = node as DirectionalLight;});
  expect(result, "Production shadow-casting sun missing"); return result;
}

async function run(scenario: "surface" | "underground-first") {
  const localKit = kit("jungle"), remoteKit = kit("city");
  const kitsBefore = JSON.stringify([localKit, remoteKit]);
  const localPainter = await createModularHunterCanvasRenderer(localKit);
  const remotePainter = scenario === "surface" ? await createModularHunterCanvasRenderer(remoteKit) : null;
  const painters = [localPainter, ...(remotePainter ? [remotePainter] : [])];
  const canvas = document.createElement("canvas"); canvas.id = "live"; document.querySelector("#live")!.replaceWith(canvas);
  const map: IslesMapV1 = {id: "v274-shadow-reuse-fixture", name: "V274 — shadow reuse", width: 32, depth: 32,
    tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
    sample: (x, z) => ({kind: x === 12 && z === 13 ? "tree" : x === 19 && z === 14 ? "rock" : (x + z) % 2 ? "grass" : "road", height: 0})};
  const scene = createIslesSceneV1(canvas, map,
    {...islesTuning.camera, pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1},
    {streamRadius: 0, hunter: localKit, loadHunterRenderer: async candidate => candidate ? remotePainter! : localPainter});
  scene.resize(dimensions.width, dimensions.height, 1);
  const caster = new Mesh(new BoxGeometry(.65, 2.4, 1.2), new MeshLambertMaterial({color: "#ad7243"}));
  caster.name = "qa-v274-animated-caster"; caster.castShadow = true; caster.receiveShadow = true; caster.position.set(14.5, 1.2, 15.5);
  const mixer = new AnimationMixer(caster);
  const clip = new AnimationClip("qa-v274-caster-turn", 2, [new NumberKeyframeTrack(".rotation[y]", [0, 1, 2], [0, Math.PI / 2, 0])]);
  mixer.clipAction(clip).play();
  const accessory = new Mesh(new BoxGeometry(.7, 1.6, .6), new MeshLambertMaterial({color: "#c2bb69"}));
  accessory.name = "qa-v274-native-accessory-caster"; accessory.castShadow = true; accessory.position.set(.9, 1.1, 0);
  const samples: Array<Record<string, unknown>> = [], faults: Array<Record<string, unknown>> = [];
  let beforeDispose: ReturnType<typeof scene.stats> | undefined;
  let actualRenderer: Record<string, unknown> | undefined;
  let casterAttached = false;

  const stateFor = (options: Options): IslesViewStateV1 => {
    const {seconds} = options, x = options.move ? 17 : 16, y = options.leap === "flight" ? 1.1 : 0;
    const extra: Partial<ModularHunterCanvasFrame> = {maskFlashAt: options.flash ? seconds - .08 : -100,
      pose: options.move ? "run" : "idle", phase: options.move ? .37 : 0, speed: options.move ? 80 : 0, facing: options.move ? -1 : 1};
    if (options.leap) extra.rigFrame = solvePredatorLeapRig({pose: "idle", worldX: 64, worldY: 70, scale: 1,
      facing: 1, verticalVelocity: options.leap === "flight" ? -130 : 0},
      {phase: options.leap, charge: .8, elapsedSeconds: options.leap === "flight" ? .24 : .06, requiresRelease: true});
    const entities: IslesViewStateV1["entities"] = [];
    if (options.includeLocal !== false) entities.push({id: "me", kind: "yautja", x, y, z: 16, facing: Math.PI / 2,
      alive: true, cloaked: options.cloaked ?? true, hunterFrame: frame(seconds, extra), cloakProfile: "classic-1987",
      cloakFromAmount: options.fromAmount ?? ((options.cloaked ?? true) ? 1 : 0), cloakChangedAt: options.changedAt ?? 0});
    if (remotePainter && options.includeRemote !== false) entities.push({id: "remote:v274-fixture", kind: "yautja", x: 17.4, y: 0, z: 17,
      facing: -Math.PI / 2, alive: true, cloaked: options.remoteCloaked ?? true, hunterKit: remoteKit, hunterKitKey: "v274-fixture:city:1",
      hunterFrame: frame(seconds, {facing: -1, maskFlashAt: options.flash ? seconds - .08 : -100}), cloakProfile: "classic-1987",
      cloakFromAmount: (options.remoteCloaked ?? true) ? 1 : 0, cloakChangedAt: 0});
    return {target: {x, y: 1.1, z: 16}, feet: {x, y, z: 16}, yaw: options.yaw ?? 0, zoomHalfHeight: 4.3,
      entities, thermal: options.vision === "thermal", vision: options.vision ?? "normal", seconds, night: options.night,
      underground: options.underground ? {kind: "cave", floor: 0} : null};
  };
  const take = async (name: string, options: Options) => {
    mixer.setTime((options.seconds - 8) % 2);
    const offset = observation().passes.length, state = stateFor(options);
    scene.render(state);
    const passes = observation().passes.slice(offset);
    const pixels = await framebuffer();
    const natives = [];
    for (const [id, painter] of [["me", localPainter], ["remote:v274-fixture", remotePainter]] as const) {
      if (!painter || !state.entities.some(entity => entity.id === id)) continue;
      const body = nativePixels(painter.canvas), optics = nativePixels(painter.maskOpticsCanvas), plane = planeFor(painter.canvas);
      natives.push({id, attached: !!plane, dimensions: [body.width, body.height], bodyRgbaSha256: await pixelHash(body),
        opticsRgbaSha256: await pixelHash(optics), intensity: painter.maskOpticsIntensity, optics: opticalPixels(optics)});
      if (["two-native-pulse", "leap-flight", "thermal"].includes(name)) {
        save(`${scenario}-${name}-${id === "me" ? "local" : "remote"}-body`, body);
        save(`${scenario}-${name}-${id === "me" ? "local" : "remote"}-optics`, optics);
      }
    }
    if (!actualRenderer) {
      const gl = observation().renderer.getContext(), light = sun();
      actualRenderer = {webglVersion: gl.getParameter(gl.VERSION), antialias: gl.getContextAttributes()?.antialias,
        shadowSize: [light.shadow.mapSize.width, light.shadow.mapSize.height], shadowType: observation().renderer.shadowMap.type};
    }
    save(`${scenario}-${name}-scene`, pixels);
    const record = {name, options, sceneRgbaSha256: await pixelHash(pixels), sceneDimensions: [pixels.width, pixels.height], natives, passes,
      shadowUpdates: passes.reduce((sum, pass) => sum + pass.shadowUpdates, 0), shadowDraws: passes.reduce((sum, pass) => sum + pass.shadowDraws, 0),
      casterRotation: caster.rotation.y, casterAttached, shadowMapAllocated: !!sun().shadow.map,
      shadowAutoAfter: observation().renderer.shadowMap.autoUpdate, targetRestored: observation().renderer.getRenderTarget() === null,
      visuals: scene.hunterVisuals(), stats: scene.stats()};
    samples.push(record); return record;
  };
  const fault = (target: "background" | "main") => {
    const observed = observation(), previous = observed.scene.onBeforeRender, offset = observed.passes.length;
    const sentinel = `V274 intentional ${target} render failure`;
    let caught: string | null = null;
    observed.scene.onBeforeRender = function(renderer, ...rest) {
      if ((renderer.getRenderTarget() === null ? "main" : "background") === target) throw Error(sentinel);
      Reflect.apply(previous, this, [renderer, ...rest]);
    };
    try {scene.render(stateFor({seconds: 24, includeRemote: false, flash: true}));}
    catch (error) {caught = error instanceof Error ? error.message : String(error);}
    finally {observed.scene.onBeforeRender = previous;}
    faults.push({target, sentinel, caught, passes: observed.passes.slice(offset),
      shadowAutoAfter: observed.renderer.shadowMap.autoUpdate, targetRestored: observed.renderer.getRenderTarget() === null,
      nativeGroupsVisible: nativePlanes().every(plane => plane.parent?.visible),
      backgroundSamplersRestored: nativePlanes().every(plane => {
        const material = Array.isArray(plane.material) ? plane.material[0] : plane.material;
        return observed.uniforms.get(material)?.uIslesBackground.value === observed.backgroundTarget?.texture;
      }),
      recovery: "State above is captured before fixture-only recovery. V273 background failure is documented, not required to pass restoration."});
    // Explicit recovery only after recording the failed call; allows the same
    // baseline renderer to test the second independent fault without hiding it.
    observed.renderer.setRenderTarget(null); observed.renderer.shadowMap.autoUpdate = true;
    for (const plane of nativePlanes()) {
      if (plane.parent) plane.parent.visible = true;
      const material = Array.isArray(plane.material) ? plane.material[0] : plane.material;
      const uniforms = observed.uniforms.get(material);
      if (uniforms) uniforms.uIslesBackground.value = observed.backgroundTarget?.texture ?? null;
    }
  };
  try {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (scenario === "underground-first") {
      await take("first-allocation-underground", {seconds: 8, underground: true, flash: true});
      await take("underground-initialized", {seconds: 8.2, underground: true});
      await take("first-return-surface", {seconds: 8.4, flash: true});
    } else {
      await take("first-allocation-remote-fallback", {seconds: 8, remoteCloaked: false});
      await new Promise(resolve => setTimeout(resolve, 0));
      observation().scene.add(caster); casterAttached = true;
      await take("two-native-cloaked-idle", {seconds: 8.2});
      await take("two-native-pulse", {seconds: 8.4, flash: true});
      await take("entering-cloak", {seconds: 9.2, fromAmount: 0, changedAt: 9, remoteCloaked: false, flash: true});
      await take("leaving-cloak", {seconds: 9.7, cloaked: false, fromAmount: 1, changedAt: 9.5, remoteCloaked: false, flash: true});
      await take("camera-move-run", {seconds: 10, move: true, yaw: .65, flash: true});
      await take("leap-flight", {seconds: 10.3, leap: "flight", yaw: .65, flash: true});
      await take("leap-land", {seconds: 10.5, leap: "land", flash: true});
      await take("animated-caster-a", {seconds: 12});
      await take("animated-caster-b", {seconds: 12.5});
      const localPlane = planeFor(localPainter.canvas); expect(localPlane?.parent, "Local native parent unavailable for caster guard");
      localPlane.parent.add(accessory);
      await take("native-accessory-visible", {seconds: 13, flash: true});
      accessory.visible = false;
      await take("native-accessory-hidden", {seconds: 13.2, flash: true});
      accessory.removeFromParent();
      observation().afterPass = pass => {
        if (pass.target === "background") {observation().renderer.shadowMap.needsUpdate = true; sun().shadow.needsUpdate = true;}
      };
      try {await take("explicit-shadow-invalidation", {seconds: 13.4, flash: true});}
      finally {observation().afterPass = null;}
      await take("underground-entry", {seconds: 14, underground: true, flash: true});
      await take("return-surface", {seconds: 14.2, flash: true});
      await take("thermal", {seconds: 15, vision: "thermal", flash: true});
      await take("thermal-return-normal", {seconds: 15.2, flash: true});
      await take("night", {seconds: 16, night: true, flash: true});
      await take("last-refractor-disappears", {seconds: 17, includeLocal: false, remoteCloaked: false});
      await take("visible-next-frame", {seconds: 17.2, includeLocal: false, remoteCloaked: false});
      await take("all-hunters-departed", {seconds: 18, includeLocal: false, includeRemote: false});
      // Prepare and compile the newly reattached native material before either
      // fault, so sampler restoration is observed on an existing real shader.
      scene.render(stateFor({seconds: 23, includeRemote: false}));
      fault("background"); fault("main");
    }
    beforeDispose = scene.stats();
  } finally {
    observation().afterPass = null; accessory.removeFromParent(); caster.removeFromParent();
    mixer.stopAllAction(); mixer.uncacheRoot(caster);
    accessory.geometry.dispose(); accessory.material.dispose(); caster.geometry.dispose(); caster.material.dispose(); scene.dispose();
  }
  return {scenario, samples, faults, actualRenderer, beforeDispose, afterDispose: scene.stats(),
    unchangedKits: JSON.stringify([localKit, remoteKit]) === kitsBefore,
    missingAssets: painters.flatMap(painter => painter.missingAssets),
    painterCleanup: painters.map(painter => ({body: [painter.canvas.width, painter.canvas.height], optics: [painter.maskOpticsCanvas.width, painter.maskOpticsCanvas.height]}))};
}

const qa = {run, captures: () => [...pictures.keys()], capture: (name: string) => pictures.get(name) ?? null};
declare global {interface Window {islesShadowReuseV274: typeof qa}}
window.islesShadowReuseV274 = qa;
