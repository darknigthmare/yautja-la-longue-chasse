import type {Camera, Material, Mesh, Scene, Texture, WebGLRenderer} from "three";
import {createModularHunterCanvasRenderer, type ModularHunterCanvasFrame} from "../../app/game/HuntCanvas";
import {defaultSave} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import {createIslesSceneV1, type IslesViewStateV1} from "../../app/game/isles/islesSceneV1";
import type {IslesMapV1} from "../../app/game/isles/islesMapV1";
import type {VisionMode} from "../../app/game/visionMaterials";
import {YautjaVocalAudio, type YautjaVocalReceipt} from "../../app/game/systems/yautjaVocalAudio";
import islesTuning from "../../app/game/data/islesTuningV1.json";

/** Real factory, real native assets and real Three renderer. Only the clocks and
 * compact map are controlled. The runner's additive observer forwards all calls
 * to the locked Three implementation; it never replaces rendering or painting. */
type Mask = "jungle" | "city" | "feral";
type TextureRecord = {texture: Texture; initialVersion: number; updates: number; disposed: number; updatedVersions: number[]};
type Uniforms = Record<string, {value: unknown}>;
type Observation = {
  renderer: WebGLRenderer; scene: Scene; camera: Camera; renderCalls: number;
  textures: TextureRecord[]; uniforms: WeakMap<Material, Uniforms>;
};
type Pixels = {width: number; height: number; data: Uint8Array | Uint8ClampedArray};
const observation = () => (globalThis as unknown as Record<symbol, Observation>)[Symbol.for("isles-optics-upload-v273")];
const pictures = new Map<string, string>();
const dimensions = {width: 640, height: 480};
function expect(condition: unknown, message: string): asserts condition {if (!condition) throw Error(message);}

function kit(mask: Mask) {
  const campaign = defaultSave("2026-12-09T00:00:00Z");
  campaign.appearance = {...campaign.appearance, userVariant: undefined, bodyMorphId: mask === "feral" ? "feral" : "classic",
    headStyleId: "reference", biomaskId: mask, lightsV146: {...campaign.appearance.lightsV146, lenses: "#ff3020"},
    effectsV267: {cloakProfile: "classic-1987", automaticEyeFlash: false, eyeFlashIntensity: .85},
    piecesV146: {...campaign.appearance.piecesV146,
      skin: {primary: "#a6bd6d", secondary: null, accent: null, light: null},
      chest: {primary: "#277e87", secondary: null, accent: null, light: null}}};
  campaign.loadout = {...campaign.loadout, weaponIds: ["combistick", "wristblades"]};
  return islesHunterLoadoutV268(campaign);
}
const frame = (seconds: number, extra: Partial<ModularHunterCanvasFrame> = {}): ModularHunterCanvasFrame =>
  ({seconds, pose: "idle", phase: 0, speed: 0, verticalVelocity: 0, facing: 1, maskWorn: true, alive: true, ...extra});

function nativePixels(canvas: HTMLCanvasElement): Pixels {
  // QA owns the reader. Never change the native Canvas context or read its pixels
  // in place, and never rescale the authored optical contours.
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
    const deadline = performance.now() + 10000;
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
  let visiblePixels = 0, redPixels = 0, alphaSum = 0;
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (pixels.data[i + 3] > 0) {
      visiblePixels++; alphaSum += pixels.data[i + 3];
      if (pixels.data[i] > pixels.data[i + 1] * 1.15 && pixels.data[i] > pixels.data[i + 2] * 1.15) redPixels++;
    }
  }
  return {visiblePixels, redPixels, alphaSum};
}
function difference(a: Pixels, b: Pixels) {
  expect(a.width === b.width && a.height === b.height, "Pixel dimensions changed");
  let changed = 0, absolute = 0, redIncreased = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const delta = [0, 1, 2, 3].reduce((sum, channel) => sum + Math.abs(a.data[i + channel] - b.data[i + channel]), 0);
    if (delta) changed++; absolute += delta;
    if (b.data[i] > a.data[i] + 8 && b.data[i] > b.data[i + 1] * 1.15 && b.data[i] > b.data[i + 2] * 1.15) redIncreased++;
  }
  return {changed, absolute, redIncreased};
}
const textureState = (record: TextureRecord) => ({version: record.texture.version, updates: record.updates, disposed: record.disposed});

