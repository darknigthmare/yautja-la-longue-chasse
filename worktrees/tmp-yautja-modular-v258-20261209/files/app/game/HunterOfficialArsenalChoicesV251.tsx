"use client";

import type { HunterAppearance } from "./types";
import { GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import { hunterOfficialArsenalLinksV251, hunterOfficialArsenalSelectedV251 } from "./hunterOfficialArsenalLinksV251";
import styles from "./HunterOfficialVariantArchiveV181.module.css";

export default function HunterOfficialArsenalChoicesV251({ appearance, referenceId, disabled, onApply }: {
  appearance: HunterAppearance;
  referenceId: string;
  disabled: boolean;
  onApply: (referenceId: string, modelId: string) => void;
}) {
  const links = hunterOfficialArsenalLinksV251(referenceId);
  if (!links.length) return null;
  return <div className={styles.arsenalChoices} data-official-arsenal-choices-v251={referenceId}>
    <p>Choisissez le modèle de cette famille. Il apparaît lorsque l’équipement correspondant est porté.
      Ce choix conserve vos objets débloqués et votre emport actuels.</p>
    {links.map(link => {
      const { entry } = link;
      const family = entry.binding.kind === "weapon" ? WEAPON_BY_ID[entry.binding.id] : GEAR_BY_ID[entry.binding.id];
      const selected = hunterOfficialArsenalSelectedV251(appearance, link);
      return <div key={entry.id} className={styles.arsenalChoice} data-official-arsenal-model-v251={entry.id}
        data-official-arsenal-source-reference-v257={link.sourceReferenceId ?? link.referenceId}>
        <div className={styles.arsenalArt}>
          {link.visuals.map(visual =>
            // These native source-bound sprites already have measured dimensions.
            // eslint-disable-next-line @next/next/no-img-element
            <img key={visual.id} src={visual.src} alt={entry.label + (visual.role === "sheath" ? " — fourreau dorsal"
              : visual.role === "paired" ? " — seconde pièce" : " — vue de référence")}
              width={visual.width} height={visual.height} loading="lazy" decoding="async"
              data-official-arsenal-asset-v251={visual.id} data-official-arsenal-state-v257={visual.state} />)}
        </div>
        <p><strong>{entry.label}</strong> · {family.name}</p>
        {link.carriedAccessory === "scabbard" && <p>L’épée et son fourreau apparaissent lorsque cette épée est portée.
          Le fourreau suit le dos ; la poignée rejoint son logement lorsque les mains sont occupées.</p>}
        {link.visuals.some(visual => visual.state !== "default") &&
          <p>Cette vue permet d’examiner l’état de référence. Le choix du modèle ne fixe pas cette pose en jeu.</p>}
        <div className={styles.actions}>
          <button type="button" disabled={disabled || selected} onClick={() => onApply(referenceId, entry.id)}>
            {selected ? "Modèle sélectionné : " + entry.label : "Choisir le modèle " + entry.label}
          </button>
        </div>
      </div>;
    })}
    <p>Illustrations intégrées, adaptation à valider ; fidélité 1:1 non certifiée.</p>
  </div>;
}
