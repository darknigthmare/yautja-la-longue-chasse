'use client';

/* eslint-disable @next/next/no-img-element -- native transparent game props */
import { useId, useState } from 'react';
import { FIELD_SUPPLY_IDS_V3, FIELD_SUPPLY_RULES_V3, quoteFieldSupplyRestockV3,
  type FieldSupplyAmountsV3, type FieldSupplyFacilityContextV3, type FieldSupplyIdV3,
  type FieldSupplyRestockCommandV3, type FieldSupplyV3 } from './systems/fieldSupplyV3';
import type { ClanShipSupportFacilityObservationV2 } from './systems/clanShipInterior';
import styles from './FieldSupplyPanelV3.module.css';

export interface FieldSupplyControlledV3 {
  state: FieldSupplyV3;
  clanMarks: number;
  capacities: FieldSupplyAmountsV3;
  unlockedGearIds: readonly string[];
  equippedGearIds: readonly string[];
  onRestock: (command: FieldSupplyRestockCommandV3, observation: ClanShipSupportFacilityObservationV2) => { ok: boolean; message: string };
  blocked?: boolean;
}
const LABELS: Record<FieldSupplyIdV3, string> = {
  'wolf-trace-syringe': 'Prélèvements de traçage', 'wolf-cleaner': 'Doses de dissolvant',
};
function contextFor(controlled: FieldSupplyControlledV3, observation: ClanShipSupportFacilityObservationV2,
  suspended: boolean): FieldSupplyFacilityContextV3 {
  return { ...observation, capacities: controlled.capacities, unlockedGearIds: controlled.unlockedGearIds,
    paused: suspended, huntActive: !!controlled.state.activeSortie };
}
/** Activation samples the actor again; the displayed quote is never permission
 * to buy supplies from an old open panel after leaving the physical post. */
export function submitFieldSupplyRestockV3(controlled: FieldSupplyControlledV3, command: FieldSupplyRestockCommandV3,
  observation: ClanShipSupportFacilityObservationV2 | null, suspended: boolean) {
  if (suspended || controlled.blocked || !observation) return { ok: false, message: 'Le ravitaillement attend un poste actif et une sauvegarde disponible.' };
  const quote = quoteFieldSupplyRestockV3(controlled.state, command, contextFor(controlled, observation, suspended), controlled.clanMarks);
  return quote.ok ? controlled.onRestock(command, observation) : { ok: false, message: quote.message };
}
export default function FieldSupplyPanelV3({ controlled, observation, suspended, observe }: {
  controlled: FieldSupplyControlledV3; observation: ClanShipSupportFacilityObservationV2;
  suspended: boolean; observe: () => ClanShipSupportFacilityObservationV2 | null;
}) {
  const heading = useId();
  const [message, setMessage] = useState('');
  const context = contextFor(controlled, observation, suspended);
  const button = (gearId: FieldSupplyIdV3, quantity: number, label: string) => {
    const command = { gearId, quantity, expectedRevision: controlled.state.revision };
    const quote = quoteFieldSupplyRestockV3(controlled.state, command, context, controlled.clanMarks);
    return <button type="button" disabled={!quote.ok || controlled.blocked} title={quote.message}
      data-field-supply-restock={gearId} data-field-supply-quantity={quantity}
      onClick={() => setMessage(submitFieldSupplyRestockV3(controlled, command, observe(), suspended).message)}>
      <span>{label}</span><small>{quantity > 0 ? `${quantity * FIELD_SUPPLY_RULES_V3.unitCosts[gearId]} marques` : 'Réserve complète'}</small>
    </button>;
  };
  return <section className={styles.panel} aria-labelledby={heading} data-field-supply-panel>
    <header className={styles.heading}>
      <img src="/assets/field-supply-v3/wolf-cleaner-case-open.png" alt="Mallette ouverte de Wolf" draggable={false} />
      <div><span className={styles.eyebrow}>PRÉPARATION DES GADGETS</span><h4 id={heading}>Mallette de Wolf</h4>
        <p>Les doses restent au dépôt jusqu’au départ. Seuls les gadgets équipés emportent leur réserve ; les doses inutilisées reviennent après la chasse.</p></div>
    </header>
    {controlled.state.activeSortie && <p className={styles.notice}>Une sortie utilise cette mallette. Termine-la avant de ravitailler.</p>}
    <div className={styles.supplies}>{FIELD_SUPPLY_IDS_V3.map(gearId => {
      const count = controlled.state.supplies[gearId], capacity = controlled.capacities[gearId];
      const carried = controlled.state.activeSortie?.slots.find(slot => slot.gearId === gearId)?.charges;
      const unlocked = controlled.unlockedGearIds.includes(gearId);
      return <article key={gearId} data-field-supply={gearId} data-field-supply-stock={count}>
        <div className={styles.identity}><img src={`/assets/hunt-support-v1/${gearId}.png`} alt="" draggable={false} />
          <div><h5>{LABELS[gearId]}</h5><p>{!unlocked ? 'Gadget encore verrouillé' : controlled.equippedGearIds.includes(gearId) ? 'Équipé pour le prochain départ' : 'À équiper à l’armurerie'}</p></div></div>
        <dl><div><dt>Au dépôt</dt><dd>{count} / {capacity}</dd></div>
          <div><dt>{carried === undefined ? 'Coût par dose' : 'Emportées au départ'}</dt><dd>{carried ?? `${FIELD_SUPPLY_RULES_V3.unitCosts[gearId]} marques`}</dd></div></dl>
        <div className={styles.actions}>{button(gearId, 1, 'Ajouter une dose')}{button(gearId, Math.max(0, capacity - count), 'Compléter la réserve')}</div>
      </article>;
    })}</div>
    <p className={styles.status} role="status" aria-live="polite">{message || 'Le ravitaillement utilise les marques de clan ; changer de gadget ne recrée pas de doses.'}</p>
  </section>;
}
