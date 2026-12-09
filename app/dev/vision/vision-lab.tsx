"use client";

import { useEffect, useRef, useState } from "react";
import { VISION_MODES, getVisionResponse, type VisionMode, type VisionSignature } from "../../game/visionMaterials";
import { createVisionCanvasContext, withVisionSignature } from "../../game/visionCanvas";
import styles from "./vision-lab.module.css";

const SUBJECTS: readonly { label: string; src: string; signature: VisionSignature; columns?: number }[] = [
  { label: "Arbre · végétation froide", src: "/game/props/v4/tree-trunk.png", signature: { material: "vegetation" } },
  { label: "Roche · matière inerte", src: "/game/props/v4/ruin-platform.png", signature: { material: "mineral" } },
  { label: "Humain · chaleur corporelle", src: "/game/sprites/v4/rifle-soldier.png", signature: { material: "human" } },
  { label: "Faune · chaleur corporelle", src: "/game/sprites/cryostalker.webp", signature: { material: "fauna" } },
  { label: "Xénomorphe · signature électrique", src: "/game/sprites/v7/enemies/flora-other/xeno-drone-sheet.png", signature: { material: "xenomorph" }, columns: 6 },
  { label: "Technologie Yautja · capteur actif", src: "/game/assets/v3/actors/yautja/hunter/gear/motion-sensor.webp", signature: { material: "technology", predtech: 1 } },
];

export default function VisionLab() {
  const [mode, setMode] = useState<VisionMode>("thermal");
  const [mud, setMud] = useState(0), [deadFor, setDeadFor] = useState(0), [dead, setDead] = useState(false);
  const [images, setImages] = useState<(HTMLImageElement | null)[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Chargement des sprites…");
  useEffect(() => {
    let active = true;
    void Promise.all(SUBJECTS.map(subject => new Promise<HTMLImageElement | null>(resolve => {
      const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = subject.src;
    }))).then(loaded => {
      if (!active) return;
      setImages(loaded); setStatus(loaded.every(Boolean) ? "Six sprites du jeu chargés." : "Un sprite est indisponible : sa place reste vide.");
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const raw = canvas.current?.getContext("2d"); if (!raw) return;
    const width = 1080, height = 640; raw.clearRect(0, 0, width, height);
    raw.fillStyle = "#07110e"; raw.fillRect(0, 0, width, height);
    SUBJECTS.forEach((subject, index) => {
      const x = 20 + index % 3 * 355, y = 16 + Math.floor(index / 3) * 314;
      const image = images[index];
      raw.fillStyle = "#111e1b"; raw.fillRect(x, y, 335, 295);
      raw.font = "500 14px system-ui"; raw.fillStyle = "#b8cdbf"; raw.fillText(subject.label, x + 12, y + 23);
      const isAliveSubject = ["human", "fauna", "xenomorph"].includes(subject.signature.material);
      const signature = { ...subject.signature, ...(isAliveSubject ? { mud, alive: !dead, deadFor } : {}) };
      const ctx = createVisionCanvasContext(raw, mode);
      if (image) withVisionSignature(ctx, signature, () => {
        const sourceWidth = image.naturalWidth / (subject.columns ?? 1), sourceHeight = image.naturalHeight;
        const scale = Math.min(290 / sourceWidth, 225 / sourceHeight);
        const w = sourceWidth * scale, h = sourceHeight * scale;
        ctx.drawImage(image, 0, 0, sourceWidth, sourceHeight, x + (335 - w) / 2, y + 44 + (225 - h) / 2, w, h);
      });
      if (mode !== "normal") {
        const color = getVisionResponse(mode, signature);
        raw.fillStyle = `rgb(${color.join(",")})`; raw.fillRect(x + 12, y + 276, 311, 3);
      }
    });
  }, [mode, images, mud, dead, deadFor]);
  return <main className={styles.main}>
    <header><a href="/dev">← Atelier de développement</a><p className={styles.kicker}>BIOMASK / LECTURE DU MONDE</p>
      <h1>Une vision pour chaque matière</h1>
      <p>Les silhouettes, la transparence et les textures viennent des sprites du jeu. La signature de la matière détermine ce que le biomask révèle.</p>
    </header>
    <nav className={styles.modes} aria-label="Mode de vision">{VISION_MODES.map(item =>
      <button key={item.id} type="button" data-vision-choice={item.id} aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>{item.label}</button>)}</nav>
    <canvas ref={canvas} width={1080} height={640} data-vision-lab={mode} aria-label={`Comparaison de six sprites en vision ${VISION_MODES.find(item => item.id === mode)?.label}`} />
    <section className={styles.controls} aria-label="État des êtres vivants">
      <label>Boue sur la peau <output>{Math.round(mud * 100)} %</output><input type="range" min={0} max={1} step={.05} value={mud} onChange={event => setMud(Number(event.target.value))} /></label>
      <label className={styles.checkbox}><input type="checkbox" checked={dead} onChange={event => setDead(event.target.checked)} /> Observer le refroidissement après la mort</label>
      <label>Temps écoulé <output>{deadFor} s</output><input aria-label="Temps écoulé depuis la mort" type="range" min={0} max={120} step={1} disabled={!dead} value={deadFor} onChange={event => setDeadFor(Number(event.target.value))} /></label>
    </section>
    <p role="status">{status}</p>
    <p className={styles.note}>Le thermique lit la chaleur ; l’électromagnétique révèle les signatures électriques et les Xénomorphes ; Predtech met en évidence la technologie Yautja. Les valeurs sont des réglages de jeu. Cet atelier ne modifie aucune sauvegarde.</p>
  </main>;
}
