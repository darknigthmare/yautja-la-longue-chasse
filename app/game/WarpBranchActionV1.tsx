"use client";

import { useEffect, useRef, useState } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import { W01_CLIFF_ART } from "./systems/warpCliffW01";
import { WARP_BRANCH_ENCOUNTERS, WARP_ENCOUNTER_MAX_HP, WARP_ENCOUNTER_MAX_INTEGRITY, warpEncounterView } from "./systems/warpBranchEncounterV165";
import {
  WARP_ACTION_FORTRESS_HALL_V1, WARP_ACTION_IDLE_V1, WARP_BRANCH_ACTION_DATA_V1, WARP_FLIGHT_LANES_V1,
  createWarpActionSimV1, stepWarpActionV1, warpActionDialV1, warpActionGateV1, warpActionHazardActiveV1, warpActionPlanV1,
  warpActionTargetInReachV1, warpActionWindowLeftV1,
  type WarpActionEmitV1, type WarpActionInputV1, type WarpActionPlanV1, type WarpActionSceneV1, type WarpActionSimV1,
} from "./systems/warpBranchActionV1";

/**
 * Warp branch scene played in real time (V1): Canvas 2D view + the hunter's own
 * rig (WarpWalker) over it, driven by `stepWarpActionV1`. Every emitted gesture
 * goes to `onEmit` — the host applies it with the button reducer. Main thread,
 * client only (requestAnimationFrame, window key listeners).
 */
export interface WarpBranchActionV1Props {
  scene: WarpActionSceneV1;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  onEmit(emit: WarpActionEmitV1): void;
  onExit(): void;
  /** False once the trip has returned (the host will unmount the scene). */
  tripOpen: boolean;
}

const W = 960, H = 420, INSET = 60;
const sx = (x: number, limit: number) => INSET + (W - 2 * INSET) * x / limit;
const EDGE_KEYS: Record<string, keyof WarpActionInputV1 | undefined> = {
  KeyE: "interact", Enter: "interact", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "laneLeft", KeyA: "laneLeft", ArrowRight: "laneRight", KeyD: "laneRight",
  KeyG: "guard", Space: "dodge", KeyF: "attack",
};
const imageCache = new Map<string, HTMLImageElement>();
function image(src: string): HTMLImageElement | null {
  if (!src || typeof Image === "undefined") return null;
  let img = imageCache.get(src);
  if (!img) { img = new Image(); img.src = src; imageCache.set(src, img); }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function floorFor(plan: WarpActionPlanV1, scene: WarpActionSceneV1, x: number): number {
  if (scene.kind === "fjord" && plan.layer === "falaise") return 0.4;
  if (scene.kind === "fortress" && x >= WARP_ACTION_FORTRESS_HALL_V1) return 0.24;
  return 0.18;
}

/** Text with a dark backing pill, kept inside the canvas. */
function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, font = "bold 13px system-ui") {
  ctx.font = font; ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 14;
  const cx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
  ctx.fillStyle = "rgba(6,10,14,.72)"; ctx.fillRect(cx - w / 2, y - 14, w, 20);
  ctx.fillStyle = color; ctx.fillText(text, cx, y);
}

