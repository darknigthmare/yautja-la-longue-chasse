import { WRISTCOMP_SCAN, type WristcompEntry, type WristcompState } from "./systems/huntWristcomp";
import styles from "./HuntWristcomp.module.css";

interface HuntWristcompProps {
  state: WristcompState;
  playerX: number;
  playerY: number;
  elapsed: number;
  expanded?: boolean;
  trackShortcut?: string;
  trackUnavailable?: string;
  onSurvey?: () => void;
  onPin: (id: string | null) => void;
}

function entryLabel(entry: WristcompEntry): string {
  return entry.kind === "track" ? `Piste · ${entry.label}` : entry.label;
}

function pinDirection(pin: WristcompEntry, playerX: number, playerY: number): string {
  const horizontal = pin.x - playerX;
  const vertical = pin.y - playerY;
  if (Math.abs(horizontal) <= 26 && Math.abs(vertical) <= 44) return "à proximité";
  const heading = horizontal < -26 ? "à gauche" : horizontal > 26 ? "à droite" : "";
  const height = vertical < -44 ? "plus haut" : vertical > 44 ? "plus bas" : "";
  return [heading, height].filter(Boolean).join(", ");
}

export function HuntWristcomp({
  state, playerX, playerY, elapsed, expanded, trackShortcut, trackUnavailable, onSurvey, onPin,
}: HuntWristcompProps) {
  return (
    <details className={styles.panel} open={expanded} data-hunt-wristcomp>
      <summary>
        Wristcomp · Journal de terrain
        {state.pin && <span> · Repère {pinDirection(state.pin, playerX, playerY)}</span>}
      </summary>
      <div className={styles.body}>
        {onSurvey && <div className={styles.scanner}>
          <button type="button" aria-disabled={!!trackUnavailable} onClick={() => {
            if (!trackUnavailable) onSurvey();
          }}>
            Relever une piste · {WRISTCOMP_SCAN.tracks.cost} énergie {trackShortcut && <kbd>{trackShortcut}</kbd>}
          </button>
          {trackUnavailable && <small>{trackUnavailable}</small>}
        </div>}
        <p role="status" aria-atomic="true" data-wristcomp-reading>
          {state.reading === null ? "Aucun relevé enregistré."
            : state.reading.mode === "tracks"
              ? state.reading.count ? "Piste enregistrée." : "Aucune piste exploitable à proximité."
              : state.reading.count === 0 ? "Aucune signature dans la portée du scan."
                : `${state.reading.count} signature${state.reading.count > 1 ? "s relevées" : " relevée"}.`}
        </p>
        {state.pin && <div className={styles.pin} data-wristcomp-pin>
          <strong>Repère fixe · {entryLabel(state.pin)}</strong>
          <button type="button" onClick={() => onPin(null)}>Retirer le repère</button>
        </div>}
        {state.journal.length > 0 && <ol className={styles.journal} aria-label="Derniers contacts">
          {state.journal.map(entry => {
            const pinned = state.pin?.id === entry.id;
            return (
              <li key={entry.id} data-wristcomp-entry={entry.kind}>
                <div>
                  <strong>{entryLabel(entry)}</strong>
                  <small>
                    Observé il y a {Math.max(0, Math.floor(elapsed - entry.observedAt))} s
                    {entry.heading && <> · allait vers la {entry.heading < 0 ? "gauche" : "droite"}</>}
                  </small>
                </div>
                <button type="button" aria-label={`Poser le repère sur ${entryLabel(entry)}`} aria-pressed={pinned}
                  onClick={() => onPin(pinned ? null : entry.id)}>
                  {pinned ? "Repère posé" : "Poser un repère"}
                </button>
              </li>
            );
          })}
        </ol>}
      </div>
    </details>
  );
}
