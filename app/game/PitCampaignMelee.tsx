"use client";

import { useEffect, useRef, useState } from "react";
import type { PitPersonalFighterPropV147 } from "./PitPersonalFighterCardV147";
import { drawPitArenaBackdrop, loadPitArenaArt } from "./pitArenaRendering";
import { drawPitCombatBitmapFighter, getPitCombatBitmapFighterArtStatus, loadPitCombatBitmapArt } from "./pitCombatBitmapArt";
import { drawPitPersonalFighterV147, isPitPersonalFighterArtReadyV147, loadPitPersonalFighterArtV147 } from "./pitPersonalFighterRenderingV147";
import { mergeInputs, readGamepad } from "./systems/pitPlayerInputs";
import { pitInputFromControlCodes, type ControlBindings } from "./systems/controlBindings";
import type { PitCampaignRival } from "./systems/pitCampaignCareer";
import { createCampaignMelee, stepCampaignMelee } from "./systems/pitCampaignMelee";
import { PIT_ARENAS, PIT_FIGHTERS } from "./systems/pitCombat";
import styles from "./PitCampaignMelee.module.css";

const buttons = [
  ["Gauche", "pit.p1MoveLeft"], ["Droite", "pit.p1MoveRight"], ["Saut", "pit.p1Jump"],
  ["Garde", "pit.p1GuardHigh"], ["Rapide", "pit.p1AttackLight"], ["Moyen", "pit.p1AttackMedium"],
  ["Lourd", "pit.p1AttackHeavy"], ["Technique", "pit.p1AttackTechnique"],
] as const;

interface Props {
  rivals: readonly PitCampaignRival[];
  personal: PitPersonalFighterPropV147;
  controlBindings: ControlBindings;
  highContrast: boolean;
  onResult: (won: boolean) => void;
  onExit: () => void;
}

