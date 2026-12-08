import { useState } from "react";
import { createRoot } from "react-dom/client";
import HomeworldOpenWorldV225, { type OpenTravelCommitResultV229, type OpenWorldExitV225 } from "../../app/game/HomeworldOpenWorldV225";
import * as W from "../../app/game/systems/homeworldOpenWorldV225";
import { normalizeWildsV229, settleWildsV229 } from "../../app/game/systems/homeworldWildsV229";

const OWNER = "2026-12-05T00:00:00.000Z";
const scenario = new URLSearchParams(location.search).get("scenario") ?? "capture";
const companions: W.OpenCompanionV225[] = scenario === "hound"
  ? [{ kind: "hound", id: "breche", name: "Brèche", bond: 80 }] : [];

/** Capture/collapse/hazard are prepared encounters; the hound starts naturally at the Forges. */
function prepare(): W.OpenWorldStateV225 {
  const state = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227, { companions, net: true, rulesVersion: 2 });
  if (scenario === "hound") return state;
  const key = scenario === "hazard" ? "verre-fouisseur-1" : "piliers-traqueur-1";
  const definition = W.enemyDefV227(key), home = W.lifeAnchorV227(definition.region, definition.at);
  const enemy: W.OpenWorldStateV225["enemies"][string] = {
    ...state.enemies[key], x: home.x + 100, y: home.y, hp: 5, phase: "retreat", cool: 2,
  };
  Object.assign(state, { x: enemy.x + 30, y: enemy.y, enemies: { [key]: enemy } });
  if (scenario === "collapse") {
    Object.assign(state, W.lifePoiPositionV227("piliers-branches"), { health: 1, hitCooldownLife: 1 });
    Object.assign(enemy, { x: state.x + 20, y: state.y, hp: 10, phase: "attack", cool: 0 });
  } else if (scenario === "hazard") {
    Object.assign(state, { x: home.x + 130, y: home.y, health: .001, tick: 900 });
    Object.assign(enemy, { x: home.x + 100, y: home.y });
  }
  return state;
}

interface BrowserResult {
  scenario: string;
  exit: OpenWorldExitV225;
  replay: { houndKills: number; order: string | null; bond: number; journalValid: boolean; reloaded: boolean; duplicateRefused: boolean } | null;
}
declare global { interface Window { __cultureOpenworldRead: () => BrowserResult | null } }
window.__cultureOpenworldRead = () => null;

function App() {
  const [started, setStarted] = useState(false), [stopped, setStopped] = useState(false);
  const [initial] = useState(prepare), [result, setResult] = useState<BrowserResult | null>(null);
  function leave(exit: OpenWorldExitV225): OpenTravelCommitResultV229 {
    let replay: BrowserResult["replay"] = null;
    if (scenario === "hound") {
      const end = W.replayOpenTravelV227(W.OPEN_FOOT_ID_V227, { energy: 100, condition: 100 }, exit.setup, exit.segments);
      const report = settleWildsV229(null, OWNER, "browser-hound-001", end, { reserveCeded: false })!;
      const restored = normalizeWildsV229(JSON.parse(JSON.stringify(report.state)), OWNER);
      replay = { houndKills: end.hound?.down.length ?? 0, order: end.hound?.order ?? null, bond: report.houndBond,
        journalValid: W.validTravelSetupV227(exit.setup) && W.validTravelSegmentsV227(exit.segments),
        reloaded: JSON.stringify(restored) === JSON.stringify(report.state),
        duplicateRefused: settleWildsV229(restored, OWNER, "browser-hound-001", end, { reserveCeded: false }) === null };
    }
    const next = { scenario, exit, replay };
    window.__cultureOpenworldRead = () => next;
    setResult(next); setStopped(true);
    return { status: "accepted" };
  }
  return <>
    <h1>Recette de la traversée</h1>
    <p>{scenario === "hound" ? "Départ réel des Forges, chien de lien 80." : "Rencontre préparée pour vérifier le contrôle clavier du composant réel."}</p>
    {!started && <button type="button" onClick={() => setStarted(true)}>Démarrer la scène</button>}
    <HomeworldOpenWorldV225 modelId={W.OPEN_FOOT_ID_V227} companions={companions} expeditions={{}} net
      initialState={initial} suspended={!started || stopped}
      onEnterRegion={() => ({ status: "gate-refused", message: "Accès refusé pour cette scène préparée." })} onExit={leave} />
    {result && <pre data-return="true">{JSON.stringify({ kills: result.exit.kills, houndKills: result.exit.houndKills,
      orders: result.exit.setup.houndOrders, replay: result.replay }, null, 2)}</pre>}
  </>;
}
createRoot(document.getElementById("root")!).render(<App />);
