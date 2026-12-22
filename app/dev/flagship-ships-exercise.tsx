"use client";

import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { flagshipHulls, type FlagshipHullSpec } from "../game/systems/flagshipHulls";
import { createShip, landingConfiguration, setShipFlying } from "../game/spee/models";
import styles from "./flagship-ships-exercise.module.css";

const hulls = flagshipHulls();
const views = [
  { label: "Trois quarts", yaw: -2.34, elevation: .55 },
  { label: "Profil", yaw: Math.PI / 2, elevation: 0 },
  { label: "Dessus", yaw: Math.PI / 2, elevation: 1.57 },
  { label: "Dessous", yaw: Math.PI / 2, elevation: -1.57 },
  { label: "Arrière", yaw: 0, elevation: .12 },
];

// Une scène locale par montage. Ni monde, ni pilote, ni accès à la campagne.
function inspect(host: HTMLDivElement) {
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null; // message de remplacement sous la zone de dessin
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Vue 3D : flèches pour tourner, + et − pour zoomer, Début pour recentrer");
  host.appendChild(canvas);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .05, 100);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xe1f1ff, 0xffdbc3, 1.19));
  function light(color: number, power: number, x: number, y: number, z: number) {
    const source = new T.DirectionalLight(color, power);
    source.position.set(x, y, z);
    scene.add(source);
  }
  light(0xffebd5, 3.36, 4, 7, -3);
  light(0xbcd4ef, 2.18, -4, 2, 3);
  light(0xffdfba, 1.06, 1, -4, 2);

  let ship: T.Group | undefined, spec = hulls[0], recovery = false;
  let flying = false, paused = false, phase = 0, rotor = 0, previous = 0, frame = 0;
  let { yaw, elevation } = views[0];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let framedPhase = -1;
  function draw(invalidate = true) {
    if (invalidate) framedPhase = -1;
    if (!paused && !frame) frame = requestAnimationFrame(render);
  }
  function render(time: number) {
    frame = 0;
    if (!ship || paused || !host.clientWidth || !host.clientHeight) return;
    const dt = Math.min(.06, (time - previous) / 1000);
    previous = time;
    const goal = flying ? 1 : 0;
    phase = reduced.matches ? goal : T.MathUtils.clamp(phase + (flying ? dt : -dt) * .8, 0, 1);
    if (!reduced.matches) rotor += dt * 4.6;
    const config = landingConfiguration(26 * phase ** 3);
    setShipFlying(ship, phase > 0, false, true, config, rotor);

    // Mesurer la silhouette projetée, pas les huit coins d'une boîte vide aux
    // extrémités. Ne pas refaire la mesure pour le seul mouvement des turbines.
    if (framedPhase !== phase) {
      framedPhase = phase;
      camera.position.setFromSphericalCoords(40, Math.PI / 2 - elevation, yaw);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      ship.updateMatrixWorld();
      const bounds = new T.Box3(), localView = new T.Matrix4(), point = new T.Vector3();
      ship.traverseVisible(node => {
        if (!(node instanceof T.Mesh)) return;
        localView.multiplyMatrices(camera.matrixWorldInverse, node.matrixWorld);
        const p = node.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) bounds.expandByPoint(point.fromBufferAttribute(p, i).applyMatrix4(localView));
      });
      const size = bounds.getSize(point), aspect = host.clientWidth / host.clientHeight;
      const half = .54 * Math.max(size.x / aspect, size.y);
      const center = bounds.getCenter(point);
      camera.translateX(center.x);
      camera.translateY(center.y);
      camera.right = half * aspect;
      camera.left = -camera.right;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    if (!reduced.matches && (flying || phase !== goal)) draw(false);
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    draw();
  });
  resize.observe(host);

  function move(dx: number, dy: number, scale = 1) {
    yaw += dx;
    elevation = T.MathUtils.clamp(elevation + dy, -1.57, 1.57);
    camera.zoom = T.MathUtils.clamp(camera.zoom * scale, .65, 3.5);
    camera.updateProjectionMatrix();
    draw();
  }
  function view(pose: typeof views[number]) {
    move(pose.yaw - yaw, pose.elevation - elevation, 1 / camera.zoom);
  }
  const events = new AbortController(), { signal } = events;
  let lastX = 0, lastY = 0;
  canvas.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    lastX = e.clientX;
    lastY = e.clientY;
  }, { signal });
  canvas.addEventListener("pointermove", e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    move((lastX - e.clientX) * .009, (e.clientY - lastY) * .009);
    lastX = e.clientX;
    lastY = e.clientY;
  }, { signal });
  canvas.addEventListener("wheel", e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    move(0, 0, e.deltaY > 0 ? 1 / 1.12 : 1.12);
  }, { passive: false, signal });
  canvas.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "ArrowLeft": move(-.15, 0); break;
      case "ArrowRight": move(.15, 0); break;
      case "ArrowUp": move(0, .12); break;
      case "ArrowDown": move(0, -.12); break;
      case "+": case "=": move(0, 0, 1.12); break;
      case "-": move(0, 0, 1 / 1.12); break;
      case "Home": view(views[0]); break;
      default: return;
    }
    e.preventDefault();
  }, { signal });

  function release() {
    ship?.removeFromParent();
    ship?.traverse(node => {
      if (!(node instanceof T.Mesh)) return;
      node.geometry.dispose();
      node.material.dispose();
    });
  }
  return {
    view,
    show(next: FlagshipHullSpec, flight: boolean, bay: string, suspended: boolean) {
      if (!ship || spec !== next || recovery !== (bay !== "none")) {
        release();
        spec = next;
        recovery = bay !== "none";
        ship = createShip(recovery, spec);
        scene.add(ship);
      }
      if (recovery) for (const s of [-1, 1]) {
        const open = Number(bay === "open");
        ship.getObjectByName("belly-door" + s)!.position.set(s * .84 * open, -.084 * open, 0);
      }
      flying = flight;
      paused = suspended;
      draw();
    },
    dispose() {
      paused = true;
      cancelAnimationFrame(frame);
      events.abort();
      resize.disconnect();
      release();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export default function FlagshipShipsExercise({ suspended, onClose }: { suspended: boolean; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<typeof inspect>>(null);
  const [spec, setSpec] = useState(hulls[0]);
  const [flight, setFlight] = useState(false);
  const [bay, setBay] = useState("none");
  const { length, beam, height } = spec.dimensions;
  useEffect(() => {
    const mounted = inspect(host.current!);
    viewer.current = mounted;
    return () => { mounted?.dispose(); viewer.current = null; };
  }, []);
  useEffect(() => { viewer.current?.show(spec, flight, bay, suspended); }, [spec, flight, bay, suspended]);

  return <div className={styles.lab} data-dev-flagship-ships>
    <div className={styles.toolbar}>
      <label>Coque de chasse
        <select value={spec.id} onChange={e => setSpec(hulls[e.target.selectedIndex])}>
          {hulls.map(hull => <option value={hull.id} key={hull.id}>{hull.label}</option>)}
        </select>
      </label>
      <label>Baie de récupération
        <select value={bay} onChange={e => setBay(e.target.value)}>
          <option value="none">Sans baie</option><option value="closed">Fermée</option><option value="open">Ouverte</option>
        </select>
      </label>
      <div role="group" aria-label="Configuration de vol">
        <button type="button" aria-pressed={!flight} onClick={() => setFlight(false)}>Posé</button>
        <button type="button" aria-pressed={flight} onClick={() => setFlight(true)}>En vol</button>
      </div>
      <button type="button" onClick={onClose}>Retour aux lieux</button>
    </div>
    <div className={styles.stage} ref={host}>
      <p role="status">WebGL requis pour l’inspection des coques.</p>
    </div>
    <div className={styles.views}>
      <div className={styles.readout}>
        <strong>{spec.label}</strong>
        <span>{[length, beam, height].map(n => n.toLocaleString("fr-FR")).join(" × ")} m</span>
      </div>
      {views.map(pose => <button type="button" key={pose.label} onClick={() => viewer.current?.view(pose)}>{pose.label}</button>)}
      <span>Glisser ou flèches sur la vue · Zoom : molette ou + / − · Début : recentrer</span>
    </div>
  </div>;
}
