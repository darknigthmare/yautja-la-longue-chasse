"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  SIEGE_CONFIG_V1, applySiegeCommandV1, createSiegeStateV1, siegeMembersV1, siegeScanFreshV1, siegeTimeLeftV1, stepSiegeV1,
  type SiegeCommandV1, type SiegeOutcomeV1, type SiegeStateV1,
} from "./systems/clanWarSiegeV1";
import { clanWarUnitSpriteSource, type ClanWarUnitFacing } from "./systems/clanWarUnitSprites";
import styles from "./ClanWarSiegeV1.module.css";

/**
 * Clan war « Siège » mode (campaign Bible G-6 « Le siège », walls and kennel
 * quarters of G-5). The simulation lives in `systems/clanWarSiegeV1.ts`; this
 * component owns the fixed-step loop, Canvas 2D rendering and input.
 *
 * `onComplete` is called exactly once, when the player acknowledges the
 * debrief of a resolved siege. `onExit` (optional) leaves from the briefing
 * without fighting.
 */
export interface ClanWarSiegeV1Props {
  seed: number;
  regionName: string;
  enemyClanName: string;
  onComplete(result: { outcome: "victory" | "defeat" | "retreat" }): void;
  onExit?(): void;
}

const W = 960;
const H = 540;
const config = SIEGE_CONFIG_V1;
const HOSTILE_UNIT = { wave: "W3-U09", guard: "W3-U08" } as const;
const PHASE_LABEL: Record<SiegeStateV1["phase"], string> = {
  approche: "Approche des murs", breche: "Tenir la brèche", donjon: "Le brasier du donjon", fin: "Siège résolu",
};
const OUTCOME_LABEL: Record<SiegeOutcomeV1, string> = { victory: "Victoire", defeat: "Défaite", retreat: "Retraite" };
const MODE_LABEL = { camp: "Au camp", advance: "En marche", hold: "Tient", down: "Hors de combat" } as const;

const xOf = (x: number) => 60 + (x / 100) * 860;
const laneY = (index: number) => {
  const n = config.lanes.length;
  return n === 1 ? 300 : 150 + index * (300 / (n - 1));
};
const laneIndex = (id: string) => Math.max(0, config.lanes.findIndex(l => l.id === id));

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

type SpriteCache = Map<string, { image: HTMLImageElement; rect: [number, number, number, number]; pivot: [number, number] }>;

function spriteKey(unitId: string, facing: ClanWarUnitFacing) { return unitId + ":" + facing; }

