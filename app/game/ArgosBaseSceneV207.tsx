"use client";
import { useEffect, useRef } from "react";
import { ARGOS_ROOMS } from "./systems/earthArgosEscape";
import { ARGOS_LAYOUT_V207, argosNeighbourV207, type ArgosRoomV207 } from "./systems/argosLayoutV207";
import styles from "./ArgosBaseSceneV207.module.css";

/**
 * V207 — T-CT-19A, évasion de la base ARGOS jouée sur le plan : le chasseur se déplace de salle en salle
 * au clavier (ZQSD / WASD / flèches), E agit dans la salle, C attend à couvert. Les règles restent celles
 * du moteur earthArgos (mêmes actions, même horloge de 15 s, même patrouille de la galerie).
 */
type Room = ArgosRoomV207;

export default function ArgosBaseSceneV207({ room, patrolInPassage, covered, restrained, blocked, onMove, onUse, onHide }: {
  room: Room; patrolInPassage: boolean; covered: boolean; restrained: boolean; blocked: boolean;
  onMove: (room: Room) => void; onUse: () => void; onHide: () => void;
}) {
  const cb = useRef({ room, restrained, blocked, onMove, onUse, onHide });
  useEffect(() => { cb.current = { room, restrained, blocked, onMove, onUse, onHide }; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const c = cb.current, t = e.target as HTMLElement | null;
      if (c.blocked || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      const k = e.key.toLowerCase();
      const dir = k === "arrowleft" || k === "a" || k === "q" ? [-1, 0] : k === "arrowright" || k === "d" ? [1, 0]
        : k === "arrowup" || k === "w" || k === "z" ? [0, -1] : k === "arrowdown" || k === "s" ? [0, 1] : null;
      if (dir && !c.restrained) { const next = argosNeighbourV207(c.room, dir[0], dir[1]); if (next) { e.preventDefault(); c.onMove(next); } }
      else if (k === "e") { e.preventDefault(); c.onUse(); }
      else if (k === "c" && !c.restrained) { e.preventDefault(); c.onHide(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const me = ARGOS_LAYOUT_V207[room];
  return <svg className={styles.plan} viewBox="0 0 780 300" role="img" aria-label={`Plan de la base ARGOS · ${ARGOS_ROOMS[room].label}`} data-argos-scene-v207={room}>
    {(Object.keys(ARGOS_LAYOUT_V207) as Room[]).flatMap(id => (ARGOS_ROOMS[id].links as readonly Room[]).filter(n => n > id).map(n =>
      <line key={id + n} x1={ARGOS_LAYOUT_V207[id].x} y1={ARGOS_LAYOUT_V207[id].y} x2={ARGOS_LAYOUT_V207[n].x} y2={ARGOS_LAYOUT_V207[n].y} className={styles.corridor} />))}
    {(Object.keys(ARGOS_LAYOUT_V207) as Room[]).map(id => { const p = ARGOS_LAYOUT_V207[id]; return <g key={id} transform={`translate(${p.x} ${p.y})`} className={styles.room} data-current={id === room}>
      <rect x="-70" y="-34" width="140" height="68" /><text y="-40">{ARGOS_ROOMS[id].label}</text></g>; })}
    {patrolInPassage && <g transform={`translate(${ARGOS_LAYOUT_V207.passage.x + 30} ${ARGOS_LAYOUT_V207.passage.y})`} className={styles.patrol}>
      <circle r="9" /><path d="M0 0 L-80 -30 L-80 30 Z" /></g>}
    <g className={styles.hunter} style={{ transform: `translate(${me.x - 18}px, ${me.y}px)` }} data-covered={covered} data-restrained={restrained}>
      <circle r="10" /><circle cx="-3" cy="-2" r="1.6" className={styles.laser} /><circle cx="1" cy="-4" r="1.6" className={styles.laser} /><circle cx="5" cy="-2" r="1.6" className={styles.laser} />
    </g>
    <text x="390" y="292" className={styles.hint}>ZQSD / flèches : changer de salle · E : agir · C : attendre à couvert</text>
  </svg>;
}