/** Code-drawn night harbour of 1715: stars, moon, town, two moored hulls with masts, lanterns, water. */
function drawHarbour(ctx: CanvasRenderingContext2D, t: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
  sky.addColorStop(0, "#070d1c"); sky.addColorStop(1, "#21354a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(235,240,255,.8)";
  for (let i = 0; i < 70; i += 1) {
    const hx = Math.sin(i * 12.9898) * 43758.5453, hy = Math.sin(i * 78.233) * 12543.123;
    const x = (hx - Math.floor(hx)) * W, y = (hy - Math.floor(hy)) * H * 0.45;
    ctx.fillRect(x, y, i % 7 ? 1.4 : 2.2, i % 7 ? 1.4 : 2.2);
  }
  const moon = ctx.createRadialGradient(W * 0.84, H * 0.16, 4, W * 0.84, H * 0.16, 70);
  moon.addColorStop(0, "rgba(255,246,220,.95)"); moon.addColorStop(0.25, "rgba(255,240,200,.5)"); moon.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = moon; ctx.fillRect(W * 0.84 - 70, H * 0.16 - 70, 140, 140);
  // Town on the far shore.
  ctx.fillStyle = "#101a26";
  for (let i = 0; i < 22; i += 1) { const x = i * 46, h = 30 + (i * 29 % 40); ctx.fillRect(x, H * 0.62 - h, 40, h); if (i % 4 === 1) { ctx.beginPath(); ctx.moveTo(x, H * 0.62 - h); ctx.lineTo(x + 20, H * 0.62 - h - 18); ctx.lineTo(x + 40, H * 0.62 - h); ctx.fill(); } }
  ctx.fillStyle = "rgba(255,196,110,.85)";
  for (let i = 0; i < 26; i += 1) ctx.fillRect((i * 83) % W + 8, H * 0.62 - 14 - (i * 17 % 36), 4, 5);
  // Water with moonlight stripes.
  ctx.fillStyle = "#0b1a26"; ctx.fillRect(0, H * 0.62, W, H * 0.38);
  for (let i = 0; i < 26; i += 1) { const y = H * 0.64 + i * 6; const w = 30 + (i * 23 % 60);
    ctx.fillStyle = `rgba(200,215,240,${0.05 + 0.18 * (1 - i / 26)})`; ctx.fillRect(W * 0.84 - w / 2 + Math.sin(t * 1.5 + i) * 6, y, w, 2); }
  // Two moored hulls with masts and rigging.
  for (const [hx, scale] of [[W * 0.2, 1], [W * 0.52, 0.8]] as const) {
    const base = H * 0.66, len = 230 * scale;
    ctx.fillStyle = "#23160e"; ctx.beginPath(); ctx.moveTo(hx, base - 26 * scale); ctx.lineTo(hx + len, base - 30 * scale);
    ctx.lineTo(hx + len - 24 * scale, base + 6); ctx.lineTo(hx + 18 * scale, base + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3b2717"; ctx.fillRect(hx + 10 * scale, base - 28 * scale, len - 20 * scale, 5 * scale);
    ctx.strokeStyle = "#1a120c"; ctx.lineWidth = 4 * scale;
    for (const m of [0.3, 0.62]) { ctx.beginPath(); ctx.moveTo(hx + len * m, base - 28 * scale); ctx.lineTo(hx + len * m, base - 190 * scale); ctx.stroke();
      ctx.lineWidth = 2.5 * scale; ctx.beginPath(); ctx.moveTo(hx + len * m - 40 * scale, base - 140 * scale); ctx.lineTo(hx + len * m + 40 * scale, base - 140 * scale); ctx.stroke(); ctx.lineWidth = 4 * scale; }
    ctx.strokeStyle = "rgba(30,22,16,.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx, base - 26 * scale); ctx.lineTo(hx + len * 0.3, base - 190 * scale); ctx.lineTo(hx + len * 0.62, base - 190 * scale); ctx.lineTo(hx + len, base - 30 * scale); ctx.stroke();
    ctx.fillStyle = "rgba(255,190,100,.9)"; ctx.fillRect(hx + len * 0.8, base - 22 * scale, 6, 4);
  }
  // Lantern posts along the quay, flickering.
  for (const lx of [W * 0.12, W * 0.44, W * 0.76]) {
    ctx.fillStyle = "#1c140e"; ctx.fillRect(lx - 3, H * 0.6, 6, H * 0.22);
    const f = 0.8 + 0.2 * Math.sin(t * 7 + lx);
    const glow = ctx.createRadialGradient(lx, H * 0.6, 2, lx, H * 0.6, 60);
    glow.addColorStop(0, `rgba(255,200,110,${0.85 * f})`); glow.addColorStop(1, "rgba(255,200,110,0)");
    ctx.fillStyle = glow; ctx.fillRect(lx - 60, H * 0.6 - 60, 120, 120);
  }
  // Pier planks.
  ctx.fillStyle = "#4a3626"; ctx.fillRect(0, H * 0.8, W, H * 0.06);
  ctx.strokeStyle = "rgba(20,12,8,.7)"; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, H * 0.8); ctx.lineTo(x, H * 0.86); ctx.stroke(); }
  ctx.fillStyle = "#2a1d14"; for (let x = 14; x < W; x += 120) ctx.fillRect(x, H * 0.86, 8, H * 0.14);
}

/** Code-drawn plains of 1719 (also used behind the W-04 duel). */
function drawPlains(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#6c7b5a"; ctx.beginPath(); ctx.moveTo(0, H * 0.55);
  for (let i = 0; i <= 12; i += 1) ctx.lineTo(i * W / 12, H * (0.5 + 0.05 * Math.sin(i * 1.7)));
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = "#2f4a2c";
  for (let i = 0; i < 18; i += 1) { const x = W * 0.68 + i * 17; ctx.beginPath(); ctx.moveTo(x, H * 0.62); ctx.lineTo(x + 14, H * 0.38 - (i % 3) * 10); ctx.lineTo(x + 28, H * 0.62); ctx.fill(); }
}

function drawBackdrop(ctx: CanvasRenderingContext2D, scene: WarpActionSceneV1, plan: WarpActionPlanV1, sim: WarpActionSimV1) {
  const meta = WARP_BRANCH_ACTION_DATA_V1.scenes[scene.kind];
  const setting = scene.kind === "encounter" ? ({ "W-03": "harbor", "W-04": "plains", "W-05": "airfield", "W-GB": "harbor" } as const)[scene.branch] : scene.kind;
  if (setting === "harbor") { drawHarbour(ctx, sim.t); if (scene.kind === "harbor") { const boat = image(meta.art); if (boat) ctx.drawImage(boat, W * 0.6, H * 0.5, W * 0.3, W * 0.15); } }
  if (setting === "harbor") { drawGround(ctx, scene, plan, sim); return; }
  if (plan.mode === "flight") return;
  if (setting === "airfield" && scene.kind === "encounter" && plan.mode === "fight") { drawOpenSky(ctx, sim); return; }
  if (setting === "plains" && scene.kind === "encounter") {
    const sky0 = ctx.createLinearGradient(0, 0, 0, H); sky0.addColorStop(0, "#7aa6c4"); sky0.addColorStop(1, "#e7d9a8");
    ctx.fillStyle = sky0; ctx.fillRect(0, 0, W, H); drawPlains(ctx); drawGround(ctx, scene, plan, sim); return;
  }
  if (setting === "airfield" && scene.kind === "encounter" && plan.mode !== "fight") {
    const hangar = image(WARP_BRANCH_ACTION_DATA_V1.scenes.airfield.art);
    if (hangar) { const k = Math.max(W / hangar.naturalWidth, H / hangar.naturalHeight); ctx.drawImage(hangar, (W - hangar.naturalWidth * k) / 2, (H - hangar.naturalHeight * k) * 0.6, hangar.naturalWidth * k, hangar.naturalHeight * k); drawGround(ctx, scene, plan, sim); return; }
  }
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, meta.sky[0]); sky.addColorStop(1, meta.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const backdrop = image(meta.art);
  if (backdrop) {
    const k = Math.max(W / backdrop.naturalWidth, H / backdrop.naturalHeight);
    const w = backdrop.naturalWidth * k, h = backdrop.naturalHeight * k;
    ctx.globalAlpha = 0.9; ctx.drawImage(backdrop, (W - w) / 2, (H - h) * 0.6, w, h); ctx.globalAlpha = 1;
  }
  if (scene.kind === "plains") drawPlains(ctx);
  if (scene.kind === "airfield" && plan.mode === "walk") {
    const gen = image("/game/warp-universe/20261109-p1/197_1942_generatrice.png");
    if (gen) ctx.drawImage(gen, sx(8, plan.limit) - 50, H * (1 - 0.18) - 110, 100, 100);
  }
  drawGround(ctx, scene, plan, sim);
}

