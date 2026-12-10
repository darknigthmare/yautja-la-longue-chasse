"use client";

import { lazy, Suspense, useRef } from "react";
import type { SaveGame } from "../game/types";
import type { SceneAudioPort } from "../game/systems/sceneAudio";
import { runReserveHuntCommand, type ReserveHuntCommandV1 } from "../game/systems/reserveHuntV1";
import { useHomeworldReducedMotionV77 } from "../game/useHomeworldReducedMotionV77";
import { DEV_RESERVE_CONTEXT } from "./reserve-fixture";
import styles from "./session.module.css";

const ReserveHuntCommandV1 = lazy(() => import("../game/ReserveHuntCommandV1"));
const ReserveHuntFieldV2 = lazy(() => import("../game/ReserveHuntFieldV2"));

interface Props {
  save: SaveGame;
  readSave: () => SaveGame;
  replaceSave: (next: SaveGame) => void;
  suspended: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  createSceneAudio: () => SceneAudioPort | null;
}

/** Native preparation and field, owned by /dev's in-memory session.
 * An acknowledgement means accepted in this session, never written to a campaign. */
export default function DevReserveExercise({ save, readSave, replaceSave, suspended, onClose, onOpenSettings, createSceneAudio }: Props) {
  const exitRef = useRef<{ saveAndExit(): void } | null>(null);
  const reducedMotion = useHomeworldReducedMotionV77();
  const dispatch = (command: ReserveHuntCommandV1) => {
    // The field flushes its already-played frames while suspending. Refusing that
    // last batch would strand a paused native scene in an artificial write error.
    if (suspended && command.type !== "field-advance") return { ok: false, message: "Reprends cet essai avant de préparer une nouvelle action." };
    const current = readSave();
    const result = runReserveHuntCommand(current, command, DEV_RESERVE_CONTEXT);
    if (result.ok) replaceSave({ ...current, ...result.update });
    return result;
  };
  const close = () => { if (exitRef.current) exitRef.current.saveAndExit(); else onClose(); };

  return <div data-dev-reserve-exercise>
    <p className={styles.notice}>Réserve temporaire : rang Élite, coque de test et 3 000 marques au départ. Le registre de stase est vide ; les captures, achats et retours restent dans cet essai. Recommencer efface cet essai.</p>
    <Suspense fallback={<p className={styles.loading} role="status">Ouverture du bureau de la Réserve…</p>}>
      <ReserveHuntCommandV1 save={save} context={DEV_RESERVE_CONTEXT} onCommand={dispatch} onClose={close} blocked={suspended} temporary
        fieldSlot={save.reserveHuntV1?.active ? <ReserveHuntFieldV2 key={save.reserveHuntV1.active.runId}
          save={save} onCommand={dispatch} onExit={onClose} onSettings={onOpenSettings}
          externallyPaused={suspended} reducedMotion={reducedMotion} exitRef={exitRef} createSceneAudio={createSceneAudio} temporary /> : null} />
    </Suspense>
  </div>;
}
