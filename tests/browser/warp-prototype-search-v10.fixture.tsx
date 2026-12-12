/** Production orbital scene + reducers. The fixture admits an owned, undocked
 * scout in Oseris and plays the OR-7 dossier through its native reducer. Only
 * this fixture's isolated localStorage key is written; campaign guards and
 * GameClient are covered by the separate campaign suite. */
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import WarpPrototypeSearchSceneV10 from "../../app/game/WarpPrototypeSearchSceneV10";
import type { SaveGame } from "../../app/game/types";
import type { WarpEpochsStateV165 } from "../../app/game/systems/warpEpochsV165";
import {
  actWarpPrototypeLeadV9, WARP_PROTOTYPE_LEAD_POSTS_V9,
  type WarpPrototypeLeadCommandV9, type WarpPrototypeLeadRecordV9,
} from "../../app/game/systems/warpPrototypeLeadV9";
import {
  actWarpPrototypeSearchV10, inspectWarpPrototypeSearchV10, isWarpPrototypeSearchSuccessorV10,
  type WarpPrototypeSearchCommandV10, type WarpPrototypeSearchContextV10, type WarpPrototypeSearchRecordV10,
} from "../../app/game/systems/warpPrototypeSearchV10";

const KEY = "qa-warp-prototype-search-v10";
const PARENT_KEY = KEY + ":parent";
const WarpEpochsPanelV165 = lazy(() => import("../../app/game/WarpEpochsPanelV165"));
interface Snapshot { ownerCreatedAt: string; hullInstanceId: string; leadRecord: WarpPrototypeLeadRecordV9; record: unknown }
function dossier(ownerCreatedAt: string, hullInstanceId: string): WarpPrototypeLeadRecordV9 {
  const context = { ownerCreatedAt, hullInstanceId, blooded: true, personalShip: true, adjutant: true };
  let record: WarpPrototypeLeadRecordV9 | null = null;
  const act = (command: WarpPrototypeLeadCommandV9) => {
    const result = actWarpPrototypeLeadV9(record, context, command);
    if (!result.accepted) throw Error(result.message);
    record = result.state;
  };
  act({ type: "start", expectedRevision: 0 });
  for (const post of WARP_PROTOTYPE_LEAD_POSTS_V9) {
    while (record!.position < post.position) act({ type: "walk", direction: 1, expectedRevision: record!.revision });
    act({ type: "observe", postId: post.id, expectedRevision: record!.revision });
  }
  while (record!.position > 0) act({ type: "walk", direction: -1, expectedRevision: record!.revision });
  act({ type: "report", conclusion: "trace-prototype", expectedRevision: record!.revision });
  return record!;
}
function initial(ownerCreatedAt = "2026-12-10T15:00:00.000Z", hullInstanceId = "hull:prototype-search-v10"): Snapshot {
  return { ownerCreatedAt, hullInstanceId, leadRecord: dossier(ownerCreatedAt, hullInstanceId), record: null };
}
function read(): Snapshot { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) as Snapshot : initial(); }
function admitted(snapshot: Snapshot): WarpPrototypeSearchContextV10 {
  return { ownerCreatedAt: snapshot.ownerCreatedAt, hullInstanceId: snapshot.hullInstanceId,
    leadRecord: snapshot.leadRecord, currentSystemId: "system-oseris", shipAvailable: true, councilAllowed: true };
}
function reverseObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseObjectKeys);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).reverse()
    .map(([key, nested]) => [key, reverseObjectKeys(nested)]));
  return value;
}

