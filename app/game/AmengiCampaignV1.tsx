"use client";
import { resolveHunterPresentationV3 } from './systems/hunterAppearanceIdentityV3';
import { normalizeHunterAppearanceV146 } from './save';
import Image from 'next/image';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styles from './AmengiCampaignV1.module.css';
import {
  AMENGI_CAMPAIGN_ARCS_V1, AMENGI_CAMPAIGN_MISSIONS_V1, AMENGI_CAMPAIGN_RESTART_NOTICE_V1,
  amengiCampaignMissionV1, amengiMemoryUnlockedV1, amengiMissionAvailableV1, amengiNextRunIdV1,
  normalizeAmengiCampaignProgressV1, type AmengiCampaignEraV1, type AmengiCampaignMissionIdV1,
} from './systems/amengiCampaignV1';
import { createAmengiNativeHuntV1 } from './systems/amengiNativeHuntV1';
import { amengiPlayerKitV1, type AmengiPlayerKitV1 } from './systems/amengiPlayerKitV1';
import { amengiPlayerMedicalConfigurationV1 } from './systems/amengiPlayerMedicalV1';
import PlayerMedicalReturnNoticeV1 from './PlayerMedicalReturnNoticeV1';
import { controlActionShortcut } from './controlBindingLabels';
import type { GameSfxId } from './sound';
import type { MissionResult, SaveGame } from './types';

const HuntCanvas = lazy(() => import('./HuntCanvas'));
const names: Record<string, string> = {
  'AME-P01': 'Éclaireur des cendres', 'AME-P02': 'Sentinelle des failles',
  'AME-P03': 'Récupérateur de reliques', 'AME-P04': 'Sapeur des citernes',
  'AME-P05': 'Porte-carapace', 'AME-P06': 'Guetteur voilé', 'AME-P07': 'Soigne-mue',
  'AME-P08': 'Maître des tunnels', 'AME-P09': 'Archiviste dissident', 'AME-P10': 'Prétendant de cendre',
  'AME-I01': 'Garde de procession', 'AME-I02': 'Lancier des fosses', 'AME-I03': 'Vigile à faisceau',
  'AME-I04': 'Rabatteur d’arène', 'AME-I05': 'Maître des entraves', 'AME-I06': 'Technicien des forges',
  'AME-I07': 'Assaillant de carapace', 'AME-I08': 'Champion de la cour',
  'AME-I09': 'Prélat des registres', 'AME-I10': 'Régent de la fosse',
};
export interface AmengiCampaignV1Props {
  save: SaveGame;
  suspended?: boolean;
  memoryOnly?: boolean;
  returnLabel?: string;
  onSound?(sound: GameSfxId): void;
  onActivity?(active: boolean): void;
  onBegin(missionKey: AmengiCampaignMissionIdV1, runId: string, startedAt: string): boolean;
  onReport(runId: string, result: MissionResult): boolean;
  onExit(): void;
}
interface Sortie {
  runId: string;
  missionKey: AmengiCampaignMissionIdV1;
  kit: AmengiPlayerKitV1;
  medical: ReturnType<typeof amengiPlayerMedicalConfigurationV1>;
  encounterRun: number;
  settings: SaveGame['settings'];
}

/** Real HuntCanvas host. A departure must be durable before simulation starts.
 * Only the terminal Canvas report can acknowledge a mission. The journal and
 * briefing have no "complete objective" or synthetic-success command. */
