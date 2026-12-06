"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import styles from "./LastLooksRope.module.css";

type Position = { across: number; depth: number };
type Move = "lower" | "raise" | "left" | "right";
const start: Position = { across: 1, depth: 1 };
const lip = { across: 3, depth: 4 };
const moves: Record<Move, Position> = {
  lower: { across: 0, depth: 1 }, raise: { across: 0, depth: -1 },
  left: { across: -1, depth: 0 }, right: { across: 1, depth: 0 },
};
const keyMoves: Record<string, Move> = {
  ArrowDown: "lower", ArrowUp: "raise", ArrowLeft: "left", ArrowRight: "right",
};

const heights = [
  "Au perchoir", "Sous le perchoir", "Juste au-dessus du rebord", "À hauteur du rebord",
  "Juste sous le rebord", "Au bout du brin",
];
const offsets = [
  "à gauche de l’ancre", "à l’aplomb de l’ancre", "entre l’ancre et le rebord",
  "à l’aplomb du bord extérieur", "à l’aplomb du milieu de la dalle",
];

function onShelf(p: Position) {
  return p.depth === lip.depth && p.across >= lip.across;
}

function footing(p: Position) {
  if (onShelf(p)) return "La pointe du pied touche la bande blanche. La corde porte encore ton poids.";
  if (p.depth > lip.depth) return "Tu es sous le surplomb. La tranche blanche est au-dessus de ton épaule, à droite.";
  if (p.depth === lip.depth) return "Tes pieds sont à hauteur des stries. Le bord est encore à droite.";
  if (p.across >= lip.across) return "Tu es au-dessus du rebord. Les stries claires passent sous tes pieds.";
  return "Le brin est tendu. Le rebord blanc apparaît plus bas, sur ta droite.";
}

function advance(p: Position, move: Move): { position: Position; report: string } {
  const delta = moves[move];
  const next = { across: p.across + delta.across, depth: p.depth + delta.depth };
  if (next.depth < 1) return { position: p, report: "Le harnais rejoint l’ancre de départ. La corde est reprise jusqu’au perchoir." };
  if (next.depth > 6) return { position: p, report: "Le brin de réserve se tend. La dernière prise blanche est plus haut." };
  if (next.across < 0 || next.across > 4) return { position: p, report: "Tes griffes rencontrent la paroi pleine. Tu restes sur ton dernier appui." };
  if (next.depth > lip.depth && next.across >= lip.across) {
    const report = onShelf(p) ? "La pierre porte déjà ton pied. Rendre du mou laisse le harnais au même endroit."
      : "Ta main bute sous la lèvre de pierre. Reprends de la corde pour en atteindre le dessus.";
    return { position: p, report };
  }
  return { position: next, report: footing(next) };
}

const width = 340, height = 180;
const screenX = (across: number) => 54 + across * 46;
const screenY = (depth: number) => 32 + depth * 19;

function drawProfile(canvas: HTMLCanvasElement, p: Position) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const backdrop = ctx.createLinearGradient(10, 0, width, height);
  backdrop.addColorStop(0, "#252e2c"); backdrop.addColorStop(.68, "#151d1f"); backdrop.addColorStop(1, "#0a1113");
  ctx.fillStyle = backdrop; ctx.fillRect(0, 0, width, height);
  function line(points: number[][], color: string, thickness: number, fill = false) {
    if (!ctx) return;
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    if (fill) { ctx.closePath(); ctx.fillStyle = color; ctx.fill(); }
    else { ctx.strokeStyle = color; ctx.lineWidth = thickness; ctx.stroke(); }
  }
  const edgeX = screenX(lip.across) - 18, edgeY = screenY(lip.depth);
  line([[0, 0], [147, 0], [132, 11], [97, 13], [71, 19], [51, 19], [40, 35], [29, 56], [16, 74], [20, 117], [0, 150]], "#40453d", 0, true);
  line([[width, 18], [309, 40], [306, 66], [288, 84], [273, 102], [232, edgeY], [edgeX, edgeY], [edgeX - 2, edgeY + 6], [196, 122], [209, 144], [202, 163], [192, height], [width, height]], "#49463b", 0, true);
  line([[edgeX, edgeY + 2], [207, edgeY + 1], [244, edgeY + 2], [272, 104]], "#e1dac0", 2.8);
  line([[edgeX + 10, edgeY + 6], [215, edgeY + 8], [242, edgeY + 6]], "#c7c4a8", 1.5);
  line([[205, 131], [229, 137], [263, 131], [288, 138]], "#676150", 1);
  line([[213, 153], [247, 157], [267, 149], [302, 153]], "#686351", 1);
  const x = screenX(p.across), y = screenY(p.depth);
  const anchor = [screenX(start.across), 15];
  line([[anchor[0] - 19, 13], anchor, [anchor[0] + 5, 7]], "#c7b088", 3);
  line([anchor, [x, y - 8]], "#131a18", 4);
  line([anchor, [x, y - 8]], "#d4b770", 1.8);
  ctx.beginPath(); ctx.ellipse(x, y - 6, 5, 6, -.4, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffe2a0"; ctx.lineWidth = 2.8; ctx.stroke();
  line([[x + 3, y - 3], [x + 7, y], [x + 11, y - 1]], "#f2d9a5", 2);
}

