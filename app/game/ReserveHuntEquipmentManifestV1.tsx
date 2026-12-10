import type { HunterAppearance } from './types';
import type { ReserveHuntFieldV1 } from './systems/reserveHuntSimulationV1';
import { reserveHuntEquipmentReadoutV1 } from './systems/reserveHuntPresentationV1';
import styles from './ReserveHuntEquipmentManifestV1.module.css';

/** A read-only record of the committed equipment. Opening it never grants an
 * item, changes a slot, delays the deployment or writes the campaign. */
export default function ReserveHuntEquipmentManifestV1({ field, appearance, compact = false }: {
  field: ReserveHuntFieldV1; appearance: HunterAppearance; compact?: boolean;
}) {
  const kit = reserveHuntEquipmentReadoutV1(field, appearance);
  const content = <>
    <dl><div><dt>Protection</dt><dd>{kit.armor}</dd></div>
      <div><dt>Armes</dt><dd>{kit.weapons.length ? kit.weapons.join(' · ') : 'Aucune arme'}</dd></div>
      <div><dt>Appareils</dt><dd>{kit.gear.length ? kit.gear.join(' · ') : 'Aucun appareil'}</dd></div>
      <div><dt>Biomask</dt><dd>{kit.maskWorn ? 'Porté' : 'Non porté'}</dd></div></dl>
    <p>{kit.restriction}</p>
  </>;
  return compact ? <details className={styles.compact} data-reserve-equipment-manifest={field.draft.equipment}>
    <summary>Paquetage engagé · {kit.title}</summary>{content}</details>
    : <section className={styles.panel} aria-label="Paquetage engagé" data-reserve-equipment-manifest={field.draft.equipment}>
      <h4>Paquetage engagé · {kit.title}</h4>{content}</section>;
}
