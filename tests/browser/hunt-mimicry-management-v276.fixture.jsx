/** Mounted HuntCanvas/provider with the production campaign callback extracted by
 * the QA bundler. Admission uses a clear native Vey encounter, never fake sprites. */
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas, { qaMimicryNativeV276 as native } from "../../app/game/HuntCanvas";
import { defaultSave, parseSaveImport, writeSaveWithStatus } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { GameAudio } from "../../app/game/sound";
import { enemyTrophyGameplayForEnemyId } from "../../app/game/enemyTrophyGameplayV18";
import { HuntFieldAudioProviderV275 } from "../../app/game/HuntFieldAudioContextV275";
import { createNativeMimicryWriterV276 } from "qa-native-mimicry-writer-v276";
import "../../app/globals.css";

const KEY = "mimicry-qa-v276", RESUME = "mimicry-resume-qa-v276";
const owner = "2026-12-09T15:00:00.000Z", mission = MISSION_BY_ID["jungle-vey"];
const faults = { refuse: false, armReadFailure: false, failRead: false };
const storage = {
  get length() { return localStorage.length; }, key: index => localStorage.key(index),
  getItem: key => { if (key === KEY && faults.failRead) { faults.failRead = false; throw Error("QA confirmation read"); } return localStorage.getItem(key); },
  setItem: (key, value) => {
    if (key === KEY && faults.refuse) throw new DOMException("QA quota refusal", "QuotaExceededError");
    localStorage.setItem(key, value);
    if (key === KEY && faults.armReadFailure) { faults.armReadFailure = false; faults.failRead = true; }
  }, removeItem: key => localStorage.removeItem(key), clear: () => localStorage.clear(),
};
function initialSave() {
  const raw = localStorage.getItem(KEY);
  if (raw) { const result = parseSaveImport(raw); if (!result.save) throw Error(result.failure); return result.save; }
  const save = defaultSave(owner);
  save.loadout.gearIds = ["audio-decoy", "snare"];
  save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, "audio-decoy", "snare", "motion-sensor", "netgun"])];
  const result = writeSaveWithStatus(save, storage, KEY);
  if (!result.persisted) throw Error(result.failure);
  return result.save;
}
const audio = new GameAudio(); audio.setMasterVolume(.2);
const audit = { runtime: null, runtimeSerial: 0, setup: [], writes: [], sounds: [], channelEvents: [], resumeFailed: false };
window.huntMimicryManagementV276 = audit;
const channels = [];
// Observe accepted native receipts and cleanup without changing the owner,
// synthesis, samples, effects graph, clocks or return values of the real voice.
function observeChannel(channel, kind) {
  const record = { id: channels.length, kind, receipt: null, accepted: false, stopped: true, disposed: false };
  channels.push(record);
  return new Proxy(channel, { get(target, key) {
    const value = Reflect.get(target, key, target);
    if (typeof value !== "function") return value;
    return (...args) => {
      const result = value.apply(target, args);
      if (key === "cue" || key === "playRecorded") {
        record.accepted = !!result; record.stopped = !result;
        record.receipt = key === "cue" ? result : null;
        audit.channelEvents.push({ id: record.id, kind, action: key, voice: args[0], accepted: !!result, atMs: performance.now() });
      } else if (key === "stop" || key === "dispose") {
        if (!record.stopped || key === "dispose" && !record.disposed)
          audit.channelEvents.push({ id: record.id, kind, action: key, atMs: performance.now() });
        record.stopped = true;
        if (key === "dispose") record.disposed = true;
      }
      return result;
    };
  } });
}
audit.channelState = () => channels.map(record => ({ id: record.id, kind: record.kind,
  accepted: record.accepted, stopped: record.stopped, disposed: record.disposed,
  age: record.receipt?.time() ?? null, duration: record.receipt?.duration ?? null }));
