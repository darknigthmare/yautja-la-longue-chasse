"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import {
  advanceBiomaskAnalysisV270, BIOMASK_AUDIO_ANALYSIS_MS_V270, biomaskAudioGlyphV272, biomaskAudioOverviewV270, biomaskAudioPhaseV270,
  buildBiomaskAudioEnvelopeV270, sampleBiomaskAudioTraceV270,
  type BiomaskAudioEnvelopeV270, type BiomaskAudioIntentV270, type BiomaskAudioPhaseV270, type BiomaskMediaStatusV270,
} from "./systems/biomaskAudioCaptureV270";
import styles from "./BiomaskAudioCaptureHudV270.module.css";

const phaseLabels: Record<BiomaskAudioPhaseV270, string> = {
  acquiring: "Acquisition du signal", capturing: "Capture vocale", analysing: "Analyse de l’empreinte",
  buffering: "Signal en attente", seeking: "Repérage du signal",
  stored: "Empreinte mémorisée", playing: "Restitution vocale", paused: "Écoute en pause",
  finished: "Restitution terminée", interrupted: "Écoute interrompue", unavailable: "Lecture indisponible",
};
const glyphs = [
  "M2 2H15L9 8H16V12H7L3 17H16M5 5V13M10 15V20",
  "M2 3H15M4 3V9H13V14H3L8 19H16M8 1V6M15 7V11",
  "M3 2V18H15V12H7V7H16M1 12H5M10 3V7M9 17V21",
  "M2 4H15V9H7V15H16M3 11V19H13M9 1V4M15 17V21",
];

