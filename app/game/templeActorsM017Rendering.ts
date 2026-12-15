import type { SoloV70State } from "./systems/firstHuntSoloV70";
import { TEMPLE_ACTOR_LABELS_M017, TEMPLE_ACTORS_DATA_M017, type TempleActorM017, type TempleActorModeM017, type TempleActorsM017 } from "./systems/templeActorsM017";

/**
 * Draws the R2-M017 « Rampants des conduits » in the Temple. The creature is an original painted
 * sprite (art-source/temple-crawler-m017-v1, scripts/generate-temple-crawler-m017-v1.mjs); the
 * procedural shell shapes stay as the fallback while the sheet loads, or for good if it fails.
 * Bodies are drawn in world space under Saar, Vek and the hunter (hook of drawFirstHuntSoloV70);
 * the telegraph ring, awareness gauge and label are drawn over everything. The camera follows
 * the same rule as `drawFirstHuntSoloV70`: x clamped around 45 % of the view.
 */
export const TEMPLE_CRAWLER_SHEET_M017 = "/game/sprites/temple/crawler-m017-sheet.webp";
/** Sheet layout: seven 256x128 frames facing right, feet on y 122. */
export const TEMPLE_CRAWLER_SHEET_LAYOUT_M017 = {
  width: 1792, height: 128, frameWidth: 256, frameHeight: 128, groundY: 122,
  frames: ["idle", "move-a", "move-b", "windup", "lunge", "hit", "death"],
} as const;
export type TempleCrawlerFrameM017 = typeof TEMPLE_CRAWLER_SHEET_LAYOUT_M017.frames[number];
/** World size of one drawn frame: the body reads about 113 px long and 40 px tall, under the hips of Saar and Vek (102 px). */
export const TEMPLE_CRAWLER_DRAW_M017 = { width: 120, height: 60 } as const;
/** Height of the lunge arc, world px. */
const LUNGE_LIFT = 10;

/** Sheet frame of an actor mode. Movement alternates the two stride frames (held on move-a with reduced motion). */
export function templeCrawlerFrameM017(mode: TempleActorModeM017, tick: number, reducedMotion: boolean, paused = false): TempleCrawlerFrameM017 {
  const stride = (period: number): TempleCrawlerFrameM017 => reducedMotion ? "move-a" : Math.floor(tick / period) % 2 ? "move-b" : "move-a";
  switch (mode) {
    case "patrol": return paused ? "idle" : stride(10);
    case "alert": return "idle";
    case "stalk": return stride(6);
    case "flee": return stride(5);
    case "windup": return "windup";
    case "strike": return "lunge";
    case "recover": return "hit";
    case "dead": return "death";
  }
}

let crawlerSheetImage: HTMLImageElement | null = null;
/** Shared sheet, requested on first draw; null until decoded (and in non-DOM contexts). */
function crawlerSheet(): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!crawlerSheetImage) { crawlerSheetImage = new Image(); crawlerSheetImage.decoding = "async"; crawlerSheetImage.src = TEMPLE_CRAWLER_SHEET_M017; }
  return crawlerSheetImage.complete && crawlerSheetImage.naturalWidth > 0 ? crawlerSheetImage : null;
}

// The engine samples the length of the *next* rest as soon as the
// patrol leaves a waypoint. Only its arrival (within 2 world px, as in
// stepTempleActorsM017) means the actor has actually stopped walking.
function atPatrolStopM017(actor: TempleActorM017) {
  return actor.mode === "patrol" && Math.abs(actor.patrol[actor.target] - actor.x) < 2;
}

