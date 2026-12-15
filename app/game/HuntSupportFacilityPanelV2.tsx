'use client';

/* eslint-disable @next/next/no-img-element -- game portraits retain their native transparent bitmaps */
import { memo, useId, useState } from 'react';
import { HUNT_SCOUT_PROFILES_V1, type HuntScoutKindV1 } from './systems/huntScoutV1';
import {
  quoteHuntSupportFacilityV2,
  type HuntSupportFacilitiesV2, type HuntSupportFacilityCommandV2, type HuntSupportFacilityContextV2,
} from './systems/huntSupportFacilitiesV2';
import { CLAN_SHIP_INTERIOR_METRICS, type ClanShipSupportFacilityObservationV2 } from './systems/clanShipInterior';
import FieldSupplyPanelV3, { type FieldSupplyControlledV3 } from './FieldSupplyPanelV3';
import styles from './HuntSupportFacilityPanelV2.module.css';

export type HuntSupportFacilityCheckpointReasonV2 = 'leave' | 'pause' | 'blur' | 'hidden';
/** The campaign owner supplies every resource and commits actions before this
 * view can display them. Only panel visibility and feedback are local state. */
export interface HuntSupportFacilityControlledV2 {
  temporarySession?: boolean;
  state: HuntSupportFacilitiesV2;
  clanMarks: number;
  unlockedKinds: readonly HuntScoutKindV1[];
  onAction: (command: HuntSupportFacilityCommandV2, observation: ClanShipSupportFacilityObservationV2) => { ok: boolean; message: string };
  onAdvance?: (seconds: number, observation: ClanShipSupportFacilityObservationV2) => void;
  onCheckpoint?: (observation: ClanShipSupportFacilityObservationV2 | null, reason: HuntSupportFacilityCheckpointReasonV2) => boolean;
  checkpointFailed?: boolean;
  onRetry?: () => boolean;
  fieldSupplies?: FieldSupplyControlledV3;
}
export interface HuntSupportFacilityPanelV2Props {
  controlled: HuntSupportFacilityControlledV2;
  observation: ClanShipSupportFacilityObservationV2;
  suspended: boolean;
  observe: () => ClanShipSupportFacilityObservationV2 | null;
  onApproach: () => void;
  onNavigate: (roomId: 'voliere' | 'reconnaissance') => void;
  onExit: () => void;
  onOpenChange?: (open: boolean) => void;
}

const PORTRAITS: Record<HuntScoutKindV1, string> = {
  'clan-wing-scout-original': '/assets/hunt-support-v1/clan-wing-scout-perched-right.png',
  'falconer-drone': '/game/sprites/v58/pit/falconer/drone-flight-right.png',
  'witch-scout-drone-phg': '/assets/produced-arsenal/witch-scout-drone-phg.png',
};
const ACTION_LABELS: Record<HuntSupportFacilityCommandV2['type'], string> = {
  obtain: 'Obtenir un éclaireur', assign: 'Préparer et équiper', repair: 'Réparer',
  recharge: 'Recharger', restock: 'Compléter la réserve', heal: 'Soigner', rest: 'Installer au repos',
};
const contextFor = (controlled: HuntSupportFacilityControlledV2, observation: ClanShipSupportFacilityObservationV2,
  suspended: boolean): HuntSupportFacilityContextV2 => ({ ...observation, paused: suspended, unlockedKinds: controlled.unlockedKinds });

/** Re-read the live actor at activation. A rendered near-state is not permission
 * to charge resources after a walk, scene change, pause or focus loss. */
export function submitHuntSupportFacilityV2(controlled: HuntSupportFacilityControlledV2,
  command: HuntSupportFacilityCommandV2, observation: ClanShipSupportFacilityObservationV2 | null, suspended: boolean) {
  if (controlled.checkpointFailed) return { ok: false, message: 'Confirme la sauvegarde du service avant une nouvelle commande.' };
  if (suspended || !observation?.active || !observation.accessible ||
    observation.ownerDistancePx > CLAN_SHIP_INTERIOR_METRICS.interactionReach) {
    return { ok: false, message: 'Rejoins le poste de service dans la salle active avant de confirmer.' };
  }
  const preview = quoteHuntSupportFacilityV2(controlled.state, command, contextFor(controlled, observation, suspended), controlled.clanMarks);
  if (!preview.ok) return { ok: false, message: preview.message };
  return controlled.onAction(command, observation);
}

