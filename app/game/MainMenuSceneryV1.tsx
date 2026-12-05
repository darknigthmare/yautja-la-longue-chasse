"use client";
/* Layer bitmaps are plain decorative images; next/image would add nothing here. */
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import styles from "./MainMenuSceneryV1.module.css";
import {
  actorWalkKeyframesV1, emitterParticlesV1, eventDelayMsV1, eventPlanV1, isMenuNightV1, particleStateV1, pulseKeyframesV1,
  sceneMotionPlanV1, scrollLayoutV1, selectMainMenuSceneV1, sheetDriftKeyframesV1, walkerSheetKeyframesV1,
  MAIN_MENU_FRAME_PX_V1, MAIN_MENU_GLOWING_PARTICLES_V1, MAIN_MENU_PARALLAX_PX_V1, MAIN_MENU_SKY_SCALE_V1,
  type MainMenuAnimationV1, type MainMenuParticleV1, type MainMenuSceneLayerV1, type MainMenuSceneV1,
} from "./systems/mainMenuSceneV1";

const [FRAME_WIDTH_PX, FRAME_HEIGHT_PX] = MAIN_MENU_FRAME_PX_V1;
/** Particle canvases redraw at most this often (ms); the loop is shared by every emitter. */
const PARTICLE_FRAME_MS = 33;

export interface MainMenuSceneryV1Props {
  menuSceneKey?: string | null;
  resumeLocation?: string | null;
  /** Stable variant seed, e.g. `${slotId}:${savedAt}`. */
  seed: string;
  /** Test/preview injection; production derives the scene from the props above. */
  scene?: MainMenuSceneV1;
}

type LayerStatus = "pending" | "loaded" | "failed";
const subscribeNothing = () => () => {};
const readLocalNight = () => isMenuNightV1(new Date());
const readServerNight = () => false;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (callback: () => void) => {
  const query = typeof window !== "undefined" ? window.matchMedia?.(REDUCED_QUERY) : undefined;
  query?.addEventListener?.("change", callback);
  return () => query?.removeEventListener?.("change", callback);
};
const readReducedMotion = () => typeof window !== "undefined" && (window.matchMedia?.(REDUCED_QUERY).matches ?? false);
const readServerReducedMotion = () => false;
const cssUrl = (src: string) => `url("${src.replace(/"/g, "%22")}")`;
const documentHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";

/** Layers announce their events here so `sync`ed layers (a flash after lightning) can follow them. */
class SceneEventBusV1 {
  private listeners = new Map<string, Set<() => void>>();
  on(id: string, listener: () => void): () => void {
    const set = this.listeners.get(id) ?? new Set();
    set.add(listener); this.listeners.set(id, set);
    return () => { set.delete(listener); };
  }
  emit(id: string) { this.listeners.get(id)?.forEach(listener => listener()); }
}

interface ParticleItemV1 { draw: (seconds: number) => void }
/**
 * The scene's only requestAnimationFrame loop: redraws the particle canvases (~30 fps), runs only
 * while at least one emitter is registered and the document is visible.
 */
class ParticleDriverV1 {
  private items = new Set<ParticleItemV1>();
  private frame = 0;
  private last = 0;
  private origin = 0;
  add(item: ParticleItemV1): () => void {
    this.items.add(item); this.start();
    return () => { this.items.delete(item); if (!this.items.size) this.stop(); };
  }
  start() {
    if (this.frame || !this.items.size || documentHidden() || typeof window === "undefined") return;
    this.frame = window.requestAnimationFrame(this.tick);
  }
  stop() { if (this.frame) window.cancelAnimationFrame(this.frame); this.frame = 0; }
  private tick = (now: number) => {
    this.frame = 0;
    if (!this.origin) this.origin = now;
    if (now - this.last >= PARTICLE_FRAME_MS) { this.last = now; const seconds = (now - this.origin) / 1000; this.items.forEach(item => item.draw(seconds)); }
    this.start();
  };
}

interface SceneMotionV1 { reduced: boolean; particles: number; timed: boolean; bus: SceneEventBusV1; driver: ParticleDriverV1 }

