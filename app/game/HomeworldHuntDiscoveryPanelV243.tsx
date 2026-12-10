'use client';

import { useCallback, useEffect, useRef } from 'react';
import { HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import { huntContentContractViewsV243, huntContentInteractionV243, huntDiscoverySitesV243, huntDiscoverySiteViewV243,
  type HuntContentStateV243, type HuntDiscoverySiteV243 } from './systems/homeworldHuntDiscoveryV243';
import styles from './HomeworldHuntDiscoveryPanelV243.module.css';

export interface HuntDiscoveryGuideTargetV243 { siteId?: string; objectiveId?: string; zoneId: string; x: number; y: number; label: string }
export type HuntDiscoveryInteractionV243 = ReturnType<typeof huntContentInteractionV243>;
const roleLabel = (role: HuntDiscoverySiteV243['propRole']) => role === 'tracks' ? 'Piste' : role === 'mechanism' ? 'Mécanisme' : role === 'cache' ? 'Cache' : 'Relevé';
const progressLabel = (view: ReturnType<typeof huntDiscoverySiteViewV243>) => view.reported ? 'Consigné au clan' : view.completed ? 'Relevé · à rapporter'
  : view.status === 'examining' ? 'Examen en cours' : view.status === 'locked' ? 'Étape préalable requise' : 'À examiner';

/** A held native command, never an independent UI timer or instant completion. */
export function HomeworldHuntDiscoveryHudV243({ interaction, disabled = false, onExamineHeld }: {
  interaction: HuntDiscoveryInteractionV243; disabled?: boolean; onExamineHeld?: (held: boolean) => void;
}) {
  const held = useRef(false), callback = useRef(onExamineHeld);
  const release = useCallback(() => { if (!held.current) return; held.current = false; callback.current?.(false); }, []);
  const blocked = disabled || !interaction || !interaction.ready && interaction.status !== 'examining';
  const siteId = interaction?.site.id;
  useEffect(() => { callback.current = onExamineHeld; }, [onExamineHeld]);
  useEffect(() => { if (blocked) release(); return release; }, [blocked, siteId, release]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState !== 'visible') release(); };
    window.addEventListener('blur', release); document.addEventListener('visibilitychange', hide);
    return () => { window.removeEventListener('blur', release); document.removeEventListener('visibilitychange', hide); release(); };
  }, [release]);
  if (!interaction) return null;
  const { site } = interaction;
  const begin = () => { if (blocked || !callback.current || held.current) return; held.current = true; callback.current(true); };
  return <aside className={styles.hud} aria-label="Examen du terrain" data-hunt-discovery-hud-v243={site.id} data-status={interaction.status}>
    <span className={styles.eyebrow}>{roleLabel(site.propRole)} · {progressLabel(interaction)}</span>
    <strong>{site.label}</strong>
    {interaction.status === 'examining' ? <>
      <progress max={interaction.totalTicks} value={interaction.ticks} aria-label={`Examen de ${site.label}`} />
      <span className={styles.hint}>Garde <kbd>E</kbd> enfoncé sans bouger · {Math.ceil((interaction.totalTicks - interaction.ticks) / 6) / 10} s</span>
    </> : interaction.completed ? <p>{site.fragment}</p> : <span className={styles.hint}>{interaction.reason ?? 'Maintiens E pendant 1,5 s, à pied et immobile.'}</span>}
    <button type="button" className={styles.examine} disabled={blocked || !onExamineHeld} aria-keyshortcuts="E"
      aria-label={interaction.completed ? `Relire ${site.label} (E)` : `Maintenir E pour examiner ${site.label}`}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); begin();
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
      onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) begin(); } }}
      onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); release(); } }}>
      <kbd>E</kbd> {interaction.completed ? 'Relire le fragment' : interaction.status === 'examining' ? 'Maintenir · examen en cours' : 'Maintenir · examiner'}
    </button>
  </aside>;
}

