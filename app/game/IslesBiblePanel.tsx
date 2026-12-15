import type {IslesBibleViewV1} from "./isles/islesBibleRuntimeV1";
import type {IslesHunterTrophyShownV1, IslesHunterTrophySlotV1} from "./isles/islesHunterTrophyRoomV1";
import styles from "./IslesBiblePanel.module.css";

/** What the player asks of the Bible from the screen (the loop of IslesModeV1 applies it at its next step). */
export type IslesBibleCommandV1 = {type: "choice"; annex: string; choice: string} | {type: "callShip"} | {type: "board"; lair: string}
  /** Grayhaven: what to do with Mara once she is down, or what to keep of Vash'Tar at the altar. */
  | {type: "gray"; kind: "mara" | "judgement"; choice: string};

/** What the HUD of the archipelago shows of the Bible: the view of the runtime, the ship and its trophy room, the hold on a
 * vehicle, the long swim and the grapple. */
export interface IslesBibleHudV1 extends IslesBibleViewV1 {
  shipOpen: boolean; shipMeters: number | null;
  destinations: {id: string; name: string}[];
  room: {slots: IslesHunterTrophySlotV1[]; shown: IslesHunterTrophyShownV1[]; size: {length: number; width: number}} | null;
  cling: {anchor: string; pose: string; grip: number; vehicle: string} | null;
  /** `under`: dived (B held); `swimming`: in the water, where B dives. Optional: older views have neither. */
  swim: {endurance: number; breath: number; tired: boolean; under?: boolean; swimming?: boolean} | null;
  grapple: string | null;
  altarOpen: boolean;
  /** Grayhaven: the gauge of contamination, the lock or the trace within reach, the tiers on, the mission I-GH under way. */
  grayhaven?: {gauge: string; near: string | null; tiers: string[]; mission: string | null;
    /** The duel with Mara under way: her health and phase, the count of the bracelet. */
    duel?: string | null;
    /** The beasts of the night that hunt the hunter. */
    beasts?: string | null;
    /** The biomask of the point zero: scrambled, or blind at full gauge. */
    scramble?: "scrambled" | "blind" | null;
    /** A choice waiting for the hunter: Mara down, or the judgement of Vash'Tar (its lines said so far). */
    choice?: {kind: "mara" | "judgement"; title: string; prompt: string; lines: string[]; options: {id: string; label: string}[]} | null;
    /** The lines of the scene at the altar while they are said, before the choice. */
    lines?: string[];
  } | null;
  /** The place of the Bible world under the hunter (its name and sub-zone). */
  place?: string | null;
  /** The mode of the room (islesBibleModesV1): its clock and standings, or why it waits. */
  mode?: string | null;
}

const SHIP_PHASES: Record<IslesBibleHudV1["ship"]["phase"], string> = {idle: "en veille · Y l’appeler", called: "en approche", landed: "posé", flying: "en vol"};

/** The trophy room aboard, seen from above: the racks on both walls, the pedestals in the axis, the door on the left. */
function TrophyRoom({room}: {room: NonNullable<IslesBibleHudV1["room"]>}) {
  const {length, width} = room.size, held = new Set(room.shown.map(item => item.slot));
  return <svg viewBox={`-0.5 -0.5 ${length + 1} ${width + 1}`} role="img" aria-label={"Salle des trophées : " + room.shown.length + " trophée(s) exposé(s)"} data-isles-trophy-room={room.shown.length}>
    <rect x={0} y={0} width={length} height={width} fill="#18241e" stroke="#7fe3ff" strokeWidth={0.06} />
    <rect x={-0.15} y={width / 2 - 0.7} width={0.3} height={1.4} fill="#ffb547" />
    {room.slots.map(slot => <rect key={slot.id} x={slot.z - 0.3} y={slot.x + width / 2 - 0.3} width={0.6} height={0.6} rx={slot.kind === "pedestal" ? 0.3 : 0.05}
      fill={held.has(slot.id) ? "#eedbb6" : "#2b3a33"} stroke={slot.kind === "pedestal" ? "#ff5a3c" : "#475851"} strokeWidth={0.05} />)}
  </svg>;
}

