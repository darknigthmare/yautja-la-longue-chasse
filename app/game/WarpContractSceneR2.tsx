import { useId, type KeyboardEvent } from "react";
import {
  canPlayWarpContract, warpContractBlocked, warpContractCover, warpContractDanger,
  warpContractRoute, warpContractView, WARP_CONTRACT_LENGTH,
  type WarpContractOrder, type WarpContractRun,
} from "./systems/warpContractsR2";
import styles from "./WarpContractSceneR2.module.css";

const lanes = [0, 1, 2] as const;
const columns = Array.from({ length: WARP_CONTRACT_LENGTH }, (_, index) => index);
const movement = [
  { order: "back", label: "Reculer" }, { order: "up", label: "Monter d’une voie" },
  { order: "down", label: "Descendre d’une voie" }, { order: "forward", label: "Avancer" },
] as const;
const keys: Partial<Record<string, WarpContractOrder>> = {
  ArrowRight: "forward", ArrowLeft: "back", ArrowUp: "up", ArrowDown: "down", " ": "wait",
  c: "cover", e: "inspect", Enter: "return",
};

export default function WarpContractSceneR2({ run, onOrder }: {
  run: WarpContractRun;
  onOrder: (order: WarpContractOrder) => void;
}) {
  const title = useId();
  const field = useId();
  const view = warpContractView(run);
  const route = warpContractRoute(run);
  if (!view) return null;
  const next = route.posts[view.observations];
  const allowed = (order: WarpContractOrder) => canPlayWarpContract(run, view, order);
  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const order = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (event.altKey || event.ctrlKey || event.metaKey || !order) return;
    event.preventDefault();
    if (allowed(order)) onOrder(order);
  }
  const retreat = view.phase === "retreat";
  return <article className={styles.contract} data-warp-contract={run.branch} data-warp-contract-serial={run.serial}
    data-warp-contract-position={view.x + ":" + view.lane} data-warp-contract-observations={view.observations}
    data-warp-contract-turn={view.turn} data-warp-contract-phase={view.phase} aria-labelledby={title}>
    <h4 id={title}>{route.title}</h4>
    <p id={field}>◆ Repère · ◈ Couvert · ! Exposition au prochain geste · ⌂ Ancre</p>
    <div className={styles.board} data-branch={run.branch} tabIndex={0} role="group"
      aria-label="Terrain du contrat Warp" aria-describedby={field} onKeyDown={handleKey}>
      {lanes.map(lane => <div className={styles.lane} key={lane}>
        <span className={styles.laneName}>{route.lanes[lane]}</span>
        <div className={styles.cells} aria-hidden="true">{columns.map(x => {
          const point = { x, lane };
          const blocked = warpContractBlocked(run, point);
          const shelter = warpContractCover(run, point) && !blocked;
          const danger = warpContractDanger(run, view, point);
          const current = view.x === x && view.lane === lane;
          const objective = next?.x === x && next.lane === lane;
          const portal = x === 0 && lane === 1;
          return <span key={x} className={styles.cell} data-blocked={blocked} data-danger={danger}
            data-occupied={current} data-cover={shelter} title={route.lanes[lane] + ", pas " + x}>
            {current ? "●" : objective ? "◆" : portal ? "⌂" : blocked ? "╳" : danger ? "!" : shelter ? "◈" : "·"}
          </span>;
        })}</div>
      </div>)}
    </div>
    <p className={styles.state} role="status">
      {route.lanes[view.lane]}, pas {view.x}. {view.covered ? "Posture basse." : "Posture haute."} Expositions {view.exposure}/2.
      {retreat ? " Passage compromis. Utilise le retour réservé." : next
        ? " " + next.label + " · " + route.lanes[next.lane] + ", pas " + next.x + (view.observations === 1 ? ", à couvert." : ".")
        : " Les deux traces sont relevées. Reviens à l’ancre."}
    </p>
    <div className={styles.actions}>
      {movement.map(({ order, label }) => <button type="button" key={order} disabled={!allowed(order)}
        data-warp-contract-order={order} onClick={() => onOrder(order)}>{label}</button>)}
      <button type="button" disabled={!allowed("wait")} data-warp-contract-order="wait" onClick={() => onOrder("wait")}>Attendre</button>
      <button type="button" aria-pressed={view.covered} disabled={!allowed("cover")} data-warp-contract-order="cover"
        onClick={() => onOrder("cover")}>{view.covered ? "Se relever" : "Se baisser"}</button>
      <button type="button" disabled={!allowed("inspect")} data-warp-contract-order="inspect" onClick={() => onOrder("inspect")}>Relever la trace</button>
      <button type="button" disabled={!allowed("return")} data-warp-contract-order="return" onClick={() => onOrder("return")}>Franchir l’ancre</button>
    </div>
  </article>;
}
