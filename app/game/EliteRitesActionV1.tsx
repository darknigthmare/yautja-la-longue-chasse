"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import HomeworldNpcSpriteV84 from "./HomeworldNpcSpriteV84";
import { controlActionShortcut } from "./controlBindingLabels";
import { DEFAULT_CONTROL_BINDINGS, matchingControlActions, type ControlBindings } from "./systems/controlBindings";
import { ELITE_CLAN_RITES_GROUND, ELITE_CLAN_RITES_POSTS, ELITE_CLAN_TRIALS, type EliteClanRitePoint, type EliteClanTrialId } from "./systems/eliteClanRitesV175";
import type { EliteRecognitionResponse } from "./systems/eliteRecognitionV174";
import {
  ELITE_RITES_ACTION_DATA_V1 as D, ELITE_RITES_ARENA_V1 as ARENA, actEliteRiteTrialV1, eliteRiteCueV1, eliteRiteTrialVerdictV1,
  eliteRitesCentreOfV1, eliteRitesPointAtV1, eliteRitesPostAtV1, eliteRitesSpawnV1, startEliteRiteTrialV1, stepEliteRiteTrialV1,
  stepEliteRitesWalkV1, type EliteRiteTrialSessionV1, type EliteRiteTrialVerdictV1, type EliteRitesHunterV1,
} from "./systems/eliteRitesActionV1";
import type { TrainingDrillAction, TrainingDrillTrace } from "./systems/trainingDrill";

/**
 * Elite clan rites played in real time (V1): the board's arena as a continuous floor (Canvas 2D),
 * walked with the hunt movement keys, each trial played live at its post with the drill's reducer.
 * A finished trial calls `onRecord(id, trace, position)` with exactly the command the board sends; the
 * register decides (same rule). Nothing is stored about the choice of this version.
 * Main thread, client component; animation loop on requestAnimationFrame with clamped delta time.
 *
 * @example
 * <EliteRitesActionV1 next={next?.id ?? null} completed={ids} eligible bindings={save.settings.controlBindings}
 *   onRecord={(id, trace, position) => onCommand({ … operation: { type: "trial", id, trace }, position })} onExit={back} />
 */
export interface EliteRitesActionV1Props {
  next: EliteClanTrialId | null;
  completed: readonly EliteClanTrialId[];
  eligible: boolean;
  suspended?: boolean;
  bindings?: ControlBindings;
  onRecord(id: EliteClanTrialId, trace: TrainingDrillTrace, position: EliteClanRitePoint): EliteRecognitionResponse;
  onExit(position: EliteClanRitePoint): void;
}

const DRILL_KEYS: Record<string, TrainingDrillAction> = {
  "training.left": "left", "training.right": "right", "training.primary": "primary", "training.secondary": "secondary",
};
const GLYPH: Record<TrainingDrillAction, string> = { left: "←", right: "→", primary: "A", secondary: "B" };
const TILE_COLOURS: Record<string, string> = { "#": "#1b1510", ".": "#3a2d20", c: "#3a2d20", v: "#3a2d20", l: "#46331f", p: "#46331f", h: "#22343a", e: "#4a3a26" };

interface Hud { post: string | null; status: EliteRiteTrialSessionV1["status"] | "walk"; prompt: string; phase: string; index: number; count: number; hits: number;
  labels: Record<TrainingDrillAction, string> | null; countdown: number }

