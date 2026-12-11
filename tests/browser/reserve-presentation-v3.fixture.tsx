/** Production Reserve components and writer, isolated from GameClient for QA.
 * Campaign prerequisites are declared in the preparation worker. Observations
 * are copies; browser actions never patch the simulation or a departure. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveCaptureExpeditionPanelV2 from '../../app/game/ReserveCaptureExpeditionPanelV2';
import ReserveHuntCommandV1 from '../../app/game/ReserveHuntCommandV1';
import ReserveHuntFieldV2 from '../../app/game/ReserveHuntFieldV2';
import { loadSaveWithStatus, writeSaveWithStatus } from '../../app/game/save';
import { GameAudio } from '../../app/game/sound';
import type { SceneAudioPort, SceneAudioSound } from '../../app/game/systems/sceneAudio';
import { RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1 } from '../../app/game/systems/reserveHuntDeploymentAudioV1';
import { reserveCaptureExpeditionReadoutV2 } from '../../app/game/systems/reserveCaptureExpeditionV2';
import { getReserveHuntView, runReserveHuntCommand, type ReserveHuntCommandV1 as Command } from '../../app/game/systems/reserveHuntV1';
import type { SaveGame } from '../../app/game/types';

const KEY = 'reserve-presentation-qa-v3';
type AudioTrace = { method: string; port: number; tick: number | null; accepted?: boolean; sound?: SceneAudioSound; cue?: string; offset?: number };
declare global {
  interface Window {
    __reservePresentationQaV3: () => { save: SaveGame; view: ReturnType<typeof getReserveHuntView>; audio: AudioTrace[]; commands: { command: Command; persisted: boolean }[] };
    __reservePresentationAudioV3: AudioTrace[];
  }
}
function initialSave() {
  const parsed = loadSaveWithStatus(localStorage, KEY);
  if (!parsed.loaded || parsed.source !== 'primary') throw new Error('A declared, persisted campaign is required: ' + parsed.failure);
  return parsed.save;
}
function Fixture() {
  const [save, setSave] = useState(initialSave), latest = useRef(save);
  const [catalogue, setCatalogue] = useState(() => !save.reserveHuntV1?.active && new URLSearchParams(location.search).has('catalogue'));
  const [exited, setExited] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const audio = useRef<GameAudio | null>(null), audioSerial = useRef(0);
  const commands = useRef<{ command: Command; persisted: boolean }[]>([]);
  const exitRef = useRef<{ saveAndExit(): void } | null>(null);
  const capture = reserveCaptureExpeditionReadoutV2(save);
  useEffect(() => {
    const engine = new GameAudio({ manifestUrl: '/qa-audio-manifest.json' });
    audio.current = engine;
    return () => { engine.dispose(); if (audio.current === engine) audio.current = null; };
  }, []);
  useEffect(() => {
    audio.current?.setMix({ master: save.settings.masterVolume, effects: save.settings.effectsVolume, music: 0, muted: false });
  }, [save.settings]);
  const createSceneAudio = useCallback((): SceneAudioPort | null => {
    const voice = audio.current?.createSceneAudio();
    if (!voice) return null;
    const port = ++audioSerial.current;
    const record = (event: Omit<AudioTrace, 'port' | 'tick'>) => {
      const field = document.querySelector<HTMLElement>('[data-reserve-managed-field]');
      (window.__reservePresentationAudioV3 ??= []).push({ ...event, port, tick: field ? Number(field.dataset.fieldTick) : null });
    };
    return {
      play(sound, playback) { const accepted = voice.play(sound, playback); record({ method: 'play', accepted, sound: structuredClone(sound),
        cue: Object.entries(RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1).find(([, candidate]) => candidate === sound)?.[0], offset: playback?.offsetSeconds }); return accepted; },
      loop(key, sound) { record({ method: 'loop:' + key }); voice.loop(key, sound); },
      unlock() { record({ method: 'unlock' }); voice.unlock(); },
      stop() { record({ method: 'stop' }); voice.stop(); },
      dispose() { record({ method: 'dispose' }); voice.dispose(); },
    };
  }, []);
  useEffect(() => {
    window.__reservePresentationQaV3 = () => ({ save: structuredClone(latest.current), view: getReserveHuntView(latest.current),
      audio: structuredClone(window.__reservePresentationAudioV3 ?? []), commands: structuredClone(commands.current) });
  }, []);
  function persist(candidate: SaveGame) {
    const result = writeSaveWithStatus(candidate, localStorage, KEY);
    if (!result.persisted) return false;
    latest.current = result.save; setSave(result.save); return true;
  }
  function onCommand(command: Command) {
    const result = runReserveHuntCommand(latest.current, command);
    const trace = { command: structuredClone(command), persisted: false }; commands.current.push(trace);
    if (!result.ok) return result;
    if (!persist({ ...latest.current, ...result.update })) return { ok: false, message: 'Écriture non confirmée dans cette recette.' };
    trace.persisted = true; return { ok: true, message: result.message };
  }
  const effectsToggle = <button type="button" data-qa-effects-toggle onClick={() => persist({ ...latest.current, settings: {
    ...latest.current.settings, effectsVolume: latest.current.settings.effectsVolume > 0 ? 0 : .7 } })}>
    {save.settings.effectsVolume > 0 ? 'Couper les effets' : 'Activer les effets'}</button>;
  return <>
    <nav aria-label="Commandes de recette" style={{ padding: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {!save.reserveHuntV1?.active && <button type="button" onClick={() => setCatalogue(value => !value)}>{catalogue ? 'Préparer la réserve' : 'Examiner les captures'}</button>}
      {!save.reserveHuntV1?.active && effectsToggle}
    </nav>
    {exited ? <p role="status">Scène fermée, sauvegarde conservée.</p> : catalogue ? <ReserveCaptureExpeditionPanelV2 save={save} readout={capture}
      onLaunch={() => { throw new Error('This recipe inspects eligibility; physical capture has its own existing recipe.'); }}
      onSettle={() => { throw new Error('No capture return in this fixture.'); }} onRetry={() => { throw new Error('No pending capture write.'); }} onClose={() => setCatalogue(false)} />
      : <ReserveHuntCommandV1 save={save} onCommand={onCommand} onClose={() => exitRef.current ? exitRef.current.saveAndExit() : setExited(true)}
        onCaptureExpedition={() => setCatalogue(true)}
        fieldSlot={save.reserveHuntV1?.active ? <ReserveHuntFieldV2 key={save.reserveHuntV1.active.runId} save={save}
          onCommand={onCommand} onExit={() => setExited(true)} onSettings={() => setSettingsOpen(true)} createSceneAudio={createSceneAudio}
          externallyPaused={settingsOpen}
          reducedMotion={new URLSearchParams(location.search).has('reduce')} exitRef={exitRef} /> : null} />}
    {settingsOpen && <div role="dialog" aria-modal="true" aria-label="Contrôle du mix de recette" style={{ position: 'fixed', inset: 0,
      zIndex: 10000, background: '#07120ff5', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      {effectsToggle}<button type="button" onClick={() => setSettingsOpen(false)}>Fermer les réglages de recette</button>
    </div>}
  </>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
