'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OpenWorldStateV225 } from './systems/homeworldOpenWorldV225';
import { HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import { questJournalV244, type RegionalQuestInteractionV244, type RegionalQuestSiteV244 } from './systems/homeworldQuestsV244';
import type { RegionalQuestActivityV244 } from './systems/homeworldQuestTypesV244';
import styles from './HomeworldQuestPanelV244.module.css';

const places = { surface: 'À ciel ouvert', upper: 'Galerie haute', deep: 'Chambre profonde', elite: 'Terres élites', hall: 'Hall du clan' } as const;
const tiers = { surface: 'Pistes de surface', depths: 'Histoires des profondeurs', elite: 'Retours Élite' } as const;
const verbs: Record<RegionalQuestActivityV244, string> = { inspect: 'Examiner', observe: 'Observer', recover: 'Relever', hunt: 'Affronter la proie', choose: 'Décider', return: 'Présenter les faits' };

/** The HUD sends native held inputs. It cannot change a stage, flag or reward. */
export function HomeworldQuestHudV244({ interaction, disabled = false, onExamineHeld, onChoose }: {
  interaction: RegionalQuestInteractionV244 | null; disabled?: boolean;
  onExamineHeld: (held: boolean) => void; onChoose: (choice: 1 | 2) => void;
}) {
  const held = useRef(false), callback = useRef(onExamineHeld);
  const release = useCallback(() => { if (!held.current) return; held.current = false; callback.current(false); }, []);
  const blocked = disabled || !interaction?.ready;
  useEffect(() => { callback.current = onExamineHeld; }, [onExamineHeld]);
  useEffect(() => { if (blocked) release(); return release; }, [blocked, interaction?.site.id, release]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState !== 'visible') release(); };
    window.addEventListener('blur', release); document.addEventListener('visibilitychange', hide);
    return () => { window.removeEventListener('blur', release); document.removeEventListener('visibilitychange', hide); release(); };
  }, [release]);
  if (!interaction) return null;
  const { quest, stage, site } = interaction;
  const choosing = stage.activity === 'choose', discovered = site.discovered;
  const begin = () => { if (blocked || held.current) return; held.current = true; callback.current(true); };
  return <aside className={styles.hud} aria-label="Piste et engagement" data-quest-hud-v244={site.id} data-quest-ready={interaction.ready}>
    <span className={styles.eyebrow}>{discovered ? `${HOMEWORLD_REGIONS_V68[quest.regionId].clan} · ${verbs[stage.activity]}` : 'Une histoire à découvrir'}</span>
    <strong>{discovered ? quest.title : site.label}</strong>
    <p>{discovered ? stage.objective : quest.discovery.text}</p>
    {interaction.reason && <small className={styles.reason}>{interaction.reason}</small>}
    {choosing ? <div className={styles.choices} role="group" aria-label="Choisir la suite de cet engagement">
      {interaction.choices.map((choice, index) => <button key={choice.id} type="button" disabled={blocked}
        aria-keyshortcuts={String(index + 1)}
        data-quest-choice-v244={index + 1} onClick={() => { release(); onChoose((index + 1) as 1 | 2); }}>
        <span aria-hidden="true">{index + 1}</span>{choice.label}
      </button>)}
    </div> : <>
      <progress max={Math.max(1, interaction.totalTicks)} value={interaction.ticks} aria-label={`${verbs[stage.activity]} : ${site.label}`} />
      <button type="button" className={styles.hold} disabled={blocked} aria-keyshortcuts="E"
        aria-label={`Maintenir E pour ${verbs[stage.activity].toLocaleLowerCase('fr-FR')}`}
        onPointerDown={event => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); begin();
        }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
        onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) begin(); } }}
        onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); release(); } }}>
        <kbd>E</kbd> Maintenir · {verbs[stage.activity]}
      </button>
    </>}
  </aside>;
}

/** Only discovered stories, past revelations and the current objective appear.
 * The complete, spoiler-rich authoring bible remains outside the player flow. */
