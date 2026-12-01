"use client";
/* eslint-disable @next/next/no-img-element -- exact registered sprite frames. */
import { useState } from "react";
import poses from "../../../content/the-pit/les-masques-brises/poses.v209.json";
import styles from "./PitMasksBrokenPosePreview.module.css";

export function hasPitMasksBrokenPoses(id: string): boolean {
  return poses.subjects.includes(id);
}

export default function PitMasksBrokenPosePreview({ id }: { id: string }) {
  const [actionId, setActionId] = useState(poses.actions[0].id);
  if (!hasPitMasksBrokenPoses(id)) return null;
  const action = poses.actions.find(option => option.id === actionId) ?? poses.actions[0];
  return <fieldset className={styles.preview}>
    <legend>Poses de combat</legend>
    <label>
      Mouvement{" "}
      <select value={action.id} onChange={event => setActionId(event.target.value)}>
        {poses.actions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </label>
    <div key={action.id} className={styles.frames} role="img" aria-label={action.label}>
      {action.frames.map(frame =>
        <img key={frame} src={`${poses.directory}/${id}/${frame}`} width={poses.width}
          height={poses.height} alt="" loading="lazy" />)}
    </div>
  </fieldset>;
}
