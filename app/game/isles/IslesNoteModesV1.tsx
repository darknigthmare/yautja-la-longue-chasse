"use client";
/** The Isles V1 · carte de menu et partie solo des quatre modes des notes (Contrôle de l'infection, Invasion, Bataille
 * royale, Chasse de la Réserve), en vue tactique de dessus sur une île réelle. Les règles sont celles des modules
 * islesMode*V1 ; ce fichier ne fait que lire les touches, faire avancer la partie et dessiner. */
import {useEffect, useRef, useState} from "react";
import {
  createIslesNoteModeSessionV1, islesNoteModeHudV1, islesNoteModeMenuV1, islesNoteModeViewV1, ISLES_NOTE_MODE_PLAY_RULES_V1, stepIslesNoteModeSessionV1,
  type IslesNoteModeHudV1, type IslesNoteModeIdV1, type IslesNoteModeSessionV1, type IslesNoteModeSettingsV1, type IslesNoteModeSpecV1,
} from "./islesNoteModePlayV1";
import styles from "./IslesInfestationV1.module.css";

const MENU = islesNoteModeMenuV1();

/** Carte du menu : mode, île, difficulté et, pour la Réserve, le lot. */
export function IslesNoteModesCardV1({islands, onStart}: {islands: {id: string; name: string}[]; onStart: (settings: IslesNoteModeSettingsV1) => void}) {
  const [mode, setMode] = useState<IslesNoteModeIdV1>("infection-control");
  const [islandId, setIslandId] = useState(islands.find(item => item.id === "halcyon-cay")?.id ?? islands[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState(MENU.defaultDifficulty);
  const [lot, setLot] = useState(MENU.lots[0]?.id ?? "");
  const entry = MENU.modes.find(item => item.id === mode);
  return <article data-isles-note-modes="true">
    <h3>Modes des notes · en solo</h3>
    <p>{entry?.tagline} <span className={styles.muted}>{entry?.players} chasseurs · {entry?.minutes} min · vue tactique de l’île.</span></p>
    <div className={styles.noteForm}>
      <label className={styles.wide}>Mode
        <select value={mode} data-isles-note-mode="mode" onChange={event => setMode(event.target.value as IslesNoteModeIdV1)}>
          {MENU.modes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label>Île
        <select value={islandId} data-isles-note-mode="island" onChange={event => setIslandId(event.target.value)}>
          {islands.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>Difficulté
        <select value={difficulty} data-isles-note-mode="difficulty" onChange={event => setDifficulty(event.target.value)}>
          {MENU.difficulties.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      {mode === "reserve-hunt" ? <label className={styles.wide}>Lot de la Réserve
        <select value={lot} data-isles-note-mode="lot" onChange={event => setLot(event.target.value)}>
          {MENU.lots.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label> : null}
    </div>
    <div className={styles.actions}><button type="button" data-isles-start="note-mode" onClick={() => onStart({mode, islandId, difficulty, lot: mode === "reserve-hunt" ? lot : undefined})}>{entry?.start ?? "Lancer"}</button></div>
  </article>;
}

const TONES: Record<string, string> = {moi: "#7dffb0", allie: "#5fd0ff", rival: "#ff8a5c", ruche: "#c77dff", humain: "#ffd166", proie: "#ff5d73", neutre: "#c8d0d8", objectif: "#ffe08a"};
const STEP = 1 / 30;

/** Partie solo d'un mode des notes. `world` bâtit l'archipel réel (lourd : appelé une fois, après le premier rendu). */
export function IslesNoteModePlayV1({settings, seed, world, onQuit}: {settings: IslesNoteModeSettingsV1; seed: number;
  world: () => Omit<IslesNoteModeSpecV1, "settings" | "seed">; onQuit: () => void}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState<IslesNoteModeHudV1 | null>(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  useEffect(() => {
    let session: IslesNoteModeSessionV1 | null = null, frame = 0, alive = true, last = 0, acc = 0, zoom = ISLES_NOTE_MODE_PLAY_RULES_V1.view.pixelsPerMeter, hudAt = 0;
    const pressed = new Set<string>(), land = new Map<string, number>();
    const down = (event: KeyboardEvent) => { pressed.add(event.code); if (["Space", "ArrowUp", "ArrowDown"].includes(event.code)) event.preventDefault(); };
    const up = (event: KeyboardEvent) => pressed.delete(event.code);
    const wheel = (event: WheelEvent) => { const v = ISLES_NOTE_MODE_PLAY_RULES_V1.view; zoom = Math.min(v.maxPixelsPerMeter, Math.max(v.minPixelsPerMeter, zoom * (event.deltaY > 0 ? 0.9 : 1.1))); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    const canvas = canvasRef.current;
    canvas?.addEventListener("wheel", wheel, {passive: true});
    const timer = window.setTimeout(() => {
      try { session = createIslesNoteModeSessionV1({...world(), settings, seed: seed + round}); }
      catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); return; }
      const qa = (window as unknown as {__islesNoteModeV1?: unknown});
      if (process.env.NEXT_PUBLIC_ISLES_V1_QA === "1" && navigator.webdriver) qa.__islesNoteModeV1 = {
        hud: () => session && islesNoteModeHudV1(session), view: () => session && islesNoteModeViewV1(session), state: () => session?.state,
        fast: (seconds: number, keys: Parameters<typeof stepIslesNoteModeSessionV1>[2] = {dx: 0, dz: 0}) => { for (let t = 0; session && t < seconds; t += 0.25) stepIslesNoteModeSessionV1(session, 0.25, keys); },
        place: (x: number, z: number) => { const me = session?.state.hunters.find(h => h.id === ISLES_NOTE_MODE_PLAY_RULES_V1.hunterId); if (me) { me.x = x; me.z = z; } },
      };
      frame = requestAnimationFrame(loop);
    }, 30);
    const loop = (now: number) => {
      if (!alive || !session) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; acc += dt;
      const k = (code: string) => pressed.has(code);
      const keys = {dx: (k("KeyD") || k("ArrowRight") ? 1 : 0) - (k("KeyA") || k("KeyQ") || k("ArrowLeft") ? 1 : 0),
        dz: (k("KeyS") || k("ArrowDown") ? 1 : 0) - (k("KeyW") || k("KeyZ") || k("ArrowUp") ? 1 : 0),
        sprint: k("ShiftLeft") || k("ShiftRight"), cloak: k("KeyC"), blade: k("Space"), plasma: k("KeyF"), act: k("KeyE")};
      while (acc >= STEP) { stepIslesNoteModeSessionV1(session, STEP, keys); acc -= STEP; }
      draw(session, zoom, land);
      if (now - hudAt > 150) { hudAt = now; setHud(islesNoteModeHudV1(session)); }
      frame = requestAnimationFrame(loop);
    };
    const draw = (s: IslesNoteModeSessionV1, ppm: number, cache: Map<string, number>) => {
      const c = canvasRef.current, ctx = c?.getContext("2d");
      if (!c || !ctx) return;
      const w = c.clientWidth, h = c.clientHeight;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const view = islesNoteModeViewV1(s), me = view.bodies.find(body => body.tone === "moi") ?? view.ship ?? {x: (view.bounds.minX + view.bounds.maxX) / 2, z: (view.bounds.minZ + view.bounds.maxZ) / 2};
      const sx = (x: number) => w / 2 + (x - me.x) * ppm, sz = (z: number) => h / 2 + (z - me.z) * ppm;
      ctx.fillStyle = "#0b1218"; ctx.fillRect(0, 0, w, h);
      const cell = ISLES_NOTE_MODE_PLAY_RULES_V1.view.metersPerCell, x0 = Math.floor((me.x - w / 2 / ppm) / cell), x1 = Math.ceil((me.x + w / 2 / ppm) / cell);
      const z0 = Math.floor((me.z - h / 2 / ppm) / cell), z1 = Math.ceil((me.z + h / 2 / ppm) / cell);
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
        const key = gx + ":" + gz;
        // 2 : praticable, 1 : terre bâtie ou hors du carré de jeu, 0 : mer.
        let ground = cache.get(key);
        if (ground === undefined) { const x = (gx + 0.5) * cell, z = (gz + 0.5) * cell; ground = s.world.walkable(x, z) ? 2 : s.onIsland(x, z) ? 1 : 0; cache.set(key, ground); }
        if (!ground) continue;
        ctx.fillStyle = ground === 2 ? ((gx + gz) % 2 ? "#2a4030" : "#2c4332") : "#3b4349"; ctx.fillRect(sx(gx * cell), sz(gz * cell), cell * ppm + 1, cell * ppm + 1);
      }
      const b = view.bounds; ctx.strokeStyle = "#ffffff33"; ctx.setLineDash([6, 6]); ctx.strokeRect(sx(b.minX), sz(b.minZ), (b.maxX - b.minX) * ppm, (b.maxZ - b.minZ) * ppm); ctx.setLineDash([]);
      if (view.ring) { ctx.strokeStyle = "#5fd0ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx(view.ring.x), sz(view.ring.z), view.ring.radius * ppm, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
      if (view.ship) {
        ctx.strokeStyle = "#ffe08a88"; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(sx(view.ship.fromX), sz(view.ship.fromZ)); ctx.lineTo(sx(view.ship.toX), sz(view.ship.toZ)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.moveTo(sx(view.ship.x), sz(view.ship.z) - 10); ctx.lineTo(sx(view.ship.x) + 9, sz(view.ship.z) + 8); ctx.lineTo(sx(view.ship.x) - 9, sz(view.ship.z) + 8); ctx.fill();
      }
      ctx.font = "12px system-ui, sans-serif"; ctx.textAlign = "center";
      for (const mark of view.marks) {
        const x = sx(mark.x), z = sz(mark.z);
        if (x < 0 || z < 0 || x > w || z > h) {
          // Hors de l'écran : une flèche au bord montre la direction d'un objectif encore ouvert.
          if (mark.done || mark.tone === "neutre") continue;
          const angle = Math.atan2(z - h / 2, x - w / 2), ex = w / 2 + Math.cos(angle) * (w / 2 - 18), ez = h / 2 + Math.sin(angle) * (h / 2 - 18);
          ctx.fillStyle = TONES[mark.tone] ?? "#fff"; ctx.beginPath(); ctx.moveTo(ex + Math.cos(angle) * 10, ez + Math.sin(angle) * 10);
          ctx.lineTo(ex + Math.cos(angle + 2.5) * 9, ez + Math.sin(angle + 2.5) * 9); ctx.lineTo(ex + Math.cos(angle - 2.5) * 9, ez + Math.sin(angle - 2.5) * 9); ctx.fill();
          continue;
        }
        ctx.strokeStyle = TONES[mark.tone] ?? "#fff"; ctx.globalAlpha = mark.done ? 0.45 : 1; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.rect(x - 7, z - 7, 14, 14); ctx.stroke(); ctx.fillStyle = TONES[mark.tone] ?? "#fff"; ctx.fillText(mark.label, x, z - 11); ctx.globalAlpha = 1; ctx.lineWidth = 1;
      }
      for (const body of view.bodies) {
        const x = sx(body.x), z = sz(body.z), r = body.big ? 9 : body.tone === "moi" ? 7 : 5;
        if (x < -20 || z < -20 || x > w + 20 || z > h + 20) continue;
        ctx.fillStyle = TONES[body.tone] ?? "#fff"; ctx.globalAlpha = body.dead ? 0.35 : 1;
        ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        if (!body.dead && body.health < 1) { ctx.fillStyle = "#000a"; ctx.fillRect(x - 10, z - r - 6, 20, 3); ctx.fillStyle = "#7dffb0"; ctx.fillRect(x - 10, z - r - 6, 20 * Math.max(0, body.health), 3); }
      }
      // Le point de mire montre la portée des armes.
      const mine = view.bodies.find(body => body.tone === "moi");
      if (mine) { ctx.strokeStyle = "#7dffb044"; ctx.beginPath(); ctx.arc(sx(mine.x), sz(mine.z), ISLES_NOTE_MODE_PLAY_RULES_V1.strikes.plasma.reach * ppm, 0, Math.PI * 2); ctx.stroke(); }
    };
    return () => { alive = false; cancelAnimationFrame(frame); window.clearTimeout(timer); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); canvas?.removeEventListener("wheel", wheel); };
  }, [settings, seed, world, round]);
  return <section className={styles.notePlay} data-isles-note-play={settings.mode}>
    <canvas ref={canvasRef} className={styles.noteCanvas} aria-label="Vue tactique de l’île"/>
    <div className={styles.noteTop}>
      <button type="button" onClick={onQuit}>Quitter</button>
      <strong>{hud?.title ?? "Chargement de l’île…"}</strong>
    </div>
    {error ? <p className={styles.noteError} role="alert">{error}</p> : null}
    {hud ? <aside className={styles.panel} data-isles-note-hud="true">
      <h3>{hud.title}</h3>
      <p className={styles.big}>{hud.objective}</p>
      {hud.lines.map(line => <p key={line} className={styles.line}>{line}</p>)}
      <p>{hud.hunter}</p>
      <p className={styles.keys}>{ISLES_NOTE_MODE_PLAY_RULES_V1.texts.keys}</p>
      <ul className={styles.log}>{hud.log.map((line, index) => <li key={index + line}>{line}</li>)}</ul>
    </aside> : null}
    {hud?.outcome ? <div className={styles.end} role="dialog" aria-label="Fin de partie" data-isles-note-outcome={hud.outcome.won ? "victoire" : "defaite"}>
      <h2>{hud.outcome.won ? "VICTOIRE" : "DÉFAITE"}</h2>
      <p>{hud.outcome.text}</p>
      <p>Honneur {hud.outcome.honor} · {Math.floor(hud.outcome.time / 60)} min</p>
      <div className={styles.actions}><button type="button" onClick={() => { setHud(null); setRound(value => value + 1); }}>Rejouer</button><button type="button" onClick={onQuit}>Quitter</button></div>
    </div> : null}
  </section>;
}
