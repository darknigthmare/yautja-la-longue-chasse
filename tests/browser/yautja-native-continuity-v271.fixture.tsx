import { createModularHunterCanvasRenderer, type ModularHunterCanvasFrame } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";
import { createIslesSceneV1, type IslesViewStateV1 } from "../../app/game/isles/islesSceneV1";
import type { IslesMapV1 } from "../../app/game/isles/islesMapV1";
import type { VisionMode } from "../../app/game/visionMaterials";
import { YautjaVocalAudio } from "../../app/game/systems/yautjaVocalAudio";
import islesTuning from "../../app/game/data/islesTuningV1.json";

/** Real native compositor + real Three scene on a deliberately small deterministic
 * map. This fixture is neither two full Isles clients nor a campaign playthrough. */
const pictures = new Map<string, string>();
const head = { x: 145, y: 65, width: 130, height: 140 };
function save(name: string, canvas: HTMLCanvasElement) { pictures.set(name, canvas.toDataURL("image/png")); }
function pixels(canvas: HTMLCanvasElement) {
  const copy = document.createElement("canvas"); copy.width = canvas.width; copy.height = canvas.height;
  const context = copy.getContext("2d")!; context.drawImage(canvas, 0, 0);
  return { width: canvas.width, height: canvas.height, data: context.getImageData(0, 0, canvas.width, canvas.height).data };
}
function difference(a: ReturnType<typeof pixels>, b: ReturnType<typeof pixels>, region = { x: 0, y: 0, width: a.width, height: a.height }) {
  let changed = 0, absolute = 0, redIncreased = 0;
  for (let y = region.y; y < region.y + region.height; y++) for (let x = region.x; x < region.x + region.width; x++) {
    const at = (y * a.width + x) * 4;
    const delta = Math.abs(a.data[at] - b.data[at]) + Math.abs(a.data[at + 1] - b.data[at + 1]) + Math.abs(a.data[at + 2] - b.data[at + 2]) + Math.abs(a.data[at + 3] - b.data[at + 3]);
    if (delta) changed++;
    if (b.data[at] > a.data[at] + 8 && b.data[at] > b.data[at + 1] * 1.15 && b.data[at] > b.data[at + 2] * 1.15) redIncreased++;
    absolute += delta;
  }
  return { changed, absolute, redIncreased, region };
}
function visible(canvas: HTMLCanvasElement) {
  const image = pixels(canvas); let count = 0, maximumAlpha = 0;
  for (let i = 3; i < image.data.length; i += 4) { if (image.data[i]) count++; maximumAlpha = Math.max(maximumAlpha, image.data[i]); }
  return { count, maximumAlpha };
}
function kit(mask: "jungle" | "city" | "feral") {
  const campaign = defaultSave("2026-12-08T00:00:00Z");
  campaign.appearance = { ...campaign.appearance, userVariant: undefined, bodyMorphId: mask === "feral" ? "feral" : "classic", headStyleId: "reference", biomaskId: mask,
    lightsV146: { ...campaign.appearance.lightsV146, lenses: "#ff3020" },
    piecesV146: { ...campaign.appearance.piecesV146, skin: { primary: "#a6bd6d", secondary: null, accent: null, light: null }, chest: { primary: "#277e87", secondary: null, accent: null, light: null } } };
  campaign.loadout = { ...campaign.loadout, weaponIds: ["combistick", "wristblades"] };
  return islesHunterLoadoutV268(campaign);
}
const frame = (seconds: number, extra: Partial<ModularHunterCanvasFrame> = {}): ModularHunterCanvasFrame => ({ seconds, pose: "idle", phase: 0, speed: 0, verticalVelocity: 0, facing: 1, maskWorn: true, alive: true, ...extra });
const clockDelay = (context: AudioContext, target: number) => new Promise<void>((resolve, reject) => {
  const deadline = performance.now() + 4000;
  const tick = () => { if (context.currentTime >= target) resolve(); else if (performance.now() > deadline) reject(new Error(`Audio clock stopped (${context.state})`)); else setTimeout(tick, 8); }; tick();
});

