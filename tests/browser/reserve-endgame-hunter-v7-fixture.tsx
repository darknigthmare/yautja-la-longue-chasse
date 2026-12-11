/** V7 browser recipe: production Endgame UI/reducer and articulated net motion.
 * In-memory prerequisites, one explicitly injected UI retry failure and a
 * native reducer batch are QA controls, not a persisted GameClient campaign. */
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import EndgamePanelV213 from "../../app/game/EndgamePanelV213";
import type { EarthDuelHunterPresentationV6 } from "../../app/game/EarthDuelHunterV6";
import { DEFAULT_HUNTER_APPEARANCE } from "../../app/game/save";
import type { HunterAppearance, HunterBodyMorphId, Loadout } from "../../app/game/types";
import { selectUserHunterPart, selectUserHunterVariant } from "../../app/game/userHunterVariants";
import {
  actEndgameV213, RESERVE_CAPTIVES_V213, endgameEncounterViewV213,
  type EndgameCommandV213, type EndgameContextV213, type EndgameV213,
} from "../../app/game/systems/endgameV213";
import {
  currentHuntCue, earthHuntActionLabel, earthHuntActions, earthHuntCue,
  type EarthHuntAction,
} from "../../app/game/systems/earthFieldHunts";

const OWNER = "2026-12-10T00:00:00.000Z";
const CAPTIVE = "dune-burrower" as const;
const CONTEXT: EndgameContextV213 = {
  owner: OWNER, clanLeader: true, reserveCeded: true, honor: 25_000,
  longMemory: false, successor: false, huntedOrigins: ["Serekh-9"],
};
const MORPHS: readonly HunterBodyMorphId[] = ["classic", "elder", "super", "feral", "huntress", "young"];
const KITS: Record<string, Loadout> = {
  blades: { armorId: "berserker", weaponIds: ["wristblades", "combistick"], gearIds: ["motion-sensor", "audio-decoy"] },
  caster: { armorId: "scout", weaponIds: ["smart-disc", "plasma-caster"], gearIds: ["netgun", "snare"] },
};
type Trace = { command: EndgameCommandV213; ok: boolean; message: string;
  origin: "initial-native-command" | "production-ui" | "qa-native-batch"; faultInjected?: boolean };
type Session = { state: EndgameV213; commands: Trace[] };

function initialSession(): Session {
  const command: EndgameCommandV213 = { type: "capture-start", captive: CAPTIVE, intakeRules: "reserve-v2" };
  const result = actEndgameV213(null, command, CONTEXT);
  if (!result.ok) throw new Error(result.message);
  return { state: result.state, commands: [{ command, ok: true, message: result.message, origin: "initial-native-command" }] };
}
function appearanceFor(selected: string): HunterAppearance {
  const base = structuredClone(DEFAULT_HUNTER_APPEARANCE);
  if (selected === "rhino" || selected === "rhino-bare") {
    const modular = selectUserHunterVariant(base, "series02-rhino-rider");
    return selected === "rhino-bare" ? selectUserHunterPart(modular, "mask", null) : modular;
  }
  if (selected === "assassin-proxy") return { ...base, bodyMorphId: "super", bodyBuildIdV180: "colossal", morphologyProfileIdV185: "assassin-upgrade-screen" };
  return { ...base, bodyMorphId: MORPHS.includes(selected as HunterBodyMorphId) ? selected as HunterBodyMorphId : "classic" };
}

type Snapshot = {
  scope: string; prerequisites: EndgameContextV213; state: EndgameV213; commands: Trace[];
  appearanceChoice: string; presentation: EarthDuelHunterPresentationV6;
  blocked: boolean; reducedMotion: boolean; hasBiomask: boolean; removeMaskAsset: boolean;
  faultNext: boolean; panelGeneration: number;
  view: ReturnType<typeof endgameEncounterViewV213> | null;
  cue: string | null; recommended: EarthHuntAction | null;
  actionLabels: Partial<Record<EarthHuntAction, string>>; dialogue: string | null;
};
declare global { interface Window { __reserveEndgameHunterV7?: () => Snapshot } }

