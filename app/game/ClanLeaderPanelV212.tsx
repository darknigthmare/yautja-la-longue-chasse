"use client";
import { useState } from "react";
import QueenDescentScene from "./QueenDescentScene";
import EarthDuelSceneV208 from "./EarthDuelSceneV208";
import { earthHuntActions, earthHuntCueKindV208, EARTH_HUNT_ACTIONS } from "./systems/earthFieldHunts";
import {
  CLAN_DUELS_V212, CLAN_PATHS_V212, CLAN_PATH_LABELS_V212, FOUNDATION_FOLLOWERS_V212, WRITTEN_HIVES_V212,
  clanLeaderAccessV212, clanLeaderTitleV212, type ClanLeaderCommandV212, type ClanLeaderContextV212, type ClanLeaderV212,
} from "./systems/clanLeaderV212";
import styles from "./ClanLeaderPanelV212.module.css";

/** V212 — L-08 : ruches écrites puis une des trois voies du clan. */
export default function ClanLeaderPanelV212({ state, ctx, disabled, onCommand }: {
  state: ClanLeaderV212 | null | undefined; ctx: ClanLeaderContextV212; disabled: boolean;
  onCommand: (command: ClanLeaderCommandV212) => { ok: boolean; message: string };
}) {
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const access = clanLeaderAccessV212(state, ctx);
  const send = (c: ClanLeaderCommandV212) => setMessage(onCommand(c).message);
  const title = clanLeaderTitleV212(state);
  const pathLocked = !!state?.path && !title && !access.paths;
  const pathBlocked = disabled || !access.paths;
  const nextHive = WRITTEN_HIVES_V212.find(h => !state?.hives[h.id]?.crest);
  const duelIds = state?.path === "defi" ? ["defi"] as const : state?.path === "succession" ? ["succession-1", "succession-2"] as const : [];
  const duel = state?.duels.at(-1);
  const duelDef = duel ? CLAN_DUELS_V212[duelIds[(state?.duels.length ?? 1) - 1]] : null;
  return <section className={styles.panel} data-clan-leader-v212={title ? "leads" : state?.path ?? "hives"} aria-labelledby="clan-leader-title">
    <h3 id="clan-leader-title">{title ?? "Vers Clan Leader · les trois voies"}</h3>
    {!access.hives && !pathLocked && <p className={styles.locked}>{access.reasons.join(" ")}</p>}
    {pathLocked && <p className={styles.locked} role="status" data-clan-path-locked>
      Voie suspendue. {access.reasons.join(" ")} Les crêtes et les gestes déjà consignés sont conservés.</p>}
    {access.hives && !title && <>
      <ol className={styles.hives}>{WRITTEN_HIVES_V212.map(h => <li key={h.id} data-hive={h.id} data-crest={!!state?.hives[h.id]?.crest}>
        <strong>{h.name}</strong> · {h.zone} · {state?.hives[h.id]?.crest ? "crête rapportée" : h.brief}</li>)}</ol>
      {nextHive && <QueenDescentScene state={state?.hives[nextHive.id]?.descent} locked={disabled} busy={false}
        onAction={(action, revision) => send({ type: "hive", hiveId: nextHive.id, action, revision })} />}
      {!nextHive && !state?.path && <div className={styles.paths} role="group" aria-label="Les trois voies du clan">
        {access.paths ? CLAN_PATHS_V212.map(p => <button key={p} type="button" disabled={disabled} data-clan-path={p}
          onClick={() => send({ type: "choose-path", path: p })}><strong>{CLAN_PATH_LABELS_V212[p].title}</strong>
          <small>{CLAN_PATH_LABELS_V212[p].canon}</small><span>{CLAN_PATH_LABELS_V212[p].outcome}</span></button>)
          : <p className={styles.locked}>{access.reasons.join(" ")}</p>}
      </div>}
      {duel && duelDef && <EarthDuelSceneV208 target={duelDef.target} opening={duel.opening} actions={earthHuntActions(duel)} blocked={pathBlocked}
        cue={duel.phase === "duel" && !duel.opening ? earthHuntCueKindV208(duelDef, duel) : null}
        onAction={action => send({ type: "duel", action: action as keyof typeof EARTH_HUNT_ACTIONS })} />}
      {state?.path === "fondation" && <div className={styles.foundation}>
        <p>Ceux qui te suivent ({state.followers.length}) :</p>
        {FOUNDATION_FOLLOWERS_V212.map(f => <button key={f.id} type="button" disabled={pathBlocked || state.followers.includes(f.id)}
          onClick={() => send({ type: "recruit", followerId: f.id })}>{f.name} · {f.note}</button>)}
        <label>Nom du clan <input value={name} maxLength={32} disabled={pathBlocked} onChange={e => setName(e.target.value)} /></label>
        <button type="button" disabled={pathBlocked} onClick={() => send({ type: "declare", name })}>Déclarer le clan devant les Matriarches</button>
      </div>}
    </>}
    {title && <div className={styles.foundation} data-reserve-ceded={!!state?.reserveCeded}>
      {state?.reserveCeded ? <p>La Roche-Voilée est la réserve de ton clan (modèle de la planète-réserve de <em>Predators</em>, 2010).</p>
        : <button type="button" disabled={disabled} onClick={() => send({ type: "claim-reserve" })}>Recevoir la Roche-Voilée comme réserve du clan</button>}
    </div>}
    {message && <p role="status">{message}</p>}
  </section>;
}
