/** Isolated browser fixture: production voice bank + production field reducer, no substituted audio. */
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import EarthCongoVoiceBank, { type EarthCongoVoiceBankHandle } from "../../app/game/EarthCongoVoiceBank";
import { ADJUTANT_FIELD_CONTRACTS } from "../../app/game/systems/earthFieldAdjutant";
import { advanceEarthField, createEarthFieldView, earthFieldGoal, type EarthFieldView } from "../../app/game/systems/earthFieldContracts";
import { congoCapturedFrequencyV270 } from "../../app/game/systems/earthCongoVoice";

const contract = ADJUTANT_FIELD_CONTRACTS.find(row => row.id === "T-CT-07A")!;
const storage = "qa-biomask-audio-v270";
function initial() {
  const saved = localStorage.getItem(storage);
  if (saved) return JSON.parse(saved) as EarthFieldView;
  let view = createEarthFieldView(contract);
  for (const command of [
    { kind: "move", direction: "right" }, { kind: "move", direction: "right" }, { kind: "move", direction: "down" },
    { kind: "mode", mode: "em" }, { kind: "crouch" },
  ] as const) view = advanceEarthField(contract, view, command)!;
  return view;
}

function Fixture() {
  const [view, setView] = useState(initial);
  const [blocked, setBlocked] = useState(false);
  const [reject, setReject] = useState(false);
  const [volume, setVolume] = useState(1);
  const bank = useRef<EarthCongoVoiceBankHandle>(null);
  const transmit = useRef<HTMLButtonElement>(null);
  const goal = earthFieldGoal(contract, view);
  const capture = () => {
    if (blocked) return;
    const next = advanceEarthField(contract, view, { kind: "interact" });
    const accepted = !!next && !reject;
    if (accepted && next) { localStorage.setItem(storage, JSON.stringify(next)); setView(next); }
    const frequency = congoCapturedFrequencyV270(contract.id, goal?.id, "interact", accepted);
    if (frequency) bank.current?.capture(frequency);
  };
  return <main>
    <h1>Biomasque · capture sonore</h1>
    <p>Banque vocale réelle et progression de terrain. Le refus simule l’échec de la sauvegarde.</p>
    <div className="controls">
      <button data-qa-capture disabled={blocked} onClick={capture}>Écouter la fréquence</button>
      <button data-qa-refuse aria-pressed={reject} onClick={() => setReject(value => !value)}>Refuser la sauvegarde</button>
      <button data-qa-pause aria-pressed={blocked} onClick={() => setBlocked(value => !value)}>Pause du jeu</button>
      <button data-qa-mute aria-pressed={!volume} onClick={() => setVolume(value => value ? 0 : 1)}>Couper le son</button>
      <button data-qa-next onClick={() => {
        let next = view;
        for (let i = 0; i < 3; i += 1) next = advanceEarthField(contract, next, { kind: "move", direction: "right" }) ?? next;
        setView(next);
      }}>Rejoindre la fréquence B</button>
    </div>
    <EarthCongoVoiceBank ref={bank} view={view} blocked={blocked} canTransmit={false} volume={volume}
      transmitButton={transmit} onTransmit={() => false} />
    <output data-qa-completed>{view.completed.join(",")}</output>
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
