"use client";

import {useEffect, useRef, useState} from "react";
import {EarthSign} from "./EarthInstrumentsV210";
import {interceptedEarthNews, NEWS_MEDIA} from "./systems/earthNewsV211";
import type {EarthFieldAdmission, EarthFieldJournal} from "./systems/earthFieldJournal";
import styles from "./EarthHumanNewsV211.module.css";

export default function EarthHumanNewsV211({journal, era}: {journal: EarthFieldJournal; era: EarthFieldAdmission["era"]}) {
  const items = interceptedEarthNews(journal, era);
  const [id, setId] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const item = items.find(row => row.id === id) ?? items[0];

  function stop() {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setVoiceError("");
  }
  useEffect(() => {
    setSpeaking(false);
    setVoiceError("");
    setSpeechAvailable("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined");
    return () => {
      if (utterance.current) {
        utterance.current = null;
        window.speechSynthesis.cancel();
      }
    };
  }, [item?.id, era]);

  function listen() {
    stop();
    if (speaking || !item) return;
    const speech = new SpeechSynthesisUtterance(item.text);
    speech.lang = "fr-FR";
    utterance.current = speech;
    speech.onend = () => { if (utterance.current === speech) { utterance.current = null; setSpeaking(false); } };
    speech.onerror = () => {
      if (utterance.current === speech) {
        utterance.current = null;
        setSpeaking(false);
        setVoiceError("La voix de lecture est indisponible sur cet appareil.");
      }
    };
    setSpeaking(true);
    window.speechSynthesis.speak(speech);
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