export function LastLooksRope({ onReached }: { onReached: () => void }) {
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState({ position: start, report: footing(start) });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => { if (canvas.current) drawProfile(canvas.current, state.position); }, [state.position]);

  function move(direction: Move) {
    setState(current => advance(current.position, direction));
  }

  function keyboard(event: KeyboardEvent<HTMLFieldSetElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = keyMoves[event.key];
    if (direction) { event.preventDefault(); move(direction); }
  }

  function grab(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * width / bounds.width;
    const y = (event.clientY - bounds.top) * height / bounds.height;
    if (Math.hypot(x - screenX(state.position.across), y - screenY(state.position.depth) + 6) > 25) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function trace(event: PointerEvent<HTMLCanvasElement>) {
    const grip = drag.current;
    if (!grip || grip.id !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const pitchX = bounds.width * 46 / width, pitchY = bounds.height * 19 / height;
    const dx = (event.clientX - grip.x) / pitchX, dy = (event.clientY - grip.y) / pitchY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.65) return;
    // Process the dominant axis one foothold at a time, even on short, fast swipes.
    const horizontal = Math.abs(dx) > Math.abs(dy);
    const distance = horizontal ? dx : dy;
    const count = Math.min(6, Math.max(1, Math.round(Math.abs(distance))));
    const direction = horizontal ? (dx > 0 ? "right" : "left") : (dy > 0 ? "lower" : "raise");
    for (let i = 0; i < count; i++) move(direction);
    if (horizontal) grip.x += Math.sign(distance) * count * pitchX;
    else grip.y += Math.sign(distance) * count * pitchY;
  }

  function testFooting() {
    if (onShelf(state.position)) onReached();
    else setState(current => ({ ...current, report: "Ton pied cherche la pierre dans le vide. Le harnais reste en charge. " + footing(current.position) }));
  }

  return <fieldset className={styles.rope} onKeyDown={keyboard} aria-describedby={id + "-help"}>
    <legend>Sur la corde de Vaï</legend>
    <p id={id + "-help"}>Vaï assure ta descente. Rends de la corde à main ouverte, comme Odrek. Traverse jusqu’au rebord strié, puis éprouve-le du pied. Déplace la boucle sur la coupe ou utilise les boutons. Lorsqu’un bouton a le focus, les flèches du clavier règlent la hauteur et le déplacement latéral.</p>
    <canvas ref={canvas} width={width * 2} height={height * 2} aria-hidden="true" onPointerDown={grab}
      onPointerMove={trace} onLostPointerCapture={() => { drag.current = null; }} />
    <div className={styles.controls}>
      <button type="button" onClick={() => move("raise")}>↑ Reprendre la corde</button>
      <button type="button" onClick={() => move("lower")}>↓ Rendre de la corde</button>
      <button type="button" onClick={() => move("left")}>← Traverser à gauche</button>
      <button type="button" onClick={() => move("right")}>Traverser à droite →</button>
    </div>
    <p className={styles.report} role="status" aria-atomic="true">
      <strong>{heights[state.position.depth - 1]}, {offsets[state.position.across]}.</strong>{" "}{state.report}
    </p>
    <button type="button" onClick={testFooting}>Porter ton poids sur l’appui</button>
  </fieldset>;
}
