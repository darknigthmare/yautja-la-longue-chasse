"use client";

import type { HunterAppearance } from "./types";
import {
  HUNTER_OFFICIAL_ASSEMBLIES_V183,
  officialAssemblyCompletionV183,
} from "./hunterOfficialAssembliesV183";
import { officialVariantByIdV181 } from "./hunterOfficialVariantsV181";
import styles from "./HunterOfficialAssemblyPickerV183.module.css";

interface Props {
  appearance: HunterAppearance;
  disabled?: boolean;
  onApply: (assemblyId: string) => void;
}

/**
 * One click saves all independently selected official references as a
 * complete reference *plan*, NOT as newly created 1:1 art or real weapons.
 */
export default function HunterOfficialAssemblyPickerV183({
  appearance, disabled = false, onApply,
}: Props) {
  return <details className={styles.panel} data-yautja-official-assemblies-v183>
    <summary>Ensembles de références officielles · {HUNTER_OFFICIAL_ASSEMBLIES_V183.length} compositions</summary>
    <p className={styles.note}>
      Sélectionne plusieurs accessoires documentés simultanément sans refaire les choix pièce par pièce.
      Cette fonction enregistre des <strong>références de personnalisation</strong> : elle ne change ni ton arsenal
      de combat ni les sprites des pièces non dessinées. Les montages exclusifs libèrent l’ancien point de fixation.
    </p>
    <div className={styles.grid}>
      {HUNTER_OFFICIAL_ASSEMBLIES_V183.map(assembly => {
        const completion = officialAssemblyCompletionV183(appearance, assembly.id);
        const complete = completion.total > 0 && completion.matched === completion.total;
        return <article className={styles.card} key={assembly.id} data-assembly-id={assembly.id}>
          <h3>{assembly.label}</h3>
          <p>{assembly.description}</p>
          <p className={styles.stats} aria-label={completion.matched + " sur " + completion.total + " références choisies"}>
            {completion.matched}/{completion.total} références sélectionnées
          </p>
          <details className={styles.parts}>
            <summary>Examiner les {assembly.partIds.length} pièces et sources</summary>
            <ul>
              {assembly.partIds.map(id => {
                const part = officialVariantByIdV181(id);
                if (!part) return null;
                const chosen = appearance.officialSelectionsV181?.[part.slot] === part.id;
                return <li key={id}>
                  {chosen ? "✓ " : ""}{part.label}
                  {" · "}<a href={part.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a>
                </li>;
              })}
            </ul>
          </details>
          {assembly.exclusiveSlots?.length ? <p className={styles.exclusive}>
            Montage alternatif : les points incompatibles sont libérés lors de la sélection.
          </p> : null}
          <button type="button" disabled={disabled || complete} onClick={() => onApply(assembly.id)}>
            {complete ? "Références déjà enregistrées" : "Enregistrer cet ensemble"}
          </button>
        </article>;
      })}
    </div>
  </details>;
}
