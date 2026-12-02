import type { WarAssaultV115, WarMissionActorV115 } from "./systems/clanWarOperationsV115";
import { warAssaultCanSeeActorV141 } from "./systems/clanWarAssaultContactV141";
import styles from "./ClanWarAssaultSignal.module.css";

type SignalState = "undetected" | "range" | "visible" | "priority" | "cloaked";
export function assaultSightReadout(assault: WarAssaultV115, ally: WarMissionActorV115, range: number, tick: number) {
  const distance = (other: WarMissionActorV115) => Math.abs(other.x - ally.x);
  const rivals = assault.actors.filter(actor => actor.side === "rival" && actor.hp > 0)
    .sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id));
  const nearest = rivals[0];
  const contacts = nearest ? rivals.filter(enemy => distance(enemy) === distance(nearest) &&
    warAssaultCanSeeActorV141(ally, enemy)) : [];
  const eligible = contacts.filter(enemy => distance(enemy) <= range);
  const order = ally.teamId ? assault.focusOrders?.[ally.teamId] : undefined;
  const priority = order && order.expiresAtTick > tick ? eligible.find(enemy => enemy.id === order.targetId) : undefined;
  let state: SignalState = "undetected";
  if (ally.assaultCloak?.active) state = "cloaked";
  else if (priority) state = "priority";
  else if (eligible.length) state = "visible";
  else if (contacts.length) state = "range";
  return { state, eligible, target: priority ?? eligible[0] };
}

const signalLabels: Record<SignalState, string> = {
  undetected: "Aucun contact en ligne de vue",
  range: "Contact hors portée",
  visible: "Ligne de vue dégagée",
  priority: "Tir prioritaire engagé",
  cloaked: "Camouflage actif · tir suspendu",
};
export function ClanWarAssaultSignal({ state, target, team }: {
  state: SignalState; target?: WarMissionActorV115; team: string;
}) {
  return <div className={styles.readout} data-assault-sight={state}>
    <span className={styles.signal} aria-hidden="true" style={{ backgroundImage: `url(/game/interface/v208/assault/${state}.webp)` }}/>
    <span><small>{team}</small><strong>{signalLabels[state]}</strong></span>
    {target && (state === "visible" || state === "priority") && <span className={styles.target}>{target.unitId}</span>}
  </div>;
}
