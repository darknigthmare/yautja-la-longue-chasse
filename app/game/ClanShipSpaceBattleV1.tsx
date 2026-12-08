"use client";

import { GAMEPAD_MAPPING_V1, GAMEPAD_TUNING_V1, SPACE_BATTLE_PAD_HOLDS_V1, padAxisV1, padPressedV1 } from "./systems/gamepadActionsV1";
import { useMenuGamepad } from "./useMenuGamepad";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type JSX, type KeyboardEvent, type PointerEvent } from "react";
import {
  SPACE_BATTLE_CONFIG_V1, createSpaceBattleStateV1, spaceBattleDistanceV1, spaceBattleEnemyClassV1, spaceBattlePlayerGrappleCheckV1,
  spaceBattleRandomV1, spaceBattleRangeBandV1, spaceBattleResultV1, spaceBattleTimeLeftV1, stepSpaceBattleV1,
  type SpaceBattleBoardingResultV1, type SpaceBattleEnemyAiStateV1, type SpaceBattleInputV1, type SpaceBattleOutcomeV1,
  type SpaceBattleResultV1, type SpaceBattleRockV1, type SpaceBattleStateV1,
} from "./systems/clanShipSpaceBattleV1";
import styles from "./ClanShipSpaceBattleV1.module.css";

export type { SpaceBattleResultV1, SpaceBattleBoardingResultV1 } from "./systems/clanShipSpaceBattleV1";

/**
 * Clan Ship — piloted space battle (real-time counterpart of the order table
 * in `ClanShipSpaceEncounter`). The simulation lives in
 * `systems/clanShipSpaceBattleV1.ts`; this component owns the fixed-step
 * loop, Canvas 2D rendering and keyboard / gamepad / touch input.
 *
 * Exactly one completion callback fires, once, when the player acknowledges
 * the debrief: `onBoarding` for the two boarding outcomes when the parent
 * provides it (so it can launch the on-foot level), `onComplete` otherwise.
 * `onExit` (optional) leaves from the briefing without fighting.
 */
export interface ClanShipSpaceBattleV1Props {
  seed: number;
  /** SYS-02 R1C: V161-owned hull integrity for a route encounter; absent in other modes. */
  initialHullPercent?: number;
  encounterId: string;
  enemyName: string;
  onComplete(result: SpaceBattleResultV1): void;
  onExit?(): void;
  /** Intercepts `boarding-attack` / `boarding-defence`; called instead of `onComplete`. */
  onBoarding?(result: SpaceBattleBoardingResultV1): void;
  /** Freezes the battle while the owning screen is suspended (pause menu, modal). */
  suspended?: boolean;
  /** Scripted helm (QA captures, demonstrations): a non-null return replaces the device input for that step. */
  pilotAssist?(state: SpaceBattleStateV1): Partial<SpaceBattleInputV1> | null;
}

const config = SPACE_BATTLE_CONFIG_V1;
const TAU = Math.PI * 2;
const OUTCOME_LABEL: Record<SpaceBattleOutcomeV1, string> = {
  victory: "Victoire", defeat: "Défaite", retreat: "Contact rompu", "boarding-attack": "À l’abordage", "boarding-defence": "Abordés !",
};
const FINISH_LABEL: Record<SpaceBattleOutcomeV1, string> = {
  victory: "Rendre compte au conseil", defeat: "Rendre compte au conseil", retreat: "Rendre compte au conseil",
  "boarding-attack": "Lancer l’abordage", "boarding-defence": "Aux postes de défense",
};
const ENEMY_STATE_LABEL: Record<SpaceBattleEnemyAiStateV1, string> = {
  approach: "En approche", orbit: "Tient sa distance", search: "Cherche votre trace", board: "Tente l’abordage",
  flee: "En fuite", disabled: "Désemparé — n’est plus une cible", destroyed: "Détruit",
};
/** Physical key positions, so AZERTY (ZQSD) and QWERTY (WASD) both work. */
const KEY_AXES: Record<string, [keyof Pick<SpaceBattleInputV1, "thrust" | "turn" | "strafe">, number]> = {
  KeyW: ["thrust", 1], ArrowUp: ["thrust", 1], KeyS: ["thrust", -1], ArrowDown: ["thrust", -1],
  KeyA: ["turn", -1], ArrowLeft: ["turn", -1], KeyD: ["turn", 1], ArrowRight: ["turn", 1],
  KeyQ: ["strafe", -1], KeyE: ["strafe", 1],
};
type HoldAction = "firePlasma" | "fireLance" | "scan" | "grapple" | "retreat";
const KEY_HOLDS: Record<string, HoldAction> = { Space: "firePlasma", KeyF: "fireLance", KeyR: "scan", KeyG: "grapple", KeyX: "retreat" };
/** Pad table lives in gamepadActionsV1 (Xbox layout, docs/MANETTE_20261206.md). */
const PAD_HOLDS: ReadonlyArray<readonly [number, HoldAction]> = SPACE_BATTLE_PAD_HOLDS_V1;
const PAD = GAMEPAD_MAPPING_V1["space-battle"];