function layerStyle(layer: MainMenuSceneLayerV1): CSSProperties {
  const [x, y, w, h] = layer.box;
  const a = layer.animation;
  const vars: Record<string, string | number> = {
    left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`,
    "--depth": layer.depth, "--scale": layer.sky ? MAIN_MENU_SKY_SCALE_V1 : 1, "--pivot": layer.pivot,
  };
  // Shader layers sample what is behind them: no opacity/filter on their box (it would isolate the backdrop).
  if (a.t !== "shader") {
    vars.opacity = layer.opacity;
    if (layer.brightness !== 1) vars.filter = `brightness(${layer.brightness})`;
  }
  if (a.t === "drift") {
    // px are expressed in the 2560 px frame; convert to % of this layer's own box.
    const boxPx = (a.axis === "x" ? w / 100 * FRAME_WIDTH_PX : h / 100 * FRAME_HEIGHT_PX) || 1;
    vars["--drift"] = `${(a.px / boxPx * 100).toFixed(3)}%`;
    vars["--duration"] = `${a.s}s`;
    if (a.rot) vars["--rot"] = `${a.rot / 2}deg`;
  } else if (a.t === "sheet") {
    vars["--frames"] = a.frames;
    vars["--duration"] = `${(a.frames / a.fps).toFixed(3)}s`;
    vars["--delay"] = `${(-layer.frameOffset / a.fps).toFixed(3)}s`;
  } else if (a.t === "event" && a.frames) {
    vars["--frames"] = a.frames;
  } else if (a.t === "pulse") {
    vars["--duration"] = `${a.s}s`;
    vars["--sweep-min"] = a.min;
    if (a.rot) vars["--spin-duration"] = `${(360 / Math.abs(a.rot)).toFixed(2)}s`;
  }
  if (a.t === "event" && a.grid) { vars["--cols"] = a.grid[0]; vars["--rows"] = a.grid[1]; }
  return vars as CSSProperties;
}

function contentStyle(layer: MainMenuSceneLayerV1): CSSProperties | undefined {
  if (!layer.mirror && layer.scale === 1) return undefined;
  return { transform: `scale(${layer.mirror ? -layer.scale : layer.scale}, ${layer.scale})` };
}

/** Moving element of a scroll: one tile longer than its (possibly slanted) wrapper, repeating the tile. */
function ScrollTiles({ animation, box, src, tint, children }: { animation: Extract<MainMenuAnimationV1, { t: "scroll" }>; box: readonly number[]; src: string; tint?: string | null; children?: ReactNode }) {
  const layout = scrollLayoutV1(animation, box);
  const offset = (100 - layout.oversize * 100) / 2;
  const size = `${layout.tileW}% ${layout.tileH}%`;
  const innerStyle = {
    width: `${layout.width}%`, height: `${layout.height}%`,
    backgroundImage: cssUrl(src), backgroundSize: size,
    "--from-x": `${layout.from[0]}%`, "--from-y": `${layout.from[1]}%`, "--to-x": `${layout.to[0]}%`, "--to-y": `${layout.to[1]}%`,
    "--duration": `${layout.durationS || 0}s`,
  } as CSSProperties;
  return <div className={styles.scrollWrap} style={{ left: `${offset}%`, top: `${offset}%`, width: `${layout.oversize * 100}%`, height: `${layout.oversize * 100}%`, transform: layout.angle ? `rotate(${-layout.angle}deg)` : undefined }}>
    <div className={styles.scrollInner} style={innerStyle} data-scene-scrolling={layout.durationS > 0 || undefined}>
      {tint ? <span className={styles.tint} style={{ background: tint, maskImage: cssUrl(src), WebkitMaskImage: cssUrl(src), maskSize: size, WebkitMaskSize: size, maskRepeat: "repeat", WebkitMaskRepeat: "repeat" }} /> : null}
      {children}
    </div>
  </div>;
}

/** Image-based layer: static, drift, sheet (walkers, flocks), scroll, pulse, event. */
function ImageLayer({ layer, onStatus, motion }: { layer: MainMenuSceneLayerV1; onStatus: (id: string, status: LayerStatus) => void; motion: SceneMotionV1 }) {
  const [src, setSrc] = useState(layer.nightSrc ?? layer.src);
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const moverRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const { reduced, timed, bus } = motion;
  const a = layer.animation;
  const path = layer.path;

  // Continuous motions played with Web Animations (compositor-only transform/opacity). Skipped under reduced motion.
  useEffect(() => {
    const mover = moverRef.current, strip = stripRef.current;
    if (reduced || !mover || typeof mover.animate !== "function") return;
    const running: Animation[] = [];
    if (path) {
      const walk = actorWalkKeyframesV1(path, layer.box[2]);
      // Start at a stable point of the cycle derived from the layer id, so several walkers don't march in step.
      const start = [...layer.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 7 / 7 * walk.durationMs;
      const body = mover.animate(walk.keyframes, { duration: walk.durationMs, iterations: Infinity, easing: "linear" });
      body.currentTime = start; running.push(body);
      if (a.t === "sheet" && strip) {
        // Legs move only while walking: the sheet holds frame 0 during each pause.
        const legs = walkerSheetKeyframesV1(path, a);
        const steps = strip.animate(legs.keyframes, { duration: legs.durationMs, iterations: Infinity });
        steps.currentTime = start; running.push(steps);
      }
    } else if (a.t === "sheet" && a.dx) {
      const travel = sheetDriftKeyframesV1(layer.box, a.dx);
      if (travel.durationMs > 0) running.push(mover.animate(travel.keyframes, { duration: travel.durationMs, iterations: Infinity, easing: "linear" }));
    }
    if (a.t === "pulse") {
      const pulse = pulseKeyframesV1(a, layer.seed);
      if (pulse.keyframes.length) running.push(mover.animate(pulse.keyframes, { duration: pulse.durationMs, iterations: Infinity, easing: pulse.easing }));
    } else if (a.t === "scroll" && a.pulse) {
      running.push(mover.animate([{ opacity: a.pulse[0] }, { opacity: a.pulse[1] }], { duration: 4000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
    }
    return () => running.forEach(animation => animation.cancel());
  }, [reduced, path, a, layer.box, layer.id, layer.seed]);

  // One-shot events on a seeded timer (or following the layer they sync to); paused while the page is hidden.
  useEffect(() => {
    const mover = moverRef.current, strip = stripRef.current;
    if (a.t !== "event" || reduced || !mover || typeof mover.animate !== "function") return;
    let fired = 0, timer = 0;
    let running: Animation[] = [];
    const fire = () => {
      const plan = eventPlanV1(a, layer.box, layer.seed, fired++);
      running.forEach(animation => animation.cancel());
      running = [mover.animate(plan.keyframes, { duration: plan.durationMs, easing: "linear" })];
      if (strip && plan.cell !== null && a.grid) {
        const [cols] = a.grid;
        strip.style.transform = `translate(${-(plan.cell % cols) / cols * 100}%, ${-Math.floor(plan.cell / cols) / a.grid[1] * 100}%)`;
      }
      if (strip && plan.sheet) running.push(strip.animate(plan.sheet.keyframes, { duration: plan.sheet.durationMs, iterations: plan.sheet.iterations }));
      bus.emit(layer.baseId);
    };
    if (a.sync) {
      const off = bus.on(a.sync, () => { if (!documentHidden()) fire(); });
      return () => { off(); running.forEach(animation => animation.cancel()); };
    }
    if (!timed) return;
    const schedule = () => { timer = window.setTimeout(() => { timer = 0; fire(); schedule(); }, eventDelayMsV1(layer.seed, a.every, fired)); };
    const onVisibility = () => {
      if (documentHidden()) { window.clearTimeout(timer); timer = 0; }
      else if (!timer) schedule();
    };
    if (!documentHidden()) schedule();
    document.addEventListener("visibilitychange", onVisibility);
    return () => { document.removeEventListener("visibilitychange", onVisibility); window.clearTimeout(timer); running.forEach(animation => animation.cancel()); };
  }, [a, reduced, timed, bus, layer.box, layer.seed, layer.baseId]);

  const report = (ok: boolean) => {
    if (!ok && src !== layer.src) { setSrc(layer.src); return; } // missing night variant: retry the day file
    setFailed(!ok); onStatus(layer.id, ok ? "loaded" : "failed");
  };
  // An image cached before hydration may have settled before React attached its handlers.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete) { if (image.naturalWidth > 0) onStatus(layer.id, "loaded"); }
  }, [layer.id, onStatus]);

  const framed = a.t === "sheet" || (a.t === "event" && !!a.frames && a.frames > 1);
  const grid = a.t === "event" && a.grid ? a.grid : null;
  const clip = framed || !!grid || a.t === "scroll";
  const tint = layer.tint;
  const probeOnly = a.t === "scroll";
  const image = <img ref={imageRef} className={probeOnly ? styles.probe : styles.image} src={src} alt="" decoding="async" draggable={false}
    onLoad={() => report(true)} onError={() => report(false)} />;
  const tintSpan = tint && !probeOnly ? <span className={styles.tint} style={{ background: tint, maskImage: cssUrl(src), WebkitMaskImage: cssUrl(src) }} /> : null;
  const overlay = layer.overlay
    ? <span className={styles.overlay} style={{ maskImage: cssUrl(src), WebkitMaskImage: cssUrl(src) }}>
      <ScrollTiles animation={{ t: "scroll", dir: layer.overlay.dir, pxs: layer.overlay.pxs, tile: layer.overlay.tile, both: 1 }} box={layer.box} src={layer.overlay.src} />
    </span>
    : null;
  const restOpacity = a.t === "event" ? (a.ty !== undefined ? 1 : 0) : undefined;
  const moverStyle: CSSProperties = { opacity: restOpacity };
  if (path) moverStyle.transform = `scaleX(${path.dir === "left" ? -1 : 1})`;
  return <div className={styles.layer} style={layerStyle(layer)} hidden={failed}
    data-scene-layer={layer.id} data-scene-animation={a.t} data-scene-depth={layer.depth}
    data-scene-loop={a.t === "sheet" ? a.loop : undefined}
    data-scene-axis={a.t === "drift" ? a.axis : undefined}
    data-scene-path={path ? path.loop : undefined}
    data-scene-driven={path && a.t === "sheet" ? "" : undefined}
    data-scene-sway={(a.t === "drift" && a.rot) || (a.t === "scroll" && a.sway) ? "" : undefined}
    data-scene-spin={a.t === "pulse" && a.rot ? (a.rot < 0 ? "ccw" : "cw") : undefined}
    data-scene-sweep={a.t === "pulse" && a.seq ? "" : undefined}
    data-scene-event={a.t === "event" ? (a.sync ? `sync:${a.sync}` : "timer") : undefined}>
    <div ref={moverRef} className={styles.mover} style={moverStyle}>
      <div className={styles.content} style={contentStyle(layer)} data-clip={clip || undefined} data-scene-fx={layer.fx ?? undefined}>
        {a.t === "scroll"
          ? <>{image}<ScrollTiles animation={a} box={layer.box} src={src} tint={tint} /></>
          : <div ref={stripRef} className={styles.strip} data-frames={framed || undefined} data-grid={grid ? "" : undefined}>{image}{tintSpan}</div>}
        {overlay}
      </div>
    </div>
  </div>;
}

/** Shared particle atlas images, decoded once per page. */
const atlasCache = new Map<string, Promise<HTMLImageElement>>();
function loadAtlas(src: string): Promise<HTMLImageElement> {
  let pending = atlasCache.get(src);
  if (!pending) {
    pending = new Promise((resolve, reject) => { const image = new Image(); image.decoding = "async"; image.onload = () => resolve(image); image.onerror = reject; image.src = src; });
    pending.catch(() => atlasCache.delete(src));
    atlasCache.set(src, pending);
  }
  return pending;
}

/** Cut (and tint) the atlas cells an emitter uses into small canvases. */
function cellSprites(atlas: HTMLImageElement, grid: readonly [number, number], cells: readonly number[], tint: string | null): Map<number, HTMLCanvasElement> {
  const sprites = new Map<number, HTMLCanvasElement>();
  const cellW = atlas.naturalWidth / grid[0], cellH = atlas.naturalHeight / grid[1];
  for (const cell of cells) {
    const canvas = document.createElement("canvas");
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    const sx = (cell % grid[0]) * cellW, sy = Math.floor(cell / grid[0]) * cellH;
    ctx.drawImage(atlas, sx, sy, cellW, cellH, 0, 0, 64, 64);
    if (tint) {
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = tint; ctx.fillRect(0, 0, 64, 64);
      ctx.globalCompositeOperation = "destination-in"; ctx.drawImage(atlas, sx, sy, cellW, cellH, 0, 0, 64, 64);
    }
    sprites.set(cell, canvas);
  }
  return sprites;
}

/** Particles from the shared atlas on one small canvas, drawn by the scene's particle loop. */
function EmitterLayer({ layer, motion }: { layer: MainMenuSceneLayerV1; motion: SceneMotionV1 }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { particles: count, driver } = motion;
  const a = layer.animation;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (a.t !== "emitter" || !canvas || count <= 0 || typeof window === "undefined") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let alive = true, unregister = () => {};
    const resize = () => {
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.min(1600, Math.round(canvas.clientWidth * ratio)));
      canvas.height = Math.max(1, Math.min(1600, Math.round(canvas.clientHeight * ratio)));
    };
    resize();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    const particles: MainMenuParticleV1[] = emitterParticlesV1(layer.seed, count, a);
    const glow = MAIN_MENU_GLOWING_PARTICLES_V1.includes(a.cell);
    const boxFramePx = Math.max(1, layer.box[2] / 100 * FRAME_WIDTH_PX);
    loadAtlas(layer.src).then(atlas => {
      if (!alive) return;
      const sprites = cellSprites(atlas, a.grid, a.cells, layer.tint);
      unregister = driver.add({
        draw: seconds => {
          const { width, height } = canvas;
          ctx.clearRect(0, 0, width, height);
          ctx.globalCompositeOperation = glow ? "lighter" : "source-over";
          const pxScale = width / boxFramePx;
          for (const particle of particles) {
            const state = particleStateV1(particle, a, seconds);
            const sprite = sprites.get(particle.cell);
            if (!sprite || state.alpha <= 0.01) continue;
            const size = particle.size * pxScale;
            ctx.globalAlpha = state.alpha;
            ctx.drawImage(sprite, state.x * width - size / 2, state.y * height - size / 2, size, size);
          }
          ctx.globalAlpha = 1;
        },
      });
    }, () => {});
    return () => { alive = false; unregister(); observer?.disconnect(); ctx.clearRect(0, 0, canvas.width, canvas.height); };
  }, [a, count, driver, layer.seed, layer.src, layer.tint, layer.box]);
  return <div className={styles.layer} style={layerStyle(layer)} data-scene-layer={layer.id} data-scene-animation="emitter"
    data-scene-depth={layer.depth} data-scene-flow={a.t === "emitter" ? a.flow : undefined} data-scene-particles={count}>
    <canvas ref={canvasRef} className={styles.particles} />
  </div>;
}

/** Image-less effects in CSS. heat-haze: two softly blurred, wavering bands of what lies behind. */
function ShaderLayer({ layer }: { layer: MainMenuSceneLayerV1 }) {
  const effect = layer.animation.t === "shader" ? layer.animation.fx : "";
  if (effect !== "heat-haze") return null; // unknown effects draw nothing
  return <div className={styles.layer} style={layerStyle(layer)} data-scene-layer={layer.id} data-scene-animation="shader" data-scene-shader={effect} data-scene-depth={layer.depth}>
    <span className={styles.haze} />
    <span className={styles.haze} />
  </div>;
}

function SceneLayer({ layer, onStatus, motion }: { layer: MainMenuSceneLayerV1; onStatus: (id: string, status: LayerStatus) => void; motion: SceneMotionV1 }) {
  if (layer.animation.t === "shader") return <ShaderLayer layer={layer} />;
  if (layer.animation.t === "emitter") return <EmitterLayer layer={layer} motion={motion} />;
  return <ImageLayer layer={layer} onStatus={onStatus} motion={motion} />;
}

/**
 * Animated, layered main menu background. Purely decorative: aria-hidden,
 * pointer-events none, never focusable. Shows today's village image until a
 * layer loads, and keeps it if none does. Under prefers-reduced-motion every
 * layer stays on frame 0, without particles or events.
 */
export default function MainMenuSceneryV1({ menuSceneKey, resumeLocation, seed, scene: injected }: MainMenuSceneryV1Props) {
  // Real local time decides night (the campaign has no time-of-day state); read after mount to keep SSR stable.
  const isNight = useSyncExternalStore(subscribeNothing, readLocalNight, readServerNight);
  const reduced = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, readServerReducedMotion);
  const scene = useMemo(() => injected ?? selectMainMenuSceneV1({ menuSceneKey, resumeLocation, isNight, seed }),
    [injected, menuSceneKey, resumeLocation, isNight, seed]);
  const sceneId = `${scene.backgroundId ?? "fallback"}:${scene.layers.map(layer => layer.nightSrc ?? layer.src).join("|")}`;
  // Statuses are scoped to the scene they were observed for; a new scene starts empty.
  const [observed, setObserved] = useState<{ sceneId: string; statuses: Record<string, LayerStatus> }>({ sceneId, statuses: {} });
  const onStatus = useCallback((id: string, status: LayerStatus) => setObserved(current => {
    const statuses = current.sceneId === sceneId ? current.statuses : {};
    return statuses[id] === status && current.sceneId === sceneId ? current : { sceneId, statuses: { ...statuses, [id]: status } };
  }), [sceneId]);
  const statuses = observed.sceneId === sceneId ? observed.statuses : {};
  const anyLoaded = scene.layers.some(layer => statuses[layer.id] === "loaded");

  const plan = useMemo(() => sceneMotionPlanV1(scene.layers, reduced), [scene.layers, reduced]);
  const [bus] = useState(() => new SceneEventBusV1());
  const [driver] = useState(() => new ParticleDriverV1());
  const totalParticles = Object.values(plan.particles).reduce((sum, n) => sum + n, 0);
  // The particle loop stops while the page is hidden and resumes when it is shown again.
  useEffect(() => {
    const onVisibility = () => { if (documentHidden()) driver.stop(); else driver.start(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { document.removeEventListener("visibilitychange", onVisibility); driver.stop(); };
  }, [driver]);

  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !scene.layers.length || typeof window === "undefined") return;
    const motion = window.matchMedia?.(REDUCED_QUERY);
    let frame = 0, x = 0, y = 0;
    const apply = () => { frame = 0; root.style.setProperty("--pointer-x", x.toFixed(4)); root.style.setProperty("--pointer-y", y.toFixed(4)); };
    const move = (event: PointerEvent) => {
      if (motion?.matches) { x = 0; y = 0; }
      else { x = event.clientX / Math.max(1, window.innerWidth) * 2 - 1; y = event.clientY / Math.max(1, window.innerHeight) * 2 - 1; }
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); if (frame) window.cancelAnimationFrame(frame); };
  }, [scene.layers.length]);

  return <div ref={rootRef} className={styles.root} aria-hidden="true" data-campaign-scenery
    data-scene-background={scene.backgroundId ?? "fallback"} data-scene-source={scene.source} data-scene-night={isNight || undefined}
    data-scene-loaded={anyLoaded || undefined} data-scene-motion={reduced ? "reduced" : "full"} data-scene-particles={totalParticles}
    style={{ "--parallax-px": `${MAIN_MENU_PARALLAX_PX_V1}px` } as CSSProperties}>
    <img className={styles.fallback} src={scene.fallbackSrc} alt="" fetchPriority="high" decoding="async"
      hidden={anyLoaded} data-campaign-scenery-fallback />
    {scene.layers.length ? <div className={styles.frame}>
      {scene.layers.map(layer => <SceneLayer key={`${sceneId}:${layer.id}`} layer={layer} onStatus={onStatus}
        motion={{ reduced, particles: plan.particles[layer.id] ?? 0, timed: plan.events.includes(layer.id), bus, driver }} />)}
    </div> : null}
  </div>;
}
