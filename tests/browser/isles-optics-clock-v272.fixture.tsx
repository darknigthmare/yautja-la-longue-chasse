import { createModularHunterCanvasRenderer } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";
import { buildIslesHunterAppearanceV269, createIslesPresentationStoreV269, type IslesHunterPresentationFrameV269 } from "../../app/game/isles/islesHunterPresentationV269";
import { createIslesRemoteHuntersV269, type IslesRemoteHunterInputV269 } from "../../app/game/isles/islesRemoteHunterV269";

/** Deterministic clocks feed real store/adapter/native Canvas modules. No full
 * Isles world, WebSocket, audible voice or device-performance claim is made. */
const pictures = new Map<string, string>();
const session = "native-optics-clock-v272";
const base: IslesHunterPresentationFrameV269 = { pose: "idle", phase: 0, speed: 0, verticalVelocity: 0, maskWorn: true, weaponSlot: 0,
  aiming: false, aimAngle: 0, bladeExtension: 0, cloakProfile: "classic-1987", cloakAmount: 1 };
function kit() {
  const campaign = defaultSave("2026-12-08T00:00:00Z");
  campaign.appearance = { ...campaign.appearance, userVariant: undefined, bodyMorphId: "classic", headStyleId: "reference", biomaskId: "jungle",
    lightsV146: { ...campaign.appearance.lightsV146, lenses: "#ff3020" },
    effectsV267: { cloakProfile: "classic-1987", automaticEyeFlash: false, eyeFlashIntensity: .85 },
    piecesV146: { ...campaign.appearance.piecesV146, skin: { primary: "#a6bd6d", secondary: null, accent: null, light: null },
      chest: { primary: "#277e87", secondary: null, accent: null, light: null } } };
  campaign.loadout = { ...campaign.loadout, weaponIds: ["combistick", "wristblades"] };
  return islesHunterLoadoutV268(campaign);
}
function pixelStats(canvas: HTMLCanvasElement) {
  // Read an unscaled, identity copy so QA does not change the native canvas context.
  const readback = document.createElement("canvas");
  readback.width = canvas.width; readback.height = canvas.height;
  const context = readback.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingEnabled = false;
  context.globalCompositeOperation = "copy";
  context.drawImage(canvas, 0, 0);
  const data = context.getImageData(0, 0, readback.width, readback.height).data;
  let visiblePixels = 0, redPixels = 0, alphaSum = 0, maximumAlpha = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) {
      visiblePixels++; alphaSum += data[i + 3]; maximumAlpha = Math.max(maximumAlpha, data[i + 3]);
      if (data[i] > data[i + 1] * 1.15 && data[i] > data[i + 2] * 1.15) redPixels++;
    }
  }
  return { visiblePixels, redPixels, alphaSum, maximumAlpha };
}
async function setup() {
  const selected = kit(), before = JSON.stringify(selected), profile = buildIslesHunterAppearanceV269(selected);
  if (!profile) throw new Error("Native profile was not admitted");
  const painter = await createModularHunterCanvasRenderer(selected), store = createIslesPresentationStoreV269(), remote = createIslesRemoteHuntersV269();
  store.sync([{ id: "actor", presentationSession: session }]);
  store.appearance("actor", { v: 1, session, revision: 1, profile }, 0);
  const receive = (seq: number, t: number, now: number, extra: Partial<IslesHunterPresentationFrameV269> = {}) =>
    store.receivePresentation("actor", { v: 1, session, revision: 1, seq, t, frame: { ...base, ...extra } }, now);
  receive(1, 20, 10000);
  const render = (nowMs: number, seconds: number, extra: Partial<IslesRemoteHunterInputV269> = {}, capture?: string) => {
    const view = store.view("actor", nowMs);
    const entity = remote.entity({ id: "actor", presentation: view, nowMs, seconds, yaw: 0,
      state: { x: 0, y: 0, z: 0, facing: Math.PI / 2, cloaked: true, health: 100 }, ...extra });
    if (!entity.hunterFrame) throw new Error("Native remote frame missing");
    painter.render({ ...entity.hunterFrame, alive: entity.signature?.alive ?? entity.alive, deadFor: entity.deadFor, visionMode: "normal" });
    if (capture) pictures.set(capture, painter.maskOpticsCanvas.toDataURL("image/png"));
    return { intensity: painter.maskOpticsIntensity, ...pixelStats(painter.maskOpticsCanvas),
      sourceMappedAt: view?.maskFlashAt, fresh: view?.fresh, poseAgeMs: view?.ageMs,
      frame: { seconds: entity.hunterFrame.seconds, maskFlashAt: entity.hunterFrame.maskFlashAt, maskFlashNow: entity.hunterFrame.maskFlashNow,
        worn: entity.hunterFrame.maskWorn, paused: entity.hunterFrame.paused, alive: entity.alive } };
  };
  const close = () => {
    painter.dispose(); remote.clear(); store.clear();
    return { missing: painter.missingAssets, profileUnchanged: JSON.stringify(selected) === before,
      disposed: { body: [painter.canvas.width, painter.canvas.height], optics: [painter.maskOpticsCanvas.width, painter.maskOpticsCanvas.height] } };
  };
  return { receive, render, close };
}
const qa = {
  captures() { return [...pictures.keys()]; },
  capture(name: string) { return pictures.get(name) ?? null; },
  async burst() {
    const s = await setup();
    try {
      const noCue = s.receive(2, 20.4, 10500), cue = s.receive(3, 20.49, 10501, { maskFlash: { seq: 1 } });
      const active = s.render(10551, 5.55, {}, "01-native-coalesced-flash");
      s.receive(4, 20.59, 10601, { maskFlash: { seq: 1 } });
      const repeated = s.render(10601, 5.6);
      return { noCue, cue, active, repeated, cleanup: s.close() };
    } finally { s.close(); }
  },
  async slowStep() {
    const s = await setup();
    try {
      s.receive(2, 20.1, 10100, { maskFlash: { seq: 1 } });
      s.render(10100, 5); const first = s.render(10110, 5.01);
      s.receive(3, 20.12, 10120, { maskWorn: false }); const removed = s.render(10120, 5.02);
      s.receive(4, 20.28, 10600, { maskFlash: { seq: 2 } });
      const second = s.render(10600, 5.27, {}, "02-native-new-flash-after-slow-step");
      return { first, removed, second, cleanup: s.close() };
    } finally { s.close(); }
  },
  async expiryAndCancellation() {
    const s = await setup();
    try {
      s.receive(2, 20.1, 10100, { maskFlash: { seq: 1 } }); const active = s.render(10110, 5);
      s.receive(3, 20.8, 10800); const expired = s.render(10800, 5.25, {}, "03-native-expired-source-flash");
      s.receive(4, 21, 11000, { maskFlash: { seq: 2 } }); const next = s.render(11010, 5.3);
      const stale = s.render(11751, 5.55);
      s.receive(5, 21.76, 11760, { maskFlash: { seq: 2 } }); const freshWithoutReplay = s.render(11760, 5.56);
      s.receive(6, 21.8, 11800, { maskFlash: { seq: 3 } }); const newEvent = s.render(11810, 5.57);
      const paused = s.render(11820, 5.58, { paused: true });
      s.receive(7, 22, 12000, { maskFlash: { seq: 4 } }); const receivedPaused = s.render(12010, 5.58, { paused: true });
      const resumed = s.render(12020, 5.59);
      s.receive(8, 22.2, 12200, { maskFlash: { seq: 5 } }); const resumedNewEvent = s.render(12210, 5.6);
      return { active, expired, next, stale, freshWithoutReplay, newEvent, paused, receivedPaused, resumed, resumedNewEvent, cleanup: s.close() };
    } finally { s.close(); }
  },
};
declare global { interface Window { islesOpticsClockV272: typeof qa } }
window.islesOpticsClockV272 = qa;
