import { useId, useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import {
  WARP_BRANCH_ENCOUNTERS, WARP_ENCOUNTER_MAX_INTEGRITY, WARP_ENCOUNTER_MAX_HP, WARP_ENCOUNTER_MOVES,
  warpEncounterAllows, warpEncounterView,
  type WarpEncounterAction, type WarpEncounterBranch, type WarpEncounterRecord,
} from "./systems/warpBranchEncounterV165";
import shared from "./WarpFjordScene.module.css";
import harbor from "./WarpHarborScene.module.css";
import plains from "./WarpPlainsScene.module.css";
import airfield from "./WarpAirfieldScene.module.css";
import cove from "./WarpGreybackScene.module.css";
import styles from "./WarpBranchEncounterV165.module.css";

const settings = {
  "W-03": harbor.terrain, "W-04": plains.terrain, "W-05": airfield.hangar, "W-GB": cove.terrain,
};

const terrainFloor = "18%";
const airLanes = ["Altitude basse", "Altitude médiane", "Altitude haute"] as const;
const groundLanes = ["Flanc gauche", "Voie centrale", "Flanc droit"] as const;
const lanes = [0, 1, 2] as const;
const commandLabels = {
  air: { lower: "Descendre", raise: "Monter", guard: "Virer en protection", attack: "Tirer" },
  ground: { lower: "Déborder à gauche", raise: "Déborder à droite", guard: "Tenir la garde", attack: "Riposter" },
};

export default function WarpBranchEncounterV165({ branch, identity, record, onAction, onRetreat }: {
  branch: WarpEncounterBranch;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  record?: WarpEncounterRecord;
  onAction(action: WarpEncounterAction): void;
  onRetreat(): void;
}) {
  const heading = useId();
  const entry = WARP_BRANCH_ENCOUNTERS[branch];
  const view = warpEncounterView(branch, record);
  const [position, setPosition] = useState(() => view.phase === "approach" ? 0 : entry.position + Number(view.phase === "return"));
  const [facing, setFacing] = useState<-1 | 1>(view.phase === "return" || view.phase === "retreat" ? -1 : 1);
  const air = branch === "W-05";
  const laneLabels = air ? airLanes : groundLanes;
  const labels = commandLabels[air ? "air" : "ground"];
  const limit = entry.position + 1;
  const fight = view.phase === "fight";
  const markerAt = view.phase === "recover" ? limit : entry.position;
  const walkLimit = view.phase === "approach" ? entry.position : limit;
  const mainAction: WarpEncounterAction | null =
    view.phase === "approach" ? { kind: "engage", at: position } :
    view.phase === "recover" ? { kind: "recover", at: position } :
    view.phase === "return" ? { kind: "return", at: position } : null;
  const mainLabel = view.phase === "approach" ? (air ? "Décoller vers la trouée" : "Engager le duel") :
    view.phase === "recover" ? "Prendre le trophée" : "Sceller le trophée à bord";
  const tacticalInstruction = view.warning
    ? "Attaque annoncée · " + view.danger.map(lane => laneLabels[lane]).join(", ") + ". Quitte la zone ou protège-toi."
    : "Ouverture · " + laneLabels[view.target] + ". Place-toi dans cette voie pour frapper.";
  const instruction = {
    approach: entry.approach,
    fight: tacticalInstruction,
    recover: entry.surrender,
    return: "Regagne l’ancre Warp à pied pour sceller le trophée.",
    retreat: "L’affrontement est perdu. Regagne l’ancre Warp pour te replier.",
    complete: "Le trophée est à bord.",
  }[view.phase];

  const left = (at: number) => 10 + at * 80 / limit + "%";
  function walk(delta: -1 | 1) {
    setFacing(delta);
    setPosition(previous => Math.max(0, Math.min(walkLimit, previous + delta)));
  }

  function command(move: typeof WARP_ENCOUNTER_MOVES[number]) {
    const action = { kind: "move", move } as const;
    if (warpEncounterAllows(branch, record, action)) onAction(action);
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (!fight) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      walk(event.key === "ArrowLeft" ? -1 : 1);
      return;
    }
    const leftOrDown = air ? "ArrowDown" : "ArrowLeft";
    const rightOrUp = air ? "ArrowUp" : "ArrowRight";
    const input = event.key.toLowerCase();
    const move = event.key === leftOrDown ? "lower" : event.key === rightOrUp ? "raise"
      : input === "g" ? "guard" : input === "f" ? "attack" : null;
    if (move) {
      event.preventDefault();
      command(move);
    }
  }

  return <article className={shared.scene} aria-labelledby={heading} data-warp-encounter={branch}
    data-encounter-phase={view.phase} data-encounter-position={position} data-encounter-lane={view.lane}
    data-encounter-turn={view.turn} data-encounter-integrity={view.integrity} data-encounter-hp={view.hp}>
    <h4 id={heading}>{entry.title}</h4>
    <p>{entry.opponent}</p>
    <p role="status" data-encounter-warning={fight && view.warning}>{instruction}</p>
    <div className={shared.terrain + " " + settings[branch] + " " + styles.terrain} role="group"
      aria-label={fight && air ? "Couloirs de la trouée" : entry.location}
      data-encounter-air={fight && air} tabIndex={0} onKeyDown={handleKey}>
      {fight ? <div className={styles.arena} data-air={air}>
        {lanes.map(lane => <div className={styles.lane} key={lane} data-lane={lane}
          data-target={!view.warning && view.target === lane} data-danger={view.warning && view.danger.includes(lane)}>
          <span>{laneLabels[lane]}</span>
          {view.target === lane && <strong className={styles.opponent} data-craft={air}>{air ? "Patrouille" : "Champion"}</strong>}
          {view.lane === lane && <strong className={styles.player} data-craft={air}>{air ? "Module" : "Chasseur"}</strong>}
        </div>)}
      </div> : <>
        <div aria-hidden="true" className={shared.track} style={{ left: left(0), right: "10%", bottom: terrainFloor }} />
        <span className={shared.landmark} style={{ left: left(0), bottom: terrainFloor }} data-near={position === 0}>Ancre Warp</span>
        <span className={shared.landmark} style={{ left: left(markerAt), bottom: terrainFloor }}
          data-near={position === markerAt}>{view.phase === "recover" ? "Trophée" : entry.location}</span>
        <WarpWalker identity={identity} position={position} facing={facing} limit={limit} floor={terrainFloor} inset={10} lightLoadout />
      </>}
    </div>
    {fight && <div className={styles.status}>
      <span>{air ? "Intégrité du module" : "Garde du chasseur"} <meter min={0} max={WARP_ENCOUNTER_MAX_INTEGRITY}
        value={view.integrity} aria-label={air ? "Intégrité du module" : "Garde du chasseur"} /> {view.integrity}/{WARP_ENCOUNTER_MAX_INTEGRITY}</span>
      <span>Champion <meter min={0} max={WARP_ENCOUNTER_MAX_HP} value={view.hp} aria-label="Endurance du champion" /> {view.hp}/{WARP_ENCOUNTER_MAX_HP}</span>
    </div>}
    <div className={shared.actions} role="group" aria-label={fight ? "Commandes de l’affrontement" : "Déplacements et gestes"}>
      {fight ? WARP_ENCOUNTER_MOVES.map(move => <button type="button" key={move} data-encounter-move={move}
        disabled={!warpEncounterAllows(branch, record, { kind: "move", move })}
        onClick={() => command(move)}>{labels[move]}</button>) : <>
        <button type="button" data-encounter-walk="left" disabled={position === 0} onClick={() => walk(-1)}>Marcher à gauche</button>
        <button type="button" data-encounter-walk="right" disabled={position >= walkLimit} onClick={() => walk(1)}>Marcher à droite</button>
        {mainAction && <button type="button" data-encounter-action={mainAction.kind}
          disabled={!warpEncounterAllows(branch, record, mainAction)} onClick={() => onAction(mainAction)}>{mainLabel}</button>}
        {view.phase === "retreat" && <button type="button" data-encounter-action="retreat"
          disabled={position !== 0} onClick={onRetreat}>Franchir la fenêtre en retrait</button>}
      </>}
    </div>
  </article>;
}