export default function HomeworldQuestPanelV244({ world, region, disabled = false, onGuide }: {
  world: OpenWorldStateV225; region: HomeworldRegionIdV68; disabled?: boolean;
  onGuide: (site: RegionalQuestSiteV244) => void;
}) {
  const entries = questJournalV244(world, region);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showFinished, setShowFinished] = useState(false);
  const visible = entries.filter(entry => showFinished || entry.status !== 'claimed');
  const selected = visible.find(entry => entry.quest.id === selectedId) ?? visible[0];
  const current = selected?.stage;
  const changesPlace = !!selected?.site && selected.site.zoneId !== (world.instancesV241?.activeZoneId ?? null);
  const known = entries.length, finished = entries.filter(entry => entry.status === 'claimed').length;
  return <section className={styles.journal} aria-label="Histoires et engagements de la région" data-quest-journal-v244={region}>
    <header className={styles.heading}>
      <div><span className={styles.eyebrow}>Mémoires de terrain</span><h3>{HOMEWORLD_REGIONS_V68[region].name}</h3>
        <p>Les faits recueillis éclairent la prochaine action. Les engagements reconnus au retour restent dans ta mémoire de chasse.</p></div>
      <div className={styles.count}><strong>{known}</strong><span>histoires découvertes</span><small>{finished} consignées au clan</small></div>
    </header>
    <label className={styles.filter}><input type="checkbox" checked={showFinished} onChange={event => setShowFinished(event.target.checked)} />Afficher les histoires déjà consignées</label>
    {!visible.length ? <div className={styles.empty}>
      <strong>{known ? 'Ces engagements sont déjà consignés.' : 'La région garde encore ses histoires.'}</strong>
      <p>{known ? 'Tu peux les relire ici ou poursuivre les pistes encore inconnues.' : 'Examine les traces inhabituelles près des passages, puis explore les galeries. Une découverte ouvre une histoire ; certains prolongements attendent ton retour des terres élites.'}</p>
    </div> : <div className={styles.layout}>
      <nav className={styles.index} aria-label="Choisir une histoire découverte">
        {visible.map(entry => <button type="button" key={entry.quest.id} aria-pressed={selected?.quest.id === entry.quest.id}
          data-quest-journal-entry={entry.quest.id} onClick={() => setSelectedId(entry.quest.id)}>
          <small>{tiers[entry.quest.tier]}{entry.quest.arc ? ` · ${entry.quest.arc.chapter}/${entry.quest.arc.total}` : ''}</small>
          <strong>{entry.quest.title}</strong>
          <span>{entry.status === 'claimed' ? 'Consignée' : entry.status === 'ready' ? 'Retour à consigner' : `Acte ${entry.completedActs + 1} / ${entry.quest.stages.length}`}</span>
        </button>)}
      </nav>
      {selected && <article className={styles.story} data-quest-selected-v244={selected.quest.id}>
        <div className={styles.storyHeading}><span className={styles.eyebrow}>{selected.quest.arc?.title ?? 'Aventure indépendante'}</span>
          <span className={styles.status}>{selected.status === 'claimed' ? 'Mémoire reconnue' : selected.status === 'ready' ? 'À consigner au retour' : 'Engagement en cours'}</span></div>
        <h4>{selected.quest.title}</h4><p>{selected.quest.premise}</p>
        <p className={styles.witness}><strong>{selected.quest.giver.name}</strong> · {selected.quest.giver.role}<br />{selected.quest.giver.motive}</p>
        <p className={styles.uncertainty}><strong>Ce qui reste incertain.</strong> {selected.quest.giver.limitedKnowledge}</p>
        {current && <section className={styles.current} aria-label="Acte à accomplir">
          <span className={styles.eyebrow}>Acte {selected.completedActs + 1} · {places[current.location]}</span>
          <h5>{current.title}</h5><p>{current.objective}</p>
          {current.activity === 'choose' && <small>La décision se prend sur place, au repère de cet acte.</small>}
          {selected.site && <button className={styles.guide} type="button" disabled={disabled} data-quest-guide-v244={selected.quest.id}
            onClick={() => onGuide(selected.site!)}>{changesPlace ? 'Guider vers le prochain passage' : 'Guider vers la prochaine étape'}</button>}
          {changesPlace && <small>Rejoins le passage indiqué, franchis-le puis relance le guidage du carnet pour poursuivre vers cet acte.</small>}
        </section>}
        {selected.completedActs > 0 && <details className={styles.history}><summary>Ce que tu as établi · {selected.completedActs} acte{selected.completedActs > 1 ? 's' : ''}</summary>
          <ol>{selected.quest.stages.slice(0, selected.completedActs).map(stage => {
            const choice = stage.choices?.find(option => option.id === selected.choices[stage.id]);
            return <li key={stage.id}><strong>{stage.title}</strong><p>{stage.revelation}</p>
              {choice && <blockquote><strong>{choice.label}</strong><br />{choice.consequence}</blockquote>}</li>;
          })}</ol>
        </details>}
        {selected.status !== 'active' && <div className={styles.resolution}>
          <strong>{selected.quest.reward.recognition}</strong>
          <p>{selected.quest.delayedConsequence}</p>
          <span>{selected.status === 'claimed' ? 'Remise déjà reconnue' : 'Récompense après consignation de la sortie'} · {selected.quest.reward.marks} marques</span>
        </div>}
        <details className={styles.help}><summary>Interrompre cette piste et la reprendre</summary>
          <p>{selected.quest.failureRecovery}</p><p>Une sauvegarde de la sortie permet de reprendre au même endroit. Un retour vivant consigne les actes partiels ; un secours ou une défaite conserve seulement ce qui avait déjà été rapporté auparavant.</p>
        </details>
      </article>}
    </div>}
  </section>;
}