/** Siege of a rival clan city: approach and breach, hold the breach, take the brazier. */
export function ClanWarSiegeV1({ seed, regionName, enemyClanName, onComplete, onExit }: ClanWarSiegeV1Props) {
  const titleId = useId();
  const reducedMotion = usePrefersReducedMotion();
  const [rawStage, setStage] = useState<"briefing" | "play">("briefing");
  const [sim, setSim] = useState<SiegeStateV1>(() => createSiegeStateV1(seed));
  const [selected, setSelected] = useState<string>(config.squads[0].id);
  const [focusLane, setFocusLane] = useState<string>(() => createSiegeStateV1(seed).squads[0].lane);
  const [paused, setPaused] = useState(false);
  const [confirmRetreat, setConfirmRetreat] = useState(false);
  const [feedback, setFeedback] = useState<string>("");
  const [spritesReady, setSpritesReady] = useState(0);
  const simRef = useRef(sim);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const spritesRef = useRef<SpriteCache>(new Map());
  const [completed, setCompleted] = useState(false);
  const [seedShown, setSeedShown] = useState(seed);
  // Reset (during render, React's derived-state pattern) when the conquest map opens another siege.
  if (seed !== seedShown) {
    const fresh = createSiegeStateV1(seed);
    setSeedShown(seed);
    setSim(fresh);
    setStage("briefing");
    setFocusLane(fresh.squads[0].lane);
    setCompleted(false);
  }
  const stage: "briefing" | "play" | "debrief" = rawStage === "play" && sim.outcome ? "debrief" : rawStage;

  useEffect(() => { simRef.current = sim; }, [sim]);


  // Load the existing W3 unit portraits (original game art) once.
  useEffect(() => {
    const wanted: [string, ClanWarUnitFacing][] = [
      ...config.squads.map(s => [s.unitId, "right"] as [string, ClanWarUnitFacing]),
      [HOSTILE_UNIT.wave, "left"], [HOSTILE_UNIT.guard, "left"],
    ];
    let alive = true;
    for (const [unitId, facing] of wanted) {
      const source = clanWarUnitSpriteSource(unitId, facing);
      if (!source || spritesRef.current.has(spriteKey(unitId, facing))) continue;
      const image = new Image();
      image.decoding = "async";
      image.onload = () => { if (alive) setSpritesReady(n => n + 1); };
      image.src = source.src;
      spritesRef.current.set(spriteKey(unitId, facing), { image, rect: source.sourceRect, pivot: source.groundPivot });
    }
    return () => { alive = false; };
  }, []);

  // Fixed-step loop: real time accumulates, the simulation advances in ticks.
  useEffect(() => {
    if (stage !== "play" || paused) return;
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const loop = (now: number) => {
      carry = Math.min(carry + (now - last) / 1000, config.tickSeconds * 6);
      last = now;
      let next = simRef.current;
      while (carry >= config.tickSeconds && !next.outcome) {
        next = stepSiegeV1(next);
        carry -= config.tickSeconds;
      }
      if (next !== simRef.current) { simRef.current = next; setSim(next); }
      if (!next.outcome) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage, paused]);

  // Pause when the tab is hidden so the clock never runs unattended.
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) setPaused(true); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const dispatch = useCallback((command: SiegeCommandV1) => {
    const result = applySiegeCommandV1(simRef.current, command);
    simRef.current = result.state;
    setSim(result.state);
    setFeedback(result.message);
    return result.accepted;
  }, []);

  const selectedSquad = sim.squads.find(q => q.id === selected) ?? sim.squads[0];
  const reserve = sim.squads.find(q => q.reserve);

  const chooseLane = useCallback((laneId: string) => {
    setFocusLane(laneId);
    const q = simRef.current.squads.find(s => s.id === selected);
    if (q && q.mode !== "down" && q.lane !== laneId && q.x < config.field.killZoneStartX) dispatch({ type: "lane", squadId: q.id, lane: laneId });
  }, [dispatch, selected]);

  const retreat = useCallback(() => {
    if (!confirmRetreat) { setConfirmRetreat(true); setFeedback("Appuyez de nouveau pour sonner la retraite."); return; }
    setConfirmRetreat(false);
    dispatch({ type: "retreat" });
  }, [confirmRetreat, dispatch]);

  const toggleCloak = useCallback(() => {
    dispatch({ type: "cloak", squadId: selectedSquad.id, on: !selectedSquad.cloaked });
  }, [dispatch, selectedSquad]);

  const advanceOrHold = useCallback(() => {
    dispatch(selectedSquad.mode === "advance" ? { type: "hold", squadId: selectedSquad.id } : { type: "advance", squadId: selectedSquad.id });
  }, [dispatch, selectedSquad]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (stage !== "play" || sim.outcome) return;
    const key = event.key.toLowerCase();
    const index = Number(event.key) - 1;
    if (Number.isInteger(index) && index >= 0 && index < sim.squads.length) {
      setSelected(sim.squads[index].id);
      setFocusLane(sim.squads[index].lane);
    } else if (key === "arrowup" || key === "arrowdown") {
      const current = laneIndex(focusLane);
      const next = Math.min(config.lanes.length - 1, Math.max(0, current + (key === "arrowup" ? -1 : 1)));
      chooseLane(config.lanes[next].id);
    } else if (key === "a" || key === "enter") advanceOrHold();
    else if (key === "c") toggleCloak();
    else if (key === "t") dispatch({ type: "thermal", lane: focusLane });
    else if (key === "b") dispatch({ type: "barrage", lane: focusLane });
    else if (key === "r") dispatch({ type: "commitReserve", lane: focusLane });
    else if (key === "p" || key === " ") setPaused(p => !p);
    else if (key === "escape") retreat();
    else return;
    event.preventDefault();
  }

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (stage !== "play" || sim.outcome) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    const py = ((event.clientY - rect.top) / rect.height) * H;
    let hit: string | null = null;
    let best = 34;
    for (const q of sim.squads) {
      if (q.mode === "down") continue;
      const d = Math.hypot(px - xOf(q.x), py - (laneY(laneIndex(q.lane)) + squadOffset(sim, q.id) + 14 - 24));
      if (d < best) { best = d; hit = q.id; }
    }
    if (hit) { setSelected(hit); return; }
    let lane = config.lanes[0].id;
    let distance = Infinity;
    config.lanes.forEach((l, i) => { const d = Math.abs(py - laneY(i)); if (d < distance) { distance = d; lane = l.id; } });
    chooseLane(lane);
  }

  // Render on every state / selection change.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    drawSiege(ctx, sim, { selected, focusLane, reducedMotion, sprites: spritesRef.current, enemyClanName });
  }, [sim, selected, focusLane, reducedMotion, spritesReady, enemyClanName, stage]);

  const start = () => {
    setStage("play");
    setPaused(false);
    requestAnimationFrame(() => rootRef.current?.focus({ preventScroll: true }));
  };
  const finish = () => {
    if (completed || !sim.outcome) return;
    setCompleted(true);
    onComplete({ outcome: sim.outcome });
  };

  const timeLeft = Math.ceil(siegeTimeLeftV1(sim));
  const lastEvents = useMemo(() => sim.events.slice(-5).reverse(), [sim.events]);
  const focusLaneState = sim.lanes.find(l => l.id === focusLane) ?? sim.lanes[0];
  const focusLaneLabel = config.lanes.find(l => l.id === focusLaneState.id)?.label ?? "";
  const thermalWait = Math.max(0, Math.ceil(sim.thermalReadyAt - sim.time));
  const barrageWait = Math.max(0, Math.ceil(sim.barrageReadyAt - sim.time));
  const playing = stage === "play" && !sim.outcome;

  return <section ref={rootRef} className={styles.siege} aria-labelledby={titleId} tabIndex={-1}
    onKeyDown={onKeyDown} data-testid="clan-war-siege-v1" data-phase={sim.phase} data-outcome={sim.outcome ?? ""}
    data-reduced-motion={reducedMotion}>
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>GUERRE DES CLANS · SIÈGE</p>
        <h4 id={titleId}>Assaut sur la cité de {enemyClanName}</h4>
        <p className={styles.region}>{regionName}</p>
      </div>
      <dl className={styles.clock}>
        <div><dt>Phase</dt><dd>{PHASE_LABEL[sim.phase]}</dd></div>
        <div data-urgent={timeLeft <= 60}><dt>Renforts rivaux</dt><dd>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</dd></div>
        <div><dt>Barrages</dt><dd>{sim.barrageCharges}</dd></div>
        <div><dt>Épargnés</dt><dd>{sim.honour.spared}</dd></div>
      </dl>
    </header>

    <div className={styles.field}>
      <canvas ref={canvasRef} width={W} height={H} className={styles.canvas} onPointerDown={onPointerDown}
        role="img" aria-label={`Champ du siège : ${sim.lanes.map(l => `${config.lanes.find(c => c.id === l.id)?.label} ${l.breached ? "ouverte" : Math.round((l.barrierHp / l.barrierMax) * 100) + " %"}`).join(", ")}.`} />
      {stage === "play" && paused && !sim.outcome && <p className={styles.pauseBanner} role="status">Pause — appuyez sur P ou sur « Reprendre ».</p>}
      {stage === "briefing" && <div className={styles.overlay}>
        <div className={styles.briefing}>
          <h5>Conseil de guerre</h5>
          <p>Le parti de guerre doit ouvrir une brèche dans l’enceinte de {enemyClanName}, tenir cette brèche contre les contre-vagues, puis prendre le brasier du donjon avant l’arrivée des renforts.</p>
          <ul className={styles.lanesBrief}>
            {config.lanes.map(l => <li key={l.id}><strong>{l.label}</strong> — {l.barrierLabel}, {l.wallShooters} tireur{l.wallShooters > 1 ? "s" : ""}{l.capacity === 1 ? ", passage pour une seule escouade" : ""}.</li>)}
          </ul>
          <h6>Code d’honneur</h6>
          <ul className={styles.code}>{config.honourCode.map(line => <li key={line}>{line}</li>)}</ul>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={start}>Lancer l’assaut</button>
            {onExit && <button type="button" onClick={onExit}>Quitter</button>}
          </div>
        </div>
      </div>}
      {stage === "debrief" && sim.outcome && <div className={styles.overlay}>
        <div className={styles.briefing} data-outcome={sim.outcome} role="dialog" aria-modal="false" aria-label="Compte rendu du siège">
          <h5>{OUTCOME_LABEL[sim.outcome]}</h5>
          <p>{sim.outcomeReason}</p>
          <ul className={styles.code}>
            <li>Durée : {Math.round(sim.time)} s · brèches : {sim.lanes.filter(l => l.breached).length}</li>
            <li>Escouades hors de combat : {sim.fallen.length}{sim.fallen.length ? " — leurs morts ont été emportés" : ""}</li>
            <li>Adversaires épargnés : {sim.honour.spared} · tombés en combat : {sim.adversariesDown}</li>
            <li>Tirs refusés par le code : {sim.honour.refusedShots} · désarmés blessés : {sim.honour.unarmedHarmed}</li>
          </ul>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={finish} disabled={completed}>Rendre compte au conseil</button>
          </div>
        </div>
      </div>}
    </div>

    <div className={styles.controls} aria-hidden={stage !== "play" || undefined}>
      <div className={styles.squads} role="group" aria-label="Escouades">
        {sim.squads.map((q, i) => <button key={q.id} type="button" className={styles.squad} aria-pressed={q.id === selectedSquad.id}
          data-mode={q.mode} data-cloaked={q.cloaked} disabled={!playing}
          onClick={() => { setSelected(q.id); setFocusLane(q.lane); }}>
          <span className={styles.squadName}><kbd>{i + 1}</kbd> {q.label}</span>
          <span className={styles.squadMeta}>{q.rank} · {siegeMembersV1(q)} chasseur{siegeMembersV1(q) > 1 ? "s" : ""} · {q.reserve && !q.committed ? "Réserve" : MODE_LABEL[q.mode]}{q.cloaked ? " · camouflée" : ""}</span>
          <span className={styles.bars} aria-hidden="true">
            <span className={styles.hp} style={{ width: `${(q.hp / q.maxHp) * 100}%` }} />
            <span className={styles.energy} style={{ width: `${(q.energy / config.cloak.energyMax) * 100}%` }} />
          </span>
        </button>)}
      </div>

      <div className={styles.lanes} role="group" aria-label="Secteurs">
        {sim.lanes.map(l => {
          const lc = config.lanes.find(c => c.id === l.id)!;
          const fresh = siegeScanFreshV1(sim, l.id);
          return <button key={l.id} type="button" className={styles.lane} aria-pressed={l.id === focusLane} disabled={!playing}
            data-breached={l.breached} onClick={() => chooseLane(l.id)}>
            <strong>{lc.label}</strong>
            <span>{l.breached ? "Brèche ouverte" : `${lc.barrierLabel} ${Math.round((l.barrierHp / l.barrierMax) * 100)} %`} · {l.shooters} tireur{l.shooters > 1 ? "s" : ""}</span>
            <span data-unarmed={fresh ? l.unarmed : "?"}>{fresh ? (l.unarmed ? `${l.unarmed} désarmé${l.unarmed > 1 ? "s" : ""} — tir interdit` : "Aucun désarmé") : "Désarmés : balayage requis"}</span>
          </button>;
        })}
      </div>

      <div className={styles.actions} role="group" aria-label="Ordres">
        <button type="button" onClick={advanceOrHold} disabled={!playing || selectedSquad.mode === "down" || !selectedSquad.committed}>
          {selectedSquad.mode === "advance" ? "Tenir (A)" : "Avancer (A)"}</button>
        <button type="button" onClick={toggleCloak} disabled={!playing || selectedSquad.mode === "down"} aria-pressed={selectedSquad.cloaked}>
          {selectedSquad.cloaked ? "Couper le camouflage (C)" : "Camouflage (C)"}</button>
        <button type="button" onClick={() => dispatch({ type: "thermal", lane: focusLane })} disabled={!playing || thermalWait > 0}>
          Balayage thermique · {focusLaneLabel}{thermalWait ? ` (${thermalWait} s)` : ""} (T)</button>
        <button type="button" onClick={() => dispatch({ type: "barrage", lane: focusLane })} disabled={!playing || sim.barrageCharges <= 0 || barrageWait > 0}>
          Barrage de plasma · {focusLaneLabel}{barrageWait ? ` (${barrageWait} s)` : ""} (B)</button>
        {reserve && <button type="button" onClick={() => dispatch({ type: "commitReserve", lane: focusLane })} disabled={!playing || sim.reserveCommitted || reserve.mode === "down"}>
          {sim.reserveCommitted ? "Réserve engagée" : sim.lanes.some(l => l.breached) ? "Jeter la réserve dans la brèche (R)" : "Engager la réserve (R)"}</button>}
        <button type="button" onClick={() => setPaused(p => !p)} disabled={!playing}>{paused ? "Reprendre (P)" : "Pause (P)"}</button>
        <button type="button" className={styles.danger} onClick={retreat} disabled={!playing}>{confirmRetreat ? "Confirmer la retraite" : "Sonner la retraite (Échap)"}</button>
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">{feedback}</p>
      <ol className={styles.log} aria-label="Journal du siège">
        {lastEvents.map((e, i) => <li key={`${e.t}-${i}`} data-kind={e.kind}><span>{Math.floor(e.t)} s</span> {e.text}</li>)}
      </ol>
      <p className={styles.help}>Clavier : 1–{sim.squads.length} escouade · ↑/↓ secteur · A avancer/tenir · C camouflage · T balayage · B barrage · R réserve · P pause · Échap retraite. Toucher une escouade la sélectionne ; toucher un secteur l’y dirige avant la zone de tir.</p>
    </div>
  </section>;
}