const qa = {
  captures() { return [...pictures.keys()]; },
  capture(name: string) { return pictures.get(name) ?? null; },
  async faceLifecycle() {
    const selected = kit("feral"), before = JSON.stringify(selected);
    const painter = await createModularHunterCanvasRenderer(selected);
    const context = new AudioContext(), effects = context.createGain(); effects.connect(context.destination);
    const vocals = new YautjaVocalAudio({ graph: () => ({ context, effects }), unlock: () => context.resume(), sample: () => null });
    try {
      await context.resume();
      painter.render(frame(1, { maskWorn: false })); const resting = pixels(painter.canvas);
      const receipt = vocals.cue("roar", { offsetSeconds: .7, gain: .2, variant: 0 });
      if (!receipt) throw new Error("Actual AudioContext refused the roar");
      const intent = { gaze: { x: .8, y: -.4 }, exertion: .8 };
      painter.render(frame(1, { maskWorn: false, vocalReceipt: receipt, faceIntent: intent }));
      await clockDelay(context, context.currentTime + .13);
      painter.render(frame(1.15, { maskWorn: false, vocalReceipt: receipt, faceIntent: intent }));
      const speaking = pixels(painter.canvas), speakingAge = receipt.time(); save("native-face-speaking", painter.canvas);
      vocals.stop();
      painter.render(frame(1.15, { maskWorn: false, alive: false, vocalReceipt: receipt, faceIntent: intent }));
      const deathStart = pixels(painter.canvas);
      painter.render(frame(1.45, { maskWorn: false, alive: false, vocalReceipt: receipt, faceIntent: intent }));
      const dead = pixels(painter.canvas); save("native-face-dead-settled", painter.canvas);
      const stillness = [];
      for (const seconds of [4.79, 9.49, 14.19]) {
        painter.render(frame(seconds, { maskWorn: false, alive: false, vocalReceipt: receipt, faceIntent: intent }));
        stillness.push({ seconds, ...difference(dead, pixels(painter.canvas), head) });
      }
      painter.render(frame(14.3, { maskWorn: false, alive: true, vocalReceipt: receipt }));
      const revived = pixels(painter.canvas);
      const fresh = vocals.cue("growl", { offsetSeconds: .5, gain: .2, variant: 1 });
      if (!fresh) throw new Error("Actual AudioContext refused a fresh living growl");
      painter.render(frame(14.31, { maskWorn: false, vocalReceipt: fresh, faceIntent: intent }));
      await clockDelay(context, context.currentTime + .13);
      painter.render(frame(14.45, { maskWorn: false, vocalReceipt: fresh, faceIntent: intent }));
      const next = pixels(painter.canvas); save("native-face-revived-new-voice", painter.canvas);
      return { missing: painter.missingAssets, source: receipt.source, speakingAge, freshAge: fresh.time(),
        speaking: difference(resting, speaking, head), deathStartsContinuously: difference(speaking, deathStart, head),
        deathSettles: difference(speaking, dead, head), stillness, oldReceiptExpired: receipt.time() === null,
        revivedWithoutOldVoice: difference(dead, revived, head), freshVoice: difference(revived, next, head), unchangedProfile: JSON.stringify(selected) === before };
    } finally { vocals.dispose(); effects.disconnect(); await context.close(); painter.dispose(); }
  },
  async nativeOptics(mask: "jungle" | "city" | "feral") {
    const painter = await createModularHunterCanvasRenderer(kit(mask));
    const inspect = () => ({ intensity: painter.maskOpticsIntensity, ...visible(painter.maskOpticsCanvas) });
    try {
      painter.render(frame(10.08)); const baseline = inspect();
      painter.render(frame(10.08, { maskFlashAt: 10 })); const active = inspect(); save(`native-${mask}-optics`, painter.maskOpticsCanvas);
      painter.render(frame(10.08, { maskFlashAt: 10, paused: true })); const paused = inspect();
      painter.render(frame(11, { maskFlashAt: 10 })); const resumed = inspect();
      painter.render(frame(12.08, { maskFlashAt: 12 })); const fresh = inspect();
      painter.render(frame(12.1, { maskFlashAt: 12, maskWorn: false })); const removed = inspect();
      painter.render(frame(12.11, { maskFlashAt: 12, maskWorn: true })); const reequipped = inspect();
      painter.render(frame(14.08, { maskFlashAt: 14, alive: false })); const dead = inspect();
      painter.render(frame(14.2, { maskFlashAt: 14, alive: true })); const revived = inspect();
      const spectral = [];
      for (const [index, visionMode] of (["thermal", "electro", "predtech"] as const).entries()) {
        painter.render(frame(16 + index + .08, { maskFlashAt: 16 + index, visionMode })); spectral.push({ visionMode, ...inspect() });
      }
      return { mask, missing: painter.missingAssets, baseline, active, paused, resumed, fresh, removed, reequipped, dead, revived, spectral };
    } finally { painter.dispose(); }
  },
  async sceneOptics(mask: "jungle" | "city" | "feral") {
    const selected = kit(mask), before = JSON.stringify(selected), painter = await createModularHunterCanvasRenderer(selected);
    const canvas = document.createElement("canvas"); canvas.width = 800; canvas.height = 600;
    const previous = document.querySelector("[data-native-continuity-scene]"); previous?.remove();
    canvas.dataset.nativeContinuityScene = "true"; document.body.append(canvas);
    const map: IslesMapV1 = { id: "v271-small-optical-fixture", name: "V271 — continuité native", width: 32, depth: 32, tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
      sample: (x, z) => ({ kind: (x + z) % 2 ? "grass" : "road", height: 0 }) };
    const scene = createIslesSceneV1(canvas, map, { ...islesTuning.camera, pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1 },
      { streamRadius: 0, hunter: selected, loadHunterRenderer: async () => painter });
    await Promise.resolve();
    scene.resize(800, 600, 1);
    const render = (seconds: number, extra: Partial<ModularHunterCanvasFrame> = {}, vision: VisionMode = "normal") => {
      const state: IslesViewStateV1 = { target: { x: 16, y: 1.1, z: 16 }, feet: { x: 16, y: 0, z: 16 }, yaw: 0, zoomHalfHeight: 2.7,
        entities: [{ id: "me", kind: "yautja", x: 16, y: 0, z: 16, facing: Math.PI / 2, alive: extra.alive ?? true, cloaked: true,
          hunterFrame: frame(seconds, extra), cloakProfile: "classic-1987", cloakFromAmount: 1, cloakChangedAt: 0 }],
        thermal: vision === "thermal", vision, seconds };
      scene.render(state); return { stats: scene.stats(), visual: scene.hunterVisuals()[0] };
    };
    try {
      render(20.08); const baseline = pixels(canvas); save(`isles-${mask}-cloak-no-flash`, canvas);
      const active = render(20.08, { maskFlashAt: 20 }); const illuminated = pixels(canvas); save(`isles-${mask}-cloak-flash`, canvas);
      const modes = [];
      for (const [index, vision] of (["thermal", "electro", "predtech"] as const).entries()) {
        const now = 22 + index + .08;
        render(now, {}, vision); const without = pixels(canvas);
        const visual = render(now, { maskFlashAt: 22 + index }, vision).visual;
        const withPulse = pixels(canvas); let coldBlue = 0, green = 0;
        for (let i = 0; i < withPulse.data.length; i += 4) { const r = withPulse.data[i], g = withPulse.data[i + 1], b = withPulse.data[i + 2]; if (b > r * 1.8 && b > g * 1.15) coldBlue++; if (g > r * 1.4 && g > b * 1.2) green++; }
        modes.push({ vision, visual, delta: difference(without, withPulse), coldBlue, green });
        if (mask === "jungle") save(`isles-jungle-${vision}`, canvas);
      }
      const pause = render(26.08, { maskFlashAt: 26, paused: true }).visual;
      const removed = render(28.08, { maskFlashAt: 28, maskWorn: false }).visual;
      const death = render(30.08, { maskFlashAt: 30, alive: false }).visual;
      const beforeDispose = scene.stats(); scene.dispose(); const afterDispose = scene.stats();
      return { mask, active, emittedPixels: difference(baseline, illuminated), modes, pause, removed, death, beforeDispose, afterDispose, unchangedProfile: JSON.stringify(selected) === before };
    } finally { scene.dispose(); }
  },
};
Object.assign(window, { nativeContinuityQA: qa });
