"use client";
import { useEffect, useRef } from "react";
import type { HunterAppearance, WeaponId } from "../types";
import { fpsRiteFamilyV1 } from "./fpsRiteHandsV1";
import { FPS_REFERENCE_VIEWMODEL_ART_V1, layoutFpsReferenceViewmodelV1 } from "./fpsReferenceViewmodelsV1";
import type { FpsMaskSignalV1 } from "./fpsImmersionV1";
import styles from "../HuntCanvas.module.css";

/** Local playback inside the native pause. The only provenance is the
 * scanned mark. No identity, witness, outcome or physical item is inferred. */
export function FpsMaskEchoV1({ signal, appearance, weaponId, fallback, onReturn }: {
  signal: FpsMaskSignalV1;
  appearance: HunterAppearance;
  weaponId: WeaponId;
  fallback: string;
  onReturn: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const family = fpsRiteFamilyV1(appearance);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const source = FPS_REFERENCE_VIEWMODEL_ART_V1.find(v => v.family === family && v.mode === "wrist-computer");
    const echo = new Image(), backdrop = new Image(), wrist = new Image();
    const length = 7;
    let frame = 0, start = 0, elapsed = 0;
    let layout: ReturnType<typeof layoutFpsReferenceViewmodelV1> | undefined;
    function draw(now: number) {
      if (!canvas || !ctx) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(canvas.clientWidth * scale)), height = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (width !== canvas.width || height !== canvas.height || !layout) {
        canvas.width = width; canvas.height = height;
        if (source) layout = layoutFpsReferenceViewmodelV1(source,
          { family, activeItem: { kind: "weapon", id: weaponId }, mounts: [], visualIds: [], state: "default", held: true },
          { width, height, focal: height }, { x: .5, y: .44 });
      }
      const landscape = echo.naturalWidth ? echo : backdrop;
      if (!start && landscape.naturalWidth) start = now;
      elapsed = start ? Math.min(length, (now - start) / 1000) : 0;
      const still = reduced.matches;
      const w = width, h = height;
      ctx.fillStyle = "#160e10"; ctx.fillRect(0, 0, w, h);
      if (landscape.naturalWidth) {
        const fit = Math.max(w / landscape.naturalWidth, h / landscape.naturalHeight);
        const dw = landscape.naturalWidth * fit, dh = landscape.naturalHeight * fit;
        ctx.drawImage(landscape, (w - dw) * (.5 + (signal.number - 2) * .22), (h - dh) * .55, dw, dh);
      }
      // Ash crosses the reconstructed view at three depths. It never adds
      // targets, recognisable faces or a fabricated account of the last blow.
      for (let i = 0; i < 72; i++) {
        const z = 1 + (i % 3), t = still ? 0 : elapsed;
        const x = ((i * .618 + t * .013 * z + signal.number * .17) % 1) * w;
        const y = ((i * .137 + t * .018 * z) % 1) * h;
        ctx.fillStyle = i % 4 ? "#e5d7ba70" : "#fc8b41ab";
        ctx.fillRect(x, y, z * h / 900, z * h / 620);
      }
      const edge = ctx.createRadialGradient(w / 2, h * .44, h * .1, w / 2, h * .44, Math.hypot(w, h) * .53);
      edge.addColorStop(0, "#381b1300"); edge.addColorStop(.65, "#16080b42"); edge.addColorStop(1, "#080406fa");
      ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#130b112e";
      for (let y = 0; y < h; y += Math.max(3, h / 230)) ctx.fillRect(0, y, w, 1);
      const progress = elapsed / length;
      if (wrist.naturalWidth && layout?.framingStatus === "ready") {
        const tr = layout.transform;
        const lower = still ? .18 : .28 * Math.sin(progress * Math.PI) ** 2;
        ctx.save(); ctx.translate(tr.translateX, tr.translateY + h * lower);
        ctx.rotate(tr.rotationRadians); ctx.scale(tr.scale, tr.scale);
        ctx.drawImage(wrist, ...layout.crop, ...layout.crop); ctx.restore();
      }
      const unit = Math.min(w, h);
      ctx.strokeStyle = "#f2af79"; ctx.lineWidth = Math.max(1, unit * .0025);
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        const x = w / 2 + sign * w * .419;
        ctx.moveTo(x, h * .36); ctx.lineTo(x + sign * unit * .04, h * .42);
        ctx.lineTo(x + sign * unit * .04, h * .55); ctx.lineTo(x, h * .61); ctx.stroke();
        for (let j = 0; j < 3; j++) {
          ctx.fillStyle = j + 1 === signal.number ? "#ffc796" : "#855045";
          ctx.fillRect(x - unit * .01, h * (.45 + j * .035), unit * .02, unit * .007);
        }
      }
      ctx.fillStyle = "#511b19"; ctx.fillRect(w * .3, h * .145, w * .4, unit * .005);
      ctx.fillStyle = "#ffc796"; ctx.fillRect(w * .3, h * .145, w * .4 * progress, unit * .005);
      canvas.dataset.phase = !start ? "loading" : elapsed < 1.5 ? "link" : elapsed < length ? "echo" : "end";
      if (start && elapsed < length) frame = requestAnimationFrame(draw);
    }
    const redraw = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
    echo.onload = backdrop.onload = wrist.onload = redraw;
    echo.src = "/game/assets/fps/rites-v1/cinder-echo.webp"; backdrop.src = fallback;
    if (source) wrist.src = source.src;
    const resize = new ResizeObserver(redraw); resize.observe(canvas); redraw();
    return () => {
      echo.onload = backdrop.onload = wrist.onload = null;
      resize.disconnect(); cancelAnimationFrame(frame);
    };
  }, [family, fallback, signal.number, weaponId]);
  return <div className={styles.fpsMaskEchoV1}>
    <canvas ref={ref} data-hunt-fps-memory={signal.id} aria-label="Fragment visuel du biomask, pentes volcaniques de Cinder-12" />
    <h2 id="hunt-memory-title">Mémoire du biomask · marque {signal.number}</h2>
    <div><p>Cinder-12 · fragment reconstitué<br />Porteur non identifié</p>
      <button type="button" data-hunt-fps-memory-return onClick={onReturn}>Reprendre la chasse</button></div>
  </div>;
}
