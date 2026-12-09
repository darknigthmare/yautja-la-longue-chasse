/** Mounted production HuntCanvas. Only admission/damage fixtures are exposed;
 * gameplay advances exclusively in the component's real rAF and input handlers. */
import { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import HuntCanvas, { qaMountedFeedbackV277 as native } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';
import { YautjaVocalAudio } from '../../app/game/systems/yautjaVocalAudio';
import '../../app/globals.css';

const save = defaultSave('2026-12-09T00:00:00.000Z');
save.inventory.fieldToolIds = ['flaying-tool'];
const mission = MISSION_BY_ID['jungle-vey'];
const appearance = { ...save.appearance, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null };
const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
const audit = { frameSamples: [], longTasks: [], runtime: null, sounds: [], vocals: [], persisted: [], setup: [], removedSupports: null };
window.huntMountedFeedbackV277 = audit;
let audioContext, effects, analyser, voice;
function unlockAudio() {
  if (!audioContext) {
    audioContext = new AudioContext(); effects = audioContext.createGain(); effects.gain.value = .2;
    analyser = audioContext.createAnalyser(); analyser.fftSize = 512;
    effects.connect(analyser); analyser.connect(audioContext.destination);
  }
  return audioContext.resume();
}
const audioState = () => {
  const samples = new Float32Array(512); analyser?.getFloatTimeDomainData(samples);
  return { state: audioContext?.state ?? 'absent', time: audioContext?.currentTime ?? 0,
    rms: Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length) };
};
function makeVoice() {
  voice = new YautjaVocalAudio({ graph: () => audioContext?.state === 'running' ? { context: audioContext, effects } : null,
    unlock: unlockAudio, released() {} });
  const cueNative = voice.cue.bind(voice);
  voice.cue = (cue, options) => {
    const receipt = cueNative(cue, options);
    audit.vocals.push({ cue, elapsed: audit.runtime?.game.elapsed, accepted: !!receipt,
      source: receipt?.source, duration: receipt?.duration, audioTime: audioContext?.currentTime });
    return receipt;
  };
  return voice;
}
audit.audio = audioState;
audit.state = () => {
  const runtime = audit.runtime; if (!runtime) return null;
  const g = runtime.game;
  const canvas = document.querySelector('canvas'), rect = canvas?.getBoundingClientRect(), parent = canvas?.parentElement?.getBoundingClientRect();
  return structuredClone({ alive: runtime.alive, assetsReady: runtime.assetsReady, elapsed: g.elapsed, paused: g.paused, phase: g.phase, floorY: g.world.floorY,
    canvas: canvas ? { width: canvas.width, height: canvas.height, clientWidth: rect.width, clientHeight: rect.height, parentWidth: parent.width, parentHeight: parent.height } : null,
    usedJSHeapSize: performance.memory?.usedJSHeapSize, frameSamples: audit.frameSamples.slice(-12), longTasks: audit.longTasks.slice(-12),
    player: { x: g.player.x, y: g.player.y, health: g.player.health, maxHealth: g.player.maxHealth,
      medicomps: g.player.medicomps, healCooldown: g.player.healCooldown, treatment: g.player.medicompTreatment,
      grounded: g.player.grounded, facing: g.player.facing },
    operation: g.huntRites.operation, corpses: g.huntRites.corpses, events: g.huntRites.completedEventIds,
    harvested: g.huntRites.specimensV112, carrying: g.huntRites.carryingCorpseId,
    inputs: { keyboard: [...runtime.input.keyboardHeld], touch: [...runtime.input.touchHeld] },
    sounds: audit.sounds, vocals: audit.vocals, particles: g.goreParticles.length,
    reducedMotion: g.reducedMotionV270, blood: g.goreParticles.map(p => ({ x: p.x, y: p.y, velocityX: p.velocityX, velocityY: p.velocityY, life: p.life, settled: p.settled })) });
};
audit.canvasDigest = () => {
  const canvas = document.querySelector('canvas'), bytes = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let value = 2166136261; for (const byte of bytes) value = Math.imul(value ^ byte, 16777619) >>> 0;
  return value.toString(16);
};
audit.placePrey = () => {
  const g = audit.runtime.game, p = g.player;
  if (g.huntRites.corpses.length || p.medicompTreatment) throw Error('Fixture admission requires idle hands and no earlier corpse');
  const enemy = native.makeEnemy('qa-mounted-prey', 'colonial-marine', mission.id, p.x + 20, g.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: p.x + 20, y: g.world.floorY - 60, width: 40, height: 60,
    health: 80, maxHealth: 80, knockbackRestY: g.world.floorY - 60, scanned: true, active: true });
  g.enemies = [enemy];
  g.world.climbables = [{ id: 'mounted-qa-tree', kind: 'tree', x: p.x - 82, y: g.world.floorY - 260,
    width: 90, height: 260 }];
  native.damageEnemy(g, mission, enemy, 80, 'melee');
  if (g.huntRites.corpses.length !== 1) throw Error('Actual defeat did not admit exactly one corpse');
  audit.setup.push({ action: 'seed one nearby living human and defeat through native damageEnemy', elapsed: g.elapsed,
    actorId: enemy.id, support: structuredClone(g.world.climbables[0]) });
};
audit.removeSupport = () => {
  const g = audit.runtime.game; audit.removedSupports = structuredClone(g.world.climbables); g.world.climbables = [];
  audit.setup.push({ action: 'remove the authored support from world.climbables', elapsed: g.elapsed });
};
audit.restoreSupport = () => {
  const g = audit.runtime.game; if (!audit.removedSupports) throw Error('No removed support');
  g.world.climbables = structuredClone(audit.removedSupports);
  audit.setup.push({ action: 'restore the exact authored support geometry', elapsed: g.elapsed });
};

