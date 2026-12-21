"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { controlActionShortcut } from "./controlBindingLabels";
import type { SaveGame } from "./types";
import { actBadBloodNativeV3, createBadBloodNativeHuntV3, getBadBloodNativeViewV3,
  type BadBloodNativeCommandV3, type NativePredationPersistenceV3, type NativePredationResultV3,
  type NativePredationRunV3, type NativePredationStrikeV3, type NativePredationTargetIdV3 } from "./systems/badBloodNativeV3";
import type { JsonObject } from "./systems/activeHuntSave";
import { hardcoreStatusV155 } from "./systems/hardcoreV155";
import { inspectPlayerProstheticsV1, playerProstheticsEffectsV1 } from "./systems/playerProstheticsV1";
import styles from "./BadBloodNativeHuntV3.module.css";

const HuntCanvas = lazy(() => import("./HuntCanvas"));
export interface BadBloodNativeHuntV3Props {
  save: SaveGame;
  onCommand(command: BadBloodNativeCommandV3): boolean;
  disabled?: boolean;
}
const detached = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
type WithoutRevision<T> = T extends { expectedRevision: number } ? Omit<T, "expectedRevision"> : never;

/** Commands are projected with the same pure reducer, then become visible
 * only after the owner acknowledges its campaign write. A synchronous second
 * callback sees the acknowledged revision even before React has rendered. */
function useNativeCommands(props: BadBloodNativeHuntV3Props) {
  const [message, setMessage] = useState("");
  const latest = useRef(props.save), commandRef = useRef(props.onCommand), disabledRef = useRef(!!props.disabled);
  useLayoutEffect(() => {
    const incoming = props.save.badBloodNativeV3?.revision ?? 0, current = latest.current.badBloodNativeV3?.revision ?? 0;
    if (props.save.createdAt !== latest.current.createdAt || incoming >= current) latest.current = props.save;
    commandRef.current = props.onCommand; disabledRef.current = !!props.disabled;
  }, [props.save, props.onCommand, props.disabled]);
  const send = useCallback((input: WithoutRevision<BadBloodNativeCommandV3>): boolean => {
    if (disabledRef.current) return false;
    const command = { ...input, expectedRevision: latest.current.badBloodNativeV3?.revision ?? 0 } as BadBloodNativeCommandV3;
    const result = actBadBloodNativeV3(latest.current, command);
    if (!result.ok) { setMessage(result.message); return false; }
    let accepted = false;
    try { accepted = commandRef.current(command); } catch { accepted = false; }
    if (!accepted) {
      setMessage("L’enregistrement n’a pas été confirmé. La tentative reste figée ; réessaie sans modifier son résultat.");
      return false;
    }
    latest.current = result.save;
    setMessage(result.message);
    return true;
  }, []);
  return { send, message };
}