interface InputStore {
  keys: Set<string>; held: Record<HoldAction, boolean>; stick: { turn: number; thrust: number };
  cloakEdge: boolean; padCloak: boolean; padPause: boolean;
  /** After a freeze (pause, menu), pad holds wait for a full release: A on « Reprendre » must not fire. */
  padHoldsNeedRelease?: boolean;
}
const freshInput = (): InputStore => ({
  keys: new Set(), held: { firePlasma: false, fireLance: false, scan: false, grapple: false, retreat: false },
  stick: { turn: 0, thrust: 0 }, cloakEdge: false, padCloak: false, padPause: false,
});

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

/** Piloted space battle: scan, break the shields, then destroy, spare or board — and repel boarders. */
export function ClanShipSpaceBattleV1({ seed, encounterId, enemyName, onComplete, onExit, onBoarding, suspended = false, pilotAssist,
  initialHullPercent }: ClanShipSpaceBattleV1Props): JSX.Element {
  const titleId = useId();
  const reducedMotion = usePrefersReducedMotion();
  const [stage, setStage] = useState<"briefing" | "play">("briefing");
  const [hud, setHud] = useState<SpaceBattleStateV1>(() => createSpaceBattleStateV1(seed, { initialHullPercent }));
  const [paused, setPaused] = useState(false);
  const [completed, setCompleted] = useState(false);
  const battleKey = `${seed}:${initialHullPercent ?? 100}`;
  const [seedShown, setSeedShown] = useState(battleKey);
  const [size, setSize] = useState({ w: 960, h: 540 });
  const simRef = useRef(hud);
  const inputRef = useRef<InputStore | null>(null);
  const pausedRef = useRef(false);
  const assistRef = useRef(pilotAssist);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  // Reset (derived-state pattern) when the owner opens another battle.
  if (battleKey !== seedShown) {
    setSeedShown(battleKey);
    setHud(createSpaceBattleStateV1(seed, { initialHullPercent }));
    setStage("briefing");
    setPaused(false);
    setCompleted(false);
  }
  const stars = useMemo(() => makeStars(seed), [seed]);
  const enemyClass = spaceBattleEnemyClassV1(hud.enemy.classId);
  const resolved = stage === "play" && hud.outcome !== null;
  const playing = stage === "play" && !hud.outcome;
  const frozen = paused || suspended;

  useEffect(() => { simRef.current = hud; }, [hud]);
  useEffect(() => { assistRef.current = pilotAssist; }, [pilotAssist]);
  // Freezing drops every held input, but keeps the pad's edge memory: forgetting that Start (or LB) is
  // still down made the very next frame read a new press and undo the pause it had just set.
  useEffect(() => {
    pausedRef.current = frozen;
    const store = inputRef.current;
    if (frozen && store) inputRef.current = { ...freshInput(), padCloak: store.padCloak, padPause: store.padPause, padHoldsNeedRelease: true };
  }, [frozen]);

  // Canvas backing store follows the element's CSS size and the device pixel ratio.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const measure = () => {
      const rect = field.getBoundingClientRect();
      setSize(previous => {
        const w = Math.max(240, Math.round(rect.width)), h = Math.max(200, Math.round(rect.height));
        return previous.w === w && previous.h === h ? previous : { w, h };
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  const draw = useCallback((state: SpaceBattleStateV1) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(size.w * dpr) || canvas.height !== Math.round(size.h * dpr)) {
      canvas.width = Math.round(size.w * dpr); canvas.height = Math.round(size.h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBattle(ctx, state, { w: size.w, h: size.h, reducedMotion, stars, enemyName });
  }, [size, reducedMotion, stars, enemyName]);

  // Fixed-step loop: real time accumulates, the simulation advances in ticks.
  useEffect(() => {
    if (stage !== "play") return;
    inputRef.current ??= freshInput();
    let frame = 0, last = performance.now(), carry = 0, hudAt = 0;
    const loop = (now: number) => {
      const store = inputRef.current ?? freshInput();
      const elapsed = (now - last) / 1000;
      last = now;
      const input = readInput(store, togglePause => { if (togglePause) setPaused(p => !p); });
      let next = simRef.current;
      if (!pausedRef.current && !next.outcome) {
        carry = Math.min(carry + elapsed, config.tickSeconds * 8);
        while (carry >= config.tickSeconds && !next.outcome) {
          next = stepSpaceBattleV1(next, assistRef.current?.(next) ?? input);
          input.toggleCloak = false;
          store.cloakEdge = false;
          carry -= config.tickSeconds;
        }
      } else carry = 0;
      if (next !== simRef.current) {
        simRef.current = next;
        draw(next);
        if (next.outcome || now - hudAt >= 100) { hudAt = now; setHud(next); }
      }
      if (!next.outcome) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage, draw]);

  // Static redraw (briefing, pause, resize, debrief).
  useEffect(() => { draw(simRef.current); }, [draw, hud, stage]);

  // Pause when the tab is hidden so the clock never runs unattended.
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) setPaused(true); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Pad on the briefing, pause and debrief layers: A confirms, B backs out like Échap (briefing → table,
  // pause → resume), d-pad moves focus. Start keeps toggling pause through readInput.
  const menuPadBack = useCallback(() => {
    if (stage === "briefing") onExit?.();
    else if (playing && paused) setPaused(false);
  }, [stage, playing, paused, onExit]);
  useMenuGamepad(rootRef, !suspended && (stage === "briefing" || resolved || (playing && paused)),
    `space-battle:${stage}:${resolved}:${paused}`, menuPadBack);

  const store = () => (inputRef.current ??= freshInput());
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!playing || suspended) return;
    const code = event.code;
    if (code === "KeyP" || code === "Escape") { if (!event.repeat) setPaused(p => !p); }
    else if (code === "KeyC") { if (!event.repeat && !frozen) store().cloakEdge = true; }
    else if (code in KEY_AXES || code in KEY_HOLDS) { if (!frozen) store().keys.add(code); }
    else return;
    // The battle owns these keys: Escape must not close the operations table behind it.
    event.preventDefault(); event.stopPropagation();
  }
  function onKeyUp(event: KeyboardEvent<HTMLElement>) {
    if (inputRef.current?.keys.delete(event.code) || event.code in KEY_HOLDS) event.preventDefault();
  }
  const hold = (action: HoldAction) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => { if (playing && !frozen) { event.currentTarget.setPointerCapture?.(event.pointerId); store().held[action] = true; } },
    onPointerUp: () => { store().held[action] = false; },
    onPointerCancel: () => { store().held[action] = false; },
    onLostPointerCapture: () => { store().held[action] = false; },
    onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
  });
  function onStick(event: PointerEvent<HTMLDivElement>) {
    if (!playing || frozen) return;
    if (event.type === "pointerdown") event.currentTarget.setPointerCapture?.(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture?.(event.pointerId) && event.buttons === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1, y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : Math.max(-1, Math.min(1, v * 1.25)));
    store().stick = { turn: dead(x), thrust: dead(-y) };
    const knob = event.currentTarget.firstElementChild as HTMLElement | null;
    if (knob) knob.style.transform = `translate(${Math.max(-1, Math.min(1, x)) * 32}px, ${Math.max(-1, Math.min(1, y)) * 32}px)`;
  }
  function onStickEnd(event: PointerEvent<HTMLDivElement>) {
    store().stick = { turn: 0, thrust: 0 };
    const knob = event.currentTarget.firstElementChild as HTMLElement | null;
    if (knob) knob.style.transform = "";
  }

  const start = () => {
    inputRef.current = { ...freshInput(), padHoldsNeedRelease: true };
    setStage("play");
    setPaused(false);
    requestAnimationFrame(() => rootRef.current?.focus({ preventScroll: true }));
  };
  const finish = () => {
    const result = spaceBattleResultV1(hud);
    if (completed || !result) return;
    setCompleted(true);
    if ("seed" in result && onBoarding) onBoarding(result);
    else onComplete(result);
  };

  const timeLeft = Math.ceil(spaceBattleTimeLeftV1(hud));
  const distance = Math.round(spaceBattleDistanceV1(hud));
  const band = spaceBattleRangeBandV1(hud);
  const grappleCheck = spaceBattlePlayerGrappleCheckV1(hud);
  const identified = hud.scan.level >= 1;
  const lastEvents = useMemo(() => hud.events.slice(-4).reverse(), [hud.events]);
  const scanRatio = hud.scan.progress / config.scan.level2Seconds;
  const result = spaceBattleResultV1(hud);

  return <section ref={rootRef} className={styles.battle} aria-labelledby={titleId} tabIndex={-1}
    onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) inputRef.current?.keys.clear(); }}
    data-testid="clan-ship-space-battle-v1" data-encounter={encounterId} data-stage={resolved ? "debrief" : stage}
    data-outcome={hud.outcome ?? ""} data-enemy-state={hud.enemy.state} data-enemy-class={hud.enemy.classId}
    data-paused={frozen} data-reduced-motion={reducedMotion} data-gamepad-scene-v1="space-battle">
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>CLAN SHIP · COMBAT SPATIAL</p>
        <h4 id={titleId}>Combat contre {enemyName}</h4>
      </div>
      <dl className={styles.clock}>
        <div data-urgent={timeLeft <= 45}><dt>Fenêtre</dt><dd>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</dd></div>
        <div><dt>Portée</dt><dd>{band.label}</dd></div>
        <div data-urgent={hud.marks.length > 0}><dt>Déshonneur</dt><dd>{hud.marks.length}</dd></div>
      </dl>
    </header>

    <div ref={fieldRef} className={styles.field}>
      <canvas ref={canvasRef} className={styles.canvas} role="img"
        aria-label={`Champ de bataille : ${identified ? enemyClass.label : "contact non identifié"} à ${distance} unités, ${band.label.toLowerCase()}. ${ENEMY_STATE_LABEL[hud.enemy.state]}.`} />

      {stage === "play" && <>
        <div className={styles.hudShip} aria-label="État de la Lame de chasse">
          <strong>{config.player.label}</strong>
          <Meter label="Coque" value={hud.player.hull} max={config.player.hull} tone="hull" />
          <Meter label="Boucliers" value={hud.player.shield} max={config.player.shield} tone="shield" alert={hud.player.shield <= 0 ? "TOMBÉS" : undefined} />
          <Meter label="Énergie" value={hud.player.energy} max={config.player.energy} tone="energy" />
          <span className={styles.tag} data-on={hud.player.cloaked}>{hud.player.cloaked ? "Camouflage actif" : hud.time < hud.player.cloakReadyAt ? "Camouflage en recharge" : "Camouflage prêt"}</span>
        </div>
        <div className={styles.hudEnemy} aria-label="État du contact" data-state={hud.enemy.state}>
          <strong>{identified ? enemyClass.label : "Signature inconnue"}</strong>
          {identified ? <>
            <Meter label="Coque" value={hud.enemy.hull} max={enemyClass.hull} tone="hostile" />
            <Meter label="Boucliers" value={hud.enemy.shield} max={enemyClass.shield} tone="shield" alert={hud.enemy.shield <= 0 ? "TOMBÉS" : undefined} />
          </> : <span className={styles.tag}>Analysez le contact (R)</span>}
          <span className={styles.tag} data-on={hud.enemy.state === "board" || hud.enemy.state === "disabled"}>{ENEMY_STATE_LABEL[hud.enemy.state]}</span>
          <span className={styles.tag}>{distance} u · {hud.scan.level >= 2 ? "point faible révélé" : `analyse ${hud.scan.level}/2`}</span>
        </div>
        <div className={styles.hudCentre} role="status" aria-live="polite">
          {hud.grapple.enemy > 0 && <Progress label="ABORDAGE ADVERSE" ratio={hud.grapple.enemy / config.boarding.enemyHoldSeconds} tone="danger" />}
          {hud.grapple.player > 0 && <Progress label="Grappin en prise" ratio={hud.grapple.player / config.boarding.holdSeconds} tone="clan" />}
          {hud.scan.active && <Progress label="Analyse" ratio={scanRatio} tone="scan" />}
          {hud.retreatCharge > 0 && <Progress label={config.retreat.label} ratio={hud.retreatCharge / config.retreat.chargeSeconds} tone="neutral" />}
          {playing && hud.enemy.state === "disabled" && hud.grapple.player <= 0 &&
            <p className={styles.notice}>Coque désemparée : abordez-la (grappin) ou laissez-la — victoire dans {Math.max(0, Math.ceil(config.honour.disabledVictorySeconds - hud.disabledIdleSeconds))} s.</p>}
          {lastEvents[0] && <p className={styles.eventLine} data-kind={lastEvents[0].kind}>{lastEvents[0].text}</p>}
        </div>
      </>}
      {playing && frozen && <p className={styles.pauseBanner} role="status">{suspended ? "Liaison suspendue." : "Pause — appuyez sur P ou sur « Reprendre »."}</p>}

      {stage === "briefing" && <div className={styles.overlay}>
        <div className={styles.briefing}>
          <h5>Aux commandes de la {config.player.label}</h5>
          <p>{config.player.description} Le contact — {enemyName} — approche dans un champ de débris. Analysez-le, abattez ses boucliers, puis choisissez : le détruire, le laisser désemparé ou l’aborder au grappin. Si vos propres boucliers tombent, il peut vous aborder.</p>
          <h6>Code d’honneur</h6>
          <ul className={styles.code}>{config.honour.code.map(line => <li key={line}>{line}</li>)}</ul>
          <ControlsHelp />
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={start} disabled={suspended} data-space-battle-start>Prendre la barre</button>
            {onExit && <button type="button" onClick={onExit} data-space-battle-exit>Revenir à la table</button>}
          </div>
        </div>
      </div>}
      {resolved && hud.outcome && result && <div className={styles.overlay}>
        <div className={styles.briefing} data-outcome={hud.outcome} role="dialog" aria-modal="false" aria-label="Compte rendu du combat">
          <h5>{OUTCOME_LABEL[hud.outcome]}</h5>
          <p>{hud.outcomeReason}</p>
          <ul className={styles.code}>
            <li>Durée : {Math.round(hud.time)} s · coque restante : {result.hullLeft} %</li>
            <li>Contact : {enemyClass.label} — {ENEMY_STATE_LABEL[hud.enemy.state].toLowerCase()}</li>
            <li data-dishonour={result.dishonour}>Marques de déshonneur : {result.dishonour}{result.dishonour >= config.honour.victoryRefusedAtMarks
              ? " — le clan ne reconnaît aucune victoire à ce prix" : result.dishonour > 0 ? " — inscrites au rapport" : ""}</li>
            {hud.outcome === "boarding-attack" && <li>L’équipe d’abordage attend votre signal sur la coque adverse.</li>}
            {hud.outcome === "boarding-defence" && <li>Des équipes adverses sont à bord : le combat continue dans vos coursives.</li>}
          </ul>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={finish} disabled={completed || suspended} data-space-battle-finish>{FINISH_LABEL[hud.outcome]}</button>
          </div>
        </div>
      </div>}
    </div>

    <div className={styles.controls} aria-hidden={!playing || undefined}>
      <div className={styles.stick} onPointerDown={onStick} onPointerMove={onStick} onPointerUp={onStickEnd} onPointerCancel={onStickEnd}
        role="presentation" data-space-battle-stick><span /><small>Manche</small></div>
      <div className={styles.buttons} role="group" aria-label="Postes de combat">
        <button type="button" disabled={!playing} {...hold("firePlasma")} data-space-battle-action="plasma">Plasma <kbd>Espace</kbd></button>
        <button type="button" disabled={!playing} {...hold("fireLance")} data-space-battle-action="lance">Lances <kbd>F</kbd></button>
        <button type="button" disabled={!playing || hud.scan.level >= 2} {...hold("scan")} data-space-battle-action="scan">
          {hud.scan.level >= 2 ? "Analyse complète" : "Analyse"} <kbd>R</kbd></button>
        <button type="button" disabled={!playing} {...hold("grapple")} data-space-battle-action="grapple" data-ready={grappleCheck.ok} title={grappleCheck.message}>Grappin <kbd>G</kbd></button>
        <button type="button" disabled={!playing} aria-pressed={hud.player.cloaked} onClick={() => { if (!frozen) store().cloakEdge = true; }} data-space-battle-action="cloak">
          Camouflage <kbd>C</kbd></button>
        <button type="button" disabled={!playing} className={styles.danger} {...hold("retreat")} data-space-battle-action="retreat">Repli <kbd>X</kbd></button>
        <button type="button" disabled={!playing || suspended} onClick={() => setPaused(p => !p)} data-space-battle-action="pause">{paused ? "Reprendre" : "Pause"} <kbd>P</kbd></button>
      </div>
      <p className={styles.grappleHint} data-ready={grappleCheck.ok}>Grappin : {grappleCheck.message}</p>
    </div>

    {stage === "play" && <>
      <ol className={styles.log} aria-label="Journal du combat">
        {lastEvents.map((e, i) => <li key={`${e.t}-${i}`} data-kind={e.kind}><span>{Math.floor(e.t)} s</span> {e.text}</li>)}
      </ol>
      <details className={styles.help}><summary>Commandes</summary><ControlsHelp /></details>
    </>}
  </section>;
}