function drawGround(ctx: CanvasRenderingContext2D, scene: WarpActionSceneV1, plan: WarpActionPlanV1, sim: WarpActionSimV1) {
  const meta = WARP_BRANCH_ACTION_DATA_V1.scenes[scene.kind];
  if (plan.mode === "walk") {
    const fy = H * (1 - floorFor(plan, scene, sim.x));
    ctx.fillStyle = "rgba(8,10,12,.55)"; ctx.fillRect(sx(plan.min, plan.limit) - 20, fy, sx(plan.max, plan.limit) - sx(plan.min, plan.limit) + 40, 8);
    ctx.fillStyle = meta.ground; ctx.fillRect(sx(plan.min, plan.limit) - 20, fy, sx(plan.max, plan.limit) - sx(plan.min, plan.limit) + 40, 3);
    if (scene.kind === "plains") {
      ctx.fillStyle = "rgba(170,150,70,.85)";
      for (let i = 0; i < 90; i += 1) { const x = 20 + i * 10.4; const h = 18 + (i * 37 % 23); ctx.fillRect(x, fy - h + 6, 3, h); }
    }
  }
}

function drawPortal(ctx: CanvasRenderingContext2D, x: number, fy: number, t: number) {
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  const g = ctx.createRadialGradient(x, fy - 48, 4, x, fy - 48, 46);
  g.addColorStop(0, `rgba(150,255,220,${0.75 * pulse})`); g.addColorStop(1, "rgba(80,160,200,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, fy - 48, 22, 50, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(170,255,230,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, fy - 48, 16, 44, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawWalk(ctx: CanvasRenderingContext2D, scene: WarpActionSceneV1, plan: WarpActionPlanV1, sim: WarpActionSimV1) {
  const fy = H * (1 - floorFor(plan, scene, sim.x));
  if (plan.min === 0) drawPortal(ctx, sx(0, plan.limit), fy, sim.t);
  for (const hz of plan.hazards) {
    const on = warpActionHazardActiveV1(hz, sim.t);
    const a = sx(hz.from, plan.limit), b = sx(hz.to, plan.limit);
    if (hz.kind === "beam") {
      ctx.fillStyle = on ? "rgba(255,240,170,.42)" : "rgba(40,50,70,.25)";
      ctx.beginPath(); ctx.moveTo((a + b) / 2 - 8, 20); ctx.lineTo((a + b) / 2 + 8, 20); ctx.lineTo(b, fy); ctx.lineTo(a, fy); ctx.fill();
    } else {
      ctx.fillStyle = on ? "rgba(255,190,90,.36)" : "rgba(255,190,90,.08)";
      ctx.beginPath(); ctx.moveTo((a + b) / 2, fy - 150); ctx.lineTo(b, fy); ctx.lineTo(a, fy); ctx.fill();
      ctx.fillStyle = on ? "#ffcf7a" : "#8b7a5a"; ctx.beginPath(); ctx.arc((a + b) / 2, fy - 152, 6, 0, Math.PI * 2); ctx.fill();
    }
    label(ctx, hz.label + (hz.crouchSafe ? " · à couvert accroupi" : ""), (a + b) / 2, fy - 166, on ? "#ffe3a8" : "rgba(235,235,235,.85)", "13px system-ui");
  }
  ctx.textAlign = "center"; ctx.font = "bold 13px system-ui";
  for (const t of plan.targets) {
    const x = sx(t.at, plan.limit);
    ctx.strokeStyle = "rgba(160,255,220,.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, fy); ctx.lineTo(x, fy - 70); ctx.stroke();
    ctx.fillStyle = "rgba(160,255,220,.95)"; ctx.beginPath(); ctx.moveTo(x, fy - 70); ctx.lineTo(x + 16, fy - 64); ctx.lineTo(x, fy - 58); ctx.fill();
    label(ctx, t.label, x, fy + 24 + (t.key === "up" ? 22 : 0), "#e9fff7");
  }
  if (scene.kind === "fjord" && plan.layer === "grotte") {
    ctx.fillStyle = "rgba(220,235,245,.7)"; ctx.font = "13px system-ui";
    ctx.fillText("Corniche ↑", sx(4, plan.limit), H * 0.6 - 40);
  }
  if (scene.kind === "airfield" && plan.targets[0]?.id === "logged") {
    const x = sx(12, plan.limit), y = fy - 120, dial = warpActionDialV1(sim);
    ctx.fillStyle = "rgba(10,14,18,.85)"; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f6e7a8"; ctx.lineWidth = 3; ctx.beginPath();
    if (dial === "anneau") ctx.arc(x, y, 12, 0, Math.PI * 2);
    else if (dial === "trait") { ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); }
    else { ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y + 11); ctx.moveTo(x + 11, y - 11); ctx.lineTo(x - 11, y + 11); }
    ctx.stroke();
    ctx.fillStyle = "#f6e7a8"; ctx.font = "12px system-ui"; ctx.fillText("Cadran : " + dial, x, y - 34);
  }
}

