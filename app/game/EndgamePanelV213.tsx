"use client";
import { useEffect, useRef, useState } from "react";
import QueenDescentScene from "./QueenDescentScene";
import EarthDuelSceneV208 from "./EarthDuelSceneV208";
import type { EarthDuelHunterPresentationV6 } from "./EarthDuelHunterV6";
import ReserveHuntIntakePanelV1, { type ReserveHuntCommandResponseV1, type ReserveHuntIntakeReadoutV1 } from "./ReserveHuntIntakePanelV1";
import type { ReserveHuntCommandV1 as ReserveCommand } from "./systems/reserveHuntV1";
import { earthHuntActions, earthHuntActionLabel, earthHuntCue, earthHuntCueKindV208, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from "./systems/earthFieldHunts";
import {
  ADJUDICATOR_HIVES_V213, INTRUDERS_V213, QUEEN_MOTHER_FRONTS_V213, RESERVE_CAPTIVES_V213, RESERVE_TERRITORIES_V213, TERRITORY_HOLD_V213,
  HUNT_CAPTIVES_V221, arenaHuntV213, endgameEncounterViewV213, captiveAvailableV218, endgameTitlesV213, endgameTrialAccessV213, huntCapturesLeftV221, type CaptiveIdV213, type EndgameCommandV213, type EndgameContextV213, type EndgameV213,
} from "./systems/endgameV213";
import styles from "./ClanLeaderPanelV212.module.css";
import { ENDGAME_CAPTURE_SOURCES_V2, endgameMissionCaptureSourceV2 } from './systems/endgameCaptureSourcesV2';
import { endgameCaptureArtV2 } from './systems/endgameCaptureArtV2';
import { earthDuelNetWitnessV7 } from './earthDuelNetGestureV7';

/** V213 — fin de jeu : réserve, Warlord, Adjudicator, Philosopher. */
type PendingWriteV1 = { kind: "source"; command: EndgameCommandV213 } | { kind: "intake"; command: ReserveCommand };

/** Keep encounter rendering separate from the event-only pending-write refs. */
function EndgameDuelV213({ hunt, view: encounter, type, state, hasBiomask, disabled, onCommand, playerPresentation, reducedMotion }: {
  hunt: EarthFieldHunt; view: EarthFieldHuntView; type: "capture" | "defend" | "arena" | "qm-front";
  state: EndgameV213 | null | undefined; hasBiomask: boolean; disabled: boolean;
  onCommand: (command: EndgameCommandV213) => void;
  playerPresentation?: EarthDuelHunterPresentationV6; reducedMotion?: boolean;
}) {
  const captive = type === "capture" ? state?.capture?.captive : undefined;
  let view = encounter;
  if (type === "capture" && state?.capture) view = endgameEncounterViewV213(state.capture.captive, view);
  if (type === "arena" && state?.arena) view = endgameEncounterViewV213(state.arena.captive, view);
  const actions = earthHuntActions(view, hunt);
  const unarmed = (type === "capture" && !!state?.capture && !RESERVE_CAPTIVES_V213[state.capture.captive].worthy) || hunt.duel?.unarmedAtDecision;
  const attempt = state?.captureIntakeV1?.active;
  const captureWitness = type === "capture" && captive && !unarmed && (!attempt || attempt.captive === captive)
    ? earthDuelNetWitnessV7(hunt, view, `${state?.owner}:${captive}`, attempt) : null;
  return <div data-endgame-encounter={type}>
    <p><strong>{hunt.target}</strong> · {hunt.rule}</p>
    <p role="status">{view.phase === "duel" ? earthHuntCue(hunt, view) : view.lastEvent}</p>
    <EarthDuelSceneV208 sourceId={hunt.sourceId} phase={view.phase} target={hunt.target} opening={view.opening}
      actions={actions} blocked={disabled} captureMethod={hunt.captureMethod} captureWitness={captureWitness}
      targetArt={type === "capture" && captive && state?.captureIntakeV1?.active
        ? { ...endgameCaptureArtV2(captive), width: captive === 'mercenary' ? 168 : 232,
          height: captive === 'mercenary' ? 168 : 128,
          groundY: captive === 'cryostalker' ? 115.5 : captive === 'mercenary' ? 155 : 128 } : undefined}
      hasBiomask={hasBiomask} playerPresentation={playerPresentation} exchange={view.exchange} reducedMotion={reducedMotion}
      unarmedAtDecision={!!unarmed} defenselessAtDecision={hunt.duel?.defenselessAtDecision}
      spareLabel={earthHuntActionLabel(hunt, "spare")} finishLabel={earthHuntActionLabel(hunt, "finish")}
      cue={view.phase === "duel" && !view.opening ? earthHuntCueKindV208(hunt, view) : null}
      onAction={a => onCommand({ type, action: a as EarthHuntAction } as EndgameCommandV213)} />
    {type === "arena" && unarmed && view.phase === "decision" && <p data-reserve-conduct-v19>
      {hasBiomask
        ? "Ton masque conserve la scène. Si tu portes le coup mortel, le relevé rejoindra les actes à présenter au tribunal du clan."
        : "Tu ne portes pas de biomasque : aucun enregistrement du masque ne sera ajouté. Le code du clan reste le même."}
    </p>}
    <div className={styles.paths}>{actions.map(action => <button key={action} type="button" disabled={disabled}
      onClick={() => onCommand({ type, action } as EndgameCommandV213)}>{earthHuntActionLabel(hunt, action)}</button>)}
      {type === "capture" && view.phase === "decision" && <button type="button" disabled={disabled}
        onClick={() => onCommand({ type: "capture-release" })}>Laisser repartir vivant</button>}
      {type === "capture" && view.phase === "duel" && state?.captureIntakeV1?.active && <button type="button" disabled={disabled}
        onClick={() => onCommand({ type: "capture-release" })}>Abandonner la traque</button>}
    </div>
  </div>;
}

export default function EndgamePanelV213({ state, ctx, disabled: externalDisabled, onCommand, intake, intakeRevision = 0, onIntakeCommand, playerPresentation, reducedMotion = false }: {
  state: EndgameV213 | null | undefined; ctx: EndgameContextV213 & { hasBiomask?: boolean }; disabled: boolean;
  onCommand: (c: EndgameCommandV213) => ReserveHuntCommandResponseV1;
  intake?: ReserveHuntIntakeReadoutV1;
  intakeRevision?: number;
  onIntakeCommand?: (command: ReserveCommand) => ReserveHuntCommandResponseV1;
  playerPresentation?: EarthDuelHunterPresentationV6; reducedMotion?: boolean;
}) {
  const [message, setMessage] = useState("");
  const [alloc, setAlloc] = useState([2, 2, 2]);
  const [pendingWrite, setPendingWrite] = useState<PendingWriteV1 | null>(null);
  const pendingWriteRef = useRef<PendingWriteV1 | null>(null), sequence = useRef(0);
  const retryButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!pendingWrite) return;
    retryButton.current?.focus({ preventScroll: true });
    retryButton.current?.scrollIntoView({ block: "nearest" });
  }, [pendingWrite]);
  if (!ctx.clanLeader) return null;
  const disabled = externalDisabled || Boolean(pendingWrite);
  const trials = endgameTrialAccessV213(state, ctx);
  const adjudicatorBlocked = disabled || !trials.adjudicator;
  const dispatch = (request: PendingWriteV1, retry = false) => {
    if (externalDisabled || pendingWriteRef.current && !retry) return;
    const result = request.kind === "source" ? onCommand(request.command)
      : onIntakeCommand?.(request.command) ?? { ok: false, message: "L’admission en stase n’est pas disponible depuis ce dossier." };
    setMessage(result.message);
    const pending = !result.ok && (result.retryable || retry) ? request : null;
    pendingWriteRef.current = pending;
    setPendingWrite(pending);
  };
  const send = (command: EndgameCommandV213) => dispatch({ kind: "source", command });
  const admit = (captureId: string, sourceRevision: number) => dispatch({ kind: "intake", command: {
    type: "admit-capture", captureId, expectedSourceRevision: sourceRevision,
    ownerCreatedAt: ctx.owner, expectedRevision: intakeRevision,
    commandId: `reserve-intake-ui:${ctx.owner}:${sourceRevision}:${++sequence.current}`,
  } });
  const s = state;
  const titles = endgameTitlesV213(s);
  const nextHive = ADJUDICATOR_HIVES_V213.find(h => !s?.hives[h.id]?.crest);
  return <section className={styles.panel} data-endgame-v213={titles.join(",") || "reserve"} aria-labelledby="endgame-title">
    <h3 id="endgame-title">{titles.length ? titles.join(" · ") : "Réserve du clan"}</h3>
    {ctx.reserveCeded && <>
      <p>Réserve : {s?.reserve.length ?? 0} captif(s) lâché(s) · {s?.wildReserve?.length ?? 0} bête(s) du monde natal · à bord : {(s?.hold.length ?? 0) + Number(Boolean(s?.captureIntakeV1?.pending))}{s?.dishonor ? ` · actes contre des proies sans défense : ${s.dishonor}` : ""}</p>
      {onIntakeCommand && !s?.capture && !s?.intrusion && !s?.arena && <div className={styles.foundation}>
        <p><strong>Caissons des mondes Réserve</strong> · Repars sur une piste ouverte, immobilise un individu admissible et ramène-le vivant. Ces rencontres répétables conservent les cibles de quête et les personnages uniques dans leurs propres missions.</p>
        {Object.values(ENDGAME_CAPTURE_SOURCES_V2).filter(source => source.admissible).map(source => <button key={source.captive} type="button"
          data-reserve-intake-start-v1={source.captive === 'cryostalker' ? 'origin' : undefined} data-reserve-intake-start-v2={source.captive}
          disabled={disabled || !captiveAvailableV218(source.captive, ctx) || Boolean(s?.captureIntakeV1?.active || s?.captureIntakeV1?.pending || intake?.issue)}
          title={!captiveAvailableV218(source.captive, ctx) ? `Chasse d’abord sur ${source.origin}.` : undefined}
          onClick={() => send({ type: "capture-start", captive: source.captive, intakeRules: "reserve-v2" })}>
          Traquer pour la stase · {source.label} · {source.origin}
        </button>)}
        {s?.captureIntakeV1?.pending && <p>Une prise attend encore son admission. Elle reste à bord pendant cette attente.</p>}
      </div>}
      {onIntakeCommand && <ReserveHuntIntakePanelV1 intake={intake} blocked={disabled} onAdmit={admit} />}
      {onIntakeCommand && !s?.capture && !s?.intrusion && !s?.arena && <p>Captures pour la réserve du clan de la Roche-Voilée :</p>}
      {!s?.capture && !s?.intrusion && !s?.arena && <div className={styles.paths}>
        {(Object.keys(RESERVE_CAPTIVES_V213) as CaptiveIdV213[]).map(id => <button key={id} type="button" disabled={disabled || !captiveAvailableV218(id, ctx)} title={captiveAvailableV218(id, ctx) ? undefined : "Chasse d’abord sur " + RESERVE_CAPTIVES_V213[id].origin} onClick={() => send({ type: "capture-start", captive: id })}>
          <strong>Capturer · {RESERVE_CAPTIVES_V213[id].hunt.target}</strong><small>{RESERVE_CAPTIVES_V213[id].origin}</small><span>{RESERVE_CAPTIVES_V213[id].hunt.rule}</span></button>)}
      </div>}
      {Object.entries(HUNT_CAPTIVES_V221).some(([m]) => huntCapturesLeftV221(s, ctx, m) > 0) && <div className={styles.foundation} data-hunt-captures-v221>
        <p>Pistes de capture repérées pendant tes chasses planétaires. Il faut encore jouer la traque et ramener la proie vivante :</p>
        {Object.entries(HUNT_CAPTIVES_V221).filter(([m]) => huntCapturesLeftV221(s, ctx, m) > 0).map(([m, id]) =>
          <div key={m} className={styles.paths}>
            <button type="button" disabled={disabled || !!s?.capture || !!s?.intrusion || !!s?.arena} onClick={() => send({ type: "hunt-capture", missionId: m })}>
              Traquer au filet · {RESERVE_CAPTIVES_V213[id].hunt.target} ({RESERVE_CAPTIVES_V213[id].origin} · {huntCapturesLeftV221(s, ctx, m)}){onIntakeCommand && m === "ice-cryostalker" ? " · Roche-Voilée" : ""}</button>
            {onIntakeCommand && endgameMissionCaptureSourceV2(m) && <button type="button" data-reserve-intake-start-v1={m === 'ice-cryostalker' ? 'mission' : undefined} data-reserve-intake-mission-v2={m}
              disabled={disabled || !!s?.capture || !!s?.intrusion || !!s?.arena || Boolean(s?.captureIntakeV1?.active || s?.captureIntakeV1?.pending || intake?.issue)}
              onClick={() => send({ type: "hunt-capture", missionId: m, intakeRules: "reserve-v2" })}>
              Traquer pour la stase · {endgameMissionCaptureSourceV2(m)!.label} · piste de chasse
            </button>}
          </div>)}
      </div>}
      {s?.capture && <EndgameDuelV213 hunt={RESERVE_CAPTIVES_V213[s.capture.captive].hunt} view={s.capture.view} type="capture"
        state={s} hasBiomask={ctx.hasBiomask === true} disabled={disabled} onCommand={send} playerPresentation={playerPresentation} reducedMotion={reducedMotion} />}
      {!!s?.hold.length && <div className={styles.foundation}>{s.hold.map((id, i) => <button key={id + i} type="button" disabled={disabled}
        onClick={() => send({ type: "release", captive: id })}>Lâcher {RESERVE_CAPTIVES_V213[id].hunt.target} dans la réserve</button>)}</div>}
      {!!s && s.reserve.length + (s.wildReserve?.length ?? 0) > 0 && !s.capture && !s.intrusion && !s.arena && <div className={styles.foundation}>
        <p>Territoires tenus (trois intrusions repoussées chacun) :</p>
        {RESERVE_TERRITORIES_V213.map(t => <button key={t.id} type="button" disabled={disabled} onClick={() => send({ type: "defend-start", territory: t.id })}>
          Défendre {t.name} · {Math.min(s.held[t.id] ?? 0, TERRITORY_HOLD_V213)}/{TERRITORY_HOLD_V213}</button>)}
      </div>}
      {s?.intrusion && <EndgameDuelV213 hunt={INTRUDERS_V213[s.intrusion.index]} view={s.intrusion.view} type="defend"
        state={s} hasBiomask={ctx.hasBiomask === true} disabled={disabled} onCommand={send} playerPresentation={playerPresentation} reducedMotion={reducedMotion} />}
    </>}
    {s?.warlord && <>
      {!s.arena && !!s.reserve.length && <div className={styles.foundation}><p>Arène du clan · {s.arenaHunts} chasse(s) reconnue(s). Une cible sans défense n’en rapporte aucune.</p>
        {s.reserve.map((id, i) => <button key={id + i} type="button" disabled={disabled} onClick={() => send({ type: "arena-start", captive: id })}>Lâcher {RESERVE_CAPTIVES_V213[id].hunt.target} dans l’arène</button>)}</div>}
      {s.arena && <EndgameDuelV213 hunt={arenaHuntV213(s.arena.captive)} view={s.arena.view} type="arena"
        state={s} hasBiomask={ctx.hasBiomask === true} disabled={disabled} onCommand={send} playerPresentation={playerPresentation} reducedMotion={reducedMotion} />}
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
      {s.queenMother.phase === "fronts" && s.queenMother.view && <EndgameDuelV213 hunt={QUEEN_MOTHER_FRONTS_V213[s.queenMother.front]} view={s.queenMother.view} type="qm-front"
        state={s} hasBiomask={ctx.hasBiomask === true} disabled={adjudicatorBlocked} onCommand={send} playerPresentation={playerPresentation} reducedMotion={reducedMotion} />}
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
    {pendingWrite && <div className={styles.foundation} role="alert" data-reserve-write-pending={pendingWrite.kind}>
      <p>Le dernier geste attend sa confirmation. Les autres actions restent suspendues jusqu’à sa reprise.</p>
      <button ref={retryButton} type="button" disabled={externalDisabled} data-reserve-write-retry
        onClick={() => { const pending = pendingWriteRef.current; if (pending) dispatch(pending, true); }}>
        Réessayer l’enregistrement
      </button>
    </div>}
  </section>;
}