function View() {
  const [snapshot, setSnapshot] = useState(read);
  const [failure, setFailure] = useState<"before" | "after" | null>(null);
  const failureRef = useRef<"before" | "after" | null>(null);
  const beforeProtectionRef = useRef<Snapshot | null>(null);
  const [refusals, setRefusals] = useState(0);
  const [suspended, setSuspended] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [writes, setWrites] = useState(0);
  const [fork, setFork] = useState<{ beforeRevision: number; afterRevision: number; samePosition: boolean } | null>(null);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === KEY) setSnapshot(read()); };
    window.addEventListener("storage", onStorage); return () => window.removeEventListener("storage", onStorage);
  }, []);
  function persist(value: Snapshot, publish = true) {
    localStorage.setItem(KEY, JSON.stringify(value)); setWrites(count => count + 1);
    if (publish) setSnapshot(value);
  }
  function failNext(value: "before" | "after") { failureRef.current = value; setFailure(value); }
  function command(action: WarpPrototypeSearchCommandV10): boolean {
    setAttempts(count => count + 1);
    const current = read(), context = { ...admitted(current), ...(blocked ? { blockedReason: "Une autre activité réclame cette coque." } : {}) };
    const result = actWarpPrototypeSearchV10(current.record, context, action);
    if (!result.accepted) { setSnapshot(current); return false; }
    if (!isWarpPrototypeSearchSuccessorV10(current.record, result.state, context)) throw Error("Rejected fixture successor");
    const fault = failureRef.current; failureRef.current = null; setFailure(null);
    if (fault === "before") { setRefusals(count => count + 1); return false; }
    if (result.changed) persist({ ...current, record: result.state }, fault !== "after");
    else setSnapshot(current);
    if (fault === "after") { setRefusals(count => count + 1); return false; }
    return true;
  }
  function advanceElsewhere() {
    let current = read();
    for (let step = 0; step < 2; step++) {
      const record = inspectWarpPrototypeSearchV10(current.record, current.ownerCreatedAt).state;
      if (!record) return;
      const result = actWarpPrototypeSearchV10(record, admitted(current), {
        type: "fly", x: 1, y: 0, ticks: 1, expectedRevision: record.revision,
      });
      if (!result.accepted) throw Error(result.message);
      current = { ...current, record: result.state };
    }
    persist(current);
  }
  function restoreStart() {
    const current = read();
    const result = actWarpPrototypeSearchV10(null, admitted(current), { type: "start", intent: "council", expectedRevision: 0 });
    if (!result.accepted) throw Error(result.message);
    persist({ ...current, record: result.state });
  }
  function alternateAtSameRevision() {
    const current = read(), original = inspectWarpPrototypeSearchV10(current.record, current.ownerCreatedAt).state;
    if (!original) throw Error("A native journal is required for the alternate archive");
    let alternate: WarpPrototypeSearchRecordV10 | null = null;
    let changedDirection = false;
    for (const event of original.history) {
      const command: WarpPrototypeSearchCommandV10 = event.type === "fly" && !changedDirection
        ? { ...event, x: event.x === 1 ? -1 : 1, expectedRevision: alternate?.revision ?? 0 }
        : { ...event, expectedRevision: alternate?.revision ?? 0 };
      if (event.type === "fly") changedDirection = true;
      const result = actWarpPrototypeSearchV10(alternate, admitted(current), command);
      if (!result.accepted) throw Error("Native alternate archive: " + result.message);
      alternate = result.state;
    }
    if (!changedDirection || !alternate || alternate.revision !== original.revision) throw Error("The alternate archive must keep the same revision");
    setFork({ beforeRevision: original.revision, afterRevision: alternate.revision,
      samePosition: JSON.stringify(original.flight.position) === JSON.stringify(alternate.flight.position) });
    persist({ ...current, record: alternate });
  }
  function reorderArchive() {
    const current = read(), reordered = reverseObjectKeys(current.record);
    if (inspectWarpPrototypeSearchV10(reordered, current.ownerCreatedAt).status !== "valid") throw Error("Reordered native archive was not equivalent");
    persist({ ...current, record: reordered });
  }
  return <main className="qa-search-page" data-qa-owner={snapshot.ownerCreatedAt} data-qa-refusals={refusals}
    data-qa-failure={failure ?? "none"} data-qa-attempts={attempts} data-qa-writes={writes} data-qa-fork={JSON.stringify(fork)}>
    <header><p>Qualification ciblée · sortie orbitale V10</p><h1>Retrouver la signature dans Saal</h1>
      <p>La coque et le voyage vers Oseris sont admis par la recette. Le dossier OR-7 et le vol utilisent les règles de production. Cette page écrit uniquement son archive de test.</p></header>
    <details className="qa-tools"><summary>Commandes de qualification</summary><div>
      <button type="button" data-qa-refuse-before onClick={() => failNext("before")}>Refuser avant écriture</button>
      <button type="button" data-qa-refuse-after onClick={() => failNext("after")}>Écrire puis refuser la relecture</button>
      <button type="button" data-qa-advance-elsewhere onClick={advanceElsewhere}>Avancer deux pas ailleurs</button>
      <button type="button" data-qa-alternate-revision onClick={alternateAtSameRevision}>Autre trajet natif au même compteur</button>
      <button type="button" data-qa-reorder onClick={reorderArchive}>Réordonner les clés de l’archive</button>
      <button type="button" data-qa-restore-start onClick={restoreStart}>Restaurer le départ</button>
      <button type="button" data-qa-remove-record onClick={() => persist({ ...read(), record: null })}>Restaurer avant la sortie</button>
      <button type="button" data-qa-switch-owner onClick={() => persist(initial("2026-12-10T15:01:00.000Z", "hull:prototype-search-v10-next"))}>Changer de campagne</button>
      <button type="button" data-qa-switch-hull onClick={() => persist(initial(read().ownerCreatedAt, "hull:prototype-search-v10-other"))}>Changer de coque</button>
      <button type="button" data-qa-future onClick={() => {
        beforeProtectionRef.current = read(); persist({ ...read(), record: { version: 11 } });
      }}>Archive future</button>
      <button type="button" data-qa-restore-protected onClick={() => {
        if (beforeProtectionRef.current) persist(beforeProtectionRef.current);
      }}>Restaurer avant la protection</button>
      <button type="button" data-qa-invalid onClick={() => persist({ ...read(), record: { version: 10, flight: { position: { x: 99, y: 99 } } } })}>Archive altérée</button>
      <button type="button" data-qa-suspend onClick={() => setSuspended(value => !value)}>Basculer la suspension</button>
      <button type="button" data-qa-block onClick={() => setBlocked(value => !value)}>Basculer l’activité concurrente</button>
      <button type="button" data-qa-reset onClick={() => { persist(initial()); setSuspended(false); setBlocked(false); }}>Réinitialiser la recette</button>
    </div></details>
    <WarpPrototypeSearchSceneV10 record={snapshot.record} context={{ ...admitted(snapshot),
      ...(blocked ? { blockedReason: "Une autre activité réclame cette coque." } : {}) }} shipId="avpr-scout-ship"
      shipHullPaint={null} suspended={suspended} onCommand={command} />
    <details className="qa-observer"><summary>Journal de test confirmé</summary><output data-qa-record>{JSON.stringify(snapshot.record)}</output></details>
  </main>;
}
function ParentView({ initialSave }: { initialSave: SaveGame }) {
  const [save, setSave] = useState<SaveGame>(() => {
    const stored = localStorage.getItem(PARENT_KEY);
    return stored ? JSON.parse(stored) as SaveGame : initialSave;
  });
  const [suspended, setSuspended] = useState(false);
  const [leaveCount, setLeaveCount] = useState(0);
  function persist(state: WarpEpochsStateV165, clearLegacyTantalus?: boolean): boolean {
    const next: SaveGame = { ...save, warpEpochsV165: state, ...(clearLegacyTantalus ? { tantalusV164: null } : {}) };
    localStorage.setItem(PARENT_KEY, JSON.stringify(next)); setSave(next); return true;
  }
  return <main className="qa-search-page" data-qa-parent data-qa-leaves={leaveCount}>
    <header><p>Qualification du raccordement · panneau Warp réel</p><h1>Une sortie conservée dans son panneau</h1>
      <p>La campagne vient du helper natif importable. Le panneau, ses projections et ses commandes sont ceux du jeu ; le stockage de cette page reste réservé à la recette.</p></header>
    <div className="qa-tools"><button type="button" data-qa-parent-suspend onClick={() => setSuspended(value => !value)}>Basculer les réglages</button></div>
    <Suspense fallback={<p>Ouverture du panneau Warp…</p>}>
      {/* The preparation process validates this campaign's native V161 receipt;
          the real panel independently reads it to choose and bind its hull. */}
      <WarpEpochsPanelV165 save={save} shipContext={{ personalShipAvailable: true }} suspended={suspended}
        onPersist={persist} onClose={() => setLeaveCount(count => count + 1)} />
    </Suspense>
    <details className="qa-observer"><summary>Sortie confirmée dans la campagne de test</summary>
      <output data-qa-record>{JSON.stringify(save.warpEpochsV165?.prototypeSearchV10 ?? null)}</output>
      <output data-qa-parent-warp>{JSON.stringify(save.warpEpochsV165)}</output>
    </details>
  </main>;
}
if (new URLSearchParams(location.search).get("mode") === "parent") {
  void fetch("/parent-campaign.json").then(response => response.json()).then((initialSave: SaveGame) =>
    createRoot(document.getElementById("root")!).render(<ParentView initialSave={initialSave} />));
} else createRoot(document.getElementById("root")!).render(<View />);
