"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { EarthSign } from "./EarthInstrumentsV210";
import { CONGO_OUTPUTS, CONGO_VOICES, congoVoiceRecorded, type CongoOutput, type CongoVoice } from "./systems/earthCongoVoice";
import type { EarthFieldView } from "./systems/earthFieldContracts";
import styles from "./EarthCongoVoiceBank.module.css";

const base = "/game/interface/v212/terre-voix/";

export default function EarthCongoVoiceBank({ view, blocked, canTransmit, volume, transmitButton, onTransmit }: {
  view: EarthFieldView;
  blocked: boolean;
  canTransmit: boolean;
  volume: number;
  transmitButton: RefObject<HTMLButtonElement | null>;
  onTransmit(choice: string): boolean;
}) {
  const group = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const [selected, setSelected] = useState<CongoVoice>(CONGO_VOICES[0]);
  const [output, setOutput] = useState<CongoOutput>("voix");
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const recorded = CONGO_VOICES.filter(voice => congoVoiceRecorded(voice, view.completed));
  const hasSelection = recorded.includes(selected);
  const imitationDone = view.completed.includes("imitation");

  useEffect(() => {
    const player = audio.current;
    const background = () => { if (document.hidden) player?.pause(); };
    document.addEventListener("visibilitychange", background);
    return () => {
      document.removeEventListener("visibilitychange", background);
      player?.pause();
    };
  }, []);
  useEffect(() => {
    if (audio.current) audio.current.volume = Math.max(0, Math.min(volume, 1));
    if (blocked) audio.current?.pause();
  }, [blocked, volume]);

  function stop() {
    audio.current?.pause();
    setError(false);
  }
  function play() {
    const player = audio.current;
    if (!player || blocked || !hasSelection) return;
    setError(false);
    player.src = base + selected.id + "-" + output + ".mp3";
    void player.play().catch((reason: unknown) => {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(true);
    });
  }

  return <section className={styles.bank} aria-labelledby={group + "-title"} data-earth-voice>
    <header><h4 id={group + "-title"}><EarthSign id="voix" /> Mémoire vocale</h4>
      <span>{recorded.length} / 3 phrases</span></header>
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
      <button type="button" className="ghost-button" disabled={blocked} onClick={() => { if (playing) stop(); else play(); }}>
        {playing ? "Arrêter l’écoute" : "Écouter la phrase"}</button>
      {!imitationDone && <button type="button" className="alien-button" disabled={!canTransmit || blocked}
        ref={transmitButton} data-earth-field-voice-transmit onClick={() => {
          if (onTransmit(selected.id + "-" + output)) play();
        }}>Imiter au camp A</button>}
      {error && <span role="status">Lecture audio indisponible. La transcription reste accessible.</span>}
    </div>}
    <audio ref={audio} preload="none" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)} onError={() => { setError(true); setPlaying(false); }} />
  </section>;
}
