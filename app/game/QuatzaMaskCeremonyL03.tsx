"use client";

/* eslint-disable @next/next/no-img-element -- world-space native sprites, as in QuatzaRijScene */
import { useMemo, useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import HunterRigPreview from "./HunterRigPreview";
import {
  QUATZA_MASK_CEREMONY_ACTIONS, QUATZA_MASK_CEREMONY_LABELS, QUATZA_MASK_CEREMONY_NOTICES, QUATZA_MASK_CEREMONY_POSTS as POSTS,
  createQuatzaMaskCeremonyState, nextQuatzaMaskCeremonyAction, quatzaMaskCeremonyActionInReach, quatzaMaskCeremonyHeldL03,
  quatzaMaskCeremonyPartners, quatzaMaskCeremonyReadyL03, stepQuatzaMaskCeremony,
  type QuatzaMaskCeremonyGesture, type QuatzaMaskCeremonyResult,
} from "./systems/quatzaMaskCeremonyL03";
import styles from "./QuatzaMaskCeremonyL03.module.css";

/*
 * Art used (existing files only; see the report for what is missing):
 * - Elders: public/game/homeworld/v84/npcs/elder-council/01-03.png
 * - Ceremonial mask stand-in: public/game/quatza-rij/skull.png + three CSS circles
 * - Trophy: public/game/quatza-rij/skull.png and hide.png
 * - Hall: p0-sprites-20261113/homeworld/HWA160-001.png (ceremonial arch with trophies)
 *         and HWA160-032.png (ceremonial monument with embers, used as brazier)
 */
const ELDERS = ["/game/homeworld/v84/npcs/elder-council/01.png", "/game/homeworld/v84/npcs/elder-council/02.png", "/game/homeworld/v84/npcs/elder-council/03.png"] as const;
const SKULL = "/game/quatza-rij/skull.png";
const HIDE = "/game/quatza-rij/hide.png";
const ARCH = "/game/p0-sprites-20261113/homeworld/HWA160-001.png";
const BRAZIER = "/game/p0-sprites-20261113/homeworld/HWA160-032.png";
const ACTION_POST = { "present-skull": POSTS.altar, "kneel-before-masks": POSTS.elders, "hear-naming": POSTS.elders, "receive-circles": POSTS.brazier } as const;

function Circles({ className }: { className: string }) {
  return <span className={className} aria-hidden="true"><span /><span /><span /></span>;
}

/** L-03 — the Elders wear the ceremonial mask, the trio presents the skull, Young Blood is given. */
export default function QuatzaMaskCeremonyL03({ save, onComplete, onClose, suspended = false }: {
  save: SaveGame;
  onComplete: (gestures: readonly QuatzaMaskCeremonyGesture[]) => QuatzaMaskCeremonyResult;
  onClose: () => void;
  suspended?: boolean;
}) {
  const held = quatzaMaskCeremonyHeldL03(save);
  const ready = quatzaMaskCeremonyReadyL03(save);
  const partners = useMemo(() => quatzaMaskCeremonyPartners(save), [save]);
  const [state, setState] = useState(createQuatzaMaskCeremonyState);
  const [gestures, setGestures] = useState<QuatzaMaskCeremonyGesture[]>([]);
  const [message, setMessage] = useState("");
  const next = held ? null : nextQuatzaMaskCeremonyAction(state);
  const inReach = !held && quatzaMaskCeremonyActionInReach(state);
  const done = held ? [...QUATZA_MASK_CEREMONY_ACTIONS] : state.done;
  const skullOnAltar = done.includes("present-skull");
  const masked = done.includes("kneel-before-masks");

  const apply = (gesture: QuatzaMaskCeremonyGesture) => {
    if (suspended || held || !ready) return;
    const after = stepQuatzaMaskCeremony(state, gesture);
    if (!after) { setMessage("Ce geste ne suit pas l’ordre de la cérémonie."); return; }
    const recorded = [...gestures, gesture];
    if (gesture.type === "act" && nextQuatzaMaskCeremonyAction(after) === null) {
      const result = onComplete(recorded);
      setMessage(result.message);
      if (!result.ok) return;
    } else if (gesture.type === "act") setMessage(QUATZA_MASK_CEREMONY_NOTICES[gesture.action]);
    setState(after); setGestures(recorded);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault(); apply({ type: "walk", direction: event.key === "ArrowLeft" ? -1 : 1 });
    } else if ((event.key === "Enter" || event.key === " ") && next && inReach) {
      event.preventDefault(); apply({ type: "act", action: next });
    }
  };
  const hunterX = held ? POSTS.brazier : state.x;

  return <section className={styles.scene} aria-labelledby="quatza-mask-ceremony-heading"
    data-quatza-mask-ceremony={held ? "held" : ready ? "open" : "waiting"} data-ceremony-step={next ?? "complete"}>
    <header className={styles.header}>
      <h3 id="quatza-mask-ceremony-heading">La cérémonie du masque · L-03</h3>
      <button type="button" onClick={onClose}>Quitter la salle</button>
    </header>
    <p>Les Anciens portent le masque cérémoniel du Quatza-Rij, peau et os, trois cercles au front et sans visée laser. Toi, {partners.join(" et ")} présentez le crâne de la bête que vous avez tuée ensemble.</p>
    <div className={styles.viewport} tabIndex={0} role="group" aria-label="Salle des Anciens. Flèches pour marcher, Entrée pour accomplir le geste."
      onKeyDown={onKeyDown} data-hunter-x={hunterX}>
      <div className={styles.world}>
        <img className={styles.arch} src={ARCH} alt="" style={{ left: POSTS.elders }} />
        <div className={styles.floor} />
        <img className={styles.brazier} src={BRAZIER} alt="Brasero cérémoniel" style={{ left: POSTS.brazier }} />
        <div className={styles.altar} style={{ left: POSTS.altar }} data-ceremony-altar={skullOnAltar ? "skull" : "empty"} />
        {skullOnAltar && <>
          <img className={styles.relic} src={SKULL} alt="Crâne du Quatza-Rij sur l’autel" style={{ left: POSTS.altar - 24, top: 300 }} />
          <img className={styles.relic} src={HIDE} alt="Peau du Quatza-Rij" style={{ left: POSTS.altar + 30, top: 300 }} />
        </>}
        {ELDERS.map((src, index) => <div key={src} className={styles.elder} data-ceremony-elder={index + 1}
          data-ceremonial-mask={masked ? "worn" : "carried"} style={{ left: POSTS.elders - 130 + index * 130 }}>
          <img className={styles.body} src={src} alt={"Ancien " + (index + 1)} />
          {masked && <span className={styles.mask} aria-label="Masque cérémoniel : peau et os du Quatza-Rij, trois cercles, sans visée">
            <img src={SKULL} alt="" /><Circles className={styles.circles} />
          </span>}
        </div>)}
        {QUATZA_MASK_CEREMONY_ACTIONS.filter(action => !done.includes(action)).slice(0, 1).map(action =>
          <span key={action} className={styles.marker} style={{ left: ACTION_POST[action] }}
            data-ready={action === next && inReach}>{QUATZA_MASK_CEREMONY_LABELS[action]}</span>)}
        {partners.map((name, index) => <div key={name} className={styles.actor} style={{ left: hunterX - 70 - index * 55 }} data-ceremony-partner={name}>
          <span className={styles.name}>{name}</span>
          <div><HunterRigPreview appearance={save.appearance} armorId={index === 0 ? "scout" : save.loadout.armorId}
            weaponIds={[]} gearIds={[]} size={92} facing={1} label={name} /></div>
          {done.includes("receive-circles") && <Circles className={styles.armorCircles} />}
        </div>)}
        <div className={styles.actor} style={{ left: hunterX }} data-ceremony-hunter>
          <span className={styles.name}>{save.profile.hunterName}</span>
          <div><HunterRigPreview appearance={save.appearance} armorId={save.loadout.armorId} weaponIds={[]} gearIds={[]}
            size={98} facing={1} label={save.profile.hunterName} /></div>
          {done.includes("receive-circles") && <Circles className={styles.armorCircles} />}
        </div>
      </div>
    </div>
    {!held && ready && <div className={styles.controls} aria-label="Gestes">
      <button type="button" disabled={suspended} onClick={() => apply({ type: "walk", direction: -1 })}>←</button>
      <button type="button" disabled={suspended} onClick={() => apply({ type: "walk", direction: 1 })}>→</button>
      {next && <button type="button" data-ceremony-act={next} disabled={suspended || !inReach}
        onClick={() => apply({ type: "act", action: next })}>{QUATZA_MASK_CEREMONY_LABELS[next]}</button>}
    </div>}
    <ol className={styles.steps}>
      {QUATZA_MASK_CEREMONY_ACTIONS.map(action => <li key={action} data-done={done.includes(action)}>{QUATZA_MASK_CEREMONY_LABELS[action]}</li>)}
    </ol>
    <p role="status" className={styles.status}>{message || (held ? "Les trois cercles sont tracés : la triade est Young Blood."
      : !ready ? "La cérémonie attend le retour de la triade, la peau, le crâne et les deux partenaires présentés au témoin."
        : next && !inReach ? "Rejoins le poste indiqué." : next ? QUATZA_MASK_CEREMONY_LABELS[next] + "." : "")}</p>
  </section>;
}