export default memo(function HuntSupportFacilityPanelV2({ controlled, observation, suspended, observe,
  onApproach, onNavigate, onExit, onOpenChange }: HuntSupportFacilityPanelV2Props) {
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { state } = controlled;
  const aviary = observation.kind === 'aviary';
  const kinds: readonly HuntScoutKindV1[] = aviary ? ['clan-wing-scout-original'] : ['falconer-drone', 'witch-scout-drone-phg'];
  const near = observation.accessible && observation.ownerDistancePx <= CLAN_SHIP_INTERIOR_METRICS.interactionReach;
  const context = contextFor(controlled, observation, suspended);
  const act = (type: HuntSupportFacilityCommandV2['type'], kind: HuntScoutKindV1 | null) => {
    const result = submitHuntSupportFacilityV2(controlled, { type, kind, expectedRevision: state.revision }, observe(), suspended);
    setMessage(result.message);
  };
  const action = (type: HuntSupportFacilityCommandV2['type'], kind: HuntScoutKindV1 | null, label?: string) => {
    const quote = quoteHuntSupportFacilityV2(state, { type, kind, expectedRevision: state.revision }, context, controlled.clanMarks);
    return <button type="button" key={type} className={styles.action} disabled={suspended || !near || !quote.ok || controlled.checkpointFailed}
      data-support-facility-action={type} data-support-facility-kind={kind ?? 'none'}
      title={quote.message} onClick={() => act(type, kind)}>
      <span>{label ?? ACTION_LABELS[type]}</span>
      {quote.cost > 0 && <small>{quote.cost} marques{quote.durationSeconds > 0 ? ` · ${quote.durationSeconds} s` : ''}</small>}
      {quote.cost === 0 && quote.durationSeconds > 0 && <small>{quote.durationSeconds} s au poste</small>}
    </button>;
  };
  const exit = (element: HTMLElement) => {
    const panel = element.closest('details');
    if (panel) panel.open = false;
    onExit();
  };
  const operation = state.operation;
  return <details className={styles.panel} data-hunt-support-facility-panel data-support-facility={observation.kind}
    data-support-facility-near={near} onToggle={event => { setOpen(event.currentTarget.open); onOpenChange?.(event.currentTarget.open); }}
    onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); exit(event.currentTarget); }
    }}>
    <summary><span>{aviary ? 'Registre de la volière' : 'Atelier de reconnaissance'}</span>
      <small>{near ? 'Poste à portée' : 'Approche du poste requise'}</small></summary>
    {open && <div className={styles.content} aria-labelledby={headingId}>
      <header className={styles.heading}>
        <div><span className={styles.eyebrow}>INSTALLATION DU CLAN</span>
          <h3 id={headingId}>{aviary ? 'Éclaireurs ailés' : 'Drones de reconnaissance'}</h3>
          <p>{aviary ? 'Prépare un éclaireur, veille à ses soins et laisse son endurance revenir au repos.'
            : 'Contrôle l’état des appareils, leur batterie et les unités jetables avant le départ.'}</p></div>
        <div className={styles.balance}><strong>{controlled.clanMarks}</strong><span>marques disponibles</span></div>
      </header>
      {suspended && <p className={styles.notice}>Le poste est suspendu. Les opérations reprennent avec la scène active.</p>}
      {controlled.checkpointFailed && <div className={styles.notice} role="status" data-support-checkpoint-failed>
        <p>La sauvegarde du service a échoué. L’opération attend la confirmation de son dernier état.</p>
        {controlled.onRetry && <button type="button" disabled={suspended} data-support-checkpoint-retry onClick={() => {
          const ok = controlled.onRetry?.() ?? false;
          setMessage(ok ? 'Sauvegarde confirmée. Le service peut reprendre au poste.' : 'La sauvegarde reste indisponible. Le service est toujours arrêté.');
        }}>Réessayer la sauvegarde du service</button>}
      </div>}
      {state.activeSortie && <p className={styles.notice}>Une chasse utilise ce registre. Termine ou abandonne cette sortie avant de modifier sa préparation.</p>}
      <p className={styles.hint}>Préparer et équiper sélectionne ce modèle comme équipement secondaire pour la chasse.
        Il remplace l’équipement secondaire actuel, dans la limite de ta capacité d’emport.</p>
      {!near && <div className={styles.notice}><p>Les services demandent ta présence devant l’installation.</p>
        <button type="button" disabled={suspended} data-support-facility-approach onClick={onApproach}>Rejoindre le poste à pied</button></div>}
      {operation && <section className={styles.operation} aria-label="Opération de service en cours" data-support-operation={operation.type}>
        <div><strong>{ACTION_LABELS[operation.type]} · {HUNT_SCOUT_PROFILES_V1[operation.kind].label}</strong>
          <span>{Math.max(0, Math.ceil(operation.remainingSeconds))} s restantes au poste</span></div>
        <progress max={operation.totalSeconds} value={Math.max(0, operation.totalSeconds - operation.remainingSeconds)}
          aria-label="Avancement du service enregistré" />
        <p>{near && !suspended ? 'Reste au poste jusqu’à la fin du service.' : 'Opération en attente de ta présence au poste.'}</p>
      </section>}
      <div className={styles.roster}>{kinds.map(kind => {
        const profile = HUNT_SCOUT_PROFILES_V1[kind];
        const animal = kind === 'clan-wing-scout-original' ? state.animals[kind] : null;
        const machine = kind === 'clan-wing-scout-original' ? null : state.machines[kind];
        const unit = animal ?? machine;
        const available = !!unit && unit.condition !== 'missing' && unit.condition !== 'lost';
        const resource = Math.round((animal?.endurance ?? machine?.resource ?? 0) * 100);
        return <article key={kind} className={styles.card} data-support-facility-unit={kind} data-support-unit-condition={unit?.condition ?? 'unowned'}>
          <div className={styles.portrait}><img src={PORTRAITS[kind]} alt="" draggable={false} /></div>
          <div className={styles.cardHeading}><h4>{animal?.name ?? profile.label}</h4>
            <span>{state.preparedKind === kind ? 'Préparé pour la chasse' : !unit ? 'Non enregistré'
              : unit.condition === 'missing' ? 'Porté disparu' : unit.condition === 'lost' ? 'Appareil perdu'
              : unit.condition === 'critical' ? 'État critique — soins nécessaires' : 'En réserve'}</span></div>
          {unit && <dl className={styles.stats}>
            <div><dt>État</dt><dd>{Math.ceil(unit.health)} / {profile.maxHealth} PV</dd></div>
            <div><dt>{profile.technology ? 'Batterie' : 'Endurance'}</dt><dd>{resource} %</dd></div>
            {machine && !profile.reusable && <div><dt>Réserve jetable</dt><dd>{machine.charges} unité{machine.charges === 1 ? '' : 's'}</dd></div>}
          </dl>}
          <p className={styles.hint}>{!controlled.unlockedKinds.includes(kind) ? 'Cet éclaireur doit être débloqué dans ta campagne.'
            : kind === 'clan-wing-scout-original' ? 'Animal original du clan. Les soins et le repos conservent son identité.'
            : profile.reusable ? 'Le retour et la récupération ne remplacent pas une réparation ou une recharge.'
              : 'Une unité engagée est consommée. La réserve est commune à tes sorties.'}</p>
          <div className={styles.actions}>
            {!available && action('obtain', kind, profile.technology ? 'Obtenir un appareil' : 'Accueillir l’éclaireur')}
            {available && <>
              {state.preparedKind !== kind && action('assign', kind)}
              {animal ? <>{action('heal', kind)}{action('rest', kind)}</> : <>
                {action('repair', kind)}{profile.reusable ? action('recharge', kind) : action('restock', kind)}
              </>}
              {state.preparedKind === kind && action('assign', null, 'Laisser en réserve')}
            </>}
          </div>
        </article>;
      })}</div>
      {!aviary && controlled.fieldSupplies && <FieldSupplyPanelV3 controlled={controlled.fieldSupplies}
        observation={observation} suspended={suspended || !!controlled.state.activeSortie} observe={observe} />}
      <div className={styles.footer}>
        <button type="button" disabled={suspended} onClick={() => onNavigate(aviary ? 'reconnaissance' : 'voliere')}>
          {aviary ? 'Rejoindre la baie de reconnaissance' : 'Rejoindre la volière'}</button>
        <button type="button" data-support-facility-exit onClick={event => exit(event.currentTarget)}>Retour dans la salle</button>
      </div>
      <p className={styles.status} role="status" aria-live="polite">{message || (controlled.temporarySession
        ? 'Essai temporaire. Réinitialiser ou changer de destination dans /dev efface les préparatifs.'
        : 'Les ressources et opérations affichées proviennent du registre de ta campagne.')}</p>
    </div>}
  </details>;
});
