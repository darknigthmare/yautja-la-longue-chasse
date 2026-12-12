"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SaveGame } from './types';
import type { MobilityWriter } from './systems/mobility/controller';
import { MOBILITY_MODULES, type MobilityModule } from './systems/mobility/catalogue';
import { beginUtilityInspectionV263, beginUtilityPaidWorkV263, stepUtilityWorkV263,
  utilityOwnedMachinesV263, utilityWorkBlockV263, utilityWorkPlanCurrentV263,
  utilityWorkPlanV263, utilityWorkReceiptAcknowledgedV263, utilityWorkStageLabelV263,
  type UtilityCrewIdV263, type UtilityServiceV263, type UtilityWorkObservationV263,
  type UtilityWorkPlanV263, type UtilityWorkStateV263 } from './systems/homeworldUtilityWorkV263';
import { drawUtilityCrewSceneV263, utilityCrewStationV263 } from './homeworldUtilityCrewPresentationV263';
import styles from './UtilityCrewWorkshopV263.module.css';

/** Open only from the existing physical garage counter. The caller retains its
 * travel/checkpoint guard and passes the same authoritative mobility writer. */
export default function UtilityCrewWorkshopV263({ save, suspended, onCommand, onClose, utilityId }: {
  save: SaveGame; suspended: boolean; onCommand: MobilityWriter;
  onClose: (message: string) => void; utilityId: UtilityCrewIdV263;
}) {
  const canvas = useRef<HTMLCanvasElement>(null), work = useRef<UtilityWorkStateV263 | null>(null);
  const latest = useRef({ save, suspended, inspection: false }), pending = useRef<UtilityWorkPlanV263 | null>(null);
  const writing = useRef(false), availability = useRef({ ready: false, failed: 0 });
  const [view, setView] = useState<UtilityWorkStateV263 | null>(null);
  const [inspection, setInspection] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState(0);
  const [message, setMessage] = useState(''), [pendingView, setPendingView] = useState<UtilityWorkPlanV263 | null>(null);
  const [paidPlan, setPaidPlan] = useState<UtilityWorkPlanV263 | null>(null);
  const [uncertain, setUncertain] = useState(false), [selectionKey, setSelectionKey] = useState('');
  const [service, setService] = useState<UtilityServiceV263>('repair'), [moduleId, setModuleId] = useState<MobilityModule>('armor');
  const station = utilityCrewStationV263(utilityId);
  const machines = useMemo(() => utilityOwnedMachinesV263(save.mobilityV1), [save.mobilityV1]);
  const selected = machines.find(row => row.key === selectionKey) ?? machines[0];
  const offer = useMemo(() => selected ? utilityWorkPlanV263(save, {
    modelId: selected.modelId, ...(selected.chassisIdV21 ? { chassisIdV21: selected.chassisIdV21 } : {}), service,
    ...(service === 'upgrade' ? { module: moduleId } : {}),
  }) : { plan: null, reason: 'Aucun véhicule possédé à présenter à ces artisans.' }, [save, selected, service, moduleId]);
  useEffect(() => { latest.current = { save, suspended, inspection }; }, [save, suspended, inspection]);

  useEffect(() => {
    const element = canvas.current, g = element?.getContext('2d');
    if (!element || !g) return;
    const source = new Image(); source.decoding = 'async';
    let sourceFailed = false, disposed = false, raf = 0, last = 0, lastDraw = 0, lastUi = 0, accumulator = 0;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const resetVisibilityClock = () => { last = 0; accumulator = 0; };
    document.addEventListener('visibilitychange', resetVisibilityClock);
    source.onerror = () => { sourceFailed = true; };
    source.src = station.source;
    const draw = (now: number) => {
      if (disposed) return;
      const live = latest.current;
      const observation: UtilityWorkObservationV263 = { atCounter: true, stationary: !live.save.mobilityV1?.active,
        visible: document.visibilityState === 'visible', sourceReady: availability.current.ready,
        localDanger: false, suspended: live.suspended, reducedMotion: motion.matches };
      const elapsed = last ? Math.min(100, Math.max(0, now - last)) : 0; last = now;
      if (!utilityWorkBlockV263(observation) && work.current) {
        accumulator += elapsed * .06;
        const ticks = Math.floor(accumulator); accumulator -= ticks;
        work.current = stepUtilityWorkV263(work.current, ticks, observation,
          { ownerCreatedAt: live.save.createdAt, revision: live.save.mobilityV1?.revision ?? 0 });
      } else accumulator = 0;
      if (now - lastDraw >= 32 || !lastDraw) {
        lastDraw = now;
        const result = drawUtilityCrewSceneV263(g, utilityId, sourceFailed ? null : source,
          work.current, { inspection: live.inspection, reducedMotion: motion.matches });
        const currentReady = result.sourceReady && result.operatorsReady;
        const currentFailed = result.failed + Number(sourceFailed);
        if (availability.current.ready !== currentReady || availability.current.failed !== currentFailed) {
          availability.current = { ready: currentReady, failed: currentFailed };
          setReady(currentReady); setFailed(currentFailed);
        }
      }
      if (now - lastUi >= 100) { lastUi = now; setView(work.current); }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { disposed = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resetVisibilityClock);
      source.onerror = null; source.onload = null; };
  }, [station.source, utilityId]);

  const observe = (): UtilityWorkObservationV263 => ({ atCounter: true, stationary: !save.mobilityV1?.active,
    visible: document.visibilityState === 'visible', sourceReady: availability.current.ready,
    localDanger: false, suspended });
  const busy = !!view && view.stage !== 'complete';
  const frozen = busy && paidPlan ? paidPlan : pendingView ?? offer.plan;
  const stale = !!pendingView && !utilityWorkPlanCurrentV263(save, pendingView);
  const confirm = () => {
    const plan = pending.current ?? offer.plan, block = utilityWorkBlockV263(observe());
    if (!plan || block || writing.current || uncertain || work.current && work.current.stage !== 'complete') {
      if (block) setMessage(block); return;
    }
    if (!utilityWorkPlanCurrentV263(save, plan)) { setMessage('Ce devis a changé. Abandonne-le puis demande l’estimation actuelle au comptoir.'); return; }
    pending.current = plan; setPendingView(plan); writing.current = true;
    try {
      const receipt = onCommand(plan.command);
      if (!receipt.accepted) { setMessage(receipt.message); return; }
      if (!utilityWorkReceiptAcknowledgedV263(plan, receipt)) {
        setUncertain(true); setMessage('La confirmation du comptoir est incomplète. Reviens au comptoir avant toute autre opération.'); return;
      }
      work.current = beginUtilityPaidWorkV263(plan, receipt, observe()); setView(work.current);
      setPaidPlan(plan);
      pending.current = null; setPendingView(null); setMessage(receipt.message);
    } catch { setMessage('Le comptoir n’a pas confirmé cette commande. Le même devis reste disponible pour réessayer.'); }
    finally { writing.current = false; }
  };
  const inspect = () => {
    if (work.current && work.current.stage !== 'complete') return;
    const observation = observe(), next = beginUtilityInspectionV263(save.createdAt, save.mobilityV1?.revision ?? 0, observation);
    if (!next) { setMessage(utilityWorkBlockV263(observation)); return; }
    work.current = next; setView(next); setMessage('Contrôle à vide demandé aux deux opérateurs.');
  };

  return <section className={styles.panel} aria-label={station.title} data-utility-workshop-v263={utilityId}>
    <header><h3>{station.title}</h3><p>{station.community}</p></header>
    <canvas ref={canvas} width={960} height={640} className={styles.scene} aria-label={`${station.title} : deux opérateurs modulaires à leur poste`}
      data-utility-crew-ready-v263={String(ready)} />
    <label className={styles.inspection}><input type="checkbox" checked={inspection} onChange={event => setInspection(event.target.checked)} />
      Inspection des gestes sans équipement</label>
    <p role="status" data-utility-work-stage-v263={view?.stage ?? 'idle'}>{utilityWorkStageLabelV263(view)}</p>
    {paidPlan && <p data-utility-paid-receipt-v263><strong>Payé au comptoir : {paidPlan.cost} marque{paidPlan.cost > 1 ? 's' : ''}.</strong> {paidPlan.label} confirmée.</p>}
    {view && <progress aria-label="Avancement du contrôle des opérateurs" value={view.elapsedTicks} max={view.durationTicks} />}
    {!ready && <p role="status">{failed ? 'Une image nécessaire manque. La manipulation reste indisponible.' : 'Préparation de l’atelier et des opérateurs…'}</p>}
    <div className={styles.roles}>{station.operators.map(operator => <p key={operator.id}><strong>{operator.name}.</strong> {operator.task}</p>)}</div>
    {utilityId === 'mobile_forge' ? <div className={styles.order}>
      <p>Présente un véhicule possédé. La confirmation règle le devis du comptoir ; les artisans accompagnent ensuite le service.
        La recharge concerne la réserve du véhicule.</p>
      <label>Véhicule<select aria-label="Véhicule à entretenir" value={selected?.key ?? ''} disabled={busy || !!pendingView || uncertain || suspended}
        onChange={event => setSelectionKey(event.target.value)}>{machines.map(machine => <option value={machine.key} key={machine.key}>{machine.label}</option>)}</select></label>
      {selected && <p>État : {selected.vehicle.condition.toFixed(1)} % · réserve : {selected.vehicle.energy.toFixed(1)} %.</p>}
      <label>Opération<select aria-label="Opération de forge" value={service} disabled={busy || !!pendingView || uncertain || suspended}
        onChange={event => setService(event.target.value as UtilityServiceV263)}>
        <option value="repair">Réparer</option><option value="recharge">Recharger</option>
        <option value="maintenance-v266">Réparer et recharger</option><option value="upgrade">Installer un module</option>
      </select></label>
      {service === 'upgrade' && <label>Module<select aria-label="Module à installer" value={moduleId} disabled={busy || !!pendingView || uncertain || suspended}
        onChange={event => setModuleId(event.target.value as MobilityModule)}>{MOBILITY_MODULES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      {frozen ? <p data-utility-current-quote-v263><strong>{busy ? 'Devis accepté : ' : ''}{frozen.label} · {frozen.cost} marque{frozen.cost > 1 ? 's' : ''}</strong></p> : <p>{offer.reason}</p>}
      {frozen?.maintenanceQuoteV266 && <div data-utility-maintenance-quote-v266>
        <ul aria-label="Détail de la remise en état">
          <li>Réparation du châssis : {frozen.maintenanceQuoteV266.repairCost} marques{frozen.maintenanceQuoteV266.repairCost === 0 ? ' · déjà en état' : ''}.</li>
          <li>Recharge de la réserve : {frozen.maintenanceQuoteV266.rechargeCost} marques{frozen.maintenanceQuoteV266.rechargeCost === 0 ? ' · réserve pleine' : ''}.</li>
        </ul>
        <p>Les opérations nécessaires gardent leurs tarifs habituels. Un seul paiement confirme la remise en état complète du véhicule sélectionné.</p>
      </div>}
      {stale && <p role="alert">Le propriétaire, le solde ou le registre a changé ; ce devis ne peut plus être confirmé.</p>}
      <button type="button" data-utility-confirm-v263 disabled={suspended || !ready || busy || !frozen || stale || uncertain} onClick={confirm}>
        {busy ? 'Contrôle en cours' : pendingView ? 'Réessayer ce devis exact' : `Confirmer au comptoir${frozen ? ` · ${frozen.cost} marques` : ''}`}
      </button>
      {pendingView && !uncertain && <button type="button" disabled={suspended} onClick={() => {
        pending.current = null; setPendingView(null); setMessage('Devis abandonné. Aucune nouvelle commande envoyée.');
      }}>Abandonner ce devis</button>}
    </div> : <div className={styles.order}>
      <p>Les deux opérateurs peuvent contrôler les chaînes et les attaches de la plateforme vide.</p>
      <button type="button" data-utility-inspect-v263 disabled={suspended || !ready || busy} onClick={inspect}>Demander le contrôle des treuils à vide</button>
      <p>Extraction Colossus indisponible : aucun trophée de cette classe ni preuve de chasse correspondante n’est encore reconnu par ce service.
        Ce contrôle ne charge aucun trophée et n’accorde aucun véhicule ni récompense.</p>
    </div>}
    {message && <p role="status" data-utility-message-v263>{message}</p>}
    <button type="button" onClick={() => onClose(view?.receiptConfirmed ? 'Service déjà confirmé au comptoir.' : 'Poste quitté sans nouvelle commande confirmée.')}>Revenir au comptoir</button>
  </section>;
}