function NativeRun({ run, ...props }: BadBloodNativeHuntV3Props & { run: NativePredationRunV3 }) {
  const { send, message } = useNativeCommands(props);
  const [initial] = useState(() => {
    const checkpoint = run.persistence?.snapshot.checkpoint as JsonObject | undefined;
    const marker = checkpoint?.badBloodNativeV3 as JsonObject | undefined;
    return { run: detached(run), loadout: detached(props.save.loadout), inventory: detached(props.save.inventory),
      appearance: detached(resolveHunterPresentationV3(props.save, "campaign", normalizeHunterAppearanceV146).appearance), settings: detached(props.save.settings),
      hardcore: hardcoreStatusV155(props.save) === "alive",
      playerRecoverySpeedV1: playerProstheticsEffectsV1(props.save.prostheticsV1, props.save.createdAt).moveSpeedMultiplier,
      playerInjuryModeV1: inspectPlayerProstheticsV1(props.save.prostheticsV1, props.save.createdAt).state?.mode ?? "standard",
      consent: run.assault ? true : typeof marker?.consent === "boolean" ? marker.consent : null };
  });
  const [consent, setConsent] = useState<boolean | null>(initial.consent);
  const [fallbackError, setFallbackError] = useState("");
  const nativeConfig = useMemo(() => ({ runId: initial.run.runId, targetId: initial.run.targetId, consent: consent === true }), [initial, consent]);
  const hunt = createBadBloodNativeHuntV3(run.targetId)!;
  const checkpoint = useCallback((persistence: NativePredationPersistenceV3) => send({ type: "checkpoint", runId: initial.run.runId, persistence }), [initial, send]);
  const strike = useCallback((event: NativePredationStrikeV3, persistence: NativePredationPersistenceV3) => send({ type: "strike", runId: initial.run.runId, strike: event, persistence }), [initial, send]);
  const finishTimes = useRef(new WeakMap<NativePredationResultV3, string>());
  const finish = useCallback((result: NativePredationResultV3, persistence: NativePredationPersistenceV3) => {
    let at = finishTimes.current.get(result);
    if (!at) { at = new Date().toISOString(); finishTimes.current.set(result, at); }
    return send({ type: "finish", runId: initial.run.runId, result, persistence, at });
  }, [initial, send]);
  const unexpectedReport = useCallback(() => {
    setFallbackError("Le rapport de cette sortie est incomplet. Aucun résultat de campagne n’a été attribué ; la dernière sauvegarde est conservée.");
  }, []);
  const resumeFailure = useCallback(() => {
    setFallbackError("Le point de reprise ne correspond pas à ce terrain. La rencontre reste suspendue et sa sauvegarde est conservée ; recharge une archive compatible avant de poursuivre.");
  }, []);
  if (hunt.errors.length) return <section className={styles.notice} role="alert"><h3>Passage indisponible</h3><p>Le terrain de cette sortie ne peut pas être ouvert. Le parcours et les faits déjà conservés restent protégés.</p></section>;
  if (run.result) return <section className={styles.panel} data-native-predation="debrief" data-native-target={run.targetId}>
    <p className={styles.eyebrow}>Registre du retour · {hunt.target.place}</p>
    <h3>{run.result.extracted ? "Sortie du secteur constatée" : run.result.outcome === "failed" ? "Chasseur à terre" : "Approche interrompue"}</h3>
    <p>{run.murder ? `${hunt.target.name} est mort. Sa mort et l’agression restent au dossier.` : run.assault ? `${hunt.target.name} a survécu à l’agression et se retire de ce passage sous protection.` : "Tu n’as pas agressé ce chasseur. Aucun crime ni butin n’est créé."}</p>
    <dl className={styles.facts}><div><dt>Durée observée</dt><dd>{Math.floor(run.result.elapsedSeconds)} s</dd></div><div><dt>Intégrité au retour</dt><dd>{Math.round(run.result.playerHealth)}</dd></div><div><dt>Trophée de rite</dt><dd>Aucun</dd></div></dl>
    <p>Ce compte rendu ne valide aucune chasse de campagne et aucune participation d’apprenti.</p>
    <p className={styles.status} role="status">{message}</p>
    <button type="button" disabled={props.disabled} onClick={() => send({ type: "settle", runId: run.runId })}>Consigner le compte rendu</button>
  </section>;
  if (consent === null) return <section className={styles.panel} data-native-predation="consent" data-native-target={run.targetId}>
    <p className={styles.eyebrow}>Avant le premier pas</p><h3>{hunt.target.place}</h3>
    <p>{hunt.target.brief}</p>
    <div className={styles.warning}><strong>Choisir une embuscade</strong><p>Le premier coup contre cet adulte neutre te fait déclarer Bad Blood et coûte jusqu’à 120 d’honneur. Sa mort ajoute jusqu’à 380. Le masque transmet les faits au poste nommé ; quitter le secteur ne les efface pas.</p><p>L’autorisation ci-dessous ne commet pas encore l’agression. Il faut qu’un coup touche réellement la cible. Tu peux atteindre la sortie sans l’attaquer.</p></div>
    {initial.hardcore && <p className={styles.warning}><strong>Hardcore :</strong> la mort de ton chasseur dans ce passage clôt cette vie. Le sort de la cible et les actes transmis restent dans la chronique.</p>}
    <div className={styles.actions}><button type="button" disabled={props.disabled} onClick={() => setConsent(false)}>Traverser sans autoriser la première frappe</button><button type="button" className={styles.danger} disabled={props.disabled} onClick={() => setConsent(true)}>Entrer · j’autorise une attaque délibérée</button></div>
    <p>Les deux choix ouvrent le véritable parcours. La sortie se trouve à droite ; l’abandon reste disponible dans la pause.</p>
  </section>;
  return <section className={styles.field} data-native-predation="hunt" data-native-target={run.targetId} data-native-consent={consent}>
    <header className={styles.fieldHeader}><div><p className={styles.eyebrow}>{hunt.target.place}</p><h3>{hunt.target.name} · {hunt.target.clan}</h3></div><p>{consent ? "Première attaque autorisée · l’acte reste ton choix" : "Passage sans première attaque autorisée"}</p></header>
    <p className={styles.instructions}>Se déplacer : {controlActionShortcut("hunt.moveLeft", initial.settings.controlBindings)} / {controlActionShortcut("hunt.moveRight", initial.settings.controlBindings)} · Sauter : {controlActionShortcut("hunt.jump", initial.settings.controlBindings)} · Sortie : {controlActionShortcut("hunt.interact", initial.settings.controlBindings)} au seuil droit · Pause : {controlActionShortcut("hunt.pause", initial.settings.controlBindings)}.</p>
    {(message || fallbackError) && <p className={styles.status} role={fallbackError ? "alert" : "status"}>{fallbackError || message}</p>}
    <div className={styles.canvas}><Suspense fallback={<p role="status">Ouverture du passage…</p>}>
      <HuntCanvas mission={hunt.mission} customLevel={hunt.level} encounterRun={hunt.encounterRun}
        nativePredationV3={nativeConfig}
        onNativePredationStrikeV3={strike} onNativePredationCheckpointV3={checkpoint} onNativePredationFinishV3={finish}
        loadout={initial.loadout} inventory={initial.inventory} appearance={initial.appearance} difficulty={initial.run.difficultyId}
        controlBindings={initial.settings.controlBindings} huntAccessibility={initial.settings.huntAccessibility}
        reducedGore={initial.settings.reducedGore} screenShake={initial.settings.screenShake} highContrastVision={initial.settings.highContrastVision}
        playerRecoverySpeedV1={initial.playerRecoverySpeedV1} playerInjuryModeV1={initial.playerInjuryModeV1}
        hardcore={initial.hardcore} externallyPaused={!!props.disabled || !!fallbackError} resumeSnapshot={initial.run.persistence?.snapshot ?? null}
        resumeRetryCheckpoint={null} onResumeFailure={resumeFailure} onFinish={unexpectedReport} onAbort={unexpectedReport} />
    </Suspense></div>
  </section>;
}

