"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  COMMAND_CONFIG_V1, applyCommandV1, commandMapV1, commandMembersV1, commandRangeV1, commandResultV1, commandSquadAtV1, commandSquadsInBoxV1,
  commandTimeLeftV1, commandVisibleCellsV1, createCommandStateV1, stepCommandV1,
  type CommandCommandV1, type CommandMapV1, type CommandOutcomeV1, type CommandSquadStateV1, type CommandStateV1,
} from "./systems/clanWarCommandV1";
import { CLAN_WAR_UNIT_SPRITES, clanWarUnitSpriteSource, type ClanWarUnitFacing } from "./systems/clanWarUnitSprites";
import styles from "./ClanWarCommandV1.module.css";

/**
 * Clan war « Commandement en temps réel » (user request of 2026-12-05): the
 * war chief commands squads on a top-down field, with no avatar. The
 * simulation lives in `systems/clanWarCommandV1.ts`; this component owns the
 * fixed-step loop, the Canvas 2D view (camera, fog, minimap) and the inputs
 * (mouse, touch, keyboard, gamepad reticle).
 *
 * `onComplete` is called exactly once, when the player acknowledges the
 * debrief. `dishonour` counts own squads left behind in a general retreat.
 * `onExit` (optional) leaves from the briefing without fighting.
 */
export interface ClanWarCommandV1Props {
  seed: number;
  regionName: string;
  enemyClanName: string;
  onComplete(result: { outcome: "victory" | "defeat" | "retreat"; dishonour: number }): void;
  onExit?(): void;
}

const config = COMMAND_CONFIG_V1;
const OUTCOME_LABEL: Record<CommandOutcomeV1, string> = { victory: "Victoire", defeat: "Défaite", retreat: "Repli" };
const ORDER_LABEL = { idle: "En garde", move: "En marche", attackMove: "Avance au contact", hold: "Tient", retreat: "Se replie" } as const;
const STATUS_LABEL = { active: "", routed: "En déroute", down: "Hors de combat", withdrawn: "Rentrée au camp", yielded: "" } as const;
const TERRAIN_FILL = ["#3b3327", "#2e3c29", "#5c4b35", "#4b3d2c", "#1d1916"] as const;
const OWNER_COLOR = { ally: "#c9eb93", rival: "#e0703c", none: "#d8b888" } as const;
const MAX_ZOOM = 64;
type Armed = "move" | "attackMove" | null;
interface Camera { x: number; y: number; zoom: number }
interface Drag { id: number; type: string; button: number; startX: number; startY: number; x: number; y: number; moved: boolean; mode: "box" | "pan" | "minimap" | "tap" }
type SpriteCache = Map<string, { image: HTMLImageElement; rect: [number, number, number, number]; pivot: [number, number] }>;
const spriteKey = (unitId: string, facing: ClanWarUnitFacing) => unitId + ":" + facing;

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

const minimapRect = (vw: number, map: CommandMapV1) => {
  const scale = vw < 520 ? 2.4 : 4;
  return { x: vw - map.width * scale - 8, y: 8, w: map.width * scale, h: map.height * scale, scale };
};

