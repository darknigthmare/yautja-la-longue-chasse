"use client";
import { useContext, useEffect, useRef, useState } from "react";
import { LastLooksContext } from "./LastLooksContext";
import styles from "./LastLooksPanel.module.css";

const bank = [
  { name: "Sous le banc de la barque", tracks: ["barque", "barque"], captions: [
    "Un appel rauque. Neuf impacts de gouttes se succèdent. Un cri d’oiseau recouvre la neuvième.",
    "Le même appel. Les neuf impacts reviennent dans le même ordre et l’oiseau coupe la même goutte.",
  ] },
  { name: "Au ras des racines", tracks: ["racines-1", "racines-2"], captions: [
    "Deux secousses de gorge très proches, puis une inspiration courte.",
    "Après un silence, une longue expiration râpeuse. La natte bouge au bout du souffle.",
  ] },
  { name: "Au pied du casier", tracks: ["casier-1", "casier-2"], captions: [
    "Deux clapotis sourds contre l’osier. Le second s’étire.",
    "L’eau se retire puis revient d’un seul coup contre le casier.",
  ] },
];

export function LastLooksListening({ onLocated }: { onLocated: () => void }) {
  const volume = useContext(LastLooksContext)?.effectsLevel ?? 0;
  const player = useRef<HTMLAudioElement>(null);
  const [place, setPlace] = useState(0);
  const [heard, setHeard] = useState([0, 0, 0]);
  const [feedback, setFeedback] = useState("");
  const source = bank[place];
  const count = heard[place];

  useEffect(() => {
    const audio = player.current;
    if (!audio) return;
    audio.volume = volume;
    if (!volume) audio.pause();
    return () => audio.pause();
  }, [volume]);

  function listen(index: number) {
    const audio = player.current;
    if (audio && volume > 0) {
      audio.pause();
      audio.src = "/game/last-looks/sons/" + source.tracks[index] + ".mp3";
      audio.volume = volume;
      void audio.play().catch(() => { /* The caption remains available with playback disabled. */ });
    }
    setHeard(current => current.map((value, i) => i === place ? Math.max(value, index + 1) : value));
    setFeedback("");
  }

  return <fieldset className={styles.signal}>
    <legend>À l’écoute du ponton</legend>
    <p>Orrek attend ton signe. Oriente ton masque, puis compare deux instants successifs au même endroit.</p>
    <audio ref={player} preload="none" />
    <div className={styles.actions}>{bank.map((item, index) => <button type="button" key={item.name}
      aria-pressed={place === index} onClick={() => { player.current?.pause(); setPlace(index); setFeedback(""); }}>
      {item.name}</button>)}</div>
    <div className={styles.actions}>
      <button type="button" onClick={() => listen(0)}>{count ? "Réécouter le premier passage" : "Écouter un premier passage"}</button>
      {count > 0 && <button type="button" onClick={() => listen(1)}>{count === 2 ? "Réécouter le second passage" : "Écouter le passage suivant"}</button>}
    </div>
    <div aria-live="polite">{source.captions.slice(0, count).map((line, i) => <p key={line}>Passage {i + 1} · {line}</p>)}</div>
    <button type="button" disabled={count < 2} onClick={() => {
      if (place === 0) onLocated();
      else setFeedback(place === 1 ? "Le souffle change. Orrek cherche encore l’appel qui se répète." : "La marée frappe l’osier à des intervalles différents.");
    }}>Indiquer la source de l’appel copié à Orrek</button>
    <p role="status">{feedback}</p>
  </fieldset>;
}
