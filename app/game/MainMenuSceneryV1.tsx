"use client";
/* Layer bitmaps are plain decorative images; next/image would add nothing here. */
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import styles from "./MainMenuSceneryV1.module.css";
import {
  actorWalkKeyframesV1, isMenuNightV1, selectMainMenuSceneV1, MAIN_MENU_PARALLAX_PX_V1, MAIN_MENU_SKY_SCALE_V1,
  type MainMenuSceneLayerV1, type MainMenuSceneV1,
} from "./systems/mainMenuSceneV1";

/** Frame reference width in px (manifest conventions.frame.runtimeSize). */
const FRAME_WIDTH_PX = 2560;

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

function layerStyle(layer: MainMenuSceneLayerV1): CSSProperties {
  const [x, y, w, h] = layer.box;
  const vars: Record<string, string | number> = {
    left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, opacity: layer.opacity,
    "--depth": layer.depth, "--scale": layer.sky ? MAIN_MENU_SKY_SCALE_V1 : 1,
  };
  if (layer.animation.t === "drift") {
    // px are expressed in the 2560 px frame; convert to % of this layer's own box.
    const boxPx = (layer.animation.axis === "x" ? w / 100 * FRAME_WIDTH_PX : h / 100 * FRAME_WIDTH_PX * 9 / 16) || 1;
    vars["--drift"] = `${(layer.animation.px / boxPx * 100).toFixed(3)}%`;
    vars["--duration"] = `${layer.animation.s}s`;
  } else if (layer.animation.t === "sheet") {
    vars["--frames"] = layer.animation.frames;
    vars["--duration"] = `${(layer.animation.frames / layer.animation.fps).toFixed(3)}s`;
  }
  return vars as CSSProperties;
}

function SceneLayer({ layer, onStatus }: { layer: MainMenuSceneLayerV1; onStatus: (id: string, status: LayerStatus) => void }) {
  const [src, setSrc] = useState(layer.nightSrc ?? layer.src);
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const path = layer.path;
  const boxWidth = layer.box[2];
  // Actor walk: Web Animations on the box-sized walker, skipped under reduced motion (the actor stays at fromX).
  useEffect(() => {
    const walker = walkerRef.current;
    if (!walker || !path || typeof walker.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const { keyframes, durationMs } = actorWalkKeyframesV1(path, boxWidth);
    // Start at a stable point of the cycle derived from the layer id, so several walkers don't march in step.
    const animation = walker.animate(keyframes, { duration: durationMs, iterations: Infinity, easing: "linear" });
    animation.currentTime = [...layer.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 7 / 7 * durationMs;
    return () => animation.cancel();
  }, [path, boxWidth, layer.id]);
  const report = (ok: boolean) => {
    if (!ok && src !== layer.src) { setSrc(layer.src); return; } // missing night variant: retry the day file
    setFailed(!ok); onStatus(layer.id, ok ? "loaded" : "failed");
  };
  // An image cached before hydration may have settled before React attached its handlers.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete) { if (image.naturalWidth > 0) onStatus(layer.id, "loaded"); }
  }, [layer.id, onStatus]);
  const animation = layer.animation.t;
  const sheet = animation === "sheet";
  const image = <img ref={imageRef} className={sheet ? styles.sheet : styles.image} src={src} alt="" decoding="async" draggable={false}
    onLoad={() => report(true)} onError={() => report(false)} />;
  return <div className={styles.layer} style={layerStyle(layer)} hidden={failed}
    data-scene-layer={layer.id} data-scene-animation={animation} data-scene-depth={layer.depth}
    data-scene-loop={sheet && layer.animation.t === "sheet" ? layer.animation.loop : undefined}
    data-scene-axis={layer.animation.t === "drift" ? layer.animation.axis : undefined}
    data-scene-path={path ? path.loop : undefined}>
    {path ? <div ref={walkerRef} className={styles.walker}
      style={{ transform: `scaleX(${path.dir === "left" ? -1 : 1})` }}>{image}</div> : image}
  </div>;
}

/**
 * Animated, layered main menu background. Purely decorative: aria-hidden,
 * pointer-events none, never focusable. Shows today's village image until a
 * layer loads, and keeps it if none does.
 */
export default function MainMenuSceneryV1({ menuSceneKey, resumeLocation, seed, scene: injected }: MainMenuSceneryV1Props) {
  // Real local time decides night (the campaign has no time-of-day state); read after mount to keep SSR stable.
  const isNight = useSyncExternalStore(subscribeNothing, readLocalNight, readServerNight);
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

  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !scene.layers.length || typeof window === "undefined") return;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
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
    data-scene-loaded={anyLoaded || undefined}
    style={{ "--parallax-px": `${MAIN_MENU_PARALLAX_PX_V1}px` } as CSSProperties}>
    <img className={styles.fallback} src={scene.fallbackSrc} alt="" fetchPriority="high" decoding="async"
      hidden={anyLoaded} data-campaign-scenery-fallback />
    {scene.layers.length ? <div className={styles.frame}>
      {scene.layers.map(layer => <SceneLayer key={`${sceneId}:${layer.id}`} layer={layer} onStatus={onStatus} />)}
    </div> : null}
  </div>;
}
