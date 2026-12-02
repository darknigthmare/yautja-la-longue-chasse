/* eslint-disable @next/next/no-img-element */
import type { HunterAppearance } from "./types";
import { TRAINING_ARCHETYPES_V214, trainingArchetypeV214, trainingSpritePathV214, type TrainingArchetypeKeyV214 } from "./trainingArchetypesV214";
import styles from "./TrainingBodyChoiceV214.module.css";

export function TrainingPortraitV214({ appearance }: { appearance?: Partial<HunterAppearance> | null }) {
  const entry = trainingArchetypeV214(appearance);
  return <figure className={styles.portrait} data-training-portrait={entry.key}>
    <img src={trainingSpritePathV214(entry.key, "portrait", "right")} alt={`Tenue d’apprentissage · ${entry.label}`} decoding="async" />
    <figcaption>{entry.label}</figcaption>
  </figure>;
}

export default function TrainingBodyChoiceV214({ value, onChange, disabled = false }: {
  value: TrainingArchetypeKeyV214 | null;
  onChange: (value: TrainingArchetypeKeyV214) => void;
  disabled?: boolean;
}) {
  const current = TRAINING_ARCHETYPES_V214.find(entry => entry.key === value) ?? trainingArchetypeV214();
  const morphs = TRAINING_ARCHETYPES_V214.filter((entry, index, list) =>
    list.findIndex(other => other.bodyMorphId === entry.bodyMorphId) === index);
  const builds = TRAINING_ARCHETYPES_V214.filter(entry => entry.bodyMorphId === current.bodyMorphId);
  function selectMorph(id: string) {
    const choices = TRAINING_ARCHETYPES_V214.filter(entry => entry.bodyMorphId === id);
    const next = choices.find(entry => entry.buildId === current.buildId) ?? choices.find(entry => entry.buildId === "balanced") ?? choices[0];
    if (next) onChange(next.key);
  }
  return <fieldset className={styles.choice} disabled={disabled} data-training-choice-v214>
    <legend>Tenue d’apprentissage</legend>
    <div className={styles.layout}>
      <TrainingPortraitV214 appearance={{ bodyMorphId: current.bodyMorphId, bodyBuildIdV180: current.buildId }} />
      <div className={styles.fields}>
        <label>Silhouette<select value={current.bodyMorphId} onChange={event => selectMorph(event.target.value)}>
          {morphs.map(entry => <option key={entry.bodyMorphId} value={entry.bodyMorphId}>{entry.bodyLabel}</option>)}
        </select></label>
        <label>Corpulence<select value={current.key} onChange={event => {
          const next = builds.find(entry => entry.key === event.target.value);
          if (next) onChange(next.key);
        }}>
          {builds.map(entry => <option key={entry.key} value={entry.key}>{entry.buildLabel}</option>)}
        </select></label>
      </div>
    </div>
  </fieldset>;
}
