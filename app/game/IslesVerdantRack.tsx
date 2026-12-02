import {IslesHudGlyph} from "./IslesHudGlyph";
import type {IslesReadyWeapon} from "./isles/islesSaveV1";
import styles from "./IslesVerdantRack.module.css";

export default function IslesVerdantRack({weapon, onPrepare}: {
  weapon: IslesReadyWeapon;
  onPrepare: (weapon: IslesReadyWeapon) => void;
}) {
  return <details className={styles.rack} data-isles-verdant-rack>
    <summary><IslesHudGlyph icon="den-gear" /> Râtelier des chutes</summary>
    <img className={styles.scene} src="/game/interface/v211/verdant/ratelier.webp" alt="Les lames de poignet et le canon d’épaule reposent sous le biomask dans la grotte." width={1280} height={720} />
    <p>Préparer une arme pour la chasse libre · <kbd>B</kbd></p>
    <div className={styles.choices} role="group" aria-label="Arme préparée">
      {(["blade", "plasma"] as const).map(value => <button key={value} type="button" aria-pressed={value === weapon}
        onClick={() => onPrepare(value)}>{value === "blade" ? "Lames de poignet" : "Canon à plasma"}</button>)}
    </div>
  </details>;
}