/** See {@link EliteRitesActionV1Props}. */
export default function EliteRitesActionV1({ next, completed, eligible, suspended = false, bindings = DEFAULT_CONTROL_BINDINGS, onRecord, onExit }: EliteRitesActionV1Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const hunter = useRef<EliteRitesHunterV1>(eliteRitesSpawnV1());
  const session = useRef<EliteRiteTrialSessionV1 | null>(null);
  const held = useRef(new Set<string>());
  const gesture = useRef<{ action: TrainingDrillAction; t: number } | null>(null);
  const props = useRef({ next, eligible, suspended });
  useEffect(() => { props.current = { next, eligible, suspended }; }, [next, eligible, suspended]);
  const [hud, setHud] = useState<Hud>({ post: "entry", status: "walk", prompt: "", phase: "", index: 0, count: 0, hits: 0, labels: null, countdown: 0 });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<{ id: EliteClanTrialId; verdict: EliteRiteTrialVerdictV1; position: EliteClanRitePoint } | null>(null);

  const record = useCallback((id: EliteClanTrialId, verdict: EliteRiteTrialVerdictV1, position: EliteClanRitePoint) => {
    if (!verdict.receipt) { setMessage(`Score ${verdict.score}. ${D.text.retry}`); setPending(null); return; }
    const result = onRecord(id, verdict.trace, position);
    setMessage(result.message);
    setPending(!result.ok && result.retryable ? { id, verdict, position } : null);
  }, [onRecord]);

  useEffect(() => {
    let frame = 0, last: number | null = null, hudKey = "";
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last === null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (props.current.suspended) { last = null; return; }
      let s = session.current;
      if (s) {
        s = stepEliteRiteTrialV1(s, dt);
        session.current = s;
        if (s.status === "complete") {
          session.current = null;
          const verdict = eliteRiteTrialVerdictV1(s)!;
          record(s.id, verdict, eliteRitesPointAtV1(hunter.current));
        }
      } else {
        const k = held.current;
        const has = (id: string) => [...k].some((code) => matchingControlActions("hunt", code, bindings).includes(id as never));
        hunter.current = stepEliteRitesWalkV1(hunter.current,
          { x: (has("hunt.moveRight") ? 1 : 0) - (has("hunt.moveLeft") ? 1 : 0), y: (has("hunt.moveDown") ? 1 : 0) - (has("hunt.moveUp") ? 1 : 0) }, dt);
      }
      if (gesture.current) { gesture.current.t -= dt; if (gesture.current.t <= 0) gesture.current = null; }
      draw(canvasRef.current, hunter.current, session.current, props.current.next, gesture.current, now);
      const live = session.current;
      const cue = live ? eliteRiteCueV1(live) : null;
      const post = eliteRitesPostAtV1(hunter.current);
      const nextHud: Hud = { post, status: live ? live.status : "walk", prompt: cue?.prompt ?? "", phase: cue?.phaseTitle ?? "",
        index: cue?.index ?? 0, count: cue?.count ?? 0, hits: cue?.hits ?? 0, labels: cue ? { ...cue.actionLabels } : null,
        countdown: live?.status === "countdown" ? Math.ceil(live.countdown) : 0 };
      const key = JSON.stringify(nextHud);
      if (key !== hudKey) { hudKey = key; setHud(nextHud); }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [bindings, record]);

  useEffect(() => { rootRef.current?.focus({ preventScroll: true }); }, []);

  const startTrial = () => {
    const id = props.current.next;
    if (!id || !props.current.eligible || props.current.suspended || session.current || pending) return;
    if (eliteRitesPostAtV1(hunter.current) !== id) { setMessage("Avance jusqu’au poste marqué dans l’arène."); return; }
    setMessage("");
    session.current = startEliteRiteTrialV1(id);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const code = event.nativeEvent.code;
    const live = session.current;
    if (live) {
      if (matchingControlActions("training", code, bindings).includes("training.cancel" as never)) {
        session.current = null; setMessage("Épreuve interrompue : rien n’est inscrit."); event.preventDefault(); return;
      }
      const id = matchingControlActions("training", code, bindings).find((action) => DRILL_KEYS[action]);
      if (id && !event.repeat) {
        event.preventDefault();
        const action = DRILL_KEYS[id];
        gesture.current = { action, t: 0.25 };
        session.current = actEliteRiteTrialV1(live, action);
      }
      return;
    }
    const actions = matchingControlActions("hunt", code, bindings);
    if (actions.includes("hunt.interact" as never)) { event.preventDefault(); startTrial(); return; }
    if (actions.some((action) => action.startsWith("hunt.move"))) { event.preventDefault(); held.current.add(code); }
  };
  const interactKeys = controlActionShortcut("hunt.interact", bindings);
  const trialText = next ? D.trials[next] : null;
  const atNext = !!next && hud.post === next;
  const actor = (tile: "c" | "v") => {
    const point = tile === "c" ? { column: 4, row: 1 } : { column: 4, row: 3 };
    const centre = eliteRitesCentreOfV1(point);
    return <span key={tile} aria-hidden="true" data-elite-rites-actor={tile === "c" ? "chief" : "veteran"} style={{ position: "absolute",
      left: `${(centre.x / ARENA.width) * 100}%`, top: `${((centre.y + ARENA.tile * 0.42) / ARENA.height) * 100}%`, transform: "translate(-50%, -100%)",
      height: "14%", display: "flex", alignItems: "flex-end", pointerEvents: "none" }}>
      <HomeworldNpcSpriteV84 npcId={tile === "c" ? "elite-chief-l06" : "elite-veteran-l06"} role={tile === "c" ? "chief" : "instructor"} height={84}>
        <span>{tile === "c" ? "C" : "V"}</span>
      </HomeworldNpcSpriteV84>
    </span>;
  };

  return <div ref={rootRef} tabIndex={0} role="application" aria-label="Arène des rites du clan, en temps réel"
    data-elite-rites-action-v1={hud.status} data-post={hud.post ?? ""} onKeyDown={onKeyDown}
    onKeyUp={(event) => held.current.delete(event.nativeEvent.code)} onBlur={() => held.current.clear()}
    style={{ outline: "none", display: "grid", gap: 10 }}>
    <div style={{ position: "relative", width: "100%", maxWidth: 760, aspectRatio: `${ARENA.width} / ${ARENA.height}` }}>
      <canvas ref={canvasRef} width={ARENA.width} height={ARENA.height} style={{ width: "100%", height: "100%", display: "block", borderRadius: 6, border: "1px solid #74624b" }} />
      {actor("c")}{actor("v")}
    </div>
    <div role="status" aria-live="polite" data-elite-rites-hud style={{ minHeight: 64 }}>
      {hud.status === "countdown" && <p><strong>{trialText?.giver}</strong> · {trialText?.intro} Début dans {hud.countdown}…</p>}
      {hud.status === "playing" && <>
        <p><strong>{hud.phase}</strong> · geste {hud.index + 1} / {hud.count} · réussis {hud.hits}</p>
        <p data-elite-rites-cue style={{ fontSize: "1.1rem" }}>{hud.prompt}</p>
        {hud.labels && <p>{(Object.keys(hud.labels) as TrainingDrillAction[]).map((action) =>
          <span key={action} style={{ marginRight: 14 }}>{GLYPH[action]} {hud.labels![action]} <kbd>{controlActionShortcut(`training.${action}` as never, bindings)}</kbd></span>)}
          <span>· Échap : interrompre</span></p>}
      </>}
      {hud.status === "walk" && <>
        {next && eligible && <p><strong>{trialText?.giver}</strong> · {trialText?.criteria} {atNext
          ? `Tu es au poste : appuie sur ${interactKeys} pour commencer.` : D.text.walkHint.replace("{interact}", interactKeys)}</p>}
        {next && !eligible && <p>Le vétéran attend la reconnaissance Blooded, les huit retours de chasse et une carrière sans gel.</p>}
        {!next && <p data-elite-rites-action-done>{D.text.done}</p>}
        <p>Marcher : {controlActionShortcut("hunt.moveLeft", bindings)} · {controlActionShortcut("hunt.moveRight", bindings)} · {controlActionShortcut("hunt.moveUp", bindings)} · {controlActionShortcut("hunt.moveDown", bindings)}</p>
      </>}
      {message && <p data-elite-rites-message>{message}</p>}
    </div>
    <ol style={{ margin: 0 }}>{ELITE_CLAN_TRIALS.map((trial) => <li key={trial.id}>{trial.label} · {completed.includes(trial.id) ? "Consigné" : next === trial.id ? "À jouer" : "Épreuve suivante"}</li>)}</ol>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {next && <button type="button" data-elite-rites-action-start disabled={suspended || !eligible || !atNext || hud.status !== "walk" || !!pending} onClick={startTrial}>Commencer l’épreuve ({interactKeys})</button>}
      {pending && <button type="button" onClick={() => record(pending.id, pending.verdict, pending.position)}>Réessayer l’inscription</button>}
      <button type="button" data-elite-rites-action-exit onClick={() => { session.current = null; onExit(eliteRitesPointAtV1(hunter.current)); }}>Revenir au plateau</button>
    </div>
  </div>;
}

function draw(canvas: HTMLCanvasElement | null, hunter: EliteRitesHunterV1, live: EliteRiteTrialSessionV1 | null,
  next: EliteClanTrialId | null, gesture: { action: TrainingDrillAction; t: number } | null, now: number) {
  const g = canvas?.getContext("2d");
  if (!g) return;
  const T = ARENA.tile;
  g.fillStyle = "#120e0a"; g.fillRect(0, 0, ARENA.width, ARENA.height);
  ELITE_CLAN_RITES_GROUND.forEach((row, y) => Array.from(row).forEach((tile, x) => {
    g.fillStyle = TILE_COLOURS[tile] ?? "#3a2d20";
    g.fillRect(x * T, y * T, T, T);
    if (tile !== "#") { g.strokeStyle = "#00000040"; g.strokeRect(x * T + 0.5, y * T + 0.5, T - 1, T - 1); }
    else { g.fillStyle = "#2b2118"; g.fillRect(x * T, y * T + T - 10, T, 10); }
    const cx = x * T + T / 2, cy = y * T + T / 2;
    // Props sit against the tile's back edge so the hunter standing on the post stays readable in front of them.
    if (tile === "l") { const rx = cx - 26, ry = y * T + 18; g.fillStyle = "#2a1f14"; g.fillRect(rx - 4, ry - 6, 60, 10);
      g.strokeStyle = "#9c968a"; g.lineWidth = 3; for (const d of [0, 17, 34, 51]) { g.beginPath(); g.moveTo(rx + d, ry - 4); g.lineTo(rx + d - 6, ry + 18); g.stroke(); } }
    if (tile === "p") { g.strokeStyle = "#e86a3a"; g.lineWidth = 3; for (const r of [6, 13, 20]) { g.beginPath(); g.arc(cx, y * T + 24, r, 0, Math.PI * 2); g.stroke(); } }
    if (tile === "h") { g.strokeStyle = `rgba(110, 230, 255, ${0.5 + 0.3 * Math.sin(now / 300)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 40, 20, 0, 0, Math.PI * 2); g.stroke(); }
    if (tile === "e") { g.fillStyle = "#e8b67a33"; g.fillRect(x * T + 10, y * T + T - 16, T - 20, 10); }
  }));
  if (next && !live) {
    const post = eliteRitesCentreOfV1(ELITE_CLAN_RITES_POSTS[next]);
    g.strokeStyle = `rgba(245, 211, 146, ${0.55 + 0.4 * Math.sin(now / 220)})`; g.lineWidth = 4;
    g.beginPath(); g.arc(post.x, post.y, T * 0.42, 0, Math.PI * 2); g.stroke();
  }
  const cue = live ? eliteRiteCueV1(live) : null;
  if (live && cue) {
    // Staging of the cue in the arena: the veteran's announced gesture, or the plasma range's target.
    if (live.id === "plasma" && cue.staged) {
      const range = eliteRitesCentreOfV1({ column: 6, row: 2 });
      const dx = cue.staged === "left" ? -T * 0.9 : cue.staged === "right" ? T * 0.9 : 0;
      g.fillStyle = cue.staged === "secondary" ? "#7fb2ff" : "#e86a3a";
      g.beginPath(); g.arc(range.x + dx, range.y - 10, 16, 0, Math.PI * 2); g.fill();
      g.fillRect(range.x + dx - 10, range.y + 4, 20, 34);
      g.strokeStyle = "#f5d392"; g.lineWidth = 2; g.beginPath(); g.moveTo(hunter.x, hunter.y - 20); g.lineTo(range.x, range.y - 10); g.stroke();
    } else if (live.id === "blades" && cue.staged) {
      const vet = eliteRitesCentreOfV1({ column: 4, row: 3 });
      g.fillStyle = "#f5d392"; g.font = "bold 44px system-ui"; g.textAlign = "center"; g.fillText(GLYPH[cue.staged], vet.x - T, vet.y - T * 0.6);
    } else if (live.id === "hunt") {
      const holo = eliteRitesCentreOfV1({ column: 4, row: 2 });
      g.fillStyle = "rgba(110, 230, 255, 0.18)"; g.beginPath(); g.ellipse(holo.x, holo.y, T * 1.4, T * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = "#f5d392"; g.lineWidth = 5;
    g.beginPath(); g.arc(hunter.x, hunter.y - 8, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cue.remaining); g.stroke();
  }
  // The hunter: an original stylised silhouette (no top-down hunter sheet exists), outlined and
  // marked so it reads against the floor and the posts' props.
  const lean = gesture?.action === "left" ? -8 : gesture?.action === "right" ? 8 : 0;
  const x = hunter.x + lean, y = hunter.y;
  g.fillStyle = "#00000077"; g.beginPath(); g.ellipse(hunter.x, y + 26, 24, 9, 0, 0, Math.PI * 2); g.fill();
  g.lineJoin = "round";
  g.fillStyle = "#7a2a1e"; g.strokeStyle = "#9ef0d0"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 18, y - 8); g.lineTo(x + 18, y - 8); g.lineTo(x + 22, y + 26); g.lineTo(x - 22, y + 26); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#b89a5e"; g.beginPath(); g.arc(x, y - 20, 14, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#e8e2d0"; g.fillRect(x - 10 + hunter.facing * 3, y - 25, 20, 8);
  g.strokeStyle = "#1b130c"; g.lineWidth = 3;
  for (const d of [-10, -4, 4, 10]) { g.beginPath(); g.moveTo(x + d, y - 30); g.lineTo(x + d * 1.5, y - 4); g.stroke(); }
  g.fillStyle = "#9ef0d0"; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x - 7, y - 50); g.lineTo(x + 7, y - 50); g.closePath(); g.fill();
  if (gesture?.action === "primary") { g.strokeStyle = "#f3f0e6"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + hunter.facing * 14, y); g.lineTo(x + hunter.facing * 44, y - 20); g.stroke(); }
  if (gesture?.action === "secondary") { g.strokeStyle = "#7fb2ff"; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 6, 30, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke(); }
}
