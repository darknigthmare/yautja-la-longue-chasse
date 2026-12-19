"use client";

import { shipForId, type ShipId } from "./shipCatalogue";
import type { CompanionCampaign } from "./systems/companionResidence";
import { houndKennelDepartureV147 } from "./systems/houndKennelV147";
import { HOUND_APTITUDES_V147, HOUND_BOND_MAX_V147, HOUND_KENNEL_NAME_V147,
  houndAptitudeV147, houndOrdersV147 } from "./systems/huntingHoundsV147";

interface Props {
  save: CompanionCampaign;
  shipId: ShipId;
  className?: string;
  disabled?: boolean;
  lockedByHunt?: boolean;
  onGuide?(contactId: string): void;
}

/** Read-only on board. In the city the button opens the walking guide.
 * All choices, fees and care still require contact with the actual keeper. */
export default function HoundDepartureV147({ save, shipId, className, disabled, lockedByHunt, onGuide }: Props) {
  const { selected, status, care, destinationId } = houndKennelDepartureV147(save, shipId);
  const aptitude = houndAptitudeV147(selected?.catalogueId);
  const next = selected && houndOrdersV147(aptitude).find(order => order.defined && order.bond > selected.bond);
  return <section className={className} aria-label="Chien de la prochaine chasse" data-hound-departure-v147={status}>
    <strong>{HOUND_KENNEL_NAME_V147} · {shipForId(shipId).name}</strong>
    {selected && <p>{selected.name}{aptitude && " · " + HOUND_APTITUDES_V147[aptitude].label}
      {" · Lien "}{selected.bond}/{HOUND_BOND_MAX_V147}
      {next && " · " + next.label + " au lien " + next.bond}</p>}
    {lockedByHunt ? <p>Les choix et les soins attendent la fin de la chasse suspendue.</p>
      : status === "ready" ? <p>Ce chien peut partir à la prochaine chasse.</p>
      : status === "unavailable" ? <p>Ce chien reste sur place. Vérifie son accord et son habitat au quai, ou choisis un autre chien au chenil.</p>
      : status === "wounded" ? <p>Ce chien reste au repos jusqu’aux soins. Son choix est conservé.</p>
      : <p>Aucun chien choisi. Le personnel du chenil tient le registre des adoptions et des départs.</p>}
    {!!care.length && <p>Soins gratuits sur place pour {care.map(hound => hound.name).join(", ")}.</p>}
    {onGuide ? <button type="button" disabled={disabled} data-hound-guide-v147={destinationId}
      onClick={() => { if (!disabled) onGuide(destinationId); }}>
      {care.length ? "Repérer les soins au chenil" : "Repérer le chenil"}
    </button> : <p>Dans la cité, ouvre Navigation puis le repère du chenil pour rejoindre le personnel à pied.</p>}
  </section>;
}