/** Seeded background stars (positions in 0..1 of the view). */
function makeStars(seed: number): BattleView["stars"] {
  let rng = (seed | 0) ^ 0x1f123bb5;
  const next = () => { const [v, s] = spaceBattleRandomV1(rng); rng = s; return v; };
  return Array.from({ length: config.field.starCount }, () => ({ x: next(), y: next(), size: 0.6 + next() * 1.4, tint: next() }));
}

function Meter({ label, value, max, tone, alert }: { label: string; value: number; max: number; tone: string; alert?: string }) {
  const shown = Math.max(0, Math.round(value));
  return <div className={styles.meter} data-tone={tone} data-alert={alert ? true : undefined}>
    <span>{label}</span>
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={shown}><i style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} /></div>
    <b>{alert ?? shown}</b>
  </div>;
}

function Progress({ label, ratio, tone }: { label: string; ratio: number; tone: string }) {
  const value = Math.max(0, Math.min(1, ratio));
  return <div className={styles.progress} data-tone={tone}>
    <span>{label}</span>
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}><i style={{ width: `${value * 100}%` }} /></div>
  </div>;
}

function ControlsHelp() {
  return <table className={styles.helpTable}>
    <thead><tr><th scope="col">Action</th><th scope="col">Clavier</th><th scope="col">Manette</th><th scope="col">Tactile</th></tr></thead>
    <tbody>{config.controlsHelp.map(row => <tr key={row.action}><th scope="row">{row.action}</th><td>{row.keyboard}</td><td>{row.gamepad}</td><td>{row.touch}</td></tr>)}</tbody>
  </table>;
}

