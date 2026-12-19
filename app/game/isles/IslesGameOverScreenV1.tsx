import type {CSSProperties} from "react";
import type {IslesGameOverChoiceV1, IslesGameOverViewV1} from "./islesGameOverV1";
import styles from "./IslesGameOverScreenV1.module.css";

/** The Isles V1 · game over screen (lot J, GD4): the two choices, then the staging of the self-destruct (a gauntlet whose
 * glyphs light one by one, the line of the moment, a white light at the end). Presentation only; the choice goes to the loop. */
export default function IslesGameOverScreenV1({view, onChoose}: {view: IslesGameOverViewV1; onChoose: (choice: IslesGameOverChoiceV1) => void}) {
  const staging = view.staging;
  // The white light grows over the last fifth of the staging.
  const white = staging ? Math.max(0, (staging.progress - 0.8) / 0.2) : 0;
  return <div className={styles.screen} role="dialog" aria-modal="true" aria-label={view.title} data-isles-game-over={view.phase}>
    <h2>{view.title}</h2>
    {staging ? <>
      <div className={styles.gauntlet} aria-hidden="true" data-isles-gauntlet={staging.lit}>
        {Array.from({length: staging.total}, (_, index) => <span key={index} className={styles.glyph} data-lit={index < staging.lit ? "1" : "0"} />)}
      </div>
      <p role="status" data-isles-self-destruct-line>{staging.text}</p>
      <div className={styles.bar} aria-hidden="true"><i style={{width: Math.round(staging.progress * 100) + "%"}} /></div>
      {white > 0 ? <div className={styles.white} style={{opacity: white} as CSSProperties} aria-hidden="true" /> : null}
    </> : <>
      <p>{view.subtitle}{view.carried ? " Trophées portés : " + view.carried + "." : ""}</p>
      <div className={styles.choices}>
        {view.options.map(option => <button key={option.id} type="button" className={styles.choice} data-choice={option.id} data-isles-game-over-choice={option.id}
          disabled={!view.canChoose} autoFocus={option.id === "rise"} onClick={() => onChoose(option.id)}>
          <b>{option.label}</b><small>{option.detail}</small></button>)}
      </div>
    </>}
  </div>;
}