function Fixture() {
  const [session, setSession] = useState(initialSession);
  const [appearanceChoice, setAppearanceChoice] = useState("classic");
  const [kit, setKit] = useState("blades");
  const [hasBiomask, setHasBiomask] = useState(true);
  const [removeMaskAsset, setRemoveMaskAsset] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [faultNext, setFaultNext] = useState(false), [panelGeneration, setPanelGeneration] = useState(0);
  const [note, setNote] = useState("");
  const presentation = useMemo<EarthDuelHunterPresentationV6>(() => {
    const appearance = appearanceFor(appearanceChoice);
    if (removeMaskAsset) appearance.biomaskId = null;
    return { name: "Chasseur de recette V7", appearance, loadout: KITS[kit],
      gauntletVariantId: "city-hunter", heavyWear: { chest: 2, biomask: 1 } };
  }, [appearanceChoice, removeMaskAsset, kit]);

  useEffect(() => {
    const observe = (): Snapshot => {
      const capture = session.state.capture;
      const view = capture ? endgameEncounterViewV213(capture.captive, capture.view) : null;
      const hunt = RESERVE_CAPTIVES_V213[CAPTIVE].hunt;
      const counter: Record<string, EarthHuntAction> = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
      const cue = view?.phase === "duel" ? currentHuntCue(hunt, view).kind : null;
      return structuredClone({
        scope: "Production EndgamePanel, EarthDuelScene and HunterRig with native reducer; declared in-memory campaign prerequisites. A separately marked UI retry failure and native reducer batching are explicitly injected QA cases. No GameClient/save writer/admission.",
        prerequisites: CONTEXT, state: session.state, commands: session.commands,
        appearanceChoice, presentation, blocked, reducedMotion, hasBiomask, removeMaskAsset, faultNext, panelGeneration,
        view, cue, recommended: view?.phase === "duel" ? (view.opening ? "strike" : counter[cue!]) : view?.phase === "decision" ? "spare" : null,
        actionLabels: view ? Object.fromEntries(earthHuntActions(view, hunt).map(action => [action, earthHuntActionLabel(hunt, action)])) : {},
        dialogue: view ? (view.phase === "duel" ? earthHuntCue(hunt, view) : view.lastEvent) : null,
      });
    };
    Object.defineProperty(window, "__reserveEndgameHunterV7", { configurable: true, value: observe });
    return () => { if (window.__reserveEndgameHunterV7 === observe) Reflect.deleteProperty(window, "__reserveEndgameHunterV7"); };
  }, [session, appearanceChoice, presentation, blocked, reducedMotion, hasBiomask, removeMaskAsset, faultNext, panelGeneration]);

  function commandFromProductionUi(command: EndgameCommandV213) {
    if (faultNext) {
      const message = "Échec de confirmation injecté pour la recette ; aucun état de rencontre modifié.";
      setFaultNext(false);
      setSession({ ...session, commands: [...session.commands,
        { command, ok: false, message, origin: "production-ui", faultInjected: true }] });
      return { ok: false, retryable: true, message };
    }
    const result = actEndgameV213(session.state, command, CONTEXT);
    setSession({ state: result.ok ? result.state : session.state,
      commands: [...session.commands, { command, ok: result.ok, message: result.message, origin: "production-ui" }] });
    return { ok: result.ok, message: result.message };
  }

  function batchNativeCommands() {
    let current = session.state;
    const commands = [...session.commands];
    for (let index = 0; index < 2; index++) {
      if (!current.capture || current.capture.view.phase !== "duel") throw new Error("The batching case requires an active native duel.");
      const view = current.capture.view, hunt = RESERVE_CAPTIVES_V213[current.capture.captive].hunt;
      const counter: Record<string, EarthHuntAction> = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
      const command: EndgameCommandV213 = { type: "capture", action: view.opening ? "strike" : counter[currentHuntCue(hunt, view).kind] };
      const result = actEndgameV213(current, command, CONTEXT);
      if (!result.ok) throw new Error(result.message);
      commands.push({ command, ok: true, message: result.message, origin: "qa-native-batch" });
      current = result.state;
    }
    setSession({ state: current, commands });
  }

  return <main className="qa-v7-main">
    <style>{`
      .qa-v7-main{max-width:980px;margin:auto;padding:16px;color:#e8efe7;font:14px/1.5 system-ui,sans-serif}
      .qa-v7-main h1{font-size:24px;margin:0 0 8px}.qa-v7-main>p{max-width:850px;color:#b9c9bd}
      .qa-v7-controls{display:flex;flex-wrap:wrap;gap:12px;padding:12px;background:#15241e;border:1px solid #3c5746;border-radius:8px}
      .qa-v7-controls label{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%}.qa-v7-controls input[type=text]{max-width:140px}
      .qa-v7-controls select,.qa-v7-controls input[type=text],.qa-v7-controls button{font:inherit;padding:5px;border:1px solid #5b775b;background:#0d1914;color:#edf2e8;border-radius:3px}
      .qa-v7-controls select{min-width:0;max-width:100%}
      .qa-v7-host{max-width:632px}.qa-v7-caption{font-size:12px;color:#aab8a7}.qa-v7-main button:disabled{opacity:.5}
      @media(max-width:600px){.qa-v7-main{padding:10px}.qa-v7-main h1{font-size:20px}.qa-v7-controls{gap:8px}}
    `}</style>
    <h1>Réserve V7 · chasseur dans la capture</h1>
    <p>Recette du panneau et du rendu de production. Les prérequis de campagne sont déclarés dans cette fixture ;
      la capture est amorcée par le réducteur natif puis jouée avec ses vraies commandes. Aucun parcours GameClient,
      aucune sauvegarde persistée ni admission en réserve ne sont certifiés ici. Un refus de confirmation peut être
      injecté pour tester la reprise de l’interface ; un autre contrôle groupe deux commandes natives dans un seul rendu.</p>
    <nav className="qa-v7-controls" aria-label="Contrôles de recette uniquement">
      <label>Corps<select data-qa-appearance value={appearanceChoice} onChange={event => setAppearanceChoice(event.target.value)}>
        {MORPHS.map(id => <option key={id} value={id}>{id}</option>)}
        <option value="assassin-proxy">Assassin · proxy déclaré</option>
        <option value="rhino">Rhino Rider · modulaire</option>
        <option value="rhino-bare">Rhino Rider · masque retiré</option>
      </select></label>
      <label>Équipement<select data-qa-kit value={kit} onChange={event => setKit(event.target.value)}>
        <option value="blades">Lames + combistick · armure lourde</option>
        <option value="caster">Disque + plasma · armure légère</option>
      </select></label>
      <label><input data-qa-mask type="checkbox" checked={hasBiomask} onChange={event => setHasBiomask(event.target.checked)} />Masque porté</label>
      <label><input data-qa-no-mask-asset type="checkbox" checked={removeMaskAsset} onChange={event => setRemoveMaskAsset(event.target.checked)} />Aucun masque sélectionné</label>
      <label><input data-qa-block type="checkbox" checked={blocked} onChange={event => setBlocked(event.target.checked)} />Actions suspendues</label>
      <label><input data-qa-reduce type="checkbox" checked={reducedMotion} onChange={event => setReducedMotion(event.target.checked)} />Mouvement réduit</label>
      <label><input data-qa-fault-next type="checkbox" checked={faultNext} onChange={event => setFaultNext(event.target.checked)} />Refuser la prochaine confirmation (QA)</label>
      <label>Note QA<input data-qa-note type="text" value={note} onChange={event => setNote(event.target.value)} /></label>
      <button data-qa-reset type="button" onClick={() => setSession(initialSession())}>Réamorcer la fixture</button>
      <button data-qa-remount type="button" onClick={() => setPanelGeneration(value => value + 1)}>Remonter le panneau, état conservé</button>
      <button data-qa-native-batch type="button" onClick={batchNativeCommands}
        disabled={blocked || faultNext || session.state.capture?.view.phase !== "duel" || session.state.capture.view.opening}>
        Grouper deux commandes natives (QA)
      </button>
    </nav>
    <div className="qa-v7-host" data-qa-production-panel>
      <EndgamePanelV213 key={panelGeneration} state={session.state} ctx={{ ...CONTEXT, hasBiomask }} disabled={blocked}
        onCommand={commandFromProductionUi} playerPresentation={presentation} reducedMotion={reducedMotion} />
    </div>
    <p className="qa-v7-caption">Le geste de filet doit suivre les commandes de capture confirmées et les os du rig natif.
      Les proportions Assassin restent un proxy anatomique déclaré. Les ressources et costumes sont des cas de recette,
      sans attribution d’équipement à une campagne utilisateur.</p>
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