async function runProfile(mask: Mask, role: "local" | "remote" = "local") {
  const selected = kit(mask), profileBefore = JSON.stringify(selected), id = role === "local" ? "me" : "remote:optical-fixture";
  const painters: Awaited<ReturnType<typeof createModularHunterCanvasRenderer>>[] = [];
  const localPainter = await createModularHunterCanvasRenderer(selected); painters.push(localPainter);
  const targetPainter = role === "local" ? localPainter : await createModularHunterCanvasRenderer(selected);
  if (targetPainter !== localPainter) painters.push(targetPainter);
  // Each owned Three renderer receives a fresh browser context. Reusing the
  // old canvas after renderer.dispose would keep its unpack pixelStore flags
  // while the next renderer initializes its default 3D textures.
  const canvas = document.createElement("canvas"); canvas.id = "live";
  document.querySelector("#live")!.replaceWith(canvas);
  const map: IslesMapV1 = {id: "v273-optical-upload-fixture", name: "V273 — optical texture upload", width: 32, depth: 32,
    tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
    sample: (x, z) => ({kind: (x + z) % 2 ? "grass" : "road", height: 0})};
  const scene = createIslesSceneV1(canvas, map,
    {...islesTuning.camera, pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1},
    {streamRadius: 0, hunter: selected, loadHunterRenderer: async candidate => candidate ? targetPainter : localPainter});
  scene.resize(dimensions.width, dimensions.height, 1);
  const audioContext = new AudioContext(); await audioContext.suspend();
  const effects = audioContext.createGain(); effects.connect(audioContext.destination);
  // Real engine receipts and AudioNodes, with a suspended real context so their
  // ages are reproducible. This is not an audible or audio-latency check.
  const vocals = new YautjaVocalAudio({graph: () => ({context: audioContext, effects}), unlock: () => audioContext.resume(), sample: () => null});
  const prefix = `${mask}-${role}`;
  const samples: Array<Record<string, unknown>> = [];
  let body: TextureRecord | undefined, optics: TextureRecord | undefined, uniforms: Uniforms | undefined;
  let originalReceipt: YautjaVocalReceipt | null = null, freshReceipt: YautjaVocalReceipt | null = null;
  let beforeDispose: ReturnType<typeof scene.stats> | undefined;
  let emission: ReturnType<typeof difference> | undefined;
  let warmup: unknown;
  let actualRenderer: {webglVersion: string; antialias: boolean | undefined; shadows: Array<{width: number; height: number}>} | undefined;
  const render = (seconds: number, extra: Partial<ModularHunterCanvasFrame> = {}, vision: VisionMode = "normal", cloaked = true) => {
    const state: IslesViewStateV1 = {target: {x: 16, y: 1.1, z: 16}, feet: {x: 16, y: 0, z: 16}, yaw: 0, zoomHalfHeight: 2.7,
      entities: [{id, kind: "yautja", x: 16, y: 0, z: 16, facing: Math.PI / 2, alive: extra.alive ?? true, cloaked,
        hunterKit: role === "remote" ? selected : undefined, hunterKitKey: role === "remote" ? prefix : undefined,
        hunterFrame: frame(seconds, extra), cloakProfile: "classic-1987", cloakFromAmount: cloaked ? 1 : 0, cloakChangedAt: 0}],
      thermal: vision === "thermal", vision, seconds};
    scene.render(state);
  };
  try {
    // Let the real remote native pool finish its chained Promise ownership
    // callbacks before the second attachment frame. No renderer is bypassed.
    await new Promise(resolve => setTimeout(resolve, 0)); render(8);
    await new Promise(resolve => setTimeout(resolve, 0)); render(8);
    body = observation().textures.find(record => record.texture.image === targetPainter.canvas);
    optics = observation().textures.find(record => record.texture.image === targetPainter.maskOpticsCanvas);
    expect(body && optics, `${prefix}: actual native CanvasTextures were not observed`);
    let plane: Mesh | undefined;
    observation().scene.traverse(node => {
      const mesh = node as Mesh, material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (mesh.name === "native-modular-hunter" && material && "map" in material && (material.map as Texture)?.image === targetPainter.canvas) plane = mesh;
    });
    expect(plane, `${prefix}: real native mesh missing`);
    const material = Array.isArray(plane.material) ? plane.material[0] : plane.material;
    uniforms = observation().uniforms.get(material);
    expect(uniforms && uniforms.uIslesOptics.value === optics.texture, `${prefix}: actual compiled optical sampler missing`);
    warmup = {body: textureState(body), optics: textureState(optics), initialBodyVersion: body.initialVersion,
      initialOpticsVersion: optics.initialVersion, stats: scene.stats()};
    const gl = observation().renderer.getContext();
    const shadows: Array<{width: number; height: number}> = [];
    observation().scene.traverse(node => {
      const light = node as unknown as {castShadow?: boolean; shadow?: {mapSize: {width: number; height: number}}};
      if (light.castShadow && light.shadow) shadows.push({width: light.shadow.mapSize.width, height: light.shadow.mapSize.height});
    });
    actualRenderer = {webglVersion: gl.getParameter(gl.VERSION) as string, antialias: gl.getContextAttributes()?.antialias, shadows};
    const take = async (name: string, seconds: number, extra: Partial<ModularHunterCanvasFrame> = {}, vision: VisionMode = "normal", cloaked = true, expectedEmission = false) => {
      const before = {body: textureState(body!), optics: textureState(optics!), calls: observation().renderCalls};
      render(seconds, extra, vision, cloaked);
      const after = {body: textureState(body!), optics: textureState(optics!), calls: observation().renderCalls};
      const pixels = await framebuffer(), bodyPixels = nativePixels(targetPainter.canvas), lensPixels = nativePixels(targetPainter.maskOpticsCanvas);
      const hashes = await Promise.all([pixelHash(pixels), pixelHash(bodyPixels), pixelHash(lensPixels)]);
      const visual = scene.hunterVisuals().find(value => value.id === id); expect(visual?.native, `${prefix}: lost native painter`);
      const state = {name, seconds, vision, cloaked, expectedEmission: expectedEmission && mask !== "feral",
        paused: extra.paused ?? false, alive: extra.alive ?? true, maskWorn: extra.maskWorn ?? true,
        flashAt: extra.maskFlashAt ?? null, frameOpticsNow: extra.maskFlashNow ?? null,
        intensity: targetPainter.maskOpticsIntensity, enabled: uniforms!.uIslesOpticsEnabled.value,
        canvasOptics: opticalPixels(lensPixels), visual,
        body: {versionDelta: after.body.version - before.body.version, updateDelta: after.body.updates - before.body.updates, ...after.body},
        optics: {versionDelta: after.optics.version - before.optics.version, updateDelta: after.optics.updates - before.optics.updates, ...after.optics},
        renderCalls: after.calls - before.calls, sceneRgbaSha256: hashes[0], bodyRgbaSha256: hashes[1], opticsRgbaSha256: hashes[2],
        sceneDimensions: [pixels.width, pixels.height], nativeDimensions: [bodyPixels.width, bodyPixels.height],
        receipt: extra.vocalReceipt ? {cue: extra.vocalReceipt.cue, source: extra.vocalReceipt.source, age: extra.vocalReceipt.time()} : null};
      samples.push(state); save(`${prefix}-${name}`, pixels);
      if (["pulse", "expired", "removed", "dead", "revived-new", "relocated-pulse"].includes(name)) {
        save(`${prefix}-${name}-body`, bodyPixels); save(`${prefix}-${name}-optics`, lensPixels);
      }
      return pixels;
    };
    const idle = await take("idle", 10.08);
    await take("idle-held", 10.08);
    const pulse = await take("pulse", 10.08, {maskFlashAt: 10}, "normal", true, true);
    emission = difference(idle, pulse);
    await take("pulse-held", 10.08, {maskFlashAt: 10}, "normal", true, true);
    await take("pulse-decay", 10.24, {maskFlashAt: 10}, "normal", true, true);
    await take("expired", 10.7, {maskFlashAt: 10});
    await take("expired-held", 10.7, {maskFlashAt: 10});
    await take("fresh-after-expiry", 12.08, {maskFlashAt: 12}, "normal", true, true);
    await take("removed", 12.1, {maskFlashAt: 12, maskWorn: false});
    await take("remasked-old", 12.11, {maskFlashAt: 12});
    await take("remasked-new", 14.08, {maskFlashAt: 14}, "normal", true, true);
    await take("paused", 14.1, {maskFlashAt: 14, paused: true});
    await take("received-paused", 15.08, {maskFlashAt: 15, paused: true});
    await take("resumed-old", 15.1, {maskFlashAt: 15});
    await take("resumed-new", 16.08, {maskFlashAt: 16}, "normal", true, true);
    originalReceipt = vocals.cue("roar", {offsetSeconds: .7, gain: .2, variant: 0});
    expect(originalReceipt, "Real audio engine refused initial receipt");
    await take("voice-pulse", 18.08, {maskFlashAt: 18, vocalReceipt: originalReceipt}, "normal", true, true);
    vocals.stop();
    await take("dead", 18.1, {maskFlashAt: 18, alive: false, vocalReceipt: originalReceipt});
    await take("dead-settled", 18.4, {maskFlashAt: 18, alive: false, vocalReceipt: originalReceipt});
    await take("revived-old", 18.45, {maskFlashAt: 18, vocalReceipt: originalReceipt});
    freshReceipt = vocals.cue("growl", {offsetSeconds: .5, gain: .2, variant: 1});
    expect(freshReceipt, "Real audio engine refused new receipt");
    await take("revived-new", 20.08, {maskFlashAt: 20, vocalReceipt: freshReceipt}, "normal", true, true);
    for (const [index, vision] of (["thermal", "electro", "predtech"] as const).entries()) {
      const at = 22 + index * 2;
      await take(`${vision}-pulse`, at + .08, {maskFlashAt: at}, vision);
      await take(`${vision}-return-normal`, at + .12, {maskFlashAt: at}, "normal", true, true);
    }
    await take("normal-fresh", 28.08, {maskFlashAt: 28}, "normal", true, true);
    await take("visible-pulse", 30.08, {maskFlashAt: 30}, "normal", false, true);
    await take("visible-expired", 30.7, {maskFlashAt: 30}, "normal", false);
    await take("cloaked-idle", 32.08);
    await take("relocated-pulse", 34.08, {maskFlashAt: 34, facing: -1, pose: "run", phase: .37, speed: 80}, "normal", true, true);
    await take("relocated-expired", 34.7, {maskFlashAt: 34, facing: -1, pose: "run", phase: .37, speed: 80});
    // The observer's optical clock may expire while body time advances slowly.
    await take("observer-pulse", 35, {maskFlashAt: 100, maskFlashNow: 100.08}, "normal", true, true);
    await take("observer-expired", 35.01, {maskFlashAt: 100, maskFlashNow: 100.7});
    beforeDispose = scene.stats();
  } finally {
    vocals.dispose(); effects.disconnect(); await audioContext.close(); scene.dispose();
  }
  return {mask, role, samples, emission, warmup, missingAssets: painters.flatMap(painter => painter.missingAssets),
    unchangedProfile: JSON.stringify(selected) === profileBefore, beforeDispose, afterDispose: scene.stats(),
    textureCleanup: {body: body && textureState(body), optics: optics && textureState(optics)},
    painterCleanup: painters.map(painter => ({body: [painter.canvas.width, painter.canvas.height], optics: [painter.maskOpticsCanvas.width, painter.maskOpticsCanvas.height]})),
    audioCleanup: {state: audioContext.state, oldReceiptExpired: originalReceipt?.time() === null, freshReceiptExpired: freshReceipt?.time() === null},
    actualRenderer};
}

const qa = {runProfile, captures: () => [...pictures.keys()], capture: (name: string) => pictures.get(name) ?? null};
declare global {interface Window {islesOpticsUploadV273: typeof qa}}
window.islesOpticsUploadV273 = qa;
