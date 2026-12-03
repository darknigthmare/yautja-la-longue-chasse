"use client";

import { useEffect, useRef, useState } from "react";
import { EARTH_CLOCK_STEP, EARTH_WINDOW_SECONDS, earthExtractionClock, type EarthExtractionZone } from "./systems/earthExtractionWindows";
import type { EarthOkavangoOrderV171 } from "./systems/earthOkavangoV171";
import styles from "./EarthExtractionClock.module.css";

const time = (seconds: number) => Math.floor(seconds / 60).toString().padStart(2, "0") + ":" + (seconds % 60).toString().padStart(2, "0");

export default function EarthExtractionClock({ zone, seconds, atPickup, blocked, onOrder }: {
  zone: EarthExtractionZone; seconds: number; atPickup: boolean; blocked: boolean;
  onOrder(order: EarthOkavangoOrderV171): boolean;
}) {
  const [frame, setFrame] = useState(() => ({ zone, seconds, blocked, offset: 0 }));
  // Replace only this component's transient state when its source context changes.
  // Remembering the new context also prevents A → B → A from reviving an old offset.
  const sameContext = frame.zone === zone && Object.is(frame.seconds, seconds) && frame.blocked === blocked;
  if (!sameContext) setFrame({ zone, seconds, blocked, offset: 0 });
  const offset = sameContext ? frame.offset : 0;
  const send = useRef(onOrder);
  useEffect(() => { send.current = onOrder; }, [onOrder]);
  const { limit } = earthExtractionClock(zone, seconds);
  useEffect(() => {
    if (blocked || seconds >= limit) return;
    let elapsed = 0, active = true;
    let anchor = performance.now();
    const visibility = () => { anchor = performance.now(); };
    document.addEventListener("visibilitychange", visibility);
    const interval = window.setInterval(() => {
      if (!active) return;
      const now = performance.now();
      if (!document.hidden) elapsed += now - anchor;
      anchor = now;
      if (elapsed >= EARTH_CLOCK_STEP * 1000) {
        elapsed = 0;
        setFrame({ zone, seconds, blocked, offset: 0 });
        send.current({ kind: "window-tick" });
      } else setFrame({ zone, seconds, blocked, offset: Math.floor(elapsed / 1000) });
    }, 250);
    return () => { active = false; window.clearInterval(interval); document.removeEventListener("visibilitychange", visibility); };
  }, [zone, seconds, blocked, limit]);
  const now = Math.min(limit, seconds + offset);
  const flight = earthExtractionClock(zone, now);
  return <section className={styles.instrument} aria-label="Fenêtres d’extraction" data-earth-extraction-clock>
    <header><img src="/game/interface/v210/earth-interface/fenetre.webp" width="40" height="40" alt="" />
      <div><strong>{flight.current >= 0 ? "Fenêtre ouverte · " + (flight.current + 1) : flight.next >= 0 ? "Prochaine fenêtre · " + (flight.next + 1) : "Dernière fenêtre fermée"}</strong>
        <p>{flight.current >= 0 ? "Fermeture dans" : flight.next >= 0 ? "Ouverture dans" : "Temps écoulé"} <time>{time(flight.remaining || (flight.current < 0 && flight.next < 0 ? now : 0))}</time></p></div>
    </header>
    <ol>{flight.starts.map((start, i) => <li key={start} data-state={i === flight.current ? "open" : start < now ? "past" : "waiting"}>
      <img src={"/game/interface/v212/earth-extraction/" + (i === flight.current ? "ouverte" : start < now ? "passee" : "approche") + ".webp"}
        width={80} height={32} alt="" />
      <b>Passage {i + 1}</b><span>{time(start)}–{time(start + EARTH_WINDOW_SECONDS)}</span>
      <small>{i === 0 ? "Indice +0" : i === 1 ? "Indice +2" : "Indice +4"}</small>
    </li>)}</ol>
    <div className={styles.actions}>
      {atPickup && flight.next >= 0 && <button type="button" className="ghost-button" data-earth-window-wait disabled={blocked}
        onClick={() => onOrder({ kind: "window-wait" })}>Attendre le passage {flight.next + 1} au dépôt</button>}
      <button type="button" className="ghost-button" data-earth-window-emergency disabled={blocked}
        onClick={() => onOrder({ kind: "window-emergency" })}>Extraction d’urgence · abandonner le relevé (−50 honneur, +1 an de dérive, −1 charge de brouilleur)</button>
    </div>
  </section>;
}