/** Body scale of the procedural fallback (about 60 px long before scaling). */
const SCALE = 1.9;
/** Procedural fallback body (the first M017 shapes), origin at the feet. */
function drawFallbackBodyM017(ctx: CanvasRenderingContext2D, s: Pick<SoloV70State, "tick">, actor: TempleActorM017, reducedMotion: boolean) {
    const { x, y, facing, mode } = actor;
    const dead = mode === "dead";
    const crouch = mode === "windup" ? 6 : mode === "strike" ? -4 : 0;
    const still = dead || reducedMotion || atPatrolStopM017(actor);
    const walking = !still && (mode === "patrol" || mode === "stalk" || mode === "flee");
    const wobble = still ? 0 : Math.sin((s.tick + x) / 5) * 1.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(SCALE, SCALE);
    // Contact shadow.
    ctx.fillStyle = "#0008"; ctx.beginPath(); ctx.ellipse(0, 1, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Legs: three pairs of resin hooks.
    ctx.strokeStyle = dead ? "#4a4640" : "#2c2a24"; ctx.lineWidth = 3;
    if (!dead) for (let i = -1; i <= 1; i++) {
      const lx = i * 12, lift = walking ? Math.sin(s.tick / 3 + i) * 3 : 0;
      ctx.beginPath(); ctx.moveTo(lx, -12 + crouch); ctx.lineTo(lx - 8, -4 - lift); ctx.lineTo(lx - 12, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx, -12 + crouch); ctx.lineTo(lx + 8, -4 + lift); ctx.lineTo(lx + 12, 0); ctx.stroke();
    }
    // Segmented shell.
    const shell = dead ? "#5b5650" : mode === "windup" ? "#7a4a2a" : "#3d3a30";
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? shell : dead ? "#67615a" : "#4c4838";
      ctx.beginPath();
      ctx.ellipse(-facing * i * 9, (dead ? -5 : -16 + crouch) + wobble * (i % 2 ? 1 : -1), 13 - i * 1.5, dead ? 5 : 10 - i, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ember eyes; brighter while telegraphing.
    if (!dead) {
      ctx.fillStyle = mode === "windup" ? "#ffb347" : mode === "patrol" ? "#c0603a" : "#f07a3a";
      ctx.beginPath(); ctx.arc(facing * 10, -18 + crouch, 2.6, 0, Math.PI * 2); ctx.arc(facing * 6, -20 + crouch, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

/**
 * Crawler bodies only, in world space (the caller has applied the camera). drawFirstHuntSoloV70
 * calls this before the NPCs so a crawler never hides Saar, Vek or the hunter.
 */
export function drawTempleActorBodiesM017(ctx: CanvasRenderingContext2D, s: SoloV70State, set: TempleActorsM017 | null, reducedMotion: boolean) {
  if (!set) return;
  const image = crawlerSheet(), L = TEMPLE_CRAWLER_SHEET_LAYOUT_M017, W = TEMPLE_CRAWLER_DRAW_M017;
  set.actors.forEach((actor, i) => {
    if (!image) { drawFallbackBodyM017(ctx, s, actor, reducedMotion); return; }
    const { x, y, facing, mode } = actor;
    const frame = L.frames.indexOf(templeCrawlerFrameM017(mode, s.tick + i * 7, reducedMotion, atPatrolStopM017(actor)));
    const arc = mode === "strike" && !reducedMotion ? Math.sin(Math.min(1, actor.modeTicks / TEMPLE_ACTORS_DATA_M017.decision.strikeTicks) * Math.PI) : 0;
    ctx.save();
    // Contact shadow, thinner while the lunge is in the air.
    ctx.fillStyle = "#0009"; ctx.beginPath(); ctx.ellipse(x, y + 1, 48 - arc * 12, 6 - arc * 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x, y - arc * LUNGE_LIFT);
    ctx.scale(facing, 1);
    ctx.drawImage(image, frame * L.frameWidth, 0, L.frameWidth, L.frameHeight,
      -W.width / 2, -W.height * L.groundY / L.frameHeight, W.width, W.height);
    ctx.restore();
  });
}

/**
 * Crawler overlay: telegraph ring, awareness gauge, state label and the blade arc. With
 * `bodies` (default) it also draws the bodies first, for callers without the under-NPC hook.
 */
export function drawTempleActorsM017(ctx: CanvasRenderingContext2D, s: SoloV70State, set: TempleActorsM017 | null, reducedMotion: boolean,
  options: { bodies?: boolean } = {}) {
  if (!set) return;
  const width = ctx.canvas.width;
  const camera = Math.max(0, Math.min(1120 - width, s.player.x - width * 0.45));
  ctx.save();
  ctx.translate(-camera, 0);
  if (options.bodies !== false) drawTempleActorBodiesM017(ctx, s, set, reducedMotion);
  for (const actor of set.actors) {
    const { x, y, mode } = actor;
    const dead = mode === "dead";
    // « BOND ANNONCÉ » telegraph: a bright ring around the body, over the NPCs.
    if (mode === "windup") {
      ctx.strokeStyle = "#ffb347cc"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 22, 66, 34, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Awareness gauge and state.
    if (!dead && actor.awareness > 0.05) {
      ctx.fillStyle = "#0009"; ctx.fillRect(x - 22, y - 70, 44, 5);
      ctx.fillStyle = actor.awareness >= TEMPLE_ACTORS_DATA_M017.decision.huntAt ? "#f07a3a" : "#d9c27a";
      ctx.fillRect(x - 22, y - 70, 44 * actor.awareness, 5);
    }
    ctx.fillStyle = mode === "windup" ? "#ffb347" : dead ? "#9a958c" : "#d9c9a8";
    ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`RAMPANT · ${TEMPLE_ACTOR_LABELS_M017[mode]}`, x, y - 76);
  }
  if (set.swingTicks > 0) {
    const a = s.player;
    ctx.strokeStyle = "#e8f2ff"; ctx.lineWidth = 3; ctx.globalAlpha = set.swingTicks / TEMPLE_ACTORS_DATA_M017.blade.swingTicks;
    ctx.beginPath(); ctx.arc(a.x + a.facing * 30, a.y - 40, 46, a.facing > 0 ? -1.1 : Math.PI - 0.5, a.facing > 0 ? 0.5 : Math.PI + 1.1); ctx.stroke();
  }
  ctx.restore();
}