/** Merges keyboard, touch and gamepad into one simulation input. Reports a pad pause press through `onPause`. */
function readInput(store: InputStore, onPause: (toggle: boolean) => void): SpaceBattleInputV1 {
  const input: SpaceBattleInputV1 = { thrust: store.stick.thrust, turn: store.stick.turn, strafe: 0,
    firePlasma: store.held.firePlasma, fireLance: store.held.fireLance, scan: store.held.scan, grapple: store.held.grapple, retreat: store.held.retreat,
    toggleCloak: store.cloakEdge };
  for (const code of store.keys) {
    const axis = KEY_AXES[code];
    if (axis) input[axis[0]] += axis[1];
    const action = KEY_HOLDS[code];
    if (action) input[action] = true;
  }
  let pad: Gamepad | null | undefined;
  try { pad = Array.from(navigator.getGamepads?.() ?? []).find(candidate => candidate?.connected); } catch { pad = null; }
  if (pad) {
    const axis = (index: number) => padAxisV1(pad, index, GAMEPAD_TUNING_V1.helmDeadzone);
    const pressed = (index: number) => padPressedV1(pad, index);
    input.turn += axis(0); input.thrust -= axis(1); input.strafe += axis(2);
    if (pressed(PAD.thrustForward)) input.thrust += 1;
    if (pressed(PAD.thrustBack)) input.thrust -= 1;
    if (store.padHoldsNeedRelease && !PAD_HOLDS.some(([index]) => pressed(index))) store.padHoldsNeedRelease = false;
    if (!store.padHoldsNeedRelease) for (const [index, action] of PAD_HOLDS) if (pressed(index)) input[action] = true;
    if (pressed(PAD.toggleCloak) && !store.padCloak) input.toggleCloak = true;
    store.padCloak = pressed(PAD.toggleCloak);
    if (pressed(PAD.pause) && !store.padPause) onPause(true);
    store.padPause = pressed(PAD.pause);
  }
  const unit = (v: number) => Math.max(-1, Math.min(1, v));
  input.thrust = unit(input.thrust); input.turn = unit(input.turn); input.strafe = unit(input.strafe);
  return input;
}

