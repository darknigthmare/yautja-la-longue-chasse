import { residenceForgePresentationV1 } from "./systems/residenceForgePresentationV1";
import { RESIDENCE_SLOTS_V149 } from "./systems/residenceV149";
import styles from "./HomeworldResidenceForgeV1.module.css";

/** Static original-game metalwork, read from the existing residence ledger.
 * No ticking, new save state, extra light source or replacement furniture.
 */
export default function HomeworldResidenceForgeV1({ residence, regionId, buildingId, project }: {
  residence: unknown;
  regionId: string;
  buildingId: string | null;
  project(point: { x: number; y: number }): { x: number; y: number };
}) {
  return <>{residenceForgePresentationV1(residence, regionId, buildingId).map(object => {
    const position = project(object);
    const slot = RESIDENCE_SLOTS_V149[object.slotId].label;
    const label = object.form === "stored"
      ? "Coffret fermé : " + object.label
      : object.label;
    return <span key={object.objectId} className={styles.object}
      data-residence-forged-object-v1={object.objectId}
      data-residence-forged-slot-v1={object.slotId}
      data-residence-forged-form-v1={object.form}
      role="img" aria-label={label + " · " + slot}
      title={label + " · " + slot + (object.origin ? " · " + object.origin : "")}
      style={{ left: position.x, top: position.y, zIndex: Math.round(object.y) }}>
      {object.form === "stored"
        ? <svg className={styles.box} viewBox="0 0 52 32" aria-hidden="true">
          <path d="M3 9L40 3L49 10V25L12 30L3 23Z" fill="#343a36" stroke="#151b19" strokeWidth="2"/>
          <path d="M3 9L12 15L49 10M12 15V30M19 6L28 13V28M32 4L41 11V26" fill="none" stroke="#b09a70" strokeWidth="2"/>
          <path d="M19 19L23 18V23L19 24Z" fill="#ddc59a"/>
        </svg>
        : <svg className={object.form === "mounted" ? styles.sconce : styles.workpiece}
          viewBox="0 0 58 86" aria-hidden="true">
          <path d="M21 5L37 5L43 14V65L36 78H22L15 65V14Z" fill="#28312d" stroke="#101713" strokeWidth="2"/>
          <path d="M23 9H35M22 18H36M21 64H37M24 72H34" stroke="#aa9570" strokeWidth="2"/>
          <path d="M12 35L19 48H39L46 35L42 58H16Z" fill="#665e49" stroke="#d0bb8f" strokeWidth="2"/>
          <path d="M25 25L33 25L37 34L29 44L21 34Z"
            fill={object.form === "mounted" ? "#e5bd75" : "#776b4d"} stroke="#f0d7a4" strokeWidth="1.5"/>
          <path d="M25 14L29 11L33 14M25 68L29 71L33 68" fill="none" stroke="#b49e78" strokeWidth="1.5"/>
        </svg>}
    </span>;
  })}</>;
}