export default function AmengiCampaignV1(props: AmengiCampaignV1Props) {
  // Present-day sorties take the worn campaign look; ancestral kits remain
  // owned by amengiPlayerKitV1 and never copy this appearance into history.
  const wornKit = useMemo(() => ({
    appearance: resolveHunterPresentationV3(props.save, 'campaign', normalizeHunterAppearanceV146).appearance,
    loadout: props.save.loadout, inventory: props.save.inventory,
  }), [props.save]);
  const progress = normalizeAmengiCampaignProgressV1(props.save.amengiCampaignV1, props.save.createdAt);
  const briefing = useRef<HTMLElement>(null);
  const [era, setEra] = useState<AmengiCampaignEraV1>(() => progress?.activeRun
    ? amengiCampaignMissionV1(progress.activeRun.missionKey)!.era
    : props.memoryOnly ? 'ancestral' : 'present');
  const [selectedId, setSelectedId] = useState<AmengiCampaignMissionIdV1>(() => {
    if (progress?.activeRun) return progress.activeRun.missionKey;
    const list = AMENGI_CAMPAIGN_MISSIONS_V1.filter(item => item.era === (props.memoryOnly ? 'ancestral' : 'present'));
    return list.find(item => !progress?.completedMissionIds.includes(item.id) && amengiMissionAvailableV1(progress, props.save.createdAt, item.id))?.id ?? list[0].id;
  });
  const [phase, setPhase] = useState<'journal' | 'hunt' | 'debrief'>('journal');
  const [sortie, setSortie] = useState<Sortie | null>(null);
  const [result, setResult] = useState<MissionResult | null>(null);
  const [notice, setNotice] = useState('');
  const settled = useRef(false), submitting = useRef(false);
  const selected = amengiCampaignMissionV1(selectedId)!;
  const missionKey = sortie?.missionKey ?? selectedId;
  const encounterRun = sortie?.encounterRun ?? progress?.records[missionKey]?.attempts ?? 0;
  const hunt = useMemo(() => createAmengiNativeHuntV1(missionKey, encounterRun), [missionKey, encounterRun]);
  const memoryUnlocked = amengiMemoryUnlockedV1(progress, props.save.createdAt);
  const onActivity = props.onActivity;
  useEffect(() => {
    onActivity?.(phase !== 'journal');
    return () => onActivity?.(false);
  }, [onActivity, phase]);
  const finish = useCallback((report: MissionResult) => {
    if (settled.current) return;
    settled.current = true; setResult(report); setPhase('debrief');
  }, []);
  const abort = useCallback((report: MissionResult) => finish({ ...report, outcome: 'abandoned' }), [finish]);
  const start = (key: AmengiCampaignMissionIdV1, resume = false) => {
    if (props.suspended || submitting.current) return;
    const entry = amengiCampaignMissionV1(key);
    if (!entry || props.memoryOnly && entry.era !== 'ancestral') return;
    const level = createAmengiNativeHuntV1(key);
    if (level.errors.length) { setNotice('Le passage est indisponible. Le départ reste au journal.'); return; }
    const active = progress?.activeRun;
    let runId: string;
    if (resume) {
      if (!active || active.missionKey !== key) return;
      runId = active.runId;
    } else {
      if (active || !amengiMissionAvailableV1(progress, props.save.createdAt, key)) return;
      const nextRunId = amengiNextRunIdV1(progress, props.save.createdAt, key);
      if (!nextRunId) return;
      runId = nextRunId;
      submitting.current = true;
      const accepted = props.onBegin(key, runId, new Date().toISOString());
      submitting.current = false;
      if (!accepted) { setNotice('Le départ attend sa sauvegarde. Réessaie pour prendre la piste.'); return; }
    }
    settled.current = false; setResult(null); setNotice('');
    setSortie({ runId, missionKey: key, kit: amengiPlayerKitV1(wornKit, key),
      medical: amengiPlayerMedicalConfigurationV1(props.save, key), encounterRun: progress?.records[key]?.attempts ?? 0,
      settings: structuredClone(props.save.settings) });
    setSelectedId(key); setEra(entry.era); setPhase('hunt');
  };
  if (phase === 'hunt' && sortie) return <section className={styles.field} data-amengi-campaign="hunt"
    data-amengi-mission={sortie.missionKey} data-amengi-run={sortie.runId} data-amengi-era={amengiCampaignMissionV1(sortie.missionKey)?.era}>
    <Suspense fallback={<p role="status">Le passage s’ouvre sous les idoles…</p>}>
      <HuntCanvas mission={hunt.mission} customLevel={hunt.level} encounterRun={hunt.encounterRun}
        appearance={sortie.kit.appearance} loadout={sortie.kit.loadout} inventory={sortie.kit.inventory}
        difficulty={sortie.settings.difficultyId} controlBindings={sortie.settings.controlBindings}
        playerInjuryModeV1={sortie.medical.playerInjuryModeV1} playerRecoverySpeedV1={sortie.medical.playerRecoverySpeedV1}
        playerTraumaEnabledV1={sortie.medical.playerTraumaEnabledV1}
        huntAccessibility={sortie.settings.huntAccessibility} reducedGore={sortie.settings.reducedGore}
        screenShake={sortie.settings.screenShake} highContrastVision={sortie.settings.highContrastVision}
        externallyPaused={props.suspended} onSound={props.onSound} onFinish={finish} onAbort={abort} />
    </Suspense>
  </section>;
  if (phase === 'debrief' && sortie && result) return <section className={styles.shell} data-amengi-campaign="debrief" data-amengi-outcome={result.outcome}>
    <div className={styles.report}><p className={styles.eyebrow}>{amengiCampaignMissionV1(sortie.missionKey)?.era === 'ancestral' ? 'Le souvenir se referme' : 'Retour de la Rive des Idoles'}</p>
      <h1>{result.outcome === 'success' ? amengiCampaignMissionV1(sortie.missionKey)?.title : result.outcome === 'abandoned' ? 'La piste est interrompue' : 'Le passage reste à franchir'}</h1>
      <p>{result.outcome === 'success' ? 'Le parcours a été accompli. Conserve ce retour pour ouvrir la suite du récit.' : 'Cette tentative reste dans ton journal. Le prochain chapitre attend un parcours accompli.'}</p>
      <dl className={styles.metrics}>
        <div><dt>Objectifs</dt><dd>{result.completedObjectiveIds.length} / {hunt.mission.objectives.length}</dd></div>
        <div><dt>Adversaires vaincus</dt><dd>{result.kills}</dd></div>
        <div><dt>Temps sur le terrain</dt><dd>{Math.floor(result.elapsedSeconds / 60)} min {Math.floor(result.elapsedSeconds % 60)} s</dd></div>
      </dl>
      {notice && <p role="alert" className={styles.notice}>{notice}</p>}
      <button className={styles.primary} type="button" disabled={props.suspended} data-amengi-report autoFocus onClick={() => {
        if (submitting.current || props.suspended) return;
        submitting.current = true;
        const accepted = props.onReport(sortie.runId, result);
        submitting.current = false;
        if (!accepted) { setNotice('Le rapport attend sa sauvegarde. Tu peux réessayer sans perdre ce résultat.'); return; }
        setNotice(result.outcome === 'success' ? 'Ce passage est conservé dans ton journal.' : 'La tentative est conservée. Tu peux reprendre la piste.');
        setSortie(null); setResult(null); setPhase('journal');
      }}>Conserver le rapport</button>
    </div>
  </section>;
  if (props.save.amengiCampaignV1 !== undefined && !progress) return <section className={styles.shell}>
    <p className={styles.notice} role="alert">Ce journal ne peut pas être lu dans cette campagne.</p>
    <button type="button" className={styles.secondary} disabled={props.suspended} onClick={props.onExit}>Revenir {props.returnLabel ?? 'au seuil du Désert de Verre'}</button>
  </section>;
  // The journal retains only the last 64 receipts. A successful passage
  // certifies all its objectives, even if its receipt has since expired.
  const completedIds = new Set(progress?.completedMissionIds);
  const summaries = AMENGI_CAMPAIGN_ARCS_V1.map(item => {
    const entries = AMENGI_CAMPAIGN_MISSIONS_V1.filter(m => m.era === item.era);
    const done = entries.filter(m => completedIds.has(m.id));
    const count = (missions: typeof entries) => missions.reduce((n, m) => n + m.runtimeObjectives.length, 0);
    return { item, entries, done: done.length, earned: count(done), total: count(entries) };
  });
  const { item: arc, entries: list } = summaries.find(row => row.item.era === era)!;
  const unlockedIds = new Set(list.filter(m => amengiMissionAvailableV1(progress, props.save.createdAt, m.id)).map(m => m.id));
  const next = list.find(m => !completedIds.has(m.id) && unlockedIds.has(m.id));
  const available = unlockedIds.has(selectedId);
  const record = progress?.records[selectedId];
  const lastReport = progress?.receipts.slice().reverse().find(r => r.missionKey === selectedId)?.report;
  const completed = completedIds.has(selectedId);
  const active = progress?.activeRun;
  const selectedKit = available ? amengiPlayerKitV1(wornKit, selectedId) : null;
  const lastReturn = progress?.receipts.at(-1);
  return <section className={styles.shell} data-amengi-campaign="journal" data-amengi-completed={progress?.completedMissionIds.length ?? 0}>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Yautja Prime · Rive des Idoles</p><h1>{arc.title}</h1>{(era !== 'ancestral' || memoryUnlocked) && <p>{arc.summary}</p>}</div>
      <button className={styles.secondary} type="button" disabled={props.suspended || !!active} onClick={props.onExit}>Revenir {props.returnLabel ?? 'au seuil du Désert de Verre'}</button>
    </header>
    <nav className={styles.tabs} aria-label="Choisir un récit Amengi">
      {summaries.map(({ item, entries, done, earned, total }) => <button key={item.id} type="button"
        data-amengi-tally={item.era} data-passages={done} data-objectives={earned} data-total-objectives={total}
        aria-pressed={era === item.era} disabled={props.suspended || !!active || props.memoryOnly && item.era === 'present'}
        onClick={() => {
          setEra(item.era);
          setSelectedId(entries.find(m => !completedIds.has(m.id) && amengiMissionAvailableV1(progress, props.save.createdAt, m.id))?.id ?? entries[0].id);
          setNotice('');
        }}>
        <span>{item.title}</span>
        <small>{done} / {entries.length} passages · {earned} / {total} objectifs</small>
        <span className={styles.trail} aria-hidden="true">{entries.map(m =>
          <i key={m.id} data-trace={active?.missionKey === m.id ? 'active' : completedIds.has(m.id) ? 'returned' : 'empty'} />
        )}</span>
      </button>)}
    </nav>
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {lastReturn && amengiCampaignMissionV1(lastReturn.missionKey)?.era === 'present' &&
      <PlayerMedicalReturnNoticeV1 state={props.save.prostheticsV1} ownerCreatedAt={props.save.createdAt}
        identity={{sessionId:lastReturn.runId,missionId:lastReturn.report.missionId,completedAt:lastReturn.report.completedAt}} persisted />}
    {active && <aside className={styles.resume} data-amengi-resume>
      <h2>Un départ est déjà engagé</h2><p>{amengiCampaignMissionV1(active.missionKey)?.title}</p>
      <p>{AMENGI_CAMPAIGN_RESTART_NOTICE_V1}</p>
      <button type="button" className={styles.primary} disabled={props.suspended} data-amengi-resume-start onClick={() => start(active.missionKey, true)}>Reprendre ce parcours au début</button>
    </aside>}
    {era === 'ancestral' && !memoryUnlocked && <aside className={styles.sealed} data-amengi-memory-locked>
      <h2>Le souvenir attend son reliquaire</h2><p>Rapporte le reliquaire au terme du septième passage de « Sous les idoles » pour ouvrir cette mémoire.</p>
    </aside>}
    {!active && (next || list.every(m => completedIds.has(m.id))) && <aside className={styles.direction} data-amengi-direction={next?.id ?? 'complete'}>
      <div>
        <strong>{next ? 'Prochaine piste · ' + next.title : 'Tous les passages de ce récit sont conservés.'}</strong>
        <small>Seuls les objectifs des passages accomplis restent acquis. Rejouer un passage ne les compte pas deux fois.</small>
      </div>
      {next && <button type="button" className={styles.secondary} disabled={props.suspended} onClick={() => {
        setSelectedId(next.id); setNotice('');
        requestAnimationFrame(() => briefing.current?.focus());
      }}>Consulter la piste</button>}
    </aside>}
    <div className={styles.layout}>
      <nav className={styles.missions} aria-label={`Passages de ${arc.title}`}>
        {list.map(item => {
          const done = completedIds.has(item.id);
          const unlocked = unlockedIds.has(item.id);
          return <button key={item.id} type="button" data-amengi-select={item.id} data-amengi-unlocked={unlocked}
            aria-current={selectedId === item.id ? 'step' : undefined} disabled={props.suspended || !!active}
            onClick={() => { setSelectedId(item.id); setNotice(''); }}>
            <span className={styles.number}>{String(item.order).padStart(2, '0')}</span>
            <span>{unlocked ? item.title : 'Passage fermé'}<small>{active?.missionKey === item.id ? 'Départ engagé' :
              done ? 'Accompli · rejouable' : unlocked ? 'Piste ouverte' : 'Passage précédent requis'}</small></span>
          </button>;
        })}
      </nav>
      <article className={styles.briefing} data-amengi-briefing={selectedId} ref={briefing} tabIndex={-1}
        aria-label={available ? selected.title : 'Passage fermé'}>
        {selectedKit ? <>
          <p className={styles.eyebrow}>{selected.location}</p><h2>{selected.title}</h2><p>{selected.story}</p>
          {record && <div className={styles.history} data-amengi-history={selectedId}>
            <strong>{record.attempts} tentative{record.attempts > 1 ? 's' : ''} · {record.completions} retour{record.completions > 1 ? 's' : ''} réussi{record.completions > 1 ? 's' : ''}</strong>
            <p>Dernière tentative · {record.lastOutcome === 'success' ? 'passage accompli' : record.lastOutcome === 'abandoned' ? 'piste interrompue' : 'échec'}
              {lastReport && <> · {lastReport.completedObjectiveIds.length} / {selected.runtimeObjectives.length} objectifs sur le terrain</>}</p>
          </div>}
          <div className={styles.roster} aria-label="Silhouettes liées à ce passage">
            {selected.rosterIds.slice(0, 4).map(id => <figure key={id}>
              <Image src={`/game/amengi-v1/runtime/${id}.webp`} width={192} height={288} unoptimized alt={names[id] ?? id} />
              <figcaption>{names[id] ?? id}{id === 'AME-P07' || id === 'AME-P09' ? ' · interlocuteur' : ''}</figcaption>
            </figure>)}
          </div>
          <h3>Sur le terrain</h3><ol className={styles.objectives}>{hunt.mission.objectives.map(objective => <li key={objective.id}>{objective.label}</li>)}</ol>
          <aside className={styles.kit}><strong>{selectedKit.name}</strong><p>{selectedKit.description}</p>
            {selected.era === 'ancestral' && <p>Ton chasseur reste dans le présent. Le souvenir ne fait pas avancer son époque.</p>}
          </aside>
          <p className={styles.controls}>Déplacement {controlActionShortcut('hunt.moveLeft', props.save.settings.controlBindings)} / {controlActionShortcut('hunt.moveRight', props.save.settings.controlBindings)} ·
            Interagir {controlActionShortcut('hunt.interact', props.save.settings.controlBindings)} ·
            {selected.era === 'ancestral' ? ' Observer ' : ' Scanner '}{controlActionShortcut('hunt.scan', props.save.settings.controlBindings)} ·
            Pause {controlActionShortcut('hunt.pause', props.save.settings.controlBindings)}</p>
          <p className={styles.controls}>Pour un repère en hauteur, rejoins la prise, grimpe avec {controlActionShortcut('hunt.moveUp', props.save.settings.controlBindings)}, puis saute vers le rebord avec {controlActionShortcut('hunt.jump', props.save.settings.controlBindings)} et une direction.</p>
          {hunt.errors.length > 0 && <p role="alert">Ce passage est momentanément indisponible.</p>}
        </> : <>
          <h2>Passage {selected.order} · accès fermé</h2>
          <p>{selected.era === 'ancestral' && !memoryUnlocked
            ? 'Le souvenir reste scellé tant que le reliquaire n’a pas été retrouvé.'
            : "Accomplis d’abord le passage précédent."}</p>
        </>}
        <button type="button" className={styles.primary} data-amengi-start={selectedId}
          disabled={props.suspended || !!active || !available || hunt.errors.length > 0 || props.memoryOnly && selected.era === 'present'}
          onClick={() => start(selectedId)}>{!available ? 'Passage fermé' : completed ? 'Reprendre ce passage' : selected.era === 'ancestral' ? 'Entrer dans le souvenir' : 'Prendre la piste'}</button>
        <p className={styles.restart}>{AMENGI_CAMPAIGN_RESTART_NOTICE_V1}</p>
      </article>
    </div>
  </section>;
}
