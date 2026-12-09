import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import QuatzaMaskCeremonyL03 from "../../app/game/QuatzaMaskCeremonyL03";
import { exportSave, parseSaveImport, writeSaveWithStatus } from "../../app/game/save";
import type { SaveGame } from "../../app/game/types";
import {
  completeQuatzaMaskCeremonyL03, type QuatzaMaskCeremonyGesture, type QuatzaMaskCeremonyResult,
} from "../../app/game/systems/quatzaMaskCeremonyL03";

/**
 * L-03 browser fixture: the real QuatzaMaskCeremonyL03 scene, the real rules
 * (completeQuatzaMaskCeremonyL03) and the real SaveGame parser/writer.
 * The ceremony-ready save is NOT seeded by hand: scripts/qa-quatza-mask-ceremony-l03.mjs
 * plays V68 -> V69 -> V90 -> Quatza-Rij triad -> presentations through the real
 * save code (as tests/quatza-mask-ceremony-l03.test.mjs does), exports it, and
 * injects the serialized archive as window.__QA_SAVE_JSON__.
 * onComplete mirrors GameClient.onQuatzaMaskCeremony (one durable write on success).
 */
declare global {
  interface Window {
    __QA_SAVE_JSON__?: string;
    __QA_COMPLETE_CALLS__?: number;
    __QA_CLOSE_CALLS__?: number;
    __QA_RESULT_SAVE_JSON__?: string | null;
    __QA_LAST_GESTURES__?: readonly QuatzaMaskCeremonyGesture[];
  }
}

function initialSave(): SaveGame {
  const raw = window.__QA_SAVE_JSON__;
  if (!raw) throw Error("L-03 QA: missing injected ceremony-ready save");
  const parsed = parseSaveImport(raw);
  if (!parsed.save) throw Error("L-03 QA: injected save refused by parser: " + parsed.failure);
  return parsed.save;
}

function Fixture() {
  const [save, setSave] = useState<SaveGame>(initialSave);
  const saveRef = useRef(save);
  const [completeCalls, setCompleteCalls] = useState(0);
  const [closeCalls, setCloseCalls] = useState(0);
  const [writes, setWrites] = useState(0);
  const [last, setLast] = useState("none");

  const onComplete = (gestures: readonly QuatzaMaskCeremonyGesture[]): QuatzaMaskCeremonyResult => {
    window.__QA_COMPLETE_CALLS__ = (window.__QA_COMPLETE_CALLS__ ?? 0) + 1;
    window.__QA_LAST_GESTURES__ = gestures;
    setCompleteCalls(x => x + 1);
    const outcome = completeQuatzaMaskCeremonyL03(saveRef.current, gestures);
    setLast(outcome.ok ? "ok" : "refused:" + outcome.message);
    if (!outcome.ok) return outcome;
    const written = writeSaveWithStatus({ ...saveRef.current, prologue: outcome.prologue }, window.localStorage);
    if (!written.persisted) return { ok: false, message: "QA write failed: " + written.failure };
    setWrites(x => x + 1);
    saveRef.current = written.save; setSave(written.save);
    window.__QA_RESULT_SAVE_JSON__ = exportSave(written.save);
    return outcome;
  };
  const onClose = () => {
    window.__QA_CLOSE_CALLS__ = (window.__QA_CLOSE_CALLS__ ?? 0) + 1;
    setCloseCalls(x => x + 1);
  };

  return <main data-testid="l03-fixture" style={{ maxWidth: 1440, margin: "auto", padding: 12 }}>
    <div data-testid="l03-fixture-state" data-complete-calls={completeCalls} data-close-calls={closeCalls}
      data-writes={writes} data-last={last} style={{ fontSize: 12, opacity: .75, marginBottom: 6 }}>
      Fixture QA L-03 — sauvegarde jouée (V68 → V69 → V90 → Quatza-Rij → présentations)
    </div>
    <QuatzaMaskCeremonyL03 save={save} onComplete={onComplete} onClose={onClose} suspended={false} />
  </main>;
}

const root = document.getElementById("root");
if (!root) throw Error("Missing L-03 test mount");
createRoot(root).render(<Fixture />);
