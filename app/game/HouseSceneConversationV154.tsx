"use client";
/**
 * V154 — only an explicitly bound, present guest speaks in the live scene.
 * Other source roles remain in a separate optional story. A saved choice
 * can be reread without bringing a guest back or inventing its old witness.
 */
import { houseDialogueCompanyV154, type DialogueMomentV154, type HouseDialogueGuestV154, type HouseDialogueV154 } from "./systems/houseDialogueV154";
import styles from "./ResidencePanelV149.module.css";

export default function HouseSceneConversationV154({ guests, dialogue, moment, memory = false }: {
  guests: HouseDialogueGuestV154[];
  dialogue: HouseDialogueV154 | null;
  moment: DialogueMomentV154;
  memory?: boolean;
}) {
  const reading = dialogue ? houseDialogueCompanyV154(dialogue, moment, guests) : { live: [], story: [] };
  const lines = memory ? [] : reading.live;
  return (
    <div className={styles.block} data-house-scene-conversation={dialogue?.id ?? "presence"} data-house-scene-reading={memory ? "memory" : "visit"}>
      {memory ? <h5>Souvenir de la scène</h5> : guests.length > 0 &&
        <p className={styles.note} data-house-scene-guests>Présent{guests.length > 1 ? "s" : ""} dans la maison : {guests.map(guest => guest.name).join(", ")}.</p>}
      {lines.length > 0 && <ul className={styles.slots}>
        {lines.map(line => <li key={line.id} data-dialogue-line={line.id} data-house-scene-live-line><b>{line.speaker}</b> : « {line.text} »</li>)}
      </ul>}
      {reading.story.length > 0 && (memory || lines.length === 0) && <details data-house-scene-story>
        <summary>Lire le récit associé</summary>
        <p className={styles.note}>Les rôles de ce récit ne désignent pas les témoins de ta visite.</p>
        <ul className={styles.slots}>{reading.story.map(line => <li key={line.id} data-house-scene-story-line={line.id}>
          <b>{line.speaker}</b> : « {line.text} »
        </li>)}</ul>
      </details>}
    </div>
  );
}