// ---------------------------------------------------------------------------
// Canvas 2D rendering — procedural, original silhouettes (no external art).
// ---------------------------------------------------------------------------

const PLAYER_HULL: [number, number][] = [[30, -7], [10, -4], [5, -13], [-14, -17], [-8, -5], [-21, 0], [-8, 5], [-14, 17], [5, 13], [10, 4], [30, 7], [15, 0]];
const ENEMY_HULLS: Record<string, [number, number][]> = {
  eperon: [[26, 0], [4, -6], [-6, -22], [-12, -8], [-22, 0], [-12, 8], [-6, 22], [4, 6]],
  machoire: [[24, -20], [8, -22], [-18, -18], [-24, -6], [-24, 6], [-18, 18], [8, 22], [24, 20], [12, 9], [20, 4], [4, 0], [20, -4], [12, -9]],
  croissant: [[10, -26], [-8, -22], [-20, -10], [-23, 0], [-20, 10], [-8, 22], [10, 26], [-2, 14], [-8, 0], [-2, -14]],
};
const rockShapes = new Map<number, number[]>();
function rockOutline(rock: SpaceBattleRockV1): number[] {
  let shape = rockShapes.get(rock.shape);
  if (!shape) {
    let rng = rock.shape | 0;
    shape = Array.from({ length: 10 }, () => { const [v, s] = spaceBattleRandomV1(rng); rng = s; return 0.74 + v * 0.26; });
    rockShapes.set(rock.shape, shape);
  }
  return shape;
}
function polygon(ctx: CanvasRenderingContext2D, points: [number, number][], scale: number) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x * scale, y * scale) : ctx.moveTo(x * scale, y * scale)));
  ctx.closePath();
}