function drawCliffDuel(ctx: CanvasRenderingContext2D, plan: WarpActionPlanV1, sim: WarpActionSimV1) {
  const pose = plan.threat ? ({ cover: "guard", step: "lunge", strike: "off-balance" } as const)[plan.threat] : "ready";
  const img = image(W01_CLIFF_ART[pose]);
  const fy = H * 0.82;
  if (img) { const h = 230, w = h * img.naturalWidth / img.naturalHeight; ctx.drawImage(img, sx(12.2, plan.limit) - w / 2, fy - h, w, h); }
  const left = warpActionWindowLeftV1(sim, plan);
  ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(W / 2 - 160, 26, 320, 12);
  ctx.fillStyle = left > 0.35 ? "#9ef0d0" : "#ff8a6a"; ctx.fillRect(W / 2 - 160, 26, 320 * left, 12);
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px system-ui"; ctx.textAlign = "center";
  const cue = { cover: "Il avance derrière le bouclier → G : tenir la garde", step: "Il charge → Espace : esquiver", strike: "Il perd l’appui → F : riposter" };
  if (plan.threat) ctx.fillText(cue[plan.threat], W / 2, 62);
}

/**
 * Ground duel floor in perspective: lane 0 is the far strip, lane 2 the near one.
 * Strip edges widen toward the viewer; feet sit mid-strip; figures scale with
 * their distance below the vanishing point (FIGHT_VP_Y).
 */
const FIGHT_EDGES = [0.55, 0.675, 0.815, 0.985].map(f => H * f);
const FIGHT_VP_X = W / 2, FIGHT_VP_Y = H * 0.1;
/** Lane rows of the encounter duel (y of the feet for ground, of the craft for air). */
function fightRowsV1(air: boolean): number[] {
  return [0, 1, 2].map(l => air ? H * (0.78 - l * 0.27) : (FIGHT_EDGES[l] + FIGHT_EDGES[l + 1]) / 2);
}
/** Perspective scale of a ground lane (near lane = 1). */
function laneScaleV1(lane: number): number {
  const rows = fightRowsV1(false);
  return (rows[lane] - FIGHT_VP_Y) / (rows[2] - FIGHT_VP_Y);
}
/** Screen x of a point placed at `xNear` on the near lane, pulled toward the vanishing point on farther lanes. */
function laneXV1(xNear: number, lane: number): number {
  return FIGHT_VP_X + (xNear - FIGHT_VP_X) * laneScaleV1(lane);
}
const HUNTER_FIGHT_X = 210, OPPONENT_FIGHT_X = W - 170;

/** Soft contact shadow on the ground, scaled by depth. */
function groundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, k: number) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, rx * k);
  g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.24); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** Ground plane of the duel: quay deck (harbour) or trodden grass (plains), with rails converging on the vanishing point. */
