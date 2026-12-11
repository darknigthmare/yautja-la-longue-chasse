import styles from './MobilityGarage.module.css';

export type UtilityAvailabilityModelV265 = 'mobile_forge' | 'grand_trophy_hauler';

/** Information and entry only. The Garage retains the current presence,
 * journey/checkpoint guards and the native service writer. */
export default function UtilityAvailabilityV265({ modelId, disabled, onOpen }: {
  modelId: UtilityAvailabilityModelV265; disabled: boolean; onOpen: () => void;
}) {
  const forge = modelId === 'mobile_forge';
  return <section className={styles.notice} data-utility-availability-v265={modelId}
    aria-label={forge ? 'Disponibilité de la Forge mobile' : 'Disponibilité du Grand Trophy Hauler'}>
    <h4>Disponible au comptoir</h4>
    <p>{forge
      ? 'Les deux artisans peuvent réparer un véhicule que tu possèdes, recharger son énergie ou y installer un module. La remise en état complète réunit réparation et recharge dans un devis détaillé et un seul paiement. Tu choisis le châssis et confirmes le prix avant chaque service.'
      : 'Les deux opérateurs peuvent contrôler les chaînes et les ancrages du Hauler à vide. Cette inspection est gratuite et ne prend aucun trophée en charge.'}</p>
    <button type="button" disabled={disabled} onClick={onOpen} data-open-utility-availability-v265={modelId}>
      {forge ? 'Présenter un véhicule aux artisans' : 'Rejoindre le contrôle du Hauler à vide'}
    </button>
    <h4>Acquisition et déplacements</h4>
    <p data-utility-future-v265>{forge
      ? 'La restauration de l’atelier ancestral prévue pour obtenir la Forge mobile n’est pas encore accessible. L’acquisition de la Forge, ses déplacements avec les artisans et ses services en campagne restent à venir.'
      : 'Le service lié au premier trophée de classe Colossus n’est pas encore accessible. L’acquisition du service, les déplacements avec les opérateurs, le chargement et l’extraction d’un trophée géant restent à venir.'}</p>
  </section>;
}