function Fixture() {
  useLayoutEffect(() => {
    const unlock = () => { void unlockAudio(); };
    let previousFrame, observerFrame;
    const observeFrame = time => {
      if (previousFrame !== undefined) { audit.frameSamples.push(time - previousFrame); if (audit.frameSamples.length > 240) audit.frameSamples.shift(); }
      if (audit.watchBlood && audit.runtime) { const g = audit.runtime.game;
        audit.bloodTrace.push({ elapsed: g.elapsed, paused: g.paused, reducedMotion: g.reducedMotionV270,
          blood: g.goreParticles.map(p => ({ x: p.x, y: p.y, velocityX: p.velocityX, velocityY: p.velocityY, life: p.life })) });
      }
      if (audit.watchCarry && audit.runtime) { const g = audit.runtime.game, body = g.huntRites.corpses[0];
        audit.carryTrace.push({ elapsed: g.elapsed, facing: g.player.facing, carrying: g.huntRites.carryingCorpseId, x: body?.x, y: body?.y });
      }
      previousFrame = time; observerFrame = requestAnimationFrame(observeFrame);
    };
    observerFrame = requestAnimationFrame(observeFrame);
    const longTaskObserver = new PerformanceObserver(entries => { for (const entry of entries.getEntries()) audit.longTasks.push({ startTime: entry.startTime, duration: entry.duration }); audit.longTasks = audit.longTasks.slice(-240); });
    longTaskObserver.observe({ type: 'longtask', buffered: true });
    document.addEventListener('pointerdown', unlock, true); document.addEventListener('keydown', unlock, true);
    window.__onMountedFeedbackV277 = runtime => {
      audit.runtime = runtime; const g = runtime.game, p = g.player;
      // Controlled admission only. No time, rite receipt or treatment is advanced here.
      g.world = { ...g.world, platforms: [], covers: [], hazards: [], climbables: [] };
      g.enemies = []; g.recoveryNodes = []; g.boss.active = false;
      g.insertion.patrolIds = []; g.insertion.alertedIds = [];
      Object.assign(p, { x: 1100, y: g.world.floorY - p.height, previousY: g.world.floorY - p.height,
        velocityX: 0, velocityY: 0, grounded: true, climbing: false, climbZoneId: null,
        health: p.maxHealth * .35, medicomps: 2, maskOn: false });
      audit.setup.push({ action: 'admit native Jungle Vey encounter on clear ground, no active opponents, 35% health, two charges',
        elapsed: g.elapsed, floorY: g.world.floorY, x: p.x });
    };
    return () => {
      cancelAnimationFrame(observerFrame); longTaskObserver.disconnect();
      delete window.__onMountedFeedbackV277;
      document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('keydown', unlock, true);
      voice?.dispose(); void audioContext?.close();
    };
  }, []);
  return <main className="game-shell"><header><h1>Chasse · contrôle du composant monté</h1>
    <p>Insertion de contrôle avec santé réduite et terrain dégagé. Les commandes, horloges, rites et gestes utilisent le composant de production.</p></header>
    <HuntCanvas mission={mission} encounterRun={0} loadout={loadout} inventory={save.inventory}
      appearance={appearance} difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
      huntAccessibility={save.settings.huntAccessibility} reducedGore={false} screenShake={false} highContrastVision={false}
      explorationProgress={save.exploration} createYautjaVocalAudio={makeVoice}
      onSound={sound => audit.sounds.push({ sound, elapsed: audit.runtime?.game.elapsed })}
      onPersistHunt={payload => audit.persisted.push({ elapsed: audit.runtime?.game.elapsed, payload })}
      onSuspendHunt={payload => audit.persisted.push({ elapsed: audit.runtime?.game.elapsed, payload })}
      onFinish={result => { audit.result = result; }} onAbort={result => { audit.result = result; }} />
  </main>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