function drawFightFloor(ctx: CanvasRenderingContext2D, setting: "harbor" | "plains", t: number) {
  const top = FIGHT_EDGES[0];
  const toward = (xBottom: number, y: number) => FIGHT_VP_X + (xBottom - FIGHT_VP_X) * (y - FIGHT_VP_Y) / (H - FIGHT_VP_Y);
  ctx.save();
  if (setting === "harbor") {
    const deck = ctx.createLinearGradient(0, top, 0, H);
    deck.addColorStop(0, "#1d150f"); deck.addColorStop(1, "#4a3424");
    ctx.fillStyle = deck; ctx.fillRect(0, top, W, H - top);
    // Plank seams converge on the vanishing point; butt joints get denser with distance.
    ctx.strokeStyle = "rgba(12,8,5,.75)"; ctx.lineWidth = 1;
    for (let xb = -W; xb <= 2 * W; xb += 44) { ctx.beginPath(); ctx.moveTo(toward(xb, top), top); ctx.lineTo(xb, H); ctx.stroke(); }
    for (let i = 1; i < 14; i += 1) {
      const y = top + (H - top) * Math.pow(i / 14, 1.6);
      ctx.strokeStyle = `rgba(12,8,5,${0.25 + 0.35 * i / 14})`; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Stone curb on the far quay edge, bollards and lanterns standing on it.
    ctx.fillStyle = "#3d3a36"; ctx.fillRect(0, top - 5, W, 6);
    ctx.fillStyle = "rgba(220,210,190,.18)"; ctx.fillRect(0, top - 5, W, 1.5);
    for (const bx of [W * 0.3, W * 0.62]) { ctx.fillStyle = "#15120f"; ctx.fillRect(bx - 5, top - 14, 10, 12); ctx.fillRect(bx - 7, top - 16, 14, 4); }
    for (const lx of [W * 0.12, W * 0.46, W * 0.88]) {
      const f = 0.8 + 0.2 * Math.sin(t * 7 + lx);
      ctx.fillStyle = "#17100b"; ctx.fillRect(lx - 2, top - 62, 4, 60);
      ctx.fillStyle = `rgba(255,205,120,${f})`; ctx.fillRect(lx - 4, top - 70, 8, 9);
      const glow = ctx.createRadialGradient(lx, top - 66, 2, lx, top - 66, 52);
      glow.addColorStop(0, `rgba(255,200,110,${0.6 * f})`); glow.addColorStop(1, "rgba(255,200,110,0)");
      ctx.fillStyle = glow; ctx.fillRect(lx - 52, top - 118, 104, 104);
      // Warm pool on the deck under each lantern (flattened ellipse).
      const pool = ctx.createRadialGradient(lx, top + 10, 2, lx, top + 10, 90);
      pool.addColorStop(0, `rgba(255,190,100,${0.22 * f})`); pool.addColorStop(1, "rgba(255,190,100,0)");
      ctx.save(); ctx.translate(lx, top + 10); ctx.scale(1, 0.35); ctx.translate(-lx, -(top + 10));
      ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(lx, top + 10, 90, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  } else {
    const field = ctx.createLinearGradient(0, top, 0, H);
    field.addColorStop(0, "rgba(96,104,64,.55)"); field.addColorStop(1, "rgba(74,66,40,.92)");
    ctx.fillStyle = field; ctx.fillRect(0, top, W, H - top);
    ctx.strokeStyle = "rgba(60,48,28,.35)"; ctx.lineWidth = 1;
    for (let xb = -W; xb <= 2 * W; xb += 90) { ctx.beginPath(); ctx.moveTo(toward(xb, top), top); ctx.lineTo(xb, H); ctx.stroke(); }
  }
  // Distance haze over the far strip.
  const haze = ctx.createLinearGradient(0, top, 0, FIGHT_EDGES[1]);
  haze.addColorStop(0, setting === "harbor" ? "rgba(20,36,52,.45)" : "rgba(200,200,170,.32)"); haze.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = haze; ctx.fillRect(0, top, W, FIGHT_EDGES[1] - top);
  ctx.restore();
}

/** Grass tufts along a lane's front edge, sized by depth (plains duel). */
function drawGrassEdge(ctx: CanvasRenderingContext2D, y: number, k: number) {
  ctx.fillStyle = `rgba(${Math.round(120 + 60 * k)},${Math.round(120 + 40 * k)},60,.85)`;
  for (let i = 0; i < 70; i += 1) { const x = (i * 14.3 + (y * 7) % 11) % W; const h = (8 + (i * 37 % 13)) * k; ctx.fillRect(x, y - h, 2.2 * k + 0.6, h); }
}

/** Original silhouettes facing left: 1715 quay captain, 1719 plains scout, 1942 patrol monoplane. */
function drawOpponent(ctx: CanvasRenderingContext2D, branch: string, x: number, y: number, k: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (branch === "W-05") {
    ctx.translate(0, -10 + Math.sin(t * 3) * 3);
    ctx.fillStyle = "#4d5a3a"; ctx.strokeStyle = "#1d2416"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-40, -12, -10, -12); ctx.lineTo(44, -6); ctx.lineTo(48, -22); ctx.lineTo(56, -22); ctx.lineTo(54, 2); ctx.lineTo(-10, 8); ctx.quadraticCurveTo(-40, 8, -46, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3c4730"; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.lineTo(22, 18); ctx.lineTo(-4, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(170,200,220,.8)"; ctx.beginPath(); ctx.ellipse(-18, -14, 10, 6, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "rgba(230,230,230,.6)"; ctx.fillRect(-50, -18 + (Math.floor(t * 20) % 2) * 2, 3, 34);
  } else if (branch === "W-04") {
    ctx.strokeStyle = "#5a4630"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-38, -86); ctx.lineTo(12, 4); ctx.stroke();
    ctx.fillStyle = "#b9b2a0"; ctx.beginPath(); ctx.moveTo(-38, -86); ctx.lineTo(-44, -98); ctx.lineTo(-32, -90); ctx.fill();
    ctx.fillStyle = "#3a2a1c"; ctx.fillRect(-8, -36, 7, 36); ctx.fillRect(4, -36, 7, 36);
    ctx.fillStyle = "#8a6a44"; ctx.beginPath(); ctx.moveTo(-14, -78); ctx.lineTo(16, -78); ctx.lineTo(22, -30); ctx.lineTo(-20, -30); ctx.fill();
    ctx.fillStyle = "#6f5232"; ctx.beginPath(); ctx.moveTo(-18, -80); ctx.quadraticCurveTo(0, -96, 18, -80); ctx.lineTo(24, -40); ctx.lineTo(10, -56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5b3e28"; ctx.beginPath(); ctx.arc(0, -86, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d8c9a6"; ctx.lineWidth = 1.5; for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.moveTo(-16 + i * 8, -34); ctx.lineTo(-17 + i * 8, -26); ctx.stroke(); }
  } else {
    ctx.fillStyle = "#1e1a16"; ctx.fillRect(-9, -34, 8, 34); ctx.fillRect(3, -34, 8, 34);
    ctx.fillStyle = "#1f2c44"; ctx.beginPath(); ctx.moveTo(-16, -80); ctx.lineTo(16, -80); ctx.lineTo(22, -28); ctx.lineTo(-22, -28); ctx.fill();
    ctx.fillStyle = "#8a2b24"; ctx.fillRect(-16, -52, 32, 6);
    ctx.fillStyle = "#c79a5a"; ctx.fillRect(-3, -80, 6, 26);
    ctx.fillStyle = "#b8896a"; ctx.beginPath(); ctx.arc(0, -88, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#15110e"; ctx.beginPath(); ctx.ellipse(0, -95, 18, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-9, -106, 18, 11);
    ctx.strokeStyle = "#d9dde2"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -62); ctx.quadraticCurveTo(-34, -72, -46, -92); ctx.stroke();
    ctx.fillStyle = "#c79a5a"; ctx.fillRect(-16, -64, 6, 5);
  }
  ctx.restore();
}

function drawFight(ctx: CanvasRenderingContext2D, scene: Extract<WarpActionSceneV1, { kind: "encounter" }>, sim: WarpActionSimV1, plan: WarpActionPlanV1) {
  const view = warpEncounterView(scene.branch, scene.record);
  const air = !!plan.air;
  const rows = fightRowsV1(air);
  const labels = air ? ["Altitude basse", "Altitude médiane", "Altitude haute"] : ["Flanc gauche", "Voie centrale", "Flanc droit"];
  if (!air) drawFightFloor(ctx, scene.branch === "W-04" ? "plains" : "harbor", sim.t);
  for (const lane of [0, 1, 2] as const) {
    const danger = view.warning && view.danger.includes(lane);
    const target = !view.warning && view.target === lane;
    const fill = danger ? "rgba(255,80,60,.26)" : target ? "rgba(160,255,200,.16)" : "rgba(10,14,20,.16)";
    const edge = danger ? "rgba(255,120,90,.8)" : target ? "rgba(160,255,200,.7)" : "rgba(230,235,240,.25)";
    const tag = labels[lane] + (danger ? " · menacé" : target ? " · ouverture" : "");
    const tagColor = danger ? "#ffb39a" : target ? "#bfffe0" : "#e6eef4";
    if (air) {
      const y = rows[lane];
      ctx.fillStyle = fill; ctx.fillRect(0, y - 30, W, 60);
      ctx.strokeStyle = edge; ctx.setLineDash([10, 8]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, y + 30); ctx.lineTo(W, y + 30); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, tag, 90, y - 12, tagColor, "12px system-ui");
    } else {
      // Floor strip of this lane: bounded by its far and near edges, front edge drawn heavier.
      const k = laneScaleV1(lane), y0 = FIGHT_EDGES[lane], y1 = FIGHT_EDGES[lane + 1];
      ctx.fillStyle = fill; ctx.fillRect(0, y0, W, y1 - y0);
      ctx.strokeStyle = edge; ctx.setLineDash([12 * k, 9 * k]); ctx.lineWidth = 1 + k;
      ctx.beginPath(); ctx.moveTo(0, y1); ctx.lineTo(W, y1); ctx.stroke(); ctx.setLineDash([]);
      // The near lane's front edge runs under the status line: no tufts there.
      if (scene.branch === "W-04" && lane < 2) drawGrassEdge(ctx, y1, k);
      label(ctx, tag, 90, y0 + 16, tagColor, `${Math.round(10 + 2 * k)}px system-ui`);
    }
    if (danger) {
      const k = 1 - warpActionWindowLeftV1(sim, plan), s = air ? 1 : laneScaleV1(lane);
      const y = air ? rows[lane] : rows[lane] - 48 * s;
      ctx.strokeStyle = "rgba(255,140,90,.95)"; ctx.lineWidth = 3 * s;
      for (let i = 0; i < 3; i += 1) { const x = W - 220 - k * (W - 460) - i * 40; ctx.beginPath(); ctx.moveTo(x, y - 6 + i * 6); ctx.lineTo(x - 34 * s, y - 6 + i * 6); ctx.stroke(); }
    }
  }
  if (air) {
    // Altitude cue: both craft cast a shadow on the coast below, smaller and fainter the higher they fly.
    // A dashed plumb line ties each craft to its shadow; the line length is the altitude.
    const sea = H * 0.88;
    for (const [x, lane] of [[210, view.lane], [W - 170, view.target]] as const) {
      ctx.strokeStyle = "rgba(230,240,250,.35)"; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.moveTo(x, rows[lane] + 20); ctx.lineTo(x, sea); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.globalAlpha = 1 - lane * 0.25; groundShadow(ctx, x, sea, 54 - lane * 14, 1); groundShadow(ctx, x, sea, 30 - lane * 8, 1); ctx.restore();
    }
    drawOpponent(ctx, scene.branch, W - 170, rows[view.target], 1.15, sim.t);
    const py = rows[view.lane], px = 210;
    ctx.fillStyle = "#9ef0d0"; ctx.strokeStyle = "#0b1512"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 42, py); ctx.lineTo(px - 30, py - 18); ctx.lineTo(px - 16, py); ctx.lineTo(px - 30, py + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    // Contact shadows anchor both figures on their own lane's ground line.
    groundShadow(ctx, laneXV1(HUNTER_FIGHT_X, view.lane), rows[view.lane], 34, laneScaleV1(view.lane));
    const ok = laneScaleV1(view.target);
    groundShadow(ctx, laneXV1(OPPONENT_FIGHT_X, view.target), rows[view.target], 36, ok);
    drawOpponent(ctx, scene.branch, laneXV1(OPPONENT_FIGHT_X, view.target), rows[view.target], ok * 1.2, sim.t);
  }
  const left = warpActionWindowLeftV1(sim, plan);
  ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(W / 2 - 160, 14, 320, 10);
  ctx.fillStyle = view.warning ? "#ff8a6a" : "#9ef0d0"; ctx.fillRect(W / 2 - 160, 14, 320 * left, 10);
  label(ctx, view.warning ? "Attaque annoncée" : "Ouverture", W / 2, 46, "#ffffff", "bold 16px system-ui");
  label(ctx, `${air ? "Intégrité du module" : "Garde du chasseur"} ${view.integrity}/${WARP_ENCOUNTER_MAX_INTEGRITY} · Champion ${view.hp}/${WARP_ENCOUNTER_MAX_HP} · Tour ${view.turn}`, W / 2, H - 10, "#e6eef4", "13px system-ui");
}

/** Code-drawn open sky over the coast (W-05 flight and air duel). */
function drawOpenSky(ctx: CanvasRenderingContext2D, sim: WarpActionSimV1) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1f3550"); sky.addColorStop(0.55, "#5d7f9c"); sky.addColorStop(0.8, "#c9b48a"); sky.addColorStop(1, "#33475a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const haze = ctx.createRadialGradient(W * 0.78, H * 0.74, 10, W * 0.78, H * 0.74, 260);
  haze.addColorStop(0, "rgba(255,220,160,.55)"); haze.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = haze; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#24323f"; ctx.beginPath(); ctx.moveTo(0, H);
  for (let i = 0; i <= 16; i += 1) { const px = i * W / 16; const off = ((sim.t * 30) % (W / 16)); ctx.lineTo(px - off, H * (0.86 - 0.05 * Math.abs(Math.sin(i * 2.3)))); }
  ctx.lineTo(W, H); ctx.fill();
  ctx.fillStyle = "#1b2833"; ctx.fillRect(0, H * 0.93, W, H * 0.07);
}

function drawFlight(ctx: CanvasRenderingContext2D, plan: WarpActionPlanV1, sim: WarpActionSimV1) {
  drawOpenSky(ctx, sim);
  const rows = WARP_FLIGHT_LANES_V1.map((_, i) => H * (0.2 + i * 0.27));
  const want = plan.lane ? WARP_FLIGHT_LANES_V1.indexOf(plan.lane) : -1;
  rows.forEach((y, i) => {
    ctx.fillStyle = i === want ? "rgba(255,210,122,.20)" : "rgba(10,20,30,.18)";
    ctx.fillRect(0, y - 44, W, 88);
    ctx.strokeStyle = i === want ? "rgba(255,210,122,.8)" : "rgba(230,240,250,.25)"; ctx.lineWidth = 1.5; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(0, y - 44); ctx.lineTo(W, y - 44); ctx.moveTo(0, y + 44); ctx.lineTo(W, y + 44); ctx.stroke(); ctx.setLineDash([]);
    const label = ["Couloir haut", "Couloir central", "Couloir bas"][i] + (i === want ? " · repère demandé" : "");
    ctx.font = "bold 13px system-ui"; ctx.textAlign = "left";
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = i === want ? "rgba(60,40,10,.85)" : "rgba(10,16,22,.7)"; ctx.fillRect(12, y - 40, w, 22);
    ctx.fillStyle = i === want ? "#ffd27a" : "#e6eef4"; ctx.fillText(label, 20, y - 24);
  });
  // Clouds (behind the module, in front of the sky).
  for (let i = 0; i < 7; i += 1) {
    const cx = ((i * 170 - sim.t * 120) % (W + 240) + W + 240) % (W + 240) - 120, cy = H * (0.1 + (i % 4) * 0.25);
    ctx.fillStyle = "rgba(240,244,250,.55)";
    for (const [dx, dy, r] of [[0, 0, 26], [24, -8, 22], [46, 2, 24], [-22, 4, 18]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill(); }
  }
  const g = Math.min(1, warpActionGateV1(sim));
  if (plan.lane && sim.t >= sim.windowStart) {
    const gy = rows[want], gx = W - 60 - g * (W - 260);
    const glow = ctx.createRadialGradient(gx, gy, 10, gx, gy, 70);
    glow.addColorStop(0, "rgba(255,210,122,.45)"); glow.addColorStop(1, "rgba(255,210,122,0)");
    ctx.fillStyle = glow; ctx.fillRect(gx - 70, gy - 70, 140, 140);
    ctx.strokeStyle = "#ffd27a"; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(gx, gy, 20, 40, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#3a2a08"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(gx, gy, 26, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd27a"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center"; ctx.fillText("Repère", gx, gy - 54);
  }
  const py = rows[sim.flightLane], px = 200;
  const aligned = sim.flightLane === want;
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(px, py + 26, 34, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = aligned ? "#9ef0d0" : "#f0a58a"; ctx.strokeStyle = "#0b1512"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px + 42, py); ctx.lineTo(px - 30, py - 18); ctx.lineTo(px - 16, py); ctx.lineTo(px - 30, py + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!aligned && want >= 0) {
    ctx.fillStyle = "#ffd27a"; ctx.font = "bold 22px system-ui"; ctx.textAlign = "center";
    ctx.fillText(want < sim.flightLane ? "↑" : "↓", px, py + (want < sim.flightLane ? -30 : 44));
  }
}

/** See {@link WarpBranchActionV1Props}. */
export default function WarpBranchActionV1({ scene, identity, onEmit, onExit, tripOpen }: WarpBranchActionV1Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(scene);
  const emitRef = useRef(onEmit);
  useEffect(() => { sceneRef.current = scene; emitRef.current = onEmit; });
  const [initialSim] = useState(() => createWarpActionSimV1(scene));
  const simRef = useRef<WarpActionSimV1>(initialSim);
  const held = useRef(new Set<string>());
  const edges = useRef(new Set<keyof WarpActionInputV1>());
  const [hud, setHud] = useState(() => ({ key: "", facing: 1 as -1 | 1, crouched: false, mode: "walk", prompt: "", flash: "", hint: "", x: 0, layer: "sol" }));

  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code in EDGE_KEYS || e.code === "KeyC") e.preventDefault();
      if (!e.repeat) { const k = EDGE_KEYS[e.code]; if (k) edges.current.add(k); }
      held.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => { held.current.delete(e.code); };
    const blur = () => held.current.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    let raf = 0; let last = performance.now();
    const frame = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      const h = held.current;
      const input: WarpActionInputV1 = { ...WARP_ACTION_IDLE_V1,
        left: h.has("ArrowLeft") || h.has("KeyA"), right: h.has("ArrowRight") || h.has("KeyD"),
        crouch: h.has("ArrowDown") || h.has("KeyS") || h.has("KeyC") };
      for (const k of edges.current) (input as unknown as Record<string, boolean>)[k] = true;
      edges.current.clear();
      const current = sceneRef.current;
      const step = stepWarpActionV1(simRef.current, current, input, dt);
      simRef.current = step.sim;
      for (const emit of step.emits) emitRef.current(emit);
      const sim = step.sim;
      const plan = warpActionPlanV1(current, sim.layer);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        drawBackdrop(ctx, current, plan, sim);
        if (plan.mode === "walk") drawWalk(ctx, current, plan, sim);
        else if (plan.mode === "duel") drawCliffDuel(ctx, plan, sim);
        else if (plan.mode === "fight" && current.kind === "encounter") drawFight(ctx, current, sim, plan);
        else if (plan.mode === "flight") drawFlight(ctx, plan, sim);
      }
      if (walkerRef.current) {
        const fl = floorFor(plan, current, sim.x);
        walkerRef.current.style.left = `${100 * sx(sim.x, plan.limit) / W}%`;
        walkerRef.current.style.bottom = `${100 * fl}%`;
        const groundFight = plan.mode === "fight" && !plan.air && current.kind === "encounter";
        walkerRef.current.style.transform = "";
        if (groundFight) {
          const lane = warpEncounterView(current.branch, current.record).lane;
          walkerRef.current.style.left = `${100 * laneXV1(HUNTER_FIGHT_X, lane) / W}%`;
          walkerRef.current.style.bottom = `${100 * (1 - fightRowsV1(false)[lane] / H)}%`;
          // The walker box is 0×0 at the feet, so scaling about its origin keeps the feet on the lane's ground line.
          walkerRef.current.style.transform = `scale(${(1.15 * laneScaleV1(lane)).toFixed(3)})`;
        }
        walkerRef.current.style.display = plan.mode === "walk" || plan.mode === "duel" || groundFight ? "block" : "none";
      }
      const target = plan.mode === "walk" ? warpActionTargetInReachV1(sim, plan) ?? warpActionTargetInReachV1(sim, plan, "up") : undefined;
      const hint = target ? `${target.key === "up" ? "↑" : "E"} · ${target.label}` : "";
      const next = { facing: sim.facing, crouched: sim.crouched, mode: plan.mode, prompt: plan.prompt, flash: sim.flash?.text ?? "", hint,
        x: Math.round(sim.x), layer: sim.layer };
      const key = JSON.stringify(next);
      setHud(prev => prev.key === key ? prev : { ...next, key });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, []);

  const meta = WARP_BRANCH_ACTION_DATA_V1.scenes[scene.kind];
  const texts = WARP_BRANCH_ACTION_DATA_V1.texts;
  const title = scene.kind === "encounter" ? `${WARP_BRANCH_ENCOUNTERS[scene.branch].title} · ${WARP_BRANCH_ENCOUNTERS[scene.branch].opponent}` : meta.title;
  const branch = scene.kind === "encounter" ? scene.branch : meta.branch;
  const keys = hud.mode === "duel" ? texts.duelKeys : hud.mode === "fight" ? texts.fightKeys : hud.mode === "flight" ? texts.flightKeys : texts.keys;
  return <section data-warp-action-v1={scene.kind} data-warp-action-branch={branch} data-warp-action-mode-live={hud.mode}
    data-warp-action-x={hud.x} data-warp-action-layer={hud.layer} aria-label={`${branch} · ${title} · temps réel`}
    style={{ position: "relative", background: "#070a0d", border: "1px solid #2b3a40", borderRadius: 6, padding: 8, color: "#eef7f3" }}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
      <h4 style={{ margin: 0 }}>{branch} · {title} <small style={{ opacity: .7 }}>· temps réel</small></h4>
      <button type="button" data-warp-action-exit onClick={onExit}>Version à boutons</button>
    </header>
    <p data-warp-action-prompt style={{ margin: "6px 0" }}>{tripOpen ? hud.prompt : "Voyage terminé."}</p>
    <div style={{ position: "relative", width: "100%", aspectRatio: `${W} / ${H}`, overflow: "hidden", borderRadius: 4 }}>
      <canvas ref={canvasRef} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <div ref={walkerRef} style={{ position: "absolute", width: 0, height: 0, left: 0, bottom: "18%", transformOrigin: "0 0" }}>
        <div style={{ position: "relative", transform: hud.crouched ? "scale(1.06, .68)" : undefined, transformOrigin: "0 0" }}>
          <WarpWalker identity={identity} position={0} facing={hud.facing} limit={1} inset={0} floor="0" crouched={hud.crouched}
            lightLoadout={scene.kind === "plains" || scene.kind === "airfield"} />
        </div>
      </div>
      {hud.hint && <div data-warp-action-hint style={{ position: "absolute", left: "50%", bottom: 8, transform: "translateX(-50%)",
        background: "rgba(10,20,18,.85)", border: "1px solid #9ef0d0", borderRadius: 4, padding: "2px 10px", fontWeight: 700 }}>{hud.hint}</div>}
      {hud.flash && <div role="status" data-warp-action-flash style={{ position: "absolute", left: "50%", top: 70, transform: "translateX(-50%)",
        background: "rgba(60,20,10,.85)", border: "1px solid #ff9a6a", borderRadius: 4, padding: "2px 10px" }}>{hud.flash}</div>}
    </div>
    <p style={{ margin: "6px 0 0", opacity: .8, fontSize: 13 }}>{keys}</p>
  </section>;
}
