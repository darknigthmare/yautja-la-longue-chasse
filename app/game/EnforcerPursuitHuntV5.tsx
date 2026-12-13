"use client";

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MISSION_BY_ID } from "./data";
import { controlActionShortcut } from "./controlBindingLabels";
import type { SaveGame } from "./types";
import { actEnforcerPursuitV5, createEnforcerPursuitHuntV5, inspectEnforcerPursuitV5, ENFORCER_PURSUIT_NAME_V5,
  type EnforcerPursuitCommandV5, type EnforcerPursuitPersistenceV5, type EnforcerPursuitResultV5, type EnforcerPursuitRunV5 } from "./systems/enforcerPursuitV5";
import { justicePredationSubjectV3, normalizeJusticeProgress } from "./systems/justice";
import { inspectPlayerProstheticsV1, playerProstheticsEffectsV1 } from "./systems/playerProstheticsV1";
import { spaceSystemNameV159 } from "./systems/spaceRoutesV159";
import styles from "./EnforcerPursuitHuntV5.module.css";

const HuntCanvas = lazy(() => import("./HuntCanvas"));
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
type WithoutRevision<T> = T extends { expectedRevision: number } ? Omit<T, "expectedRevision"> : never;
export interface EnforcerPursuitHuntV5Props { save: SaveGame; onCommand(command: EnforcerPursuitCommandV5): boolean; disabled?: boolean }
function useEnforcerCommandsV5(props: EnforcerPursuitHuntV5Props) {
  const [message, setMessage] = useState("");
  const run = props.save.enforcerPursuitV5?.active;
  const phase = `${props.save.createdAt}:${run?.runId ?? "idle"}:${run?.entered ? "field" : "summons"}:${run?.result?.outcome ?? "open"}`;
  const messagePhase = useRef(phase);
  const latest = useRef(props.save), owner = useRef(props.onCommand), disabled = useRef(!!props.disabled);
  useLayoutEffect(() => {
    // A native result arrives through the field's own command hook. The panel
    // must not carry its earlier entry acknowledgement into that debrief.
    if (messagePhase.current !== phase) { messagePhase.current = phase; setMessage(""); }
    if (props.save.createdAt !== latest.current.createdAt || (props.save.enforcerPursuitV5?.revision ?? 0) >= (latest.current.enforcerPursuitV5?.revision ?? 0)) latest.current = props.save;
    owner.current = props.onCommand; disabled.current = !!props.disabled;
  }, [props.save, props.onCommand, props.disabled, phase]);
  const send = useCallback((input: WithoutRevision<EnforcerPursuitCommandV5>): boolean => {
    if (disabled.current) return false;
    const command = { ...input, expectedRevision: latest.current.enforcerPursuitV5?.revision ?? 0 } as EnforcerPursuitCommandV5;
    const projected = actEnforcerPursuitV5(latest.current, command);
    if (!projected.ok) { setMessage(projected.message); return false; }
    let accepted = false; try { accepted = owner.current(command); } catch { accepted = false; }
    if (!accepted) { setMessage("L’enregistrement n’est pas confirmé. La poursuite conserve ce même point ; réessaie sans modifier son résultat."); return false; }
    latest.current = projected.save; setMessage(projected.message); return true;
  }, []);
  return { send, message };
}
function destinationLabel(run: EnforcerPursuitRunV5) {
  const destination = run.destination;
  return destination.kind === "hunt" ? `${spaceSystemNameV159(destination.originSystemId)} → ${MISSION_BY_ID[destination.missionId].planetName} · ${MISSION_BY_ID[destination.missionId].title}` :
    `${spaceSystemNameV159(destination.fromSystemId)} → ${spaceSystemNameV159(destination.toSystemId)}`;
}
function EnforcerFieldV5({ run, ...props }: EnforcerPursuitHuntV5Props & { run: EnforcerPursuitRunV5 }) {
  const { send, message } = useEnforcerCommandsV5(props), [error, setError] = useState("");
  const [readerReady, setReaderReady] = useState(false);
  const reader = useRef<((persistence: unknown, run: EnforcerPursuitRunV5) => boolean) | null>(null);
  const [initial] = useState(() => ({ run: copy(run), loadout: copy(props.save.loadout), inventory: copy(props.save.inventory), appearance: copy(props.save.appearance), settings: copy(props.save.settings),
    recovery: playerProstheticsEffectsV1(props.save.prostheticsV1, props.save.createdAt).moveSpeedMultiplier,
    injury: inspectPlayerProstheticsV1(props.save.prostheticsV1, props.save.createdAt).state?.mode ?? "standard" as const }));
  const config = useMemo(() => ({ runId: initial.run.runId, contextKey: initial.run.contextKey, maxProtection: initial.run.maxProtection }), [initial]);
  useEffect(() => {
    let active = true;
    void import("./HuntCanvas").then(module => {
      if (!active) return;
      reader.current = module.isRestorableEnforcerPursuitV5;
      if (initial.run.persistence && !reader.current(initial.run.persistence, initial.run)) {
        setError("Le point de reprise ne correspond pas au terrain et au départ suivis. La sauvegarde reste protégée ; aucune nouvelle poursuite ne la remplace."); return;
      }
      setReaderReady(true);
    }).catch(() => { if (active) setError("Le terrain n’a pas pu être chargé. L’interception et son point de reprise restent conservés."); });
    return () => { active = false; };
  }, [initial]);
  const checkpoint = useCallback((persistence: EnforcerPursuitPersistenceV5) => {
    if (!reader.current?.(persistence, { ...initial.run, persistence })) {
      setError("Le relevé physique ne peut pas être validé. La poursuite est figée sur son dernier point confirmé."); return false;
    }
    return send({ type: "checkpoint", runId: initial.run.runId, persistence });
  }, [initial, send]);
  const finish = useCallback((result: EnforcerPursuitResultV5, persistence: EnforcerPursuitPersistenceV5) => {
    if (!reader.current?.(persistence, { ...initial.run, result, persistence })) {
      setError("Le résultat ne correspond pas au relevé physique. La capture ou la sortie reste en attente d’un enregistrement valide."); return false;
    }
    return send({ type: "finish", runId: initial.run.runId, result, persistence });
  }, [initial, send]);
  const unsupportedResult = useCallback(() => setError("Le compte rendu de l’interception est incomplet. Le départ reste réservé et la dernière sauvegarde est conservée."), []);
  const resumeFailure = useCallback(() => setError("Le point de reprise ne correspond pas à cette interception. La scène est suspendue ; la sauvegarde et le mandat restent conservés."), []);
  const hunt = createEnforcerPursuitHuntV5();
  return <section className={styles.field} data-enforcer-pursuit-v5="field">
    <header className={styles.fieldHeader}><div><p className={styles.eyebrow}>Relais des routes alliées</p><h3>{ENFORCER_PURSUIT_NAME_V5} · Capture vivante</h3></div><p>{destinationLabel(run)}</p></header>
    <p className={styles.instructions}>Se déplacer : {controlActionShortcut("hunt.moveLeft", initial.settings.controlBindings)} / {controlActionShortcut("hunt.moveRight", initial.settings.controlBindings)} · Sauter : {controlActionShortcut("hunt.jump", initial.settings.controlBindings)} · Franchir le seuil : {controlActionShortcut("hunt.interact", initial.settings.controlBindings)} · Pause et reddition : {controlActionShortcut("hunt.pause", initial.settings.controlBindings)}.</p>
    {(message || error) && <p className={styles.notice} role={error ? "alert" : "status"}>{error || message}</p>}
    <div className={styles.canvas}>{readerReady ? <Suspense fallback={<p role="status">Ouverture du relais…</p>}>
      <HuntCanvas mission={hunt.mission} customLevel={hunt.level} encounterRun={hunt.encounterRun}
        enforcerPursuitV5={config} onEnforcerPursuitCheckpointV5={checkpoint} onEnforcerPursuitFinishV5={finish}
        loadout={initial.loadout} inventory={initial.inventory} appearance={initial.appearance} difficulty={initial.run.difficultyId}
        controlBindings={initial.settings.controlBindings} huntAccessibility={initial.settings.huntAccessibility}
        reducedGore={initial.settings.reducedGore} screenShake={initial.settings.screenShake} highContrastVision={initial.settings.highContrastVision}
        playerRecoverySpeedV1={initial.recovery} playerInjuryModeV1={initial.injury}
        hardcore={false} externallyPaused={!!props.disabled || !!error} resumeSnapshot={initial.run.persistence?.snapshot ?? null}
        resumeRetryCheckpoint={null} onResumeFailure={resumeFailure} onFinish={unsupportedResult} onAbort={unsupportedResult} />
    </Suspense> : !error && <p role="status">Lecture du point de reprise du relais…</p>}</div>
  </section>;
}
export default function EnforcerPursuitHuntV5(props: EnforcerPursuitHuntV5Props) {
  const inspected = inspectEnforcerPursuitV5(props.save.enforcerPursuitV5, props.save.createdAt), { send, message } = useEnforcerCommandsV5(props);
  if (!["absent", "valid"].includes(inspected.status)) return <section className={styles.panel} role="alert"><h3>Registre d’interception protégé</h3><p>Ce parcours ne peut pas être remplacé par un nouveau départ. Reprends une archive compatible.</p></section>;
  const state = inspected.state, run = state?.active;
  if (!run) return <section className={styles.panel} data-enforcer-pursuit-v5="idle"><h3>Relais des routes alliées</h3><p>Aucune interception n’est engagée. Les rencontres se présentent sur un départ exact lorsqu’un mandat étayé a été reçu ici.</p><p>{state?.settledCount ?? 0} intervention(s) consignée(s). Le dossier judiciaire conserve les actes et leurs résolutions.</p></section>;
  if (run.result) return <section className={styles.panel} data-enforcer-pursuit-v5="debrief"><p className={styles.eyebrow}>Compte rendu du relais</p>
    <h3>{run.result.outcome === "escaped" ? "Sortie hors contact constatée" : run.result.outcome === "surrendered" ? "Reddition acceptée" : "Capture vivante confirmée"}</h3>
    <p>{destinationLabel(run)}</p><p>{run.result.outcome === "escaped" ? "Le passage s’ouvre pour ce départ précis. Le mandat et les preuves restent au dossier ; un nouvel acte transmis peut modifier cette situation." : "Le prévôt reprend la procédure de détention existante. Ton équipement est conservé. Cette capture ne clôt aucune vie Hardcore."}</p>
    {run.result.protection === 0 && <p>La protection de capture a été neutralisée. Shaal-Keth s’est retiré vivant ; aucun meurtre ou trophée ne lui a été attribué.</p>}
    <p>Aucun mérite de chasse, résultat de mission ou participation d’apprenti n’est accordé pour cette intervention.</p>
    <p className={styles.notice} role="status">{message}</p><button type="button" disabled={props.disabled} onClick={() => send({ type: "settle", runId: run.runId })}>{run.result.outcome === "escaped" ? "Consigner la fuite et reprendre la préparation" : "Consigner la capture et rejoindre la procédure"}</button>
  </section>;
  if (run.entered) return <EnforcerFieldV5 key={run.runId} {...props} run={run} />;
  const justice = normalizeJusticeProgress(props.save.justice);
  const cases = run.warrantIds.map(id => justice.warrants.find(w => w.id === id)).flatMap(w => w ? justice.incidents.filter(i => i.id === w.incidentId) : []);
  return <section className={styles.panel} data-enforcer-pursuit-v5="summons" aria-labelledby="enforcer-title-v5">
    <p className={styles.eyebrow}>Mandat reçu · Départ identifié</p><h3 id="enforcer-title-v5">{ENFORCER_PURSUIT_NAME_V5} présente la sommation</h3>
    <p>{destinationLabel(run)}</p><p>Le relais des routes alliées a reçu les pièces ci-dessous. Le transpondeur de ton départ a permis d’y reconnaître ton identité. Le prévôt-capteur annonce une capture vivante.</p>
    <ul>{cases.map(i => <li key={i.id}>{i.kind === "yautja-murder" ? "Meurtre enregistré" : i.kind === "yautja-premeditated-assault" ? "Agression délibérée enregistrée" : i.kind === "ritual-trophy-resale" ? "Revente rituelle établie" : "Évasion de détention enregistrée"}{justicePredationSubjectV3(i.id) ? ` · ${justicePredationSubjectV3(i.id)}` : ""}.</li>)}</ul>
    <div className={styles.options}><article><h4>Se rendre</h4><p>La sommation prend fin sans combat. Le dossier propose les résolutions déjà prévues ; aucune attente réelle ni confiscation d’équipement n’est ajoutée.</p></article><article><h4>Chercher une sortie</h4><p>Joue le passage avec ton chasseur, ses armes et les couverts. Deux secondes sans contact visuel ou thermique et l’accès au seuil droit permettent la fuite. Le capteur suit seulement ce qu’il peut percevoir.</p></article></div>
    <p className={styles.notice}>Cette intervention vise la capture vivante. Les coups du capteur neutralisent sans tuer. Tes impacts peuvent briser sa protection de capture et provoquer son retrait vivant ; cette rencontre ne propose pas son exécution. La fuite laisse les mandats actifs.</p>
    <div className={styles.actions}><button type="button" disabled={props.disabled} onClick={() => send({ type: "surrender", runId: run.runId })}>Accepter la capture vivante</button><button type="button" disabled={props.disabled} onClick={() => send({ type: "enter", runId: run.runId })}>Entrer dans le relais et chercher une sortie</button></div>
    <p className={styles.notice} role="status">{message}</p>
  </section>;
}