/** Regional chapters belong in the journal. Nothing here settles a reward. */
export function HomeworldHuntDiscoveryPanelV243({ content, region, zoneId, disabled = false, onGuide }: {
  content: HuntContentStateV243; region?: HomeworldRegionIdV68; zoneId?: string | null; disabled?: boolean;
  onGuide?: (target: HuntDiscoveryGuideTargetV243) => void;
}) {
  const contracts = huntContentContractViewsV243(content, region), sites = huntDiscoverySitesV243();
  return <section className={styles.journal} aria-label="Découvertes des territoires élites" data-hunt-discovery-journal-v243>
    <header><span className={styles.eyebrow}>Carnet des territoires</span><h3>{region ? HOMEWORLD_REGIONS_V68[region].name : 'Les traces des grandes chasses'}</h3>
      <p>Examine les indices et réunis les fragments dans leur ordre. Les rencontres se jouent sur place ; les découvertes et les récompenses se consignent après un retour vivant au clan.</p>
    </header>
    <ul className={styles.legend} aria-label="Légende des découvertes">
      <li><span data-state="available" aria-hidden="true">○</span> À examiner</li><li><span data-state="locked" aria-hidden="true">◌</span> Préalable requis</li>
      <li><span data-state="completed" aria-hidden="true">●</span> Relevé pendant la sortie</li><li><span data-state="reported" aria-hidden="true">✓</span> Consigné au clan</li>
    </ul>
    <div className={styles.contracts}>{contracts.map(contract => {
      const regionalSites = sites.filter(site => site.region === contract.region);
      const done = contract.steps.filter(step => step.done).length;
      return <article className={styles.contract} key={contract.id} data-discovery-contract={contract.id} data-status={contract.status}>
        <header className={styles.contractHeading}><span className={styles.eyebrow}>{HOMEWORLD_REGIONS_V68[contract.region].clan}</span>
          <strong className={styles.status}>{contract.status === 'claimed' ? 'Consigné' : contract.status === 'ready' ? 'À rapporter' : `${done}/${contract.steps.length}`}</strong></header>
        <h4>{contract.label}</h4><p>{contract.description}</p>
        <ol className={styles.steps}>{contract.steps.map(step => <li key={step.id} data-done={step.done || contract.status === 'claimed'}>
          <span aria-hidden="true">{step.done || contract.status === 'claimed' ? '✓' : '◇'}</span><div className={styles.stepContent}><span>{step.label}</span>
            {!step.done && contract.status !== 'claimed' && step.reason && <small>{step.reason}</small>}
            {!step.done && contract.status !== 'claimed' && step.target && step.target.zoneId === zoneId && onGuide && <button type="button" className={styles.guide} disabled={disabled}
              data-discovery-guide-objective={step.id} onClick={() => onGuide({ ...step.target!, objectiveId: step.id })}>Guider vers {step.target.label}</button>}
          </div>
          <span className={styles.srOnly}>{step.done || contract.status === 'claimed' ? 'Accompli' : 'À accomplir'}</span>
        </li>)}</ol>
        <details className={styles.fragments} open={region ? true : undefined}><summary>Indices et fragments · {regionalSites.filter(site => huntDiscoverySiteViewV243(content, site).completed).length}/{regionalSites.length}</summary>
          <ol className={styles.sites}>{regionalSites.map(site => {
            const view = huntDiscoverySiteViewV243(content, site);
            const local = site.zoneId === zoneId;
            return <li key={site.id} data-discovery-site={site.id} data-status={view.status} data-reported={view.reported}>
              <span className={styles.siteStatus}>{roleLabel(site.propRole)} · {progressLabel(view)}</span><h5>{site.label}</h5>
              <p>{site.description}</p>
              {view.completed ? <blockquote data-discovery-fragment={site.id}>{site.fragment}</blockquote> : view.reason ? <p className={styles.reason}>{view.reason}</p> : null}
              {view.status === 'examining' && <progress max={view.totalTicks} value={view.ticks} aria-label={`Examen de ${site.label}`} />}
              {local && onGuide && <button type="button" className={styles.guide} disabled={disabled} onClick={() => onGuide({ siteId: site.id, zoneId: site.zoneId, x: site.x, y: site.y, label: site.label })}>
                Guider vers {site.label}</button>}
              {!local && <small className={styles.location}>Dans le territoire élite de {HOMEWORLD_REGIONS_V68[site.region].name}</small>}
            </li>;
          })}</ol>
        </details>
        <div className={styles.rewards}><strong>{contract.status === 'claimed' ? 'Récompense déjà consignée' : 'Récompense après retour'}</strong>
          <span>{contract.reward.honor} honneur · {contract.reward.marks} marques</span>
          {Object.entries(contract.reward.materials).map(([name, amount]) => <span key={name}>{amount} × {name}</span>)}
          {contract.status === 'ready' && <p>Rejoins un hall de clan ou la capitale pour consigner ce chapitre.</p>}
        </div>
      </article>;
    })}</div>
    <details className={styles.help}><summary>Examiner un site et conserver ses découvertes</summary>
      <p>Rejoins le cercle de relevé à pied. Maintiens <kbd>E</kbd> pendant 1,5 s sans bouger. Relâcher la touche ou être interrompu remet cet examen à zéro. Un fragment relevé peut ensuite être relu.</p>
      <p>Les étapes préalables indiquées dans le carnet ouvrent les découvertes suivantes. Les cercles de l’atlas désignent des indices ; les losanges désignent les rencontres de chasse.</p>
      <p>Un retour de sécurité ou une défaite ne consigne pas les découvertes de la sortie. Les fragments et contrats déjà rapportés restent inscrits ; leur récompense n’est accordée qu’une fois.</p>
    </details>
  </section>;
}
export default HomeworldHuntDiscoveryPanelV243;