const makeScene = () => observeChannel(audio.createSceneAudio(), "recorded");
const makeVoice = () => observeChannel(audio.createYautjaVocalChannel(), "vocal");

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const saveRef = useRef(save), writeAttemptRef = useRef(null);
  const [mount, setMount] = useState(() => {
    const raw = sessionStorage.getItem(RESUME);
    return raw ? { ...JSON.parse(raw), key: 0 } : { key: 0, run: 0, runId: "mimicry-v276-run-0", snapshot: null, retry: null };
  });
  const commit = useCallback(program => createNativeMimicryWriterV276({ owner, saveRef, writeAttemptRef, storage, key: KEY,
    setSave: next => { saveRef.current = next; setSave(next); audit.writes.push({ confirmed: true, profile: structuredClone(next.mimicryProfileV276) }); },
    setSaveFailure: failure => { if (failure) audit.writes.push({ confirmed: false, failure }); },
  })(program), []);
  useLayoutEffect(() => {
    audit.state = () => {
      const g = audit.runtime?.game;
      if (!g) return null;
      return structuredClone({ ready: audit.runtime.assetsReady, runtimeSerial: audit.runtimeSerial,
        elapsed: g.elapsed, paused: g.paused, phase: g.phase,
        program: g.mimicryProgramV275, traps: g.traps, sensors: g.motionSensorsV275,
        slots: g.arsenal.slots, queuedAudio: g.mimicryAudioEventsV275.length,
        noiseCount: g.noiseEvents.length, corpses: g.huntRites.corpses.map(corpse => ({ id: corpse.id, x: corpse.x, y: corpse.y,
          erased: corpse.erased, claimedBy: corpse.claimedBy, protectedPrey: corpse.protectedPrey })),
        profile: saveRef.current.mimicryProfileV276, storedProfile: JSON.parse(localStorage.getItem(KEY))?.mimicryProfileV276,
        player: { x: g.player.x, y: g.player.y, width: g.player.width, height: g.player.height }, checkpoint: !!g.lastCheckpoint,
        pendingWrite: !!writeAttemptRef.current, resumeFailed: audit.resumeFailed });
    };
    audit.refuseWrites = value => { faults.refuse = value; };
    audit.installGamepad = () => {
      const pad = { id: "QA standard pad", connected: true, index: 0, mapping: "standard", timestamp: 0,
        axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
      Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad] });
      audit.padButtons = indices => {
        pad.timestamp++;
        pad.buttons = pad.buttons.map((_, index) => ({ pressed: indices.includes(index), touched: indices.includes(index), value: indices.includes(index) ? 1 : 0 }));
      };
      audit.setup.push({ action: "virtual standard gamepad at the browser hardware API; production polling and DOM navigation unchanged" });
    };
    audit.loseNextConfirmation = () => { faults.armReadFailure = true; };
    audit.admitCorpse = () => {
      const g = audit.runtime.game, prey = structuredClone(audit.preyTemplate);
      if (g.paused || !["tracking", "target"].includes(g.phase))
        throw Error("Resume the native hunt before admitting lethal contact; its rite registry rejects suspended proofs");
      if (!prey) throw Error("No native encounter prey available");
      Object.assign(prey, { x: g.player.x + g.player.width / 2 + 45 - prey.width / 2,
        y: g.world.floorY - prey.height, health: prey.maxHealth, active: true, alive: true,
        velocityX: 0, velocityY: 0, moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
      g.enemies = [prey];
      native.damageEnemy(g, mission, prey, prey.maxHealth, "melee");
      const corpse = g.huntRites.corpses.find(candidate => candidate.id === prey.id);
      if (!corpse || corpse.protectedPrey) throw Error("Native lethal contact did not register an available body");
      audit.runtime.refresh();
      audit.setup.push({ action: "native lethal contact on an original Vey prey admitted within reach", preyId: prey.id });
      return corpse.id;
    };
    audit.checkpoint = () => {
      const g = audit.runtime.game;
      g.lastCheckpoint = native.captureCheckpoint(g, "retry");
      audit.setup.push({ action: "admit a native retry checkpoint at the current physical state" });
    };
    audit.defeat = () => {
      const g = audit.runtime.game;
      g.player.invulnerability = 0; g.secondWindUsed = true;
      native.hurtPlayer(g, g.player.maxHealth * 5, mission);
      audit.runtime.refresh();
      audit.setup.push({ action: "native lethal damage after Second Wind was exhausted" });
    };
    audit.storeResume = () => {
      const g = audit.runtime.game;
      const snapshot = native.serializeActiveHuntCheckpoint(native.captureCheckpoint(g, "resume"), g.nextCheckpointIndex);
      const retry = g.lastCheckpoint ? native.serializeActiveHuntCheckpoint(g.lastCheckpoint, g.nextCheckpointIndex) : null;
      if (!snapshot) throw Error("Native checkpoint encoder rejected QA state");
      sessionStorage.setItem(RESUME, JSON.stringify({ run: mount.run, runId: mount.runId, snapshot, retry }));
      audit.setup.push({ action: "store native resume payload without editing it" });
    };
    audit.admitWall = present => {
      const g = audit.runtime.game;
      g.world.platforms = g.world.platforms.filter(platform => platform.id !== "qa-management-wall");
      if (present) {
        const device = g.traps[0] ?? g.motionSensorsV275[0];
        if (!device) throw Error("No physical device for the obstruction fixture");
        const originX = g.player.x + g.player.width / 2;
        g.world.platforms.push({ id: "qa-management-wall", x: (originX + device.x) / 2, y: 0,
          width: 5, height: g.world.floorY, collision: "solid" });
      }
      audit.runtime.refresh();
      audit.setup.push({ action: present ? "admit a real solid wall between actor and device" : "remove the admitted fixture wall" });
    };
    audit.newHunt = (sensorOnly = false) => {
      const next = { ...saveRef.current, loadout: { ...saveRef.current.loadout,
        gearIds: sensorOnly ? ["motion-sensor", "netgun"] : ["audio-decoy", "snare"] } };
      const written = writeSaveWithStatus(next, storage, KEY);
      if (!written.persisted) throw Error(written.failure);
      saveRef.current = written.save; setSave(written.save); sessionStorage.removeItem(RESUME);
      audit.runtime = null; audit.resumeFailed = false;
      setMount(previous => ({ key: previous.key + 1, run: previous.run + 1,
        runId: "mimicry-v276-run-" + (previous.run + 1), snapshot: null, retry: null }));
    };
  }, [mount]);
  useLayoutEffect(() => {
    const unlock = () => { void audio.unlock(); };
    document.addEventListener("pointerdown", unlock, true); document.addEventListener("keydown", unlock, true);
    window.__onMimicryNativeV276 = runtime => {
      audit.runtime = runtime;
      audit.runtimeSerial++;
      const g = runtime.game, p = g.player;
      audit.preyTemplate = structuredClone(g.enemies.find(enemy => enemyTrophyGameplayForEnemyId(enemy.archetype)) ?? g.enemies[0]);
      g.world = { ...g.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
      g.enemies = []; g.recoveryNodes = []; g.boss.active = false;
      g.insertion.patrolIds = []; g.insertion.alertedIds = []; g.insertion.companions = [];
      if (!sessionStorage.getItem(RESUME)) Object.assign(p, { x: 1100, y: g.world.floorY - p.height,
        previousY: g.world.floorY - p.height, velocityX: 0, velocityY: 0, grounded: true,
        climbing: false, climbZoneId: null, health: p.maxHealth });
      audit.setup.push({ action: "native Vey encounter admitted on clear ground", runId: g.insertionRunId });
    };
    return () => {
      delete window.__onMimicryNativeV276;
      document.removeEventListener("pointerdown", unlock, true); document.removeEventListener("keydown", unlock, true);
      audio.dispose();
    };
  }, []);
  return <main className="game-shell">
    <HuntFieldAudioProviderV275 createSceneAudio={makeScene} createYautjaVocalAudio={makeVoice}
      mimicryCompletedV275={[]} mimicryProfileV276={save.mimicryProfileV276} commitMimicryProgramV276={commit}>
      <HuntCanvas key={mount.key} mission={mission} encounterRun={mount.run} insertionRunId={mount.runId}
        loadout={save.loadout} inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
        controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
        reducedGore={true} screenShake={false} highContrastVision={false} explorationProgress={save.exploration}
        resumeSnapshot={mount.snapshot} resumeRetryCheckpoint={mount.retry}
        onResumeFailure={() => { audit.resumeFailed = true; }}
        onSound={sound => { if (audit.sounds.length < 100) audit.sounds.push(sound); audio.playSfx(sound); }}
        onFinish={result => { audit.result = result; }} onAbort={result => { audit.result = result; }} />
    </HuntFieldAudioProviderV275>
  </main>;
}
createRoot(document.getElementById("root")).render(<Fixture />);
