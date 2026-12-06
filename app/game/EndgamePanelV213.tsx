"use client";
import { useState } from "react";
import QueenDescentScene from "./QueenDescentScene";
import EarthDuelSceneV208 from "./EarthDuelSceneV208";
import { earthHuntActions, earthHuntActionLabel, earthHuntCue, earthHuntCueKindV208, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from "./systems/earthFieldHunts";
import {
  ADJUDICATOR_HIVES_V213, INTRUDERS_V213, QUEEN_MOTHER_FRONTS_V213, RESERVE_CAPTIVES_V213, RESERVE_TERRITORIES_V213, TERRITORY_HOLD_V213,
  HUNT_CAPTIVES_V221, arenaHuntV213, endgameEncounterViewV213, captiveAvailableV218, endgameTitlesV213, endgameTrialAccessV213, huntCapturesLeftV221, type CaptiveIdV213, type EndgameCommandV213, type EndgameContextV213, type EndgameV213,
} from "./systems/endgameV213";
import styles from "./ClanLeaderPanelV212.module.css";

/** V213 — fin de jeu : réserve, Warlord, Adjudicator, Philosopher. */
export default function EndgamePanelV213({ state, ctx, disabled, onCommand }: {
  state: EndgameV213 | null | undefined; ctx: EndgameContextV213 & { hasBiomask?: boolean }; disabled: boolean;
  onCommand: (c: EndgameCommandV213) => { ok: boolean; message: string };
}) {
  const [message, setMessage] = useState("");
  const [alloc, setAlloc] = useState([2, 2, 2]);
  if (!ctx.clanLeader) return null;
  const trials = endgameTrialAccessV213(state, ctx);
  const adjudicatorBlocked = disabled || !trials.adjudicator;
  const send = (c: EndgameCommandV213) => setMessage(onCommand(c).message);
  const duel = (hunt: EarthFieldHunt, view: EarthFieldHuntView, type: "capture" | "defend" | "arena" | "qm-front") => {
    if (type === "capture" && state?.capture) view = endgameEncounterViewV213(state.capture.captive, view);
    if (type === "arena" && state?.arena) view = endgameEncounterViewV213(state.arena.captive, view);
    const actions = earthHuntActions(view, hunt);
    const blocked = type === "qm-front" ? adjudicatorBlocked : disabled;
    const unarmed = (type === "capture" && !!state?.capture && !RESERVE_CAPTIVES_V213[state.capture.captive].worthy) || hunt.duel?.unarmedAtDecision;
    return <div data-endgame-encounter={type}>
      <p><strong>{hunt.target}</strong> · {hunt.rule}</p>
      <p role="status">{view.phase === "duel" ? earthHuntCue(hunt, view) : view.lastEvent}</p>
      <EarthDuelSceneV208 sourceId={hunt.sourceId} phase={view.phase} target={hunt.target} opening={view.opening}
        actions={actions} blocked={blocked} captureMethod={hunt.captureMethod}
        hasBiomask={ctx.hasBiomask === true}
        unarmedAtDecision={!!unarmed} defenselessAtDecision={hunt.duel?.defenselessAtDecision}
        spareLabel={earthHuntActionLabel(hunt, "spare")} finishLabel={earthHuntActionLabel(hunt, "finish")}
        cue={view.phase === "duel" && !view.opening ? earthHuntCueKindV208(hunt, view) : null}
        onAction={a => send({ type, action: a as EarthHuntAction } as EndgameCommandV213)} />
      {type === "arena" && unarmed && view.phase === "decision" && <p data-reserve-conduct-v19>
        {ctx.hasBiomask === true
          ? "Ton masque conserve la scène. Si tu portes le coup mortel, le relevé rejoindra les actes à présenter au tribunal du clan."
          : "Tu ne portes pas de biomasque : aucun enregistrement du masque ne sera ajouté. Le code du clan reste le même."}
      </p>}
      <div className={styles.paths}>{actions.map(action => <button key={action} type="button" disabled={blocked}
        onClick={() => send({ type, action } as EndgameCommandV213)}>{earthHuntActionLabel(hunt, action)}</button>)}
        {type === "capture" && view.phase === "decision" && <button type="button" disabled={disabled}
          onClick={() => send({ type: "capture-release" })}>Laisser repartir vivant</button>}
      </div>
    </div>;
  };
  const s = state;
  const titles = endgameTitlesV213(s);
  const nextHive = ADJUDICATOR_HIVES_V213.find(h => !s?.hives[h.id]?.crest);
  return <section className={styles.panel} data-endgame-v213={titles.join(",") || "reserve"} aria-labelledby="endgame-title">
    <h3 id="endgame-title">{titles.length ? titles.join(" · ") : "Réserve du clan"}</h3>
    {ctx.reserveCeded && <>
      <p>Réserve : {s?.reserve.length ?? 0} captif(s) lâché(s) · {s?.wildReserve?.length ?? 0} bête(s) du monde natal · à bord : {s?.hold.length ?? 0}{s?.dishonor ? ` · actes contre des proies sans défense : ${s.dishonor}` : ""}</p>
      {!s?.capture && !s?.intrusion && !s?.arena && <div className={styles.paths}>
        {(Object.keys(RESERVE_CAPTIVES_V213) as CaptiveIdV213[]).map(id => <button key={id} type="button" disabled={disabled || !captiveAvailableV218(id, ctx)} title={captiveAvailableV218(id, ctx) ? undefined : "Chasse d’abord sur " + RESERVE_CAPTIVES_V213[id].origin} onClick={() => send({ type: "capture-start", captive: id })}>
          <strong>Capturer · {RESERVE_CAPTIVES_V213[id].hunt.target}</strong><small>{RESERVE_CAPTIVES_V213[id].origin}</small><span>{RESERVE_CAPTIVES_V213[id].hunt.rule}</span></button>)}
      </div>}
      {Object.entries(HUNT_CAPTIVES_V221).some(([m]) => huntCapturesLeftV221(s, ctx, m) > 0) && <div className={styles.foundation} data-hunt-captures-v221>
        <p>Pistes de capture repérées pendant tes chasses planétaires. Il faut encore jouer la traque et ramener la proie vivante :</p>
        {Object.entries(HUNT_CAPTIVES_V221).filter(([m]) => huntCapturesLeftV221(s, ctx, m) > 0).map(([m, id]) =>
          <button key={m} type="button" disabled={disabled || !!s?.capture || !!s?.intrusion || !!s?.arena} onClick={() => send({ type: "hunt-capture", missionId: m })}>
            Traquer au filet · {RESERVE_CAPTIVES_V213[id].hunt.target} ({RESERVE_CAPTIVES_V213[id].origin} · {huntCapturesLeftV221(s, ctx, m)})</button>)}
      </div>}
      {s?.capture && duel(RESERVE_CAPTIVES_V213[s.capture.captive].hunt, s.capture.view, "capture")}
      {!!s?.hold.length && <div className={styles.foundation}>{s.hold.map((id, i) => <button key={id + i} type="button" disabled={disabled}
        onClick={() => send({ type: "release", captive: id })}>Lâcher {RESERVE_CAPTIVES_V213[id].hunt.target} dans la réserve</button>)}</div>}
      {!!s && s.reserve.length + (s.wildReserve?.length ?? 0) > 0 && !s.capture && !s.intrusion && !s.arena && <div className={styles.foundation}>
        <p>Territoires tenus (trois intrusions repoussées chacun) :</p>
        {RESERVE_TERRITORIES_V213.map(t => <button key={t.id} type="button" disabled={disabled} onClick={() => send({ type: "defend-start", territory: t.id })}>
          Défendre {t.name} · {Math.min(s.held[t.id] ?? 0, TERRITORY_HOLD_V213)}/{TERRITORY_HOLD_V213}</button>)}
      </div>}
      {s?.intrusion && duel(INTRUDERS_V213[s.intrusion.index], s.intrusion.view, "defend")}
    </>}
    {s?.warlord && <>
      {!s.arena && !!s.reserve.length && <div className={styles.foundation}><p>Arène du clan · {s.arenaHunts} chasse(s) reconnue(s). Une cible sans défense n’en rapporte aucune.</p>
        {s.reserve.map((id, i) => <button key={id + i} type="button" disabled={disabled} onClick={() => send({ type: "arena-start", captive: id })}>Lâcher {RESERVE_CAPTIVES_V213[id].hunt.target} dans l’arène</button>)}</div>}
      {s.arena && duel(arenaHuntV213(s.arena.captive), s.arena.view, "arena")}
      <div data-endgame-trial="adjudicator">
      {!s.adjudicator && !trials.adjudicator && <p className={styles.locked} role="status" data-endgame-trial-locked="adjudicator">
        Épreuve Adjudicator suspendue. {trials.adjudicatorReasons.join(" ")} Les crêtes et les gestes déjà consignés sont conservés.</p>}
      {nextHive && <><p>{nextHive.name} · {nextHive.zone} (ruches écrites d’Adjudicator)</p>
        <QueenDescentScene state={s.hives[nextHive.id]?.descent} locked={adjudicatorBlocked} busy={false} onAction={(action, revision) => send({ type: "hive", hiveId: nextHive.id, action, revision })} /></>}
      {!nextHive && s.queenMother.phase === "landing" && <div className={styles.foundation}>
        <p>Reine Mère · débarquement : répartis six équipes de clan.</p>
        {["Tête de pont", "Front des drones", "Front des praetoriens"].map((label, i) => <label key={label}>{label}
          <input type="number" min={1} max={4} value={alloc[i]} disabled={adjudicatorBlocked} onChange={e => setAlloc(a => a.map((x, j) => j === i ? Number(e.target.value) : x))} /></label>)}
        <button type="button" disabled={adjudicatorBlocked} onClick={() => send({ type: "qm-landing", allocation: alloc })}>Poser les vaisseaux sur le monde-ruche</button></div>}
      {s.queenMother.phase === "fronts" && s.queenMother.view && duel(QUEEN_MOTHER_FRONTS_V213[s.queenMother.front], s.queenMother.view, "qm-front")}
      {s.queenMother.phase === "descent" && <QueenDescentScene state={s.queenMother.descent ?? undefined} locked={adjudicatorBlocked} busy={false}
        onAction={(action, revision) => send({ type: "qm-descent", action, revision })} />}
      </div>
      {s.adjudicator && !s.philosopher && <div data-endgame-trial="philosopher">
        {!trials.philosopher && <p className={styles.locked} role="status" data-endgame-trial-locked="philosopher">
          Vision en attente. {trials.philosopherReasons.join(" ")}</p>}
        <button type="button" disabled={disabled || !trials.philosopher} onClick={() => send({ type: "philosopher-vision" })}>Recevoir la vision du Philosopher</button>
      </div>}
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}
