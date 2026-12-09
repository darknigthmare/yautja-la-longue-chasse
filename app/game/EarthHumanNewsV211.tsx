"use client";

import {useEffect, useRef, useState, useSyncExternalStore} from "react";
import {EarthSign} from "./EarthInstrumentsV210";
import {interceptedEarthNews, NEWS_MEDIA} from "./systems/earthNewsV211";
import type {EarthFieldAdmission, EarthFieldJournal} from "./systems/earthFieldJournal";
import styles from "./EarthHumanNewsV211.module.css";

const subscribeSpeechCapability = () => () => {};
const speechCapability = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
const serverSpeechCapability = () => false;

export default function EarthHumanNewsV211({journal, era}: {journal: EarthFieldJournal; era: EarthFieldAdmission["era"]}) {
  const items = interceptedEarthNews(journal, era);
  const [id, setId] = useState("");
  const item = items.find(row => row.id === id) ?? items[0];
  const voiceKey = era + ":" + (item?.id ?? "");
  const [voice, setVoice] = useState(() => ({ key: voiceKey, speaking: false, error: "" }));
  if (voice.key !== voiceKey) setVoice({ key: voiceKey, speaking: false, error: "" });
  const speaking = voice.key === voiceKey && voice.speaking;
  const voiceError = voice.key === voiceKey ? voice.error : "";
  const speechAvailable = useSyncExternalStore(subscribeSpeechCapability, speechCapability, serverSpeechCapability);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const utteranceOwner = useRef("");

  function stop() {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
    setVoice({ key: voiceKey, speaking: false, error: "" });
  }
  useEffect(() => {
    return () => {
      if (utterance.current && utteranceOwner.current === voiceKey) {
        utterance.current = null;
        window.speechSynthesis.cancel();
      }
    };
  }, [voiceKey]);

  function listen() {
    stop();
    if (speaking || !item || !speechAvailable) return;
    const speech = new SpeechSynthesisUtterance(item.text);
    speech.lang = "fr-FR";
    utteranceOwner.current = voiceKey;
    utterance.current = speech;
    speech.onend = () => { if (utterance.current === speech) { utterance.current = null; setVoice({ key: voiceKey, speaking: false, error: "" }); } };
    speech.onerror = () => {
      if (utterance.current === speech) {
        utterance.current = null;
        setVoice({ key: voiceKey, speaking: false, error: "La voix de lecture est indisponible sur cet appareil." });
      }
    };
    setVoice({ key: voiceKey, speaking: true, error: "" });
    try { window.speechSynthesis.speak(speech); }
    catch {
      if (utterance.current === speech) {
        utterance.current = null;
        setVoice({ key: voiceKey, speaking: false, error: "La voix de lecture est indisponible sur cet appareil." });
      }
    }
  }

  return <details className={styles.receiver} data-earth-human-news onToggle={event => { if (!event.currentTarget.open) stop(); }}>
    <summary><EarthSign id="nouvelles" /> Nouvelles humaines · {items.length} {items.length === 1 ? "signal" : "signaux"}</summary>
    {item ? <>
      <label>Signal intercepté <select value={item.id} onChange={event => {stop(); setId(event.target.value);}}>
        {items.map(row => <option key={row.id} value={row.id}>{row.region} · {row.title} · {row.id}</option>)}
      </select></label>
      <article className={styles.dispatch}>
        <img src={"/game/interface/v211/nouvelles/" + item.medium + ".webp"} width="320" height="640" loading="lazy" alt="" />
        <div><small>{NEWS_MEDIA[item.medium]} · {item.region} · Réception {era}</small>
          <h3>{item.title}</h3><p>{item.text}</p>
          {speechAvailable && <button type="button" onClick={listen}>{speaking ? "Arrêter la lecture" : "Écouter la transcription"}</button>}
          {voiceError && <p role="status">{voiceError}</p>}
        </div>
      </article>
    </> : <p>Le récepteur attend un écho des premières sorties. Les nouvelles parviennent une ou deux chasses après le débrief.</p>}
  </details>;
}
