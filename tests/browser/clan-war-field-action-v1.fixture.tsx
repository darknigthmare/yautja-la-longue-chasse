import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ClanWarFieldActionV1, type ClanWarFieldActionKindV1 } from "../../app/game/ClanWarFieldActionV1";
import { defaultSave } from "../../app/game/save";

/** QA fixture: the real ClanWarFieldActionV1 with a default save, driven by the query string
 * (?kind=assault|front|stealth&seed=N&biome=…). Outcomes are exposed on window for the QA script. */
declare global { interface Window { __fieldActionV1: { completed: string[]; exits: number } } }
window.__fieldActionV1 = { completed: [], exits: 0 };
const query = new URLSearchParams(location.search);
function Fixture() {
  const save = useMemo(() => defaultSave("2026-12-05T08:00:00.000Z"), []);
  const [done, setDone] = useState<string | null>(null);
  const kind = (query.get("kind") ?? "assault") as ClanWarFieldActionKindV1;
  if (done) return <p data-fixture-done={done} style={{ padding: 24 }}>Table de guerre · résultat consigné : {done}</p>;
  return <div style={{ position: "fixed", inset: 0, background: "#000", overflow: "auto" }}>
    <ClanWarFieldActionV1 kind={kind} seed={Number(query.get("seed") ?? 7)} biome={query.get("biome") ?? undefined}
      regionName={query.get("region") ?? "Crête des Cendres"} enemyClanName={query.get("clan") ?? "Korthas"} save={save}
      onComplete={result => { window.__fieldActionV1.completed.push(result.outcome); setDone(result.outcome); }}
      onExit={() => { window.__fieldActionV1.exits += 1; }}/>
  </div>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