const subscribeMotion = (notify: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const readMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeVisibility = (notify: () => void) => {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
};
const readHidden = () => document.hidden;
const serverFalse = () => false;

export default function BiomaskAudioCaptureHudV270({ audio, source, intent, media, confirmed, blocked, title, frequency, muted }: {
  audio: RefObject<HTMLAudioElement | null>;
  source: string;
  intent: BiomaskAudioIntentV270;
  media: BiomaskMediaStatusV270;
  confirmed: boolean;
  blocked: boolean;
  title: string;
  frequency: string;
  muted: boolean;
}) {
  const reducedMotion = useSyncExternalStore(subscribeMotion, readMotion, serverFalse);
  const hidden = useSyncExternalStore(subscribeVisibility, readHidden, serverFalse);
  const suspended = blocked || hidden;
  const [sample, setSample] = useState<{ source: string; envelope: BiomaskAudioEnvelopeV270 | null }>({ source: "", envelope: null });
  const [frame, setFrame] = useState({ source: "", time: 0, duration: 0, analysisMs: 0 });
  const analysisClock = useRef(0);
  const envelope = sample.source === source ? sample.envelope : null;
  const currentFrame = frame.source === source ? frame : { time: 0, duration: 0, analysisMs: 0 };
  const phase = biomaskAudioPhaseV270({ intent, media, confirmed, analysisMs: currentFrame.analysisMs, suspended });

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    analysisClock.current = 0;
    const sync = () => {
      if (player.getAttribute("src") !== source || player.seeking) return;
      setFrame({ source, time: player.currentTime, duration: Number.isFinite(player.duration) ? player.duration : 0,
        analysisMs: analysisClock.current });
    };
    // Pausing, ending and seeking can happen between animation samples. Media
    // events remain authoritative even when the visual animation loop is stopped.
    const events = ["loadedmetadata", "durationchange", "timeupdate", "seeked", "pause", "waiting", "ended"] as const;
    for (const event of events) player.addEventListener(event, sync);
    const first = requestAnimationFrame(sync);
    return () => {
      cancelAnimationFrame(first);
      for (const event of events) player.removeEventListener(event, sync);
    };
  }, [audio, source]);

  useEffect(() => {
    const controller = new AbortController();
    let context: AudioContext | null = null;
    let cancelled = false;
    async function decode() {
      try {
        if (typeof AudioContext === "undefined") return;
        const response = await fetch(source, { signal: controller.signal });
        if (!response.ok) return;
        const bytes = await response.arrayBuffer();
        if (cancelled) return;
        // Decoding an existing game asset never opens a microphone and never changes the playback routing.
        context = new AudioContext();
        const buffer = await context.decodeAudioData(bytes);
        if (cancelled) return;
        const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
        const next = buildBiomaskAudioEnvelopeV270(channels, buffer.sampleRate);
        setSample({ source, envelope: next });
      } catch {
        // A missing/unsupported clip keeps an empty trace; the transcript and real memory stay usable.
      } finally {
        if (context && context.state !== "closed") void context.close().catch(() => undefined);
      }
    }
    void decode();
    return () => {
      cancelled = true;
      controller.abort();
      if (context && context.state !== "closed") void context.close().catch(() => undefined);
    };
  }, [source]);

  useEffect(() => {
    if (suspended || ["stored", "finished", "interrupted", "unavailable", "paused", "acquiring", "buffering", "seeking"].includes(phase)) return;
    let handle = 0;
    let previous = 0;
    let painted = 0;
    const render = (now: number) => {
      const delta = previous ? now - previous : 0;
      previous = now;
      analysisClock.current = advanceBiomaskAnalysisV270(analysisClock.current, delta, media, suspended);
      if (now - painted >= (reducedMotion ? 120 : 40)) {
        painted = now;
        const player = audio.current;
        if (player?.getAttribute("src") === source && !player.seeking) setFrame({ source, time: player.currentTime,
          duration: Number.isFinite(player.duration) ? player.duration : 0, analysisMs: analysisClock.current });
      }
      handle = requestAnimationFrame(render);
    };
    handle = requestAnimationFrame(render);
    return () => cancelAnimationFrame(handle);
  }, [audio, media, phase, reducedMotion, source, suspended]);

  // Keep the analysis layout/cursor when the game is paused during analysis.
  // Phase alone becomes "paused", but that must not restore a moving trace.
  const analysisStage = intent === "capture" && (media === "ended" || media === "failed");
  const overview = reducedMotion || analysisStage || phase === "finished";
  const heardUntil = intent === "capture" && !analysisStage ? currentFrame.time : undefined;
  const trace = overview ? biomaskAudioOverviewV270(envelope, undefined, heardUntil) : sampleBiomaskAudioTraceV270(envelope, currentFrame.time);
  const duration = currentFrame.duration || envelope?.duration || 0;
  const progress = duration > 0 ? Math.max(0, Math.min(1, currentFrame.time / duration)) : 0;
  const complete = phase === "stored" || phase === "finished";
  const analysisProgress = Math.min(1, currentFrame.analysisMs / BIOMASK_AUDIO_ANALYSIS_MS_V270);
  // A trailing window writes its newest sample at the right edge. The lower
  // rail shows whole-clip progress; only the later analysis sweeps the overview.
  const cursor = analysisStage ? analysisProgress : overview ? progress : 1;
  const glyph = biomaskAudioGlyphV272(currentFrame.time, analysisStage ? currentFrame.analysisMs : undefined);
  const active = phase === "capturing" || phase === "playing" || phase === "analysing";
  const subtitle = media === "failed" ? "Audio indisponible · transcription conservée"
    : phase === "interrupted" && confirmed ? "Mémoire conservée" : muted ? "Son coupé" : title;

  return <section className={styles.hud} data-biomask-audio-phase={phase} data-biomask-audio-sampled={!!envelope}
    data-biomask-audio-glyph={glyph} data-biomask-audio-analysis={Math.round(analysisProgress * 100)}
    data-biomask-audio-motion={reducedMotion ? "reduced" : "full"} data-biomask-audio-muted={muted}
    data-biomask-audio-progress={Math.round(progress * 100)} aria-label="Biomasque · mémoire sonore">
    <header className={styles.readout}>
      <span className={styles.channel}>Fréquence {frequency}</span>
      <strong role="status" aria-live="polite">{phaseLabels[phase]}</strong>
      <span className={styles.clock} aria-hidden>{currentFrame.time.toFixed(1)} s{duration > 0 ? " / " + duration.toFixed(1) : ""}</span>
    </header>
    <svg className={styles.band} viewBox="0 0 680 138" role="img" aria-label={envelope ? "Empreinte de la voix enregistrée" : "En attente des données audio"}>
      <g aria-hidden="true">
        <path className={styles.brackets} d="M38 10H12V128H38M654 10H672V128H654M76 22V116M648 22V116" />
        {glyphs.map((path, index) => <path key={index} className={styles.glyph}
          data-active={complete || reducedMotion || index === glyph} d={path} transform={`translate(33 ${18 + index * 25}) scale(1.05)`} />)}
        <path className={styles.grid} d="M92 34H634M92 51H634M92 69H634M92 87H634M92 104H634" />
        <path className={styles.baseline} d="M92 69H634" />
        {trace.map((amplitude, index) => {
          const x = 96 + index / (trace.length - 1) * 534;
          const height = amplitude * 39;
          return <path key={index} className={styles.trace} data-lit={complete || reducedMotion || !overview || index / trace.length <= cursor}
            d={`M${x.toFixed(2)} ${(69 - height).toFixed(2)}V${(69 + height).toFixed(2)}`} />;
        })}
        {!reducedMotion && active && <path className={styles.cursor} data-biomask-audio-cursor
          d={`M${(94 + cursor * 538).toFixed(2)} 26V112`} />}
        <path className={styles.footerMarks} d="M94 120H632M94 117V123M228.5 118V122M363 118V122M497.5 118V122M632 117V123" />
        <path className={styles.progressRail} data-biomask-audio-rail
          d={`M94 120H${(94 + (analysisStage ? analysisProgress : progress) * 538).toFixed(2)}`} />
        {complete && <path className={styles.lock} d="M86 34V22H102M624 22H640V34M86 104V116H102M624 116H640V104" />}
      </g>
    </svg>
    <footer><span>{subtitle}</span><span>{complete ? "●" : "◌"} {intent === "capture" ? "MÉMOIRE" : "MIMÉTISME"}</span></footer>
  </section>;
}