interface BattleView { w: number; h: number; reducedMotion: boolean; stars: { x: number; y: number; size: number; tint: number }[]; enemyName: string }

function drawBattle(ctx: CanvasRenderingContext2D, s: SpaceBattleStateV1, view: BattleView) {
  const { w, h } = view, p = s.player, e = s.enemy, cls = spaceBattleEnemyClassV1(e.classId);
  const dist = Math.hypot(e.x - p.x, e.y - p.y);
  // Zoom keeps both hulls in frame through tactical range, then lets the contact slide off-screen.
  const zoom = Math.max(0.4, Math.min(1.05, (Math.min(w, h) * 0.4) / Math.max(dist, 180)));
  const pulse = view.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(s.time * 6);
  const sx = (x: number) => w / 2 + (x - p.x) * zoom, sy = (y: number) => h / 2 + (y - p.y) * zoom;

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  bg.addColorStop(0, "#14202a"); bg.addColorStop(0.6, "#0c1319"); bg.addColorStop(1, "#07090c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  for (const star of view.stars) {
    const par = view.reducedMotion ? 0 : 0.12 + star.size * 0.06;
    const x = (((star.x * w - p.x * par) % w) + w) % w, y = (((star.y * h - p.y * par) % h) + h) % h;
    ctx.fillStyle = star.tint > 0.8 ? "rgba(239,199,127,.8)" : star.tint > 0.6 ? "rgba(159,211,240,.7)" : "rgba(225,215,200,.55)";
    ctx.fillRect(x, y, star.size, star.size);
  }

  // Arena limit and range rings around the hunter.
  ctx.lineWidth = 1; ctx.setLineDash([10, 12]); ctx.strokeStyle = "rgba(216,184,136,.28)";
  ctx.beginPath(); ctx.arc(sx(0), sy(0), config.arena.radius * zoom, 0, TAU); ctx.stroke();
  ctx.setLineDash([3, 7]);
  const grappleReady = e.shield <= 0 && s.scan.level >= config.boarding.requiredScanLevel && e.state !== "destroyed";
  ctx.strokeStyle = grappleReady ? `rgba(201,235,147,${0.45 + pulse * 0.3})` : "rgba(201,235,147,.16)";
  ctx.beginPath(); ctx.arc(w / 2, h / 2, config.boarding.grappleRange * zoom, 0, TAU); ctx.stroke();
  if (s.scan.level < 2) { ctx.strokeStyle = "rgba(159,211,240,.14)"; ctx.beginPath(); ctx.arc(w / 2, h / 2, config.scan.range * zoom, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([]);

  // Debris field.
  for (const rock of s.rocks) {
    const x = sx(rock.x), y = sy(rock.y), r = rock.r * zoom;
    if (x < -r || y < -r || x > w + r || y > h + r) continue;
    const outline = rockOutline(rock);
    ctx.beginPath();
    outline.forEach((k, i) => { const a = (i / outline.length) * TAU; const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.closePath();
    const shade = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    shade.addColorStop(0, "#6b5a48"); shade.addColorStop(1, "#2b241e");
    ctx.fillStyle = shade; ctx.fill();
    ctx.strokeStyle = "#8f7450"; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = "rgba(20,16,12,.55)";
    ctx.beginPath(); ctx.arc(x - r * 0.25, y + r * 0.1, r * 0.22, 0, TAU); ctx.stroke();
  }

  // Escape pods: never targets.
  ctx.font = "600 10px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const pod of s.pods) {
    if (!pod.alive) continue;
    const x = sx(pod.x), y = sy(pod.y), r = Math.max(4, config.honour.podRadius * zoom);
    ctx.fillStyle = "#cfe6f4"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, Math.atan2(pod.vy, pod.vx), 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(159,211,240,${0.35 + pulse * 0.5})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#9fd3f0"; ctx.fillText("capsule", x, y - r - 8);
  }

  // Scan beam and grapple lines.
  const ex = sx(e.x), ey = sy(e.y);
  if (s.scan.active) {
    ctx.strokeStyle = "rgba(159,211,240,.7)"; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ex, ey, (cls.radius + 16) * zoom, -Math.PI / 2, -Math.PI / 2 + TAU * (s.scan.progress / config.scan.level2Seconds)); ctx.stroke();
  }
  if (s.grapple.playerLatched) {
    ctx.strokeStyle = "#c9eb93"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ex, ey, (cls.radius + 22) * zoom, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.grapple.player / config.boarding.holdSeconds)); ctx.stroke();
  }
  if (s.grapple.enemyLatched) {
    ctx.strokeStyle = "#ef6a4a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(w / 2, h / 2); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(w / 2, h / 2, (config.player.radius + 20) * zoom, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.grapple.enemy / config.boarding.enemyHoldSeconds)); ctx.stroke();
  }

  // Projectiles.
  for (const shot of s.projectiles) {
    const x = sx(shot.x), y = sy(shot.y), len = 0.018;
    ctx.strokeStyle = shot.owner === "player" ? "#d9f7a8" : "#ff9a5c"; ctx.lineWidth = shot.owner === "player" ? 2.5 : 2.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - shot.vx * len * zoom, y - shot.vy * len * zoom); ctx.stroke();
  }

  // Hostile hull.
  if (e.state !== "destroyed") {
    const scale = (cls.radius / 24) * zoom, disabled = e.state === "disabled";
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(e.angle);
    polygon(ctx, ENEMY_HULLS[cls.silhouette] ?? ENEMY_HULLS.eperon, scale);
    ctx.fillStyle = disabled ? "#3a3532" : "#5a2c22"; ctx.fill();
    ctx.strokeStyle = disabled ? "#8d857c" : "#e0703c"; ctx.lineWidth = 1.6; ctx.stroke();
    if (!disabled) { ctx.fillStyle = `rgba(255,154,92,${0.5 + pulse * 0.4})`; ctx.fillRect(-22 * scale, -3 * scale, -6 * scale, 6 * scale); }
    if (s.scan.level >= 2) {
      ctx.strokeStyle = "#f7e6bd"; ctx.lineWidth = 1.5; ctx.strokeRect(-6 * scale - 5, -5, 10, 10);
      ctx.beginPath(); ctx.moveTo(-6 * scale - 9, 0); ctx.lineTo(-6 * scale + 9, 0); ctx.moveTo(-6 * scale, -9); ctx.lineTo(-6 * scale, 9); ctx.stroke();
    }
    ctx.restore();
    const ring = (cls.radius + 9) * zoom;
    if (e.shield > 0) {
      ctx.strokeStyle = `rgba(255,170,110,${0.25 + 0.5 * (e.shield / cls.shield)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ex, ey, ring, 0, TAU); ctx.stroke();
    } else if (!disabled) {
      ctx.strokeStyle = "rgba(255,120,90,.7)"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 9]);
      ctx.beginPath(); ctx.arc(ex, ey, ring, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = disabled ? "#cfc6ba" : "#f2c9a8";
    ctx.fillText(disabled ? "DÉSEMPARÉ" : s.scan.level >= 1 ? cls.label : "SIGNATURE INCONNUE", ex, ey + ring + 16);
    if (e.state === "board") { ctx.fillStyle = "#ff9a5c"; ctx.fillText("ABORDAGE", ex, ey - ring - 8); }
    else if (e.state === "flee") { ctx.fillStyle = "#efc77f"; ctx.fillText("EN FUITE", ex, ey - ring - 8); }
  } else {
    ctx.strokeStyle = "rgba(239,154,74,.55)"; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 12 + i * 5; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 6, ey + Math.sin(a) * 6); ctx.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); ctx.stroke(); }
  }

  // Off-screen contact marker.
  if (ex < 12 || ey < 12 || ex > w - 12 || ey > h - 12) {
    const a = Math.atan2(e.y - p.y, e.x - p.x), reach = Math.min(w, h) / 2 - 26;
    const mx = w / 2 + Math.cos(a) * reach, my = h / 2 + Math.sin(a) * reach;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(a);
    ctx.fillStyle = "#e0703c"; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#f2c9a8"; ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${Math.round(dist)} u`, mx - Math.cos(a) * 26, my - Math.sin(a) * 26 + 4);
  }

  // The hunter's ship.
  const scale = (config.player.radius / 20) * zoom;
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(p.angle);
  if (s.time < p.lanceFlashUntil) {
    const reach = config.weapons.lance.range * zoom, half = config.weapons.lance.arcRadians / 2;
    const beam = ctx.createRadialGradient(0, 0, 4, 0, 0, reach);
    beam.addColorStop(0, "rgba(217,247,168,.75)"); beam.addColorStop(1, "rgba(217,247,168,0)");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, reach, -half, half); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = p.cloaked ? 0.3 : 1;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 30 && !p.cloaked) {
    ctx.fillStyle = `rgba(159,211,240,${0.35 + pulse * 0.3})`;
    ctx.beginPath(); ctx.moveTo(-21 * scale, -4 * scale); ctx.lineTo((-24 - speed * 0.06) * scale, 0); ctx.lineTo(-21 * scale, 4 * scale); ctx.closePath(); ctx.fill();
  }
  polygon(ctx, PLAYER_HULL, scale);
  ctx.fillStyle = "#33412f"; ctx.fill();
  ctx.strokeStyle = "#c9eb93"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#efc77f"; ctx.beginPath(); ctx.arc(-2 * scale, 0, 3 * scale, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  const pr = (config.player.radius + 10) * zoom;
  if (p.cloaked) {
    ctx.strokeStyle = `rgba(200,235,255,${0.3 + pulse * 0.35})`; ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, pr + 4, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  if (p.shield > 0) {
    ctx.strokeStyle = `rgba(121,184,146,${0.25 + 0.55 * (p.shield / config.player.shield)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, pr, 0, TAU); ctx.stroke();
  } else {
    ctx.strokeStyle = `rgba(239,106,74,${0.5 + pulse * 0.4})`; ctx.lineWidth = 1.5; ctx.setLineDash([5, 9]);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, pr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
}
