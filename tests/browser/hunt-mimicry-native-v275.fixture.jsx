/** Actual HuntCanvas and GameAudio. Only encounter admission and observation are
 * instrumented by the QA bundler; input, pause, deployment and audio stay native. */
import { useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas, { qaMimicryNativeV275 as native } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { GameAudio } from "../../app/game/sound";
import { HuntFieldAudioProviderV275 } from "../../app/game/HuntFieldAudioContextV275";
import "../../app/globals.css";

const save = defaultSave("2026-12-09T12:00:00.000Z"), mission = MISSION_BY_ID["jungle-vey"];
save.loadout.gearIds = ["audio-decoy", "snare"];
save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, "audio-decoy", "snare"])];
const audio = new GameAudio(); audio.setMasterVolume(.4);
const inherited = new URLSearchParams(location.search).get("provider") === "1";
const audit = { inherited, runtime: null, voices: [], recordings: [], spatial: [], stops: [], sounds: [], setup: [], nextChannel: 0 };
window.huntMimicryNativeV275 = audit;
function wrapChannel(channel, type) {
  const id = ++audit.nextChannel;
  const spatial = channel.setSpatial.bind(channel), stop = channel.stop.bind(channel), dispose = channel.dispose.bind(channel);
  channel.setSpatial = (gain, pan) => { if (audit.spatial.length < 500) audit.spatial.push({ id, type, gain, pan }); spatial(gain, pan); };
  channel.stop = () => { audit.stops.push({ id, type, action: "stop" }); stop(); };
  channel.dispose = () => { audit.stops.push({ id, type, action: "dispose" }); dispose(); };
  return { channel, id };
}
function makeVoice() {
  const { channel, id } = wrapChannel(audio.createYautjaVocalChannel(), "vocal"), cue = channel.cue.bind(channel);
  channel.cue = (name, options) => {
    const receipt = cue(name, options);
    audit.voices.push({ id, name, accepted: !!receipt, source: receipt?.source, duration: receipt?.duration, options });
    return receipt;
  };
  return channel;
}
function makeScene() {
  const { channel, id } = wrapChannel(audio.createSceneAudio(), "recording"), play = channel.playRecorded.bind(channel);
  channel.playRecorded = (name, options) => {
    const accepted = play(name, options); audit.recordings.push({ id, name, accepted, options }); return accepted;
  };
  return channel;
}
audit.state = () => {
  const g = audit.runtime?.game;
  if (!g) return null;
  return structuredClone({ elapsed: g.elapsed, paused: g.paused, ready: audit.runtime.assetsReady,
    program: g.mimicryProgramV275, traps: g.traps, charges: g.arsenal.slots.map(slot => slot.charges),
    player: { x: g.player.x, y: g.player.y }, corpses: g.huntRites.corpses,
    sounds: audit.sounds, voices: audit.voices, recordings: audit.recordings, spatial: audit.spatial,
    stops: audit.stops, diagnostics: audio.getAudioDiagnostics().filter(entry => entry.id?.startsWith("mimicry-")) });
};
audit.placePrey = (atTrap = false) => {
  const g = audit.runtime.game, p = g.player;
  const target = atTrap ? g.traps.find(trap => trap.kind === "snare") : null;
  const enemy = native.makeEnemy("qa-mimicry-prey-" + audit.setup.length, "colonial-marine", mission.id,
    target?.x ?? p.x + 45, g.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: (target?.x ?? p.x + p.width / 2 + 40) - 20,
    y: g.world.floorY - 60, width: 40, height: 60, health: 80, maxHealth: 80,
    knockbackRestY: g.world.floorY - 60, scanned: false, active: true, moveSpeed: 0,
    attackCooldown: 1000, damage: 0, velocityX: 0, velocityY: 0 });
  g.enemies = [enemy];
  if (!atTrap) native.damageEnemy(g, mission, enemy, 80, "melee");
  audit.setup.push({ action: atTrap ? "admit a living prey at the actual snare" : "admit and defeat a real nearby prey", id: enemy.id });
};

function Fixture() {
  useLayoutEffect(() => {
    const unlock = () => { void audio.unlock().then(() => audio.preloadSfx(["mimicry-congo-releve"])); };
    document.addEventListener("pointerdown", unlock, true); document.addEventListener("keydown", unlock, true);
    window.__onMimicryNativeV275 = runtime => {
      audit.runtime = runtime;
      const g = runtime.game, p = g.player;
      g.world = { ...g.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
      g.enemies = []; g.recoveryNodes = []; g.boss.active = false;
      g.insertion.patrolIds = []; g.insertion.alertedIds = []; g.insertion.companions = [];
      Object.assign(p, { x: 1100, y: g.world.floorY - p.height, previousY: g.world.floorY - p.height,
        velocityX: 0, velocityY: 0, grounded: true, climbing: false, climbZoneId: null, health: p.maxHealth });
      audit.setup.push({ action: "native Vey encounter on controlled clear ground", x: p.x, floorY: g.world.floorY });
    };
    return () => {
      delete window.__onMimicryNativeV275;
      document.removeEventListener("pointerdown", unlock, true); document.removeEventListener("keydown", unlock, true);
      audio.dispose();
    };
  }, []);
  const services = { createYautjaVocalAudio: makeVoice, createSceneAudio: makeScene, mimicryCompletedV275: ["radios-a"] };
  const hunt = <HuntCanvas mission={mission} encounterRun={0}
    loadout={save.loadout} inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
    controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
    reducedGore={true} screenShake={false} highContrastVision={false} explorationProgress={save.exploration}
    {...inherited ? {} : services}
    onSound={sound => { audit.sounds.push(sound); audio.playSfx(sound); }}
    onFinish={result => { audit.result = result; }} onAbort={result => { audit.result = result; }} />;
  return <main className="game-shell">{inherited
    ? <HuntFieldAudioProviderV275 {...services}>{hunt}</HuntFieldAudioProviderV275> : hunt}</main>;
}
createRoot(document.getElementById("root")).render(<Fixture />);
