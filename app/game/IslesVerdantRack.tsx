import {IslesHudGlyph} from "./IslesHudGlyph";
import type {IslesReadyWeapon} from "./isles/islesSaveV1";
import styles from "./IslesVerdantRack.module.css";

export default function IslesVerdantRack({weapon, onPrepare, meleeLabel="Lames de poignet", plasmaAvailable=true}: {
  weapon: IslesReadyWeapon;
  meleeLabel?:string|null;
  plasmaAvailable?:boolean;
  onPrepare: (weapon: IslesReadyWeapon) => void;
}) {
  return <details className={styles.rack} data-isles-verdant-rack>
    <summary><IslesHudGlyph icon="den-gear" /> Râtelier des chutes</summary>
    <img className={styles.scene} src="/game/interface/v211/verdant/ratelier.webp" alt="Les lames de poignet et le canon d’épaule reposent sous le biomask dans la grotte." width={1280} height={720} />
    <p>Sélectionner une arme équipée · <kbd>F</kbd> tirer · <kbd>E</kbd> frapper</p>
    <div className={styles.choices} role="group" aria-label="Arme préparée">
      {(["blade", "plasma"] as const).map(value => <button key={value} type="button" aria-pressed={value === weapon} disabled={value==="blade"?!meleeLabel:!plasmaAvailable}
        onClick={() => onPrepare(value)}>{value === "blade" ? (meleeLabel??"Arme de mêlée non équipée") : "Canon à plasma"}</button>)}
    </div>
  </details>;
}