/** The Bible on screen: the caption of the scene under way, the box of the side missions, the standing, the season and the
 * ship, and the ship's hold when the hunter is aboard or beside it. */
export default function IslesBiblePanel({bible, paused, onCommand}: {bible: IslesBibleHudV1; paused: boolean; onCommand: (command: IslesBibleCommandV1) => void}) {
  const s = bible.scene;
  return <>
    {s ? <section className={styles.caption} aria-live="polite" data-isles-scene={s.id}>
      <h3>{s.id} · {s.title}</h3>
      <p>{s.speaker ? <><b>{s.speaker}</b> : « {s.text} »</> : s.wait ? <>Objectif : {s.text}</> : s.text}</p>
      {s.wait ? null : <><meter min={0} max={1} value={s.progress} /><small><kbd>/</kbd> passer</small></>}
    </section> : null}
    {bible.grayhaven?.choice || bible.grayhaven?.lines?.length ? <section className={styles.grayChoice} aria-live="polite" data-isles-gray-choice={bible.grayhaven.choice?.kind ?? "lines"}>
      <h3>{bible.grayhaven.choice?.title ?? "L’autel de Verdant"}</h3>
      {(() => {
        // The line said now; what was said before folds away, so the dialog stays short above the hunter.
        const said = bible.grayhaven.choice?.lines ?? bible.grayhaven.lines ?? [];
        return <>{said.length > 1 ? <details><summary>Ce qui a été dit ({said.length - 1})</summary>{said.slice(0, -1).map((line, index) => <p key={index}>{line}</p>)}</details> : null}
          {said.length ? <p>{said[said.length - 1]}</p> : null}</>;
      })()}
      {bible.grayhaven.choice ? <>
        <p><b>{bible.grayhaven.choice.prompt}</b></p>
        <div className={styles.choices}>{bible.grayhaven.choice.options.map(option => <button type="button" key={option.id} disabled={paused} data-isles-gray-option={option.id}
          onClick={() => onCommand({type: "gray", kind: bible.grayhaven!.choice!.kind, choice: option.id})}>{option.label}</button>)}</div>
      </> : <small><kbd>/</kbd> passer</small>}
    </section> : null}
    <aside className={styles.box} aria-label="Chasse des Îles : Bible" data-isles-bible data-bad-blood={bible.standing.badBlood ? "1" : "0"}>
      {bible.season ? <p data-isles-season>Saison · <b>{bible.season.title}</b> ({bible.season.place}) · {bible.season.dates} · contrats {bible.season.done}/{bible.season.total} · honneur de saison {bible.season.honor}</p> : null}
      <p data-isles-standing data-bad-blood={bible.standing.badBlood ? "1" : "0"}>{bible.standing.badBlood ? bible.standing.label : "Du clan · fautes " + bible.standing.count + "/" + bible.standing.max}
        {bible.altarOpen ? "" : " · l’autel ne donne plus de contrats"}</p>
      {bible.standing.blame ? <p data-isles-blame>{bible.standing.blame}</p> : null}
      {bible.standing.redemption ? <p data-isles-redemption>{bible.standing.redemption}</p> : null}
      {bible.tribunal ? <p data-isles-tribunal>Jugement du clan · {bible.tribunal}</p> : null}
      {bible.annexes.length ? <h3>Missions annexes</h3> : null}
      {bible.annexes.map(annex => <p key={annex.id} data-isles-annex={annex.id}><b>{annex.id} {annex.title}</b> · {annex.text}{annex.progress ? " · " + annex.progress : ""}
        {annex.kept ? "" : " · objectif manqué"}</p>)}
      {bible.choice ? <div className={styles.choices} data-isles-annex-choice={bible.choice.annex}>
        {bible.choice.options.map(option => <button type="button" key={option.id} disabled={paused || !option.available} data-isles-choice={option.id}
          onClick={() => onCommand({type: "choice", annex: bible.choice!.annex, choice: option.id})}>{option.label}</button>)}
      </div> : null}
      {bible.cling ? <p data-isles-cling>Agrippé à {bible.cling.vehicle} · {bible.cling.anchor} ({bible.cling.pose}) · <kbd>,</kbd> changer de prise · <kbd>G</kbd> lâcher
        <meter min={0} max={1} low={0.25} value={bible.cling.grip} /></p> : null}
      {bible.swim ? <p data-isles-swim data-isles-swim-under={bible.swim.under ? "yes" : "no"}>Nage · endurance {Math.round(bible.swim.endurance * 100)} %{bible.swim.tired ? " (épuisé)" : ""} · souffle {Math.round(bible.swim.breath * 100)} %
        {bible.swim.under ? " · sous l’eau" : bible.swim.swimming ? " · maintenir B : plonger" : ""}</p> : null}
      {bible.mode ? <p data-isles-bible-mode>{bible.mode}</p> : null}
      {bible.place ? <p data-isles-bible-place>{bible.place}</p> : null}
      {bible.grayhaven ? <div data-isles-grayhaven className={styles.gray}>
        <p>{bible.grayhaven.gauge}{bible.grayhaven.tiers.length ? " · " + bible.grayhaven.tiers.join(" · ") : ""}</p>
        {bible.grayhaven.mission ? <p>Grayhaven : {bible.grayhaven.mission}</p> : null}
        {bible.grayhaven.near ? <p>{bible.grayhaven.near}</p> : null}
        {bible.grayhaven.duel ? <p data-isles-gray-duel>{bible.grayhaven.duel}</p> : null}
        {bible.grayhaven.beasts ? <p data-isles-gray-beasts>{bible.grayhaven.beasts}</p> : null}
        {bible.grayhaven.scramble ? <p data-isles-gray-scramble={bible.grayhaven.scramble}>{bible.grayhaven.scramble === "blind" ? "Biomask aveugle : plus de vision ni de carte." : "Biomask brouillé : les visions décrochent."}</p> : null}
      </div> : null}
      <p data-isles-grapple>{bible.grapple ?? <><kbd>.</kbd> grappin</>}</p>
      <p data-isles-ship={bible.ship.phase}>Vaisseau · {SHIP_PHASES[bible.ship.phase]}{bible.ship.phase === "called" || bible.ship.phase === "flying" ? " · " + Math.ceil(bible.ship.seconds) + " s" : ""}
        {bible.ship.phase === "landed" && bible.shipMeters !== null && !bible.shipOpen ? " à " + bible.shipMeters + " m" : ""}</p>
      {bible.ship.phase === "idle" ? <div className={styles.choices}><button type="button" disabled={paused} data-isles-ship-call onClick={() => onCommand({type: "callShip"})}>Appeler le vaisseau</button></div> : null}
    </aside>
    {bible.shipOpen ? <section className={styles.ship} aria-label="Vaisseau du chasseur" data-isles-ship-open>
      <h3>Vaisseau du chasseur{bible.ship.phase === "flying" ? " · en vol" : ""}</h3>
      {bible.ship.phase === "landed" ? <>
        <p>Voyage vers un repaire découvert :</p>
        <div className={styles.lairs}>{bible.destinations.length ? bible.destinations.map(lair => <button type="button" key={lair.id} disabled={paused} data-isles-ship-to={lair.id}
          onClick={() => onCommand({type: "board", lair: lair.id})}>{lair.name}</button>) : <p>Aucun repaire découvert où le vaisseau puisse se poser.</p>}</div>
      </> : null}
      {bible.room ? <>
        <h3>Salle des trophées</h3>
        <TrophyRoom room={bible.room} />
        {bible.room.shown.length ? <ul>{bible.room.shown.map(item => <li key={item.slot}>{item.plaque}</li>)}</ul> : <p>Aucun trophée rapporté : la soute attend ses premières prises.</p>}
      </> : null}
    </section> : null}
  </>;
}