/** Real-time field battle commanded from the war chief's seat: take the three objectives before the rival relief column arrives. */
export function ClanWarCommandV1({ seed, regionName, enemyClanName, onComplete, onExit }: ClanWarCommandV1Props) {
  const titleId = useId();
  const reducedMotion = usePrefersReducedMotion();
  const [rawStage, setStage] = useState<"briefing" | "play">("briefing");
  const [sim, setSim] = useState<CommandStateV1>(() => createCommandStateV1(seed));
  const [selected, setSelected] = useState<string[]>([]);
  const [armed, setArmed] = useState<Armed>(null);
  const [binding, setBinding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [confirmRetreat, setConfirmRetreat] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [completed, setCompleted] = useState(false);
  const [seedShown, setSeedShown] = useState(seed);
  const [, setSpritesReady] = useState(0);
  const simRef = useRef(sim);
  const selectedRef = useRef(selected);
  const armedRef = useRef<Armed>(armed);
  const pausedRef = useRef(paused);
  const stageRef = useRef<"briefing" | "play" | "debrief">("briefing");
  const cameraRef = useRef<Camera>({ x: 8, y: config.map.height / 2, zoom: 0 });
  const sizeRef = useRef({ w: 0, h: 0 });
  const dragsRef = useRef<Map<number, Drag>>(new Map());
  const pinchRef = useRef<{ d: number; zoom: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const padRef = useRef<boolean[]>([]);
  const visibleRef = useRef<{ state: CommandStateV1 | null; cells: number[] }>({ state: null, cells: [] });
  const reticleRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const spritesRef = useRef<SpriteCache>(new Map());
  const map = useMemo(() => commandMapV1(seedShown), [seedShown]);

  // Reset (during render, React's derived-state pattern) when the conquest map opens another battle.
  if (seed !== seedShown) {
    setSeedShown(seed);
    setSim(createCommandStateV1(seed));
    setStage("briefing");
    setSelected([]);
    setArmed(null);
    setCompleted(false);
    setConfirmRetreat(false);
    setFeedback("");
  }
  const stage: "briefing" | "play" | "debrief" = rawStage === "play" && sim.outcome ? "debrief" : rawStage;
  const playing = stage === "play";

  useEffect(() => { simRef.current = sim; }, [sim]);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { armedRef.current = armed; }, [armed]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { stageRef.current = stage; }, [stage]);
  useEffect(() => { cameraRef.current = { x: 8, y: config.map.height / 2, zoom: 0 }; }, [seedShown]);

  // Existing W3 unit portraits (original game art), both facings.
  useEffect(() => {
    let alive = true;
    for (const kind of Object.values(config.kinds)) for (const facing of ["right", "left"] as const) {
      const source = clanWarUnitSpriteSource(kind.unitId, facing);
      if (!source || spritesRef.current.has(spriteKey(kind.unitId, facing))) continue;
      const image = new Image();
      image.decoding = "async";
      image.onload = () => { if (alive) setSpritesReady(n => n + 1); };
      image.src = source.src;
      spritesRef.current.set(spriteKey(kind.unitId, facing), { image, rect: source.sourceRect, pivot: source.groundPivot });
    }
    return () => { alive = false; };
  }, []);

  const dispatch = useCallback((command: CommandCommandV1) => {
    const result = applyCommandV1(simRef.current, command);
    simRef.current = result.state;
    setSim(result.state);
    setFeedback(result.message);
    return result.accepted;
  }, []);

  const controllable = useCallback((ids: string[]) => ids.filter(id => simRef.current.squads.some(q => q.id === id && q.side === "ally" && q.status === "active")), []);
  const select = useCallback((ids: string[], additive = false) => {
    setSelected(current => {
      if (!additive) return ids;
      const next = current.filter(id => !ids.includes(id));
      return next.length === current.length ? [...current, ...ids] : ids.length === 1 ? next : [...new Set([...current, ...ids])];
    });
  }, []);

  const toMap = useCallback((px: number, py: number) => {
    const c = cameraRef.current, s = sizeRef.current;
    return { x: (px - s.w / 2) / c.zoom + c.x, y: (py - s.h / 2) / c.zoom + c.y };
  }, []);
  const clampCamera = useCallback(() => {
    const c = cameraRef.current, s = sizeRef.current;
    const min = Math.max(4, Math.min(s.w / map.width, s.h / map.height));
    c.zoom = Math.min(MAX_ZOOM, Math.max(min, c.zoom));
    // Keep the view inside the field; centre the field on an axis where it is smaller than the view.
    const halfW = s.w / 2 / c.zoom, halfH = s.h / 2 / c.zoom;
    c.x = halfW * 2 >= map.width ? map.width / 2 : Math.min(map.width - halfW, Math.max(halfW, c.x));
    c.y = halfH * 2 >= map.height ? map.height / 2 : Math.min(map.height - halfH, Math.max(halfH, c.y));
  }, [map]);
  const zoomBy = useCallback((factor: number, px?: number, py?: number) => {
    const s = sizeRef.current;
    const before = toMap(px ?? s.w / 2, py ?? s.h / 2);
    cameraRef.current.zoom *= factor;
    clampCamera();
    const after = toMap(px ?? s.w / 2, py ?? s.h / 2);
    cameraRef.current.x += before.x - after.x;
    cameraRef.current.y += before.y - after.y;
    clampCamera();
  }, [clampCamera, toMap]);

  /** Tap / Enter / gamepad A at a map point: select, attack, or send the selection there. */
  const activateAt = useCallback((mx: number, my: number, additive: boolean, forceOrder: Armed = null) => {
    const state = simRef.current;
    const radius = Math.max(0.9, 22 / cameraRef.current.zoom);
    const ids = controllable(selectedRef.current);
    const order = forceOrder ?? armedRef.current;
    if (!order) {
      const own = commandSquadAtV1(state, mx, my, radius, "ally");
      if (own && state.squads.some(q => q.id === own && q.status === "active")) { select([own], additive); setFeedback(""); return; }
    }
    if (!ids.length) { setFeedback("Sélectionnez d'abord une escouade."); return; }
    const foe = commandSquadAtV1(state, mx, my, radius, "rival");
    if (foe) dispatch({ type: "attack", squadIds: ids, targetId: foe });
    else dispatch({ type: order ?? "move", squadIds: ids, x: mx, y: my });
    setArmed(null);
  }, [controllable, dispatch, select]);

  const orderSelected = useCallback((type: "hold" | "retreat" | "cloak") => {
    const ids = controllable(selectedRef.current);
    if (!ids.length) { setFeedback("Sélectionnez d'abord une escouade."); return; }
    if (type === "cloak") {
      const anyCloaked = simRef.current.squads.some(q => ids.includes(q.id) && q.cloaked);
      dispatch({ type: "cloak", squadIds: ids, on: !anyCloaked });
    } else dispatch({ type, squadIds: ids });
  }, [controllable, dispatch]);

  const selectAll = useCallback(() => select(simRef.current.squads.filter(q => q.side === "ally" && q.status === "active").map(q => q.id)), [select]);
  const cycle = useCallback((step: number) => {
    const ids = simRef.current.squads.filter(q => q.side === "ally" && q.status === "active").map(q => q.id);
    if (!ids.length) return;
    const at = ids.indexOf(selectedRef.current[0] ?? "");
    const next = ids[(at + step + ids.length) % ids.length];
    select([next]);
    const q = simRef.current.squads.find(s => s.id === next)!;
    cameraRef.current.x = q.x; cameraRef.current.y = q.y;
  }, [select]);
  const applyGroup = useCallback((slot: number, assign: boolean) => {
    if (assign) { dispatch({ type: "group", slot, squadIds: selectedRef.current }); setBinding(false); return; }
    const ids = controllable(simRef.current.groups[String(slot)] ?? []);
    if (ids.length) { select(ids); setFeedback(`Groupe ${slot} sélectionné.`); } else setFeedback(`Groupe ${slot} vide : sélectionnez des escouades puis « Lier ».`);
  }, [controllable, dispatch, select]);
  const retreat = useCallback(() => {
    if (!confirmRetreat) { setConfirmRetreat(true); setFeedback("Appuyez de nouveau pour sonner le repli général. Toute escouade laissée sur le champ comptera comme un déshonneur."); return; }
    setConfirmRetreat(false);
    dispatch({ type: "retreatAll" });
  }, [confirmRetreat, dispatch]);

  // Frame loop: fixed-step simulation, camera input (keys, gamepad), drawing.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w: rect.width, h: rect.height };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      if (!cameraRef.current.zoom && rect.width) cameraRef.current.zoom = rect.width / (rect.width < 520 ? 15 : 27);
      clampCamera();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12, event.clientX - rect.left, event.clientY - rect.top);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    const loop = (now: number) => {
      const elapsed = Math.min(0.25, (now - last) / 1000);
      last = now;
      const live = stageRef.current === "play" && !simRef.current.outcome;
      if (live && !pausedRef.current) {
        carry = Math.min(carry + elapsed, config.tickSeconds * 6);
        let next = simRef.current;
        while (carry >= config.tickSeconds && !next.outcome) { next = stepCommandV1(next); carry -= config.tickSeconds; }
        if (next !== simRef.current) { simRef.current = next; setSim(next); }
      }
      if (live) {
        const camera = cameraRef.current;
        const pan = (18 / camera.zoom + 9) * elapsed;
        const keys = keysRef.current;
        let dx = (keys.has("arrowright") ? 1 : 0) - (keys.has("arrowleft") ? 1 : 0);
        let dy = (keys.has("arrowdown") ? 1 : 0) - (keys.has("arrowup") ? 1 : 0);
        const pad = typeof navigator !== "undefined" && navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null;
        if (pad) {
          if (Math.abs(pad.axes[0] ?? 0) > 0.2) dx += pad.axes[0];
          if (Math.abs(pad.axes[1] ?? 0) > 0.2) dy += pad.axes[1];
          const pressed = pad.buttons.map(b => b.pressed);
          const edge = (i: number) => pressed[i] && !padRef.current[i];
          if (pressed.some(Boolean) || dx || dy) reticleRef.current = true;
          if (edge(0)) activateAt(camera.x, camera.y, false);
          if (edge(2)) activateAt(camera.x, camera.y, false, "attackMove");
          if (edge(1)) orderSelected("hold");
          if (edge(3)) orderSelected("cloak");
          if (edge(4)) cycle(-1);
          if (edge(5)) cycle(1);
          if (edge(8)) selectAll();
          if (edge(9)) setPaused(p => !p);
          if (pressed[6]) zoomBy(1 - elapsed);
          if (pressed[7]) zoomBy(1 + elapsed);
          padRef.current = pressed;
        }
        if (dx || dy) { camera.x += dx * pan; camera.y += dy * pan; clampCamera(); }
      }
      const state = simRef.current;
      if (visibleRef.current.state !== state) visibleRef.current = { state, cells: commandVisibleCellsV1(state) };
      const size = sizeRef.current;
      const dpr = canvas.width / Math.max(1, size.w);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const box = [...dragsRef.current.values()].find(d => d.mode === "box" && d.moved) ?? null;
      drawField(ctx, state, commandMapV1(state.seed), visibleRef.current.cells, {
        camera: cameraRef.current, w: size.w, h: size.h, selected: selectedRef.current, armed: armedRef.current, box,
        reticle: reticleRef.current && live, reducedMotion, sprites: spritesRef.current, now: now / 1000,
      });
      const tag = `${cameraRef.current.x.toFixed(2)},${cameraRef.current.y.toFixed(2)},${cameraRef.current.zoom.toFixed(3)}`;
      if (canvas.dataset.camera !== tag) canvas.dataset.camera = tag;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener("wheel", onWheel); };
  }, [activateAt, clampCamera, cycle, orderSelected, reducedMotion, selectAll, zoomBy]);

  // Pause when the tab is hidden so the clock never runs unattended.
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) setPaused(true); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!playing) return;
    const key = event.key.toLowerCase();
    const digit = Number(event.key);
    if (key.startsWith("arrow")) { keysRef.current.add(key); reticleRef.current = true; }
    else if (Number.isInteger(digit) && digit >= 1 && digit <= config.controlGroups && event.key.trim() !== "") applyGroup(digit, event.ctrlKey || event.altKey || event.metaKey || binding);
    else if (event.ctrlKey || event.metaKey || event.altKey) return;
    else if (key === "a") setArmed(current => current === "attackMove" ? null : "attackMove");
    else if (key === "m") setArmed(current => current === "move" ? null : "move");
    else if (key === "h" || key === "s") orderSelected("hold");
    else if (key === "c") orderSelected("cloak");
    else if (key === "r") orderSelected("retreat");
    else if (key === "t") selectAll();
    else if (key === "tab") cycle(event.shiftKey ? -1 : 1);
    else if (key === "enter") { reticleRef.current = true; activateAt(cameraRef.current.x, cameraRef.current.y, event.shiftKey); }
    else if (key === "+" || key === "=") zoomBy(1.2);
    else if (key === "-" || key === "_") zoomBy(1 / 1.2);
    else if (key === "f") { const q = sim.squads.find(s => s.id === selected[0]); if (q) { cameraRef.current.x = q.x; cameraRef.current.y = q.y; } }
    else if (key === "p" || key === " ") setPaused(p => !p);
    else if (key === "escape") { if (armed || binding) { setArmed(null); setBinding(false); } else if (selected.length && !confirmRetreat) setSelected([]); else retreat(); }
    else return;
    event.preventDefault();
  }
  function onKeyUp(event: KeyboardEvent<HTMLElement>) { keysRef.current.delete(event.key.toLowerCase()); }

  const local = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const minimapJump = (x: number, y: number) => {
    const mm = minimapRect(sizeRef.current.w, map);
    cameraRef.current.x = (x - mm.x) / mm.scale;
    cameraRef.current.y = (y - mm.y) / mm.scale;
    clampCamera();
  };
  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (!playing) return;
    rootRef.current?.focus({ preventScroll: true });
    const p = local(event);
    const mm = minimapRect(sizeRef.current.w, map);
    const onMinimap = p.x >= mm.x && p.x <= mm.x + mm.w && p.y >= mm.y && p.y <= mm.y + mm.h;
    const mouse = event.pointerType === "mouse";
    const mode: Drag["mode"] = onMinimap ? "minimap" : mouse ? (event.button === 0 ? "box" : "pan") : "tap";
    event.currentTarget.setPointerCapture(event.pointerId);
    dragsRef.current.set(event.pointerId, { id: event.pointerId, type: event.pointerType, button: event.button, startX: p.x, startY: p.y, x: p.x, y: p.y, moved: false, mode });
    reticleRef.current = false;
    if (onMinimap) minimapJump(p.x, p.y);
    if (dragsRef.current.size === 2) {
      const [a, b] = [...dragsRef.current.values()];
      pinchRef.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: cameraRef.current.zoom };
    }
  }
  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragsRef.current.get(event.pointerId);
    if (!drag) return;
    const p = local(event);
    const dx = p.x - drag.x, dy = p.y - drag.y;
    drag.x = p.x; drag.y = p.y;
    if (Math.hypot(p.x - drag.startX, p.y - drag.startY) > (drag.type === "mouse" ? 5 : 9)) drag.moved = true;
    if (dragsRef.current.size === 2 && pinchRef.current) {
      const [a, b] = [...dragsRef.current.values()];
      a.moved = true; b.moved = true;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const target = pinchRef.current.zoom * (d / Math.max(1, pinchRef.current.d));
      zoomBy(target / cameraRef.current.zoom, (a.x + b.x) / 2, (a.y + b.y) / 2);
      cameraRef.current.x -= dx / 2 / cameraRef.current.zoom; cameraRef.current.y -= dy / 2 / cameraRef.current.zoom;
      clampCamera();
    } else if (drag.mode === "minimap") minimapJump(p.x, p.y);
    else if (drag.moved && (drag.mode === "pan" || drag.mode === "tap")) {
      cameraRef.current.x -= dx / cameraRef.current.zoom; cameraRef.current.y -= dy / cameraRef.current.zoom;
      clampCamera();
    }
  }
  function onPointerUp(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragsRef.current.get(event.pointerId);
    dragsRef.current.delete(event.pointerId);
    if (dragsRef.current.size < 2) pinchRef.current = null;
    if (!drag || !playing || event.type === "pointercancel" || drag.mode === "minimap") return;
    const at = toMap(drag.x, drag.y);
    if (drag.mode === "box" && drag.moved) {
      const from = toMap(drag.startX, drag.startY);
      const ids = commandSquadsInBoxV1(simRef.current, from.x, from.y, at.x, at.y);
      select(ids, event.shiftKey);
      setFeedback(ids.length ? `${ids.length} escouade${ids.length > 1 ? "s" : ""} sélectionnée${ids.length > 1 ? "s" : ""}.` : "");
      return;
    }
    if (drag.moved) return;
    if (drag.type === "mouse" && drag.button === 0 && !armedRef.current) {
      const radius = Math.max(0.9, 22 / cameraRef.current.zoom);
      const own = commandSquadAtV1(simRef.current, at.x, at.y, radius, "ally");
      if (own && simRef.current.squads.some(q => q.id === own && q.status === "active")) select([own], event.shiftKey);
      else if (!event.shiftKey) setSelected([]);
      return;
    }
    if (drag.type === "mouse" && drag.button === 1) return;
    activateAt(at.x, at.y, event.shiftKey, drag.type === "mouse" && drag.button === 2 ? armedRef.current ?? "move" : null);
  }

  const start = () => {
    setStage("play");
    setPaused(false);
    setSelected(sim.squads.filter(q => q.side === "ally" && q.status === "active").map(q => q.id));
    requestAnimationFrame(() => rootRef.current?.focus({ preventScroll: true }));
  };
  const finish = () => {
    const result = commandResultV1(sim);
    if (completed || !result) return;
    setCompleted(true);
    onComplete(result);
  };

  const allies = sim.squads.filter(q => q.side === "ally");
  const chosen = allies.filter(q => selected.includes(q.id) && q.status === "active");
  const fields = sim.objectives.filter(o => o.role === "field");
  const held = fields.filter(o => o.owner === "ally").length;
  const timeLeft = Math.ceil(commandTimeLeftV1(sim));
  const lastEvents = useMemo(() => sim.events.slice(-4).reverse(), [sim.events]);
  const result = commandResultV1(sim);
  const canCloak = chosen.some(q => config.kinds[q.kind].canCloak);
  const retreating = sim.retreatAt !== null;
  const graceLeft = retreating ? Math.max(0, Math.ceil(sim.retreatAt! + config.retreat.graceSeconds - sim.time)) : 0;

  return <section ref={rootRef} className={styles.command} aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKeyDown} onKeyUp={onKeyUp}
    data-testid="clan-war-command-v1" data-stage={stage} data-outcome={sim.outcome ?? ""} data-selected={chosen.length} data-held={held}
    data-ai-phase={sim.ai.phase} data-time={Math.floor(sim.time)} data-reduced-motion={reducedMotion}>
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>GUERRE DES CLANS · COMMANDEMENT EN TEMPS RÉEL</p>
        <h4 id={titleId}>Bataille contre {enemyClanName}</h4>
        <p className={styles.region}>{regionName}</p>
      </div>
      <dl className={styles.clock}>
        <div><dt>Objectifs</dt><dd>{held}/{fields.length}</dd></div>
        <div data-urgent={timeLeft <= 90}><dt>Colonne rivale</dt><dd>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</dd></div>
        <div><dt>Chef rival</dt><dd>{config.ai.phaseLabels[sim.ai.phase]}</dd></div>
        <div><dt>Épargnés</dt><dd>{sim.honour.spared}</dd></div>
      </dl>
    </header>

    <div className={styles.field}>
      <canvas ref={canvasRef} className={styles.canvas} data-armed={armed ?? ""} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onContextMenu={event => event.preventDefault()} role="img"
        aria-label={`Champ de bataille vu de dessus. ${fields.map(o => `${o.label} : ${o.owner === "ally" ? "à nous" : o.owner === "rival" ? "au clan rival" : "à personne"}`).join(", ")}.`} />
      {playing && <p className={styles.orderChip} data-armed={armed ?? ""} role="status">
        {retreating ? `Repli général — ${graceLeft} s` : armed === "attackMove" ? "Avance au contact : désignez un point" : armed === "move" ? "Déplacement : désignez un point" : chosen.length ? `${chosen.length} escouade${chosen.length > 1 ? "s" : ""} aux ordres` : "Aucune escouade sélectionnée"}
      </p>}
      {playing && paused && <p className={styles.pauseBanner} role="status">Pause — P ou « Reprendre ».</p>}
      {stage === "briefing" && <div className={styles.overlay}>
        <div className={styles.briefing}>
          <h5>Poste du chef de guerre</h5>
          <p>Vous ne combattez pas : vous commandez. Le clan {enemyClanName} tient {regionName}. Prenez et tenez {fields.map(o => o.label).join(", ")} avant que sa colonne de secours n’atteigne le champ ({Math.round(config.timeLimitSeconds / 60)} min). Si le camp de guerre tombe, la bataille est perdue.</p>
          <ul className={styles.code}>
            <li><strong>Terrain</strong> — couvert : cache et protège ; hauteur : voit et tire plus loin ; goulets : seuls passages à travers les parois.</li>
            <li><strong>Brouillard</strong> — vous ne voyez que ce que voient vos escouades. Un éclaireur camouflé ouvre la route.</li>
            <li><strong>Moral</strong> — une escouade trop éprouvée rompt le combat et se rallie au camp.</li>
          </ul>
          <h6>Code d’honneur</h6>
          <ul className={styles.code}>{config.honourCode.map(line => <li key={line}>{line}</li>)}</ul>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={start}>Prendre le commandement</button>
            {onExit && <button type="button" onClick={onExit}>Quitter</button>}
          </div>
        </div>
      </div>}
      {stage === "debrief" && sim.outcome && result && <div className={styles.overlay}>
        <div className={styles.briefing} data-outcome={sim.outcome} role="dialog" aria-modal="false" aria-label="Compte rendu de la bataille">
          <h5>{OUTCOME_LABEL[sim.outcome]}</h5>
          <p>{sim.outcomeReason}</p>
          <ul className={styles.code}>
            <li>Durée : {Math.round(sim.time)} s · objectifs tenus : {held}/{fields.length}</li>
            <li>Escouades hors de combat : {sim.fallen.length} · adversaires tombés en combat : {sim.adversariesDown}</li>
            <li>Adversaires en déroute épargnés : {sim.honour.spared} · ordres refusés par le code : {sim.honour.refusedOrders} · tirs retenus près des désarmés : {sim.honour.refusedShots}</li>
            <li>Désarmés blessés : {sim.honour.unarmedHarmed} · fuyards frappés : {sim.honour.routedStruck}</li>
            <li data-dishonour={result.dishonour}><strong>Déshonneur : {result.dishonour}</strong> — {result.dishonour ? `escouade${result.dishonour > 1 ? "s" : ""} abandonnée${result.dishonour > 1 ? "s" : ""} sur le champ lors du repli général.` : "aucune escouade abandonnée sur le champ lors d’un repli général."}</li>
          </ul>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={finish} disabled={completed}>Rendre compte au conseil</button>
          </div>
        </div>
      </div>}
    </div>

    <div className={styles.controls} aria-hidden={!playing || undefined}>
      <div className={styles.squads} role="group" aria-label="Escouades">
        {allies.map(q => {
          const members = commandMembersV1(q);
          const status = STATUS_LABEL[q.status] || ORDER_LABEL[q.order.type];
          return <button key={q.id} type="button" className={styles.squad} aria-pressed={selected.includes(q.id) && q.status === "active"}
            data-status={q.status} data-cloaked={q.cloaked} data-squad={q.id} disabled={!playing || q.status !== "active"}
            onClick={event => select([q.id], event.shiftKey)} onDoubleClick={() => { cameraRef.current.x = q.x; cameraRef.current.y = q.y; }}>
            <span className={styles.squadName}>{q.label}</span>
            <span className={styles.squadMeta}>{members} chasseur{members > 1 ? "s" : ""} · {status}{q.cloaked ? " · camouflée" : ""}{q.engaged ? " · au combat" : ""}</span>
            <span className={styles.bars} aria-hidden="true">
              <span className={styles.hp} style={{ width: `${(q.hp / q.maxHp) * 100}%` }} />
              <span className={styles.morale} style={{ width: `${Math.max(0, q.morale / config.morale.max) * 100}%` }} />
              {config.kinds[q.kind].canCloak && <span className={styles.energy} style={{ width: `${(q.energy / config.cloak.energyMax) * 100}%` }} />}
            </span>
          </button>;
        })}
      </div>

      <div className={styles.actions} role="group" aria-label="Ordres">
        <button type="button" onClick={() => setArmed(a => a === "move" ? null : "move")} aria-pressed={armed === "move"} disabled={!playing || !chosen.length || retreating}>Déplacer (M)</button>
        <button type="button" onClick={() => setArmed(a => a === "attackMove" ? null : "attackMove")} aria-pressed={armed === "attackMove"} disabled={!playing || !chosen.length || retreating}>Avancer au contact (A)</button>
        <button type="button" onClick={() => orderSelected("hold")} disabled={!playing || !chosen.length || retreating}>Tenir (H)</button>
        <button type="button" onClick={() => orderSelected("cloak")} aria-pressed={chosen.some(q => q.cloaked)} disabled={!playing || !canCloak || retreating}>Camouflage (C)</button>
        <button type="button" onClick={() => orderSelected("retreat")} disabled={!playing || !chosen.length || retreating}>Renvoyer au camp (R)</button>
        <button type="button" onClick={selectAll} disabled={!playing}>Tout sélectionner (T)</button>
        <span className={styles.groups} role="group" aria-label="Groupes de commandement">
          {Array.from({ length: config.controlGroups }, (_, i) => i + 1).map(slot => <button key={slot} type="button" disabled={!playing}
            data-filled={(sim.groups[String(slot)]?.length ?? 0) > 0} onClick={event => applyGroup(slot, binding || event.shiftKey)}
            aria-label={`Groupe ${slot}${sim.groups[String(slot)]?.length ? ` (${sim.groups[String(slot)].length})` : ""}`}>{slot}</button>)}
          <button type="button" aria-pressed={binding} disabled={!playing || !chosen.length} onClick={() => setBinding(b => !b)}>Lier</button>
        </span>
        <button type="button" onClick={() => setPaused(p => !p)} disabled={!playing}>{paused ? "Reprendre (P)" : "Pause (P)"}</button>
        <button type="button" className={styles.danger} onClick={retreat} disabled={!playing || retreating}>{retreating ? `Repli sonné — ${graceLeft} s` : confirmRetreat ? "Confirmer le repli général" : "Sonner le repli général"}</button>
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">{feedback}</p>
      <ol className={styles.log} aria-label="Journal de bataille">
        {lastEvents.map((e, i) => <li key={`${e.t}-${i}`} data-kind={e.kind}><span>{Math.floor(e.t)} s</span> {e.text}</li>)}
      </ol>
      <p className={styles.help}>Souris : glisser pour encadrer, clic droit pour ordonner, molette pour zoomer, clic droit maintenu pour déplacer la vue. Tactile : toucher une escouade puis le terrain, glisser pour déplacer la vue, pincer pour zoomer. Clavier : flèches vue · Entrée ordre au réticule · Tab escouade suivante · 1–{config.controlGroups} groupes (Ctrl+chiffre pour lier) · A/M/H/C/R ordres · P pause · Échap repli. Manette : stick vue, A ordre, X avance au contact, B tenir, Y camouflage, LB/RB escouades, Start pause.</p>
    </div>
  </section>;
}