/** Small vertical offset so squads sharing a lane do not overlap. */
function squadOffset(state: SiegeStateV1, id: string) {
  const index = state.squads.findIndex(q => q.id === id);
  return (index % 2 === 0 ? -1 : 1) * (4 + index * 3);
}

function drawSprite(ctx: CanvasRenderingContext2D, sprites: SpriteCache, unitId: string, facing: ClanWarUnitFacing, gx: number, gy: number, height: number) {
  const sprite = sprites.get(spriteKey(unitId, facing));
  if (!sprite || !sprite.image.complete || sprite.image.naturalWidth === 0) return false;
  const [sx, sy, sw, sh] = sprite.rect;
  const scale = height / sh;
  // `groundPivot` is already relative to the sprite's own cell (see clanWarUnitSpriteGeometry):
  // subtracting the cell origin again shifted every unit outside the sheet's first cell.
  const ax = sprite.pivot[0] * scale;
  const ay = sprite.pivot[1] * scale;
  ctx.drawImage(sprite.image, sx, sy, sw, sh, gx - ax, gy - ay, sw * scale, sh * scale);
  return true;
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, color: string) {
  ctx.fillStyle = "rgba(10,8,6,.75)";
  ctx.fillRect(x - w / 2, y, w, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), 5);
}

/** Canvas 2D view of the siege. Original procedural fortification; units use the existing W3 portraits. */
function drawSiege(ctx: CanvasRenderingContext2D, s: SiegeStateV1, view: {
  selected: string; focusLane: string; reducedMotion: boolean; sprites: SpriteCache; enemyClanName: string;
}) {
  const f = config.field;
  const flicker = view.reducedMotion ? 0 : Math.sin(s.time * 9) * 0.5 + Math.sin(s.time * 23) * 0.3;
  ctx.clearRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1c1714");
  sky.addColorStop(0.35, "#3b2a20");
  sky.addColorStop(1, "#221a15");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // distant ridges
  ctx.fillStyle = "#2b211b";
  ctx.beginPath();
  ctx.moveTo(0, 96);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, 70 + ((x * 37) % 29));
  ctx.lineTo(W, 110); ctx.lineTo(0, 110); ctx.closePath(); ctx.fill();

  // kill zone tint
  ctx.fillStyle = "rgba(170,70,40,.10)";
  ctx.fillRect(xOf(f.killZoneStartX), 100, xOf(f.wallX) - xOf(f.killZoneStartX), 420);

  // lanes
  config.lanes.forEach((lc, i) => {
    const y = laneY(i);
    const focused = lc.id === view.focusLane;
    ctx.fillStyle = focused ? "#4a3829" : "#3a2c22";
    ctx.fillRect(xOf(0), y - 26, xOf(100) - xOf(0), 52);
    ctx.strokeStyle = focused ? "#efc77f" : "#6b5440";
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(xOf(0), y); ctx.lineTo(xOf(100), y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = focused ? "#f7e6bd" : "#c8b08c";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(lc.label, xOf(0) + 4, y - 31);
  });

  // camp: hide tents and a plain pennant
  for (let i = 0; i < 3; i++) {
    const cx = 26 + i * 6, cy = 200 + i * 110;
    ctx.fillStyle = "#5d4a37";
    ctx.beginPath(); ctx.moveTo(cx - 18, cy + 18); ctx.lineTo(cx, cy - 10); ctx.lineTo(cx + 18, cy + 18); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#b89772"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(18, 120); ctx.lineTo(18, 168); ctx.stroke();
  ctx.fillStyle = "#c9eb93";
  ctx.beginPath(); ctx.moveTo(18, 120); ctx.lineTo(42, 128); ctx.lineTo(18, 136); ctx.closePath(); ctx.fill();

  // rampart
  const wx = xOf(f.wallX);
  ctx.fillStyle = "#4c372d";
  ctx.fillRect(wx - 6, 100, 30, 420);
  ctx.strokeStyle = "#2a1f19"; ctx.lineWidth = 1;
  for (let y = 108; y < 520; y += 18) { ctx.beginPath(); ctx.moveTo(wx - 6, y); ctx.lineTo(wx + 24, y); ctx.stroke(); }
  s.lanes.forEach((lane, i) => {
    const y = laneY(i);
    if (lane.breached) {
      ctx.fillStyle = "#3a2c22";
      ctx.fillRect(wx - 7, y - 26, 32, 52);
      ctx.fillStyle = "#6a5444";
      for (let k = 0; k < 6; k++) ctx.fillRect(wx - 4 + ((k * 13) % 26), y + 12 - ((k * 7) % 14), 7, 5);
    } else {
      const ratio = lane.barrierHp / lane.barrierMax;
      ctx.fillStyle = ratio > 0.5 ? "#8f7450" : ratio > 0.25 ? "#b07a4a" : "#c0603c";
      ctx.fillRect(wx - 4, y - 24, 26, 48);
      ctx.strokeStyle = "#2a1f19";
      ctx.strokeRect(wx - 4, y - 24, 26, 48);
      bar(ctx, wx + 9, y + 28, 34, ratio, "#efc77f");
    }
    // shooters on the parapet
    for (let k = 0; k < lane.shooters; k++) {
      ctx.fillStyle = "#e0703c";
      ctx.beginPath(); ctx.arc(wx + 2 + k * 9, y - 34, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  });

  // keep and brazier
  const kx = xOf(f.keepX);
  ctx.fillStyle = "#3d2d24";
  ctx.fillRect(kx + 4, 120, 52, 380);
  ctx.fillStyle = "#56402f";
  for (let x = kx + 4; x < kx + 56; x += 13) ctx.fillRect(x, 108, 8, 14);
  const by = laneY(Math.floor((config.lanes.length - 1) / 2));
  ctx.fillStyle = "#7c5b3b";
  ctx.beginPath(); ctx.moveTo(kx + 14, by - 40); ctx.lineTo(kx + 46, by - 40); ctx.lineTo(kx + 38, by - 28); ctx.lineTo(kx + 22, by - 28); ctx.closePath(); ctx.fill();
  const flame = s.outcome === "victory" ? "#c9eb93" : "#ef9a4a";
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(kx + 18, by - 40);
  ctx.quadraticCurveTo(kx + 24 + flicker * 3, by - 62, kx + 30, by - 74 - flicker * 4);
  ctx.quadraticCurveTo(kx + 36 - flicker * 2, by - 60, kx + 42, by - 40);
  ctx.closePath(); ctx.fill();
  if (s.captureProgress > 0) {
    ctx.strokeStyle = "#c9eb93"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(kx + 30, by - 50, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.captureProgress / config.captureSeconds)); ctx.stroke();
  }
  ctx.fillStyle = "#d8b888"; ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("Brasier", kx + 30, 520);

  // thermal reading of scanned sectors (unarmed shown, never targetable)
  s.lanes.forEach((lane, i) => {
    if (!siegeScanFreshV1(s, lane.id)) return;
    const y = laneY(i);
    ctx.fillStyle = "rgba(60,120,170,.16)";
    ctx.fillRect(wx + 26, y - 26, kx - wx - 22, 52);
    for (let k = 0; k < lane.unarmed; k++) {
      const ux = wx + 70 + k * 18, uy = y + 6;
      ctx.fillStyle = "#9fd3f0";
      ctx.beginPath(); ctx.arc(ux, uy - 12, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(ux - 3, uy - 8, 6, 12);
    }
    ctx.fillStyle = "#9fd3f0"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(lane.unarmed ? `${lane.unarmed} désarmé${lane.unarmed > 1 ? "s" : ""}` : "aucun désarmé", wx + 64, y + 22);
  });

  // hostiles
  for (const h of s.hostiles) {
    const y = h.lane === null ? by + 10 : laneY(laneIndex(h.lane)) + 10;
    const x = xOf(h.x);
    ctx.fillStyle = "rgba(212,97,58,.35)";
    ctx.beginPath(); ctx.ellipse(x, y + 2, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (!drawSprite(ctx, view.sprites, HOSTILE_UNIT[h.kind], "left", x, y, 52)) {
      ctx.fillStyle = "#c0603c"; ctx.fillRect(x - 8, y - 40, 16, 40);
    }
    bar(ctx, x, y + 8, 36, h.hp / h.maxHp, "#e0703c");
    ctx.fillStyle = "#f2c9a8"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${siegeMembersV1(h)}`, x + 22, y - 30);
  }

  // squads
  for (const q of s.squads) {
    const off = squadOffset(s, q.id);
    const y = laneY(laneIndex(q.lane)) + off + 14;
    const x = xOf(q.x);
    if (q.mode === "down") {
      ctx.fillStyle = "#6b5f55";
      ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x, y - 12); ctx.lineTo(x + 8, y); ctx.closePath(); ctx.fill();
      continue;
    }
    if (q.id === view.selected) {
      ctx.strokeStyle = "#c9eb93"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y + 1, 20, 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    if (q.cloaked) ctx.globalAlpha = 0.28;
    if (!drawSprite(ctx, view.sprites, q.unitId, "right", x, y, 50)) {
      ctx.fillStyle = "#8fb37a"; ctx.fillRect(x - 8, y - 40, 16, 40);
    }
    ctx.restore();
    if (q.cloaked) {
      ctx.strokeStyle = "rgba(200,235,255,.55)"; ctx.lineWidth = 1;
      const wob = view.reducedMotion ? 0 : Math.sin(s.time * 12 + x) * 2;
      ctx.beginPath(); ctx.ellipse(x, y - 22, 10 + wob, 24, 0, 0, Math.PI * 2); ctx.stroke();
    }
    bar(ctx, x, y + 6, 36, q.hp / q.maxHp, "#79b892");
    if (q.reserve && !q.committed) {
      ctx.fillStyle = "#d8b888"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("réserve", x + 26, y - 4);
    }
  }

  ctx.fillStyle = "#d8b888"; ctx.font = "600 13px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(`Cité de ${view.enemyClanName}`, W - 12, 24);
}