export default function PitCampaignMelee({ rivals, personal, controlBindings, highContrast, onResult, onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held = useRef(new Set<string>());
  const [paused, setPaused] = useState(false);
  const pauseRef = useRef(false);
  const [message, setMessage] = useState("Chargement des combattants…");
  const [retry, setRetry] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [health, setHealth] = useState<number[]>([]);
  const resultRef = useRef(onResult);
  useEffect(() => { resultRef.current = onResult; }, [onResult]);
  const arena = PIT_ARENAS[rivals[0].stageId];
  // Return stable IDs even if a campaign save refresh replaces the view models.
  const [a, b, c] = rivals.map(rival => rival.id);
  const arenaId = arena.id;
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    const controller = new AbortController();
    const { signal } = controller;
    const keys = held.current;
    const mapped = new Set<string>(buttons.flatMap(([, action]) => controlBindings[action]));
    for (const key of [...controlBindings["pit.p1GuardLow"], ...controlBindings["pit.p1MoveDown"]]) mapped.add(key);
    let handle = 0;
    function setPause(value: boolean) {
      pauseRef.current = value;
      keys.clear();
      setPaused(value);
    }
    function keyDown(event: KeyboardEvent) {
      if (event.code === "Escape" && !event.repeat) { event.preventDefault(); setPause(!pauseRef.current); }
      if (!mapped.has(event.code) || pauseRef.current) return;
      event.preventDefault();
      keys.add(event.code);
    }
    function keyUp(event: KeyboardEvent) { keys.delete(event.code); }
    const blur = () => setPause(true);
    const visibility = () => { if (document.hidden) blur(); };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    setReady(false); setFailed(false); setPause(false); setMessage("Chargement des combattants…"); setHealth([]);
    const state = createCampaignMelee([a, b, c], arenaId);
    const all = [state.player, ...state.rivals];
    const camera = { arenaId, frame: 0, mode: "fixed" as const, centerX: arena.width / 2, centerY: arena.height / 2, zoom: 1, targetZoom: 1 };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Promise.all([
      loadPitArenaArt(arenaId, { signal }), loadPitPersonalFighterArtV147(),
      loadPitCombatBitmapArt([a, b, c], { signal }),
    ]).then(([background, avatar, opponents]) => {
      if (signal.aborted) return;
      if (!isPitPersonalFighterArtReadyV147(avatar) || state.rivals.some(r =>
        ["missing", "loading"].includes(getPitCombatBitmapFighterArtStatus(opponents, r.fighter)))) {
        throw Error("Impossible de charger les combattants.");
      }
      setReady(true); setMessage("");
      let previous = 0, budget = 0, lastHealth = "";
      function frame(now: number) {
        if (signal.aborted || !ctx || !canvas) return;
        const elapsed = previous ? Math.min(80, now - previous) : 0;
        previous = now;
        if (!pauseRef.current) budget += elapsed;
        while (budget >= 1000 / 60 && !state.outcome) {
          const pad = navigator.getGamepads?.().find(gamepad => gamepad?.connected) ?? null;
          stepCampaignMelee(state, mergeInputs(pitInputFromControlCodes(1, keys, controlBindings), readGamepad(pad)));
          budget -= 1000 / 60;
        }
        camera.frame = state.scene.frame;
        ctx.fillStyle = arena.palette.sky;
        ctx.fillRect(0, 0, arena.width, arena.height);
        drawPitArenaBackdrop(ctx, state.scene, camera, background, { highContrast, reducedMotion });
        for (const [i, actor] of all.entries()) {
          const f = actor.fighter;
          if (!f.health) continue;
          const top = arena.groundY - f.y - PIT_FIGHTERS[f.definitionId].bodyHeight;
          if (i === 0) drawPitPersonalFighterV147(ctx, avatar, f, state.scene.frame, arena.groundY, personal.appearance, { highContrast });
          else drawPitCombatBitmapFighter(ctx, opponents, f, arena.groundY, { highContrast, simulationFrame: state.scene.frame, reducedMotion });
          if (i === 0 && f.phase === "active" && f.action?.attack === "technique") {
            const emitterY = top + 37;
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#a3eaff";
            ctx.beginPath();
            ctx.moveTo(f.x + 18 * f.facing, emitterY);
            ctx.lineTo(f.x + 290 * f.facing, emitterY);
            ctx.stroke();
          }
          ctx.textAlign = "center";
          ctx.font = "bold 16px sans-serif";
          ctx.fillStyle = "#101616";
          ctx.fillRect(f.x - 19, top - 27, 38, 21);
          ctx.fillStyle = i === 0 ? "#b4f7da" : "#ffe0a4";
          ctx.fillText(i === 0 ? "J1" : String(i), f.x, top - 11);
          if (state.scene.frame - actor.lastImpact < 8 || (i > 0 && f.phase === "startup")) {
            ctx.lineWidth = 3;
            ctx.strokeStyle = f.phase === "startup" ? "#ffbf60" : "#e9fff2";
            ctx.beginPath();
            ctx.arc(f.x, top + 32, 28, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        const values = all.map(actor => Math.ceil(100 * actor.fighter.health / actor.maxHealth));
        if (lastHealth !== values.join(",")) { lastHealth = values.join(","); setHealth(values); }
        if (state.outcome) { resultRef.current(state.outcome === "victory"); return; }
        handle = requestAnimationFrame(frame);
      }
      handle = requestAnimationFrame(frame);
    }).catch(() => {
      if (!signal.aborted) { setMessage("La mêlée n’a pas pu charger ses combattants."); setFailed(true); }
    });
    return () => {
      controller.abort(); cancelAnimationFrame(handle); keys.clear();
      window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur); document.removeEventListener("visibilitychange", visibility);
    };
  }, [a, b, c, arenaId, arena, personal.appearance, controlBindings, highContrast, retry]);

  function togglePause() {
    held.current.clear();
    pauseRef.current = !pauseRef.current;
    setPaused(pauseRef.current);
  }

  return <section className={styles.melee} aria-label="Mêlée de carrière" data-pit-campaign-melee>
    <header><h2>Trois contre un</h2><span>{arena.name}</span>
      <button type="button" disabled={!ready} onClick={togglePause}>{paused ? "Reprendre" : "Pause"}</button>
      <button type="button" onClick={onExit}>Quitter l’épreuve</button></header>
    <div className={styles.scores}>{[personal.name, ...rivals.map(r => r.name)].map((name, i) =>
      <label key={i}>{i ? i + " · " : "J1 · "}{name} <meter min="0" max="100" value={health[i] ?? 100}/></label>)}</div>
    <canvas ref={canvasRef} width={arena.width} height={arena.height} aria-label="Terrain de combat, avatar face aux trois rivaux"/>
    <p role="status">{message || (paused ? "Combat en pause." : "Le cercle ambre annonce une frappe. Oriente ta garde vers la menace ou saute pour sortir de l’encerclement.")}</p>
    {failed && <button type="button" onClick={() => setRetry(count => count + 1)}>Recharger les combattants</button>}
    <div className={styles.controls}>{buttons.map(([label, action]) => {
      const key = controlBindings[action][0];
      return <button type="button" key={action} disabled={!ready || paused || !key} title={controlBindings[action].join(" / ")}
        onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); held.current.add(key); }}
        onPointerUp={() => held.current.delete(key)} onLostPointerCapture={() => held.current.delete(key)}
        onPointerCancel={() => held.current.delete(key)}>{label}</button>;
    })}</div>
  </section>;
}
