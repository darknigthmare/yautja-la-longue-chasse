"use client";

import {useId} from 'react';
import {rescueSortieReturnRequiredR1EB, type RescueSortieReadoutR1EB} from './systems/spaceRescueSortieR1EB';
import {nextRescueSafeReturnR1E} from './systems/spaceRescueSafeReturnR1E';
import type {SpaceRoutesActionV159} from './systems/spaceRoutesV159';
import styles from './SpaceRescueSortiePanelR1EB.module.css';

export default function SpaceRescueSafeReturnPanelR1E({
  readout, disabled, send,
}: {
  readout: RescueSortieReadoutR1EB;
  disabled: boolean;
  send: (action: SpaceRoutesActionV159) => void;
}) {
  const titleId = useId();
  const next = nextRescueSafeReturnR1E(readout);
  if (!next) return null;
  const returning = readout.safeReturnSteps !== undefined;
  const required = rescueSortieReturnRequiredR1EB(readout);
  const transport = readout.transport;
  const playerAboard = readout.player?.stage === 'transfer' && readout.player.checkpoint === 6;
  return <section className={styles.returnProcedure} aria-labelledby={titleId} data-rescue-safe-return-r1e
    data-rescue-return-required={required?true:undefined}
    data-return-steps={readout.safeReturnSteps ?? 0}>
    <h4 id={titleId}>{transport ? 'Passage et retour préparés' : returning ? 'Retour guidé engagé' : 'Retour guidé au hangar'}</h4>
    {required&&!returning&&<p role="status">Limite de manœuvres atteinte : sécurise le sas et ramène le cotre.</p>}
    <p>{transport
      ? 'Poursuis le passage préparé, une manœuvre à la fois. L’équipage reste réservé jusqu’au dernier retour du cotre au clan.'
      : returning
      ? 'Poursuis les manœuvres indiquées. Le sas doit être dégagé avant le trajet de retour.'
      : 'Engager cette procédure met fin aux opérations sur le signal. L’équipage guide le dégagement du sas et le retour, une manœuvre à la fois.'}</p>
    <p>{transport
      ? 'Le chasseur voyage dans le cotre. Sa coque reste sur sa route ; le retour vers elle et la recharge au clan sont compris dans la préparation.'
      : playerAboard
      ? 'Tu voyages dans le cotre. Ferme la liaison, puis rejoins le clan avec l’équipage. Ta coque personnelle reste au point de détresse.'
      : readout.intervention
      ? 'Ce repli ramène le chasseur dans sa coque et Suture Noire dans le cotre avant de fermer le sas. Le cotre rentre sans passager, avec son carburant restant et ses avaries.'
      : 'Le cotre utilise le carburant restant et conserve ses avaries. Le retour ne transfère aucun survivant.'}</p>
    <button type="button" className={styles.primary} disabled={disabled}
      onClick={() => {if (!disabled) send({kind:'rescue-sortie', command:'safe-return-step'});}}>
      {transport || returning ? next.label : `Engager le retour : ${next.label.toLocaleLowerCase('fr-FR')}`}
    </button>
  </section>;
}
