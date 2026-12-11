/** Browser fixture for the production observation scene. Rank, hull and actor
 * identity are admitted here. Real campaign transactions have separate tests. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { SaveGame } from "../../app/game/types";
import WarpPrototypeLeadSceneV9 from "../../app/game/WarpPrototypeLeadSceneV9";
import {
  actWarpPrototypeLeadV9, isWarpPrototypeLeadSuccessorV9,
  type WarpPrototypeLeadCommandV9, type WarpPrototypeLeadContextV9, type WarpPrototypeLeadRecordV9,
} from "../../app/game/systems/warpPrototypeLeadV9";

const KEY = "qa-warp-prototype-v9";
interface Snapshot { ownerCreatedAt: string; hullInstanceId: string; record: WarpPrototypeLeadRecordV9 | null }
const initial = (): Snapshot => ({ ownerCreatedAt: "2026-12-10T12:00:00.000Z",
  hullInstanceId: "hull:prototype-lead-v9", record: null });
const read = (): Snapshot => { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) as Snapshot : initial(); };
const admitted = (snapshot: Snapshot): WarpPrototypeLeadContextV9 => ({
  ownerCreatedAt: snapshot.ownerCreatedAt, hullInstanceId: snapshot.hullInstanceId,
  blooded: true, personalShip: true, adjutant: true,
});

function View({ identity }: { identity: Pick<SaveGame, "appearance" | "loadout"> }) {
  const [snapshot, setSnapshot] = useState(read);
  const [failNext, setFailNext] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const persist = (value: Snapshot) => { localStorage.setItem(KEY, JSON.stringify(value)); setSnapshot(value); };
  function command(action: WarpPrototypeLeadCommandV9): boolean {
    const current = read(), context = admitted(current);
    const result = actWarpPrototypeLeadV9(current.record, context, action);
    if (!result.accepted) return false;
    if (failNext) { setFailNext(false); setRefusals(value => value + 1); return false; }
    if (!isWarpPrototypeLeadSuccessorV9(current.record, result.state, context)) throw Error("Rejected fixture transition");
    if (result.changed) persist({ ...current, record: result.state });
    else setSnapshot(current);
    return true;
  }
  function advanceElsewhere() {
    let current = read();
    if (!current.record) return;
    for (let index = 0; index < 2; index++) {
      const result = actWarpPrototypeLeadV9(current.record, admitted(current), {
        type: "walk", direction: 1, expectedRevision: current.record!.revision,
      });
      if (!result.accepted) throw Error(result.message);
      current = { ...current, record: result.state };
    }
    persist(current);
  }
  return <main className="qa-prototype-page" data-qa-owner={snapshot.ownerCreatedAt}
    data-qa-refusals={refusals} data-qa-fail-next={String(failNext)}>
    <header><p>Qualification ciblée · première enquête du prototype</p><h1>Lire les indices et conserver le relevé</h1>
      <p>Les prérequis sont admis. La scène de production reçoit ses commandes réelles ; la sauvegarde de cette recette utilise un espace de test séparé.</p></header>
    <div className="qa-controls">
      <button type="button" data-qa-refuse-next onClick={() => setFailNext(true)}>Refuser la prochaine écriture</button>
      <button type="button" data-qa-advance-elsewhere onClick={advanceElsewhere}>Avancer deux pas dans une autre session</button>
      <button type="button" data-qa-restore-first onClick={() => {
        const current = read();
        const result = actWarpPrototypeLeadV9(null, admitted(current), { type: "start", expectedRevision: 0 });
        if (!result.accepted) throw Error(result.message);
        persist({ ...current, record: result.state });
      }}>Restaurer le début du relevé</button>
      <button type="button" data-qa-remove-record onClick={() => persist({ ...read(), record: null })}>Restaurer une archive antérieure à l’entrée</button>
      <button type="button" data-qa-switch-owner onClick={() => persist({
        ownerCreatedAt: "2026-12-10T12:01:00.000Z", hullInstanceId: "hull:prototype-lead-v9-next", record: null,
      })}>Changer de campagne de test</button>
    </div>
    <WarpPrototypeLeadSceneV9 record={snapshot.record} identity={identity} context={admitted(snapshot)} onCommand={command} />
    <output data-qa-record>{snapshot.record ? JSON.stringify(snapshot.record) : "none"}</output>
  </main>;
}
void fetch("/identity.json").then(response => response.json()).then(identity =>
  createRoot(document.getElementById("root")!).render(<View identity={identity} />));