interface View {
  camera: Camera; w: number; h: number; selected: string[]; armed: Armed; box: Drag | null; reticle: boolean;
  reducedMotion: boolean; sprites: SpriteCache; now: number;
}

function drawSprite(ctx: CanvasRenderingContext2D, sprites: SpriteCache, unitId: string, facing: ClanWarUnitFacing, gx: number, gy: number, height: number) {
  const sprite = sprites.get(spriteKey(unitId, facing));
  if (!sprite || !sprite.image.complete || sprite.image.naturalWidth === 0) return false;
  const [sx, sy, sw, sh] = sprite.rect;
  // `groundPivot` is relative to the sprite's own cell (see clanWarUnitSpriteGeometry); 480 px is the authored body height.
  const scale = height / CLAN_WAR_UNIT_SPRITES.referenceBodyHeight;
  ctx.drawImage(sprite.image, sx, sy, sw, sh, gx - sprite.pivot[0] * scale, gy - sprite.pivot[1] * scale, sw * scale, sh * scale);
  return true;
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, color: string, h = 4) {
  ctx.fillStyle = "rgba(10,8,6,.8)";
  ctx.fillRect(x - w / 2, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), h);
}

/** Canvas 2D top-down view: original procedural terrain, fog of war, objectives, squads (existing W3 portraits) and minimap. */
function drawField(ctx: CanvasRenderingContext2D, s: CommandStateV1, map: CommandMapV1, visible: number[], view: View) {
  const { camera, w, h } = view;
  const z = camera.zoom;
  const sx = (mx: number) => (mx - camera.x) * z + w / 2;
  const sy = (my: number) => (my - camera.y) * z + h / 2;
  const seen = (mx: number, my: number) => visible[Math.floor(my) * map.width + Math.floor(mx)] === 1;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0b0a09";
  ctx.fillRect(0, 0, w, h);
  if (!z) return;
  const x0 = Math.max(0, Math.floor(camera.x - w / 2 / z)), x1 = Math.min(map.width - 1, Math.floor(camera.x + w / 2 / z));
  const y0 = Math.max(0, Math.floor(camera.y - h / 2 / z)), y1 = Math.min(map.height - 1, Math.floor(camera.y + h / 2 / z));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * map.width + x;
    const px = Math.floor(sx(x)), py = Math.floor(sy(y)), size = Math.ceil(z) + 1;
    if (!s.explored[i]) {
      ctx.fillStyle = (x + y) % 2 ? "#100e0c" : "#0d0b0a";
      ctx.fillRect(px, py, size, size);
      continue;
    }
    const code = map.cells[i];
    ctx.fillStyle = TERRAIN_FILL[code];
    ctx.fillRect(px, py, size, size);
    const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    if (code === 0 && hash % 5 === 0) { ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.fillRect(px + (hash % 7) * z / 9, py + (hash % 11) * z / 14, z / 6, z / 6); }
    else if (code === 1) {
      ctx.fillStyle = "#4b6a3c";
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(px + ((hash >> (k * 3)) % 8 + 1) * z / 10, py + ((hash >> (k * 5)) % 8 + 1) * z / 10, z / 5.5, 0, Math.PI * 2); ctx.fill(); }
    } else if (code === 2) {
      ctx.strokeStyle = "rgba(240,214,160,.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + z * 0.15, py + z * 0.7); ctx.lineTo(px + z * 0.5, py + z * 0.3); ctx.lineTo(px + z * 0.85, py + z * 0.7); ctx.stroke();
    } else if (code === 3) {
      ctx.fillStyle = "rgba(239,199,127,.4)";
      ctx.fillRect(px + z * 0.42, py + z * 0.42, Math.max(2, z * 0.16), Math.max(2, z * 0.16));
    } else if (code === 4) {
      ctx.fillStyle = "#2b2520";
      ctx.beginPath(); ctx.moveTo(px + z * 0.1, py + z * 0.9); ctx.lineTo(px + z * (0.3 + (hash % 4) / 10), py + z * 0.15); ctx.lineTo(px + z * 0.9, py + z * 0.9); ctx.closePath(); ctx.fill();
    }
    if (!visible[i]) { ctx.fillStyle = "rgba(6,7,10,.58)"; ctx.fillRect(px, py, size, size); }
  }

  // Objectives.
  ctx.textAlign = "center";
  for (const o of s.objectives) {
    if (!s.explored[Math.floor(o.y) * map.width + Math.floor(o.x)]) continue;
    const x = sx(o.x), y = sy(o.y);
    const color = OWNER_COLOR[o.owner];
    if (o.role !== "rivalCamp") {
      ctx.setLineDash([5, 6]); ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(x, y, config.capture.radius * z, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#1b1815"; ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath();
    if (o.role === "field") { ctx.moveTo(x, y - z * 0.55); ctx.lineTo(x + z * 0.45, y); ctx.lineTo(x, y + z * 0.55); ctx.lineTo(x - z * 0.45, y); ctx.closePath(); }
    else { ctx.moveTo(x - z * 0.5, y + z * 0.4); ctx.lineTo(x, y - z * 0.55); ctx.lineTo(x + z * 0.5, y + z * 0.4); ctx.closePath(); }
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(2, z * 0.13), 0, Math.PI * 2); ctx.fill();
    if (o.progress > 0 && o.capturer) {
      const need = o.role === "allyCamp" ? config.capture.campSeconds : config.capture.seconds;
      ctx.strokeStyle = OWNER_COLOR[o.capturer]; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, z * 0.8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (o.progress / need)); ctx.stroke();
    }
  }

  // Unarmed people: shown when in sight, never targetable.
  for (const u of s.unarmed) {
    if (u.count <= 0 || !seen(u.x, u.y)) continue;
    for (let k = 0; k < u.count; k++) {
      const x = sx(u.x) + (k - (u.count - 1) / 2) * z * 0.42, y = sy(u.y);
      ctx.fillStyle = "#9fd3f0";
      ctx.beginPath(); ctx.arc(x, y - z * 0.3, Math.max(2, z * 0.11), 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - Math.max(1.5, z * 0.08), y - z * 0.2, Math.max(3, z * 0.16), Math.max(4, z * 0.3));
    }
    if (z >= 12) { ctx.fillStyle = "#9fd3f0"; ctx.font = "11px system-ui, sans-serif"; ctx.fillText("désarmés — tir interdit", sx(u.x), sy(u.y) + 14); }
  }

  // Orders of the selection.
  for (const q of s.squads) {
    if (q.side !== "ally" || q.status !== "active" || !view.selected.includes(q.id)) continue;
    if (q.path.length) {
      ctx.strokeStyle = q.order.type === "attackMove" ? "rgba(239,154,74,.8)" : q.order.type === "retreat" ? "rgba(159,211,240,.8)" : "rgba(201,235,147,.75)";
      ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(sx(q.x), sy(q.y));
      for (const p of q.path) ctx.lineTo(sx(p.x), sy(p.y));
      ctx.stroke(); ctx.setLineDash([]);
      const end = q.path[q.path.length - 1];
      ctx.beginPath(); ctx.arc(sx(end.x), sy(end.y), 4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(201,235,147,.22)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), commandRangeV1(s, q) * z, 0, Math.PI * 2); ctx.stroke();
  }

  // Squads, sorted by depth. Rivals only when in sight; a ghost marks where they were last seen.
  const spriteH = Math.max(24, z * 1.45);
  const drawn = s.squads.filter(q => q.status === "active" || q.status === "routed" || q.status === "down").sort((a, b) => a.y - b.y);
  for (const q of drawn) {
    const ally = q.side === "ally";
    const x = sx(q.x), y = sy(q.y);
    if (x < -60 || y < -60 || x > w + 60 || y > h + 90) continue;
    if (q.status === "down") {
      if (!ally && !seen(q.x, q.y)) continue;
      ctx.fillStyle = ally ? "#7d8a70" : "#8a6a5c";
      ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.lineTo(x, y - 7); ctx.lineTo(x + 6, y + 3); ctx.closePath(); ctx.fill();
      continue;
    }
    if (!ally && !q.seen) {
      if (q.lastSeen && s.time - q.lastSeen.t <= config.perception.ghostSeconds) {
        const gx = sx(q.lastSeen.x), gy = sy(q.lastSeen.y);
        ctx.strokeStyle = "rgba(224,112,60,.55)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.ellipse(gx, gy, z * 0.42, z * 0.22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "rgba(242,163,127,.8)"; ctx.font = "600 12px system-ui, sans-serif"; ctx.fillText("?", gx, gy - 4);
      }
      continue;
    }
    const isSelected = ally && view.selected.includes(q.id) && q.status === "active";
    ctx.fillStyle = ally ? "rgba(121,184,146,.4)" : "rgba(212,97,58,.42)";
    ctx.beginPath(); ctx.ellipse(x, y, z * 0.46, z * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    if (isSelected) { ctx.strokeStyle = "#c9eb93"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, z * 0.56, z * 0.3, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.save();
    if (q.cloaked) ctx.globalAlpha = 0.32;
    else if (q.status === "routed") ctx.globalAlpha = 0.6;
    const facing: ClanWarUnitFacing = q.facing > 0 ? "right" : "left";
    if (!drawSprite(ctx, view.sprites, q.unitId, facing, x, y + 2, spriteH)) {
      ctx.fillStyle = ally ? "#8fb37a" : "#c0603c";
      ctx.beginPath(); ctx.arc(x, y - spriteH * 0.72, spriteH * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - spriteH * 0.12, y - spriteH * 0.6, spriteH * 0.24, spriteH * 0.6);
    }
    ctx.restore();
    if (q.cloaked) {
      const wob = view.reducedMotion ? 0 : Math.sin(view.now * 6 + q.x) * 1.5;
      ctx.strokeStyle = "rgba(200,235,255,.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y - spriteH * 0.45, spriteH * 0.22 + wob, spriteH * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (q.status === "routed") {
      ctx.strokeStyle = "#f3efe6"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + z * 0.3, y); ctx.lineTo(x + z * 0.3, y - spriteH * 0.9); ctx.stroke();
      ctx.fillStyle = "#f3efe6"; ctx.fillRect(x + z * 0.3, y - spriteH * 0.9, 9, 6);
    } else if (q.engaged) {
      const target = s.squads.find(t => t.id === q.targetId);
      if (target && (ally || target.side === "ally")) {
        ctx.strokeStyle = ally ? "rgba(201,235,147,.5)" : "rgba(239,154,74,.5)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y - spriteH * 0.5); ctx.lineTo(sx(target.x), sy(target.y) - spriteH * 0.4); ctx.stroke();
      }
    }
    const barW = Math.max(26, z * 0.95);
    bar(ctx, x, y + 5, barW, q.hp / q.maxHp, ally ? "#79b892" : "#e0703c");
    bar(ctx, x, y + 10, barW, q.morale / config.morale.max, "#efc77f", 2);
    const members = commandMembersV1(q);
    for (let k = 0; k < members; k++) { ctx.fillStyle = ally ? "#c9eb93" : "#f2a37f"; ctx.fillRect(x - barW / 2 + k * 5, y + 14, 3.5, 3.5); }
    if (q.heldFire && ally) { ctx.fillStyle = "#9fd3f0"; ctx.font = "11px system-ui, sans-serif"; ctx.fillText("tir retenu", x, y - spriteH - 4); }
  }

  // Objective names, above the squads so they stay readable.
  if (z >= 9) for (const o of s.objectives) {
    if (!s.explored[Math.floor(o.y) * map.width + Math.floor(o.x)]) continue;
    const x = sx(o.x), y = sy(o.y) + z * 0.55 + 26;
    ctx.font = `600 ${Math.max(10, Math.min(13, z * 0.5))}px system-ui, sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,8,6,.9)"; ctx.strokeText(o.label, x, y);
    ctx.fillStyle = "#f7e6bd"; ctx.fillText(o.label, x, y);
  }

  if (view.box) {
    const b = view.box;
    ctx.fillStyle = "rgba(201,235,147,.12)"; ctx.strokeStyle = "#c9eb93"; ctx.lineWidth = 1;
    ctx.fillRect(b.startX, b.startY, b.x - b.startX, b.y - b.startY);
    ctx.strokeRect(b.startX, b.startY, b.x - b.startX, b.y - b.startY);
  }
  if (view.reticle) {
    ctx.strokeStyle = view.armed === "attackMove" ? "#ef9a4a" : "#f7e6bd"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 11, 0, Math.PI * 2);
    ctx.moveTo(w / 2 - 18, h / 2); ctx.lineTo(w / 2 - 5, h / 2); ctx.moveTo(w / 2 + 5, h / 2); ctx.lineTo(w / 2 + 18, h / 2);
    ctx.moveTo(w / 2, h / 2 - 18); ctx.lineTo(w / 2, h / 2 - 5); ctx.moveTo(w / 2, h / 2 + 5); ctx.lineTo(w / 2, h / 2 + 18); ctx.stroke();
  }

  // Minimap.
  const mm = minimapRect(w, map);
  ctx.fillStyle = "rgba(11,10,9,.92)";
  ctx.fillRect(mm.x - 2, mm.y - 2, mm.w + 4, mm.h + 4);
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const i = y * map.width + x;
    if (!s.explored[i]) continue;
    ctx.globalAlpha = visible[i] ? 1 : 0.5;
    ctx.fillStyle = TERRAIN_FILL[map.cells[i]];
    ctx.fillRect(mm.x + x * mm.scale, mm.y + y * mm.scale, mm.scale + 0.5, mm.scale + 0.5);
  }
  ctx.globalAlpha = 1;
  for (const o of s.objectives) {
    if (!s.explored[Math.floor(o.y) * map.width + Math.floor(o.x)] && o.role !== "allyCamp") continue;
    ctx.fillStyle = OWNER_COLOR[o.owner];
    ctx.save(); ctx.translate(mm.x + o.x * mm.scale, mm.y + o.y * mm.scale); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-mm.scale * 0.8, -mm.scale * 0.8, mm.scale * 1.6, mm.scale * 1.6); ctx.restore();
  }
  for (const q of s.squads) {
    if (q.status !== "active" && q.status !== "routed") continue;
    if (q.side === "rival" && !q.seen) continue;
    ctx.fillStyle = q.side === "ally" ? (view.selected.includes(q.id) ? "#ffffff" : "#8fe0a8") : "#ff7a45";
    ctx.beginPath(); ctx.arc(mm.x + q.x * mm.scale, mm.y + q.y * mm.scale, Math.max(1.6, mm.scale * 0.55), 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "#f7e6bd"; ctx.lineWidth = 1;
  const vx0 = Math.max(0, camera.x - w / 2 / z), vy0 = Math.max(0, camera.y - h / 2 / z);
  const vx1 = Math.min(map.width, camera.x + w / 2 / z), vy1 = Math.min(map.height, camera.y + h / 2 / z);
  ctx.strokeRect(mm.x + vx0 * mm.scale, mm.y + vy0 * mm.scale, (vx1 - vx0) * mm.scale, (vy1 - vy0) * mm.scale);
  ctx.strokeStyle = "#8f7450";
  ctx.strokeRect(mm.x - 2, mm.y - 2, mm.w + 4, mm.h + 4);
}

/** Exposed for the squad cards and tests of the shell: short French status of a squad. */
export function commandSquadStatusLabelV1(squad: CommandSquadStateV1): string {
  return STATUS_LABEL[squad.status] || ORDER_LABEL[squad.order.type];
}