export default function BadBloodNativeHuntV3(props: BadBloodNativeHuntV3Props) {
  const view = getBadBloodNativeViewV3(props.save), { send, message } = useNativeCommands(props);
  const [selected, setSelected] = useState<NativePredationTargetIdV3 | null>(null);
  if (view.lockedReason) return <section className={styles.notice} role="alert"><h3>Parcours natifs protégés</h3><p>{view.lockedReason}</p></section>;
  if (view.active) return <NativeRun key={view.active.runId} {...props} run={view.active} />;
  const choice = view.targets.find(target => target.id === selected);
  return <section className={styles.panel} data-native-predation="roster" aria-labelledby="native-predation-v3-title">
    <p className={styles.eyebrow}>Les passages de Yautja Prime · Chasse latérale</p><h3 id="native-predation-v3-title">Rencontrer les chasseurs sur le terrain</h3>
    <p>Quatre adultes originaux suivent leurs propres routes. L’approche, les obstacles, les armes et la sortie se jouent avec ton chasseur et son équipement. Tu peux repartir sans les agresser.</p>
    {view.startReason && <p className={styles.notice}>{view.startReason}</p>}
    <div className={styles.roster}>{view.targets.map(target => <article key={target.id} className={styles.card} data-native-predation-target={target.id} data-outcome={target.outcome}>
      <p className={styles.eyebrow}>{target.clan}</p><h4>{target.name}</h4><p>{target.role}</p><p><strong>{target.place}</strong></p><p>{target.brief}</p>
      {target.reason && <p className={styles.notice}>{target.reason}</p>}
      <button type="button" disabled={props.disabled || !target.available} onClick={() => setSelected(target.id)}>Lire le départ · {target.name}</button>
    </article>)}</div>
    {choice && <section className={styles.confirm} aria-label={`Départ vers ${choice.name}`}><h4>Approcher {choice.name}</h4>
      <p>Le départ réserve ton chasseur pour cette sortie. Le passage est neutre ; un choix séparé précède l’autorisation d’attaquer. Aucun crime ni récompense n’est créé à l’entrée.</p>
      <div className={styles.actions}><button type="button" disabled={props.disabled || !choice.available} onClick={() => { if (send({ type: "start", targetId: choice.id })) setSelected(null); }}>Enregistrer le départ vers ce passage</button><button type="button" disabled={props.disabled} onClick={() => setSelected(null)}>Rester ici</button></div>
    </section>}
    <p className={styles.status} role="status">{message}</p>
  </section>;
}
