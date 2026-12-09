"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type RefObject } from "react";
import { EarthSign } from "./EarthInstrumentsV210";
import BiomaskAudioCaptureHudV270 from "./BiomaskAudioCaptureHudV270";
import { CONGO_OUTPUTS, CONGO_VOICES, congoVoiceRecorded, type CongoFrequency, type CongoOutput, type CongoVoice } from "./systems/earthCongoVoice";
import type { BiomaskAudioIntentV270, BiomaskMediaStatusV270 } from "./systems/biomaskAudioCaptureV270";
import type { EarthFieldView } from "./systems/earthFieldContracts";
import styles from "./EarthCongoVoiceBank.module.css";

const base = "/game/interface/v212/terre-voix/";

export type EarthCongoVoiceBankHandle = {
  /** Presentation only; the parent must first commit the native field order successfully. */
  capture(frequency: CongoFrequency): void;
};

type VoiceSession = {
  key: number;
  intent: BiomaskAudioIntentV270;
  queue: readonly CongoVoice[];
  index: number;
  output: CongoOutput;
  frequency: CongoFrequency;
  unavailable: readonly CongoVoice["id"][];
};
const sourceFor = (session: VoiceSession) => base + session.queue[session.index].id + "-" + session.output + ".mp3";

const EarthCongoVoiceBank = forwardRef<EarthCongoVoiceBankHandle, {
  view: EarthFieldView;
  blocked: boolean;
  canTransmit: boolean;
  volume: number;
  transmitButton: RefObject<HTMLButtonElement | null>;
  onTransmit(choice: string): boolean;
}> (function EarthCongoVoiceBank({ view, blocked, canTransmit, volume, transmitButton, onTransmit }, captureRef) {
  const group = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const [selected, setSelected] = useState<CongoVoice>(CONGO_VOICES[0]);
  const [output, setOutput] = useState<CongoOutput>("voix");
  const [error, setError] = useState(false);
  const [session, setSession] = useState<VoiceSession | null>(null);
  const currentSession = useRef<VoiceSession | null>(null);
  const sequence = useRef(0);
  const stopped = useRef(false);
  const [media, setMedia] = useState<BiomaskMediaStatusV270>("stopped");
  const recorded = CONGO_VOICES.filter(voice => congoVoiceRecorded(voice, view.completed));
  const hasSelection = recorded.includes(selected);
  const imitationDone = view.completed.includes("imitation");
  const unavailable = session?.unavailable ?? [];
  const activeMedia = media === "playing" || media === "loading" || media === "buffering" || media === "seeking";
  const playbackActive = session?.intent === "playback" && activeMedia;

  useEffect(() => {
    const player = audio.current;
    const background = () => { if (document.hidden) player?.pause(); };
    document.addEventListener("visibilitychange", background);
    return () => {
      stopped.current = true;
      currentSession.current = null;
      document.removeEventListener("visibilitychange", background);
      player?.pause();
      player?.removeAttribute("src");
      player?.load();
    };
  }, []);
  useEffect(() => {
    if (audio.current) audio.current.volume = Number.isFinite(volume) ? Math.max(0, Math.min(volume, 1)) : 0;
    if (blocked) audio.current?.pause();
  }, [blocked, volume]);

  function stop() {
    stopped.current = true;
    audio.current?.pause();
    // Choosing the next phrase/output does not interrupt an already finished
    // signal or its remaining analysis. Only a live/paused session is stopped.
    setMedia(previous => previous === "ended" || previous === "failed" ? previous : "stopped");
    setError(false);
  }

  function playSession(next: VoiceSession, resume = false) {
    const player = audio.current;
    if (!player) return;
    currentSession.current = next;
    stopped.current = false;
    setSession(next);
    if (next.intent === "capture") setSelected(next.queue[next.index]);
    setError(false);
    player.volume = Number.isFinite(volume) ? Math.max(0, Math.min(volume, 1)) : 0;
    if (!resume) player.src = sourceFor(next);
    if (blocked || document.hidden) { setMedia("paused"); return; }
    setMedia("loading");
    void player.play().catch((reason: unknown) => {
      if (currentSession.current !== next || stopped.current || (reason instanceof DOMException && reason.name === "AbortError")) return;
      mediaFailed(next);
    });
  }

  function play() {
    if (blocked || !hasSelection) return;
    const current = currentSession.current;
    if (media === "paused" && current?.intent === "playback" && current.queue[0] === selected && current.output === output) {
      playSession(current, true);
      return;
    }
    playSession({ key: ++sequence.current, intent: "playback", queue: [selected], index: 0, output, frequency: selected.frequency, unavailable: [] });
  }

  useImperativeHandle(captureRef, () => ({
    capture(frequency) {
      if (blocked) return;
      const queue = CONGO_VOICES.filter(voice => voice.frequency === frequency);
      // This call stays inside the successful interaction gesture, allowing game audio without autoplay tricks.
      playSession({ key: ++sequence.current, intent: "capture", queue, index: 0, output: "radio", frequency, unavailable: [] });
    },
  }));

  function mediaEnded() {
    const current = currentSession.current;
    if (!current || stopped.current || !audio.current?.ended || audio.current.getAttribute("src") !== sourceFor(current)) return;
    if (current.intent === "capture" && current.index + 1 < current.queue.length) {
      playSession({ ...current, index: current.index + 1 });
    } else setMedia("ended");
  }

  function mediaFailed(expected = currentSession.current) {
    const current = currentSession.current;
    if (!current || current !== expected || stopped.current) return;
    const id = current.queue[current.index].id;
    const unavailable = [...new Set([...current.unavailable, id])];
    // A damaged first radio extract must not discard the next usable one. The
    // native saved voice memory is untouched, and each unavailable clip is named.
    if (current.intent === "capture" && current.index + 1 < current.queue.length) {
      playSession({ ...current, unavailable, index: current.index + 1 });
    } else {
      const failed = { ...current, unavailable };
      currentSession.current = failed;
      setSession(failed);
      setError(true);
      setMedia("failed");
    }
  }

  function waitingForMedia(seeking = false) {
    const player = audio.current;
    const current = currentSession.current;
    if (!player || !current || stopped.current || player.error || player.ended || player.getAttribute("src") !== sourceFor(current)) return;
    if (player.paused || blocked || document.hidden) { setMedia("paused"); return; }
    if (seeking || player.seeking) { setMedia("seeking"); return; }
    // The first wait belongs to acquisition. A later shortage preserves the
    // active session and its position; it is not an unavailable/failed clip.
    setMedia(previous => previous === "loading" && player.currentTime === 0 ? "loading" : "buffering");
  }

  function resumeMediaState() {
    const player = audio.current;
    const current = currentSession.current;
    if (!player || !current || stopped.current || player.error || player.ended || player.getAttribute("src") !== sourceFor(current)) return;
    if (blocked || document.hidden) { player.pause(); setMedia("paused"); return; }
    if (player.paused) { setMedia("paused"); return; }
    if (player.seeking) { setMedia("seeking"); return; }
    if (player.readyState >= 3) setMedia("playing");
    else waitingForMedia();
  }

  return <section className={styles.bank} aria-labelledby={group + "-title"} data-earth-voice>
    <header><h4 id={group + "-title"}><EarthSign id="voix" /> Mémoire vocale</h4>
      <span>{recorded.length} / 3 phrases</span></header>
    {session && <BiomaskAudioCaptureHudV270 key={session.key} audio={audio} source={sourceFor(session)}
      intent={session.intent} media={media} confirmed={view.completed.includes(session.frequency === "A" ? "radios-a" : "radios-b")}
      blocked={blocked} title={session.queue[session.index].title + (session.queue.length > 1 ? " · " + (session.index + 1) + "/" + session.queue.length : "")}
      frequency={session.frequency} muted={volume <= 0} />}
    {unavailable.length > 0 && <p className={styles.unavailable} role="status" data-earth-voice-unavailable={unavailable.join(",")}>
      {unavailable.length === 1 ? "Extrait indisponible" : "Extraits indisponibles"} : {CONGO_VOICES.filter(voice => unavailable.includes(voice.id)).map(voice => voice.title).join(", ")}.
      {" "}Les transcriptions et la mémoire enregistrée restent disponibles.
    </p>}
    {session?.intent === "capture" && (activeMedia || media === "paused") && <div className={styles.captureControls}>
      {media === "paused" && <button type="button" className="ghost-button" disabled={blocked}
        onClick={() => playSession(session, true)}>Reprendre l’écoute</button>}
      {activeMedia && <button type="button" className="ghost-button" disabled={blocked}
        onClick={() => audio.current?.pause()}>Mettre l’écoute en pause</button>}
      <button type="button" className="ghost-button" disabled={blocked} onClick={stop}>Interrompre l’écoute</button>
    </div>}
    <fieldset className={styles.slots} disabled={blocked}>
      <legend className={styles.srOnly}>Choisir une phrase enregistrée</legend>
      {CONGO_VOICES.map((voice, index) => {
        const captured = recorded.includes(voice);
        return <label key={voice.id} className={styles.slot} data-captured={captured}
          data-selected={captured && selected === voice}>
          <input type="radio" name={group} value={voice.id} disabled={!captured} checked={captured && selected === voice}
            onChange={() => { stop(); setSelected(voice); }} />
          <span>0{index + 1} · Fréquence {voice.frequency}</span>
          <img src={base + (captured ? voice.id : "verrou") + ".webp"} width="480" height="112" alt="" />
          <strong>{captured ? voice.title : "En attente du signal"}</strong>
        </label>;
      })}
    </fieldset>
    {hasSelection && <div className={styles.channel}>
      <p className={styles.transcript}>« {selected.words} »</p>
      <label>Restitution <select value={output} disabled={blocked} onChange={event => {
        stop(); setOutput(event.currentTarget.value as CongoOutput);
      }}>{Object.entries(CONGO_OUTPUTS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <button type="button" className="ghost-button" disabled={blocked} onClick={() => { if (playbackActive) audio.current?.pause(); else play(); }}>
        {playbackActive ? "Mettre l’écoute en pause" : media === "paused" && session?.intent === "playback" ? "Reprendre l’écoute" : "Écouter la phrase"}</button>
      {!imitationDone && <button type="button" className="alien-button" disabled={!canTransmit || blocked}
        ref={transmitButton} data-earth-field-voice-transmit onClick={() => {
          if (onTransmit(selected.id + "-" + output)) play();
        }}>Imiter au camp A</button>}
      {error && <span role="status">Lecture audio indisponible. La transcription reste accessible.</span>}
    </div>}
    <audio ref={audio} preload="none" data-earth-voice-audio onPlaying={resumeMediaState}
      onWaiting={() => waitingForMedia()} onSeeking={() => waitingForMedia(true)}
      onStalled={() => { if (audio.current && audio.current.readyState < 3) waitingForMedia(); }}
      onPause={() => {
        if (audio.current?.paused && !audio.current?.ended && !audio.current?.error && !stopped.current) setMedia("paused");
      }} onSeeked={resumeMediaState} onEnded={mediaEnded} onError={() => { if (audio.current?.error) mediaFailed(); }} />
  </section>;
});

export default EarthCongoVoiceBank;
