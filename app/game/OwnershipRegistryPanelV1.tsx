"use client";

import type { SaveGame } from "./types";
import styles from "./OwnershipRegistryPanelV1.module.css";
import { OWNERSHIP_KINDS_V1, ownershipRegistryV1, ownershipCountV1, type OwnershipKindV1 } from "./systems/ownershipRegistryV1";

const LABELS: Record<OwnershipKindV1, string> = {
  acolyte: "Acolytes", companion: "Compagnons et équipage",
  hound: "Chiens de chasse", mount: "Montures", vehicle: "Véhicules",
  "personal-ship": "Vaisseaux personnels confirmés", "clan-ship": "Accès au Clan Ship", house: "Droits de maison",
};

/** Current rights only, all read from the original owner registers.
 * A catalogue unlock, borrowed vehicle or cosmetic preset is NOT property.
 */
export default function OwnershipRegistryPanelV1({ save }: { save: SaveGame }) {
  const rows = ownershipRegistryV1(save);
  const personal = rows.filter(entry => entry.right !== "collective-access" &&
    entry.right !== "inactive-agreement");
  return <details className={styles.panel} data-ownership-registry-v1>
    <summary>Mes compagnons, biens et propriétés · {personal.length} droit(s) / accord(s) constaté(s)</summary>
    <div className={styles.content}>
    <p className={styles.explanation}>Registre consolidé en lecture seule. La personnalisation et les achats se font aux postes physiques : chenil, écurie, garage, chantier, quartiers et maison. Une offre du catalogue ne constitue pas un achat.</p>
    <div className={styles.groups}>
    {OWNERSHIP_KINDS_V1.map(kind => {
      const entries = rows.filter(item => item.kind === kind);
      return <section key={kind} className={styles.group} data-ownership-kind={kind}>
        <h4>{LABELS[kind]} · {ownershipCountV1(rows, kind)}</h4>
        {!entries.length ? <p className={styles.empty}>Aucun droit ni accord confirmé dans ce registre.</p> :
          <ul>{entries.map(item => <li key={item.kind + ":" + item.id}>
            <strong>{item.name}</strong> · {item.state}
            <small> · {item.location} · source : {item.source}</small>
          </li>)}</ul>}
      </section>;
    })}
    </div>
    <p className={styles.note}>Les accords suspendus et les invités historiques partis restent visibles comme archives, mais ne sont pas comptés parmi les actifs actuellement disponibles.</p>
    <p className={styles.note}>Les mondes, unités et vaisseaux de clan n'accordent aucun droit de propriété par simple consultation. Les équipages et Acolytes sans quartier restent en réserve.</p>
    </div>
  </details>;
}
