"use client";

import { useEffect, useRef, useState } from "react";
import { PIT_ARENA, PIT_FIGHTERS, type PitInput, type PitCombatState } from "./systems/pitCombat";
import { canCallTeam, createPitTeamRound, PIT_TEAM_PAIRS, stepPitTeamRound, TEAM_RULES, type PitTeamRound, type Slot, type TeamCommand, type TeamProfile } from "./systems/pitTeamV209";
import { pitInputFromControlCodes, type ControlBindings } from "./systems/controlBindings";
import { getPitCombatBitmapFighterArtStatus, loadPitCombatBitmapArt, type PitCombatBitmapArtBank } from "./pitCombatBitmapArt";
import { getPitDlcBlockReason, refreshPitDlc } from "./systems/pitDlcRuntime";
import { loadPitArenaArt, type PitArenaArtBank } from "./pitArenaRendering";
import { loadPitCompanionArt, type PitCompanionArtBank } from "./pitCompanionArt";
import { loadPitFalconerDroneArt, type PitFalconerDroneArtBank } from "./pitFalconerDroneArt";
import styles from "./PitTeamArenaV209.module.css";
export type TeamArt = [PitCombatBitmapArtBank, PitArenaArtBank, PitCompanionArtBank, PitFalconerDroneArtBank];
const root = "/game/interface/v208/pit-team/";
const keys = ["Digit7", "Digit8", "Digit9", "Digit0", "BracketLeft", "BracketRight", "Backslash", "Minus", "Equal"] as const;
const phaseName = {
  disponible: "Disponible",
  arrivee: "Arrivée",
  intervention: "Intervention",
  sortie: "Sortie",
  touche: "Touché",
  ko: "KO",
  indisponible: "Récupération"
};
const actions = [["left", "Gauche"], ["right", "Droite"], ["jump", "Saut"], ["guardHigh", "Garde haute"], ["guardLow", "Garde basse"], ["light", "Légère"], ["medium", "Moyenne"], ["heavy", "Lourde"], ["technique", "Technique"]] as const;
function TeamHud({
  round,
  slot
}: {
  round: PitTeamRound;
  slot: Slot;
}) {
  const team = round.sides[slot],
    active = round.combat.fighters[slot];
  const hp = (id: typeof active.definitionId, n: number) => Math.ceil(100 * n / PIT_FIGHTERS[id].maxHealth);
  return <section className={styles.hud} aria-label={slot === 0 ? "Équipe du joueur" : "Équipe adverse"}>
    <strong>{PIT_FIGHTERS[active.definitionId].name} · {hp(active.definitionId, active.health)} %</strong>
    <progress aria-label="Vitalité de l’actif" max={PIT_FIGHTERS[active.definitionId].maxHealth} value={active.health} />
    <span>Traque personnelle · {active.traque}/1000</span>
    <div className={styles.plate} data-support-phase={team.phase}>
      <img alt="" width={38} height={38} src={root + "assistance-" + team.phase + ".webp"} />
      <span>{PIT_FIGHTERS[team.reserve.definitionId].name} · {hp(team.reserve.definitionId, team.reserve.health)} %<br />{phaseName[team.phase]}</span>
    </div>
    <div className={styles.gauge} role="meter" aria-label="Jauge d’équipe" aria-valuemin={0} aria-valuemax={100} aria-valuenow={team.meter}>
      {Array.from({
        length: 4
      }, (_, i) => <span key={i} className={styles.cell}><i style={{
          width: Math.max(0, Math.min(100, (team.meter - i * 25) * 4)) + "%"
        }} /></span>)}<small>{team.meter}</small>
    </div>
  </section>;
}
const teamFighters = PIT_TEAM_PAIRS.flat();

async function checkTeamPacks() {
  await refreshPitDlc();
  return getPitDlcBlockReason(teamFighters, [PIT_ARENA.id]);
}

interface Props {
  controlBindings: ControlBindings;
  onExit: () => void;
  highContrast: boolean;
  reducedGore: boolean;
  cpu: (state: PitCombatState) => PitInput;
  padInput: (pad: Gamepad | null) => PitInput;
  paint: (canvas: HTMLCanvasElement, round: PitTeamRound, art: TeamArt, highContrast: boolean, reducedGore: boolean) => void;
}
export default function PitTeamArenaV209({
  controlBindings,
  onExit,
  cpu,
  padInput,
  paint,
  highContrast,
  reducedGore
}: Props) {
  const [pair, setPair] = useState<Slot>(0),
    [reverse, setReverse] = useState(false),
    [practice, setPractice] = useState(false);
  const [profile, setProfile] = useState<TeamProfile>("hybrid");
  const [run, setRun] = useState(false),
    [paused, setPaused] = useState(false),
    [attempt, setAttempt] = useState(0);
  const [artLoad, setArtLoad] = useState<{ attempt: number; bank: TeamArt | null; error: string } | null>(null);
  const art = artLoad?.attempt === attempt ? artLoad.bank : null;
  const error = artLoad?.attempt === attempt ? artLoad.error : "";
  const [checkingStart, setCheckingStart] = useState(false);
  const pendingStart = useRef(false);
  const activeLoad = useRef<AbortController | null>(null);
  const [snap, setSnap] = useState(() => createPitTeamRound());
  const [bind, setBind] = useState<readonly string[]>(["Digit7", "Digit8"]);
  const reserved = Object.entries(controlBindings).filter(([id]) => id.startsWith("pit.p1")).flatMap(([, codes]) => codes);
  const candidates = keys.filter(k => !reserved.includes(k));
  const effective = bind.map(k => candidates.some(candidate => candidate === k) ? k : "");
  for (let i = 0; i < effective.length; i++) {
    if (!effective[i]) effective[i] = candidates.find(candidate => !effective.includes(candidate)) ?? "";
  }
  const [swapPad, setSwapPad] = useState(false);
  const refs = useRef({
    round: snap,
    pressed: new Set<string>(),
    touch: new Map<number, string>(),
    queued: null as TeamCommand | null,
    oldPad: [false, false],
    neutral: false
  });
  const canvas = useRef<HTMLCanvasElement>(null),
    focus = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController(),
      options = {
        signal: controller.signal
      };
    const setArt = (bank: TeamArt | null) => setArtLoad({ attempt, bank, error: "" });
    const setError = (error: string) => setArtLoad({ attempt, bank: null, error });
    activeLoad.current = controller;
    async function load() {
      const blocked = await checkTeamPacks();
      if (controller.signal.aborted) return;
      if (blocked) {
        setError(blocked);
        return;
      }
      const bank: TeamArt = await Promise.all([
        loadPitCombatBitmapArt(teamFighters, options),
        loadPitArenaArt(PIT_ARENA.id, options),
        loadPitCompanionArt("tracker-hound", options),
        loadPitFalconerDroneArt(options),
      ]);
      if (controller.signal.aborted) return;
      const testRound = createPitTeamRound();
      const missing = [...testRound.combat.fighters, ...testRound.sides.map(s => s.reserve)].filter(f => getPitCombatBitmapFighterArtStatus(bank[0], f) === "missing");
      if (missing.length) {
        setError("Installation nécessaire · " + missing.map(f => PIT_FIGHTERS[f.definitionId].name).join(", "));
        return;
      }
      setArt(bank);
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setError("Chargement de l’arène interrompu.");
    });
    return () => controller.abort();
  }, [attempt]);
  const clear = () => {
    const r = refs.current;
    r.pressed.clear();
    r.touch.clear();
    r.queued = null;
    r.neutral = false;
    r.oldPad = [false, false];
  };
  async function launch() {
    const setArt = (bank: TeamArt | null) => setArtLoad({ attempt, bank, error: "" });
    const setError = (error: string) => setArtLoad({ attempt, bank: null, error });
    const load = activeLoad.current;
    if (!load || load.signal.aborted || pendingStart.current || !art) return;
    pendingStart.current = true;
    setCheckingStart(true);
    const blocked = await checkTeamPacks();
    pendingStart.current = false;
    if (load.signal.aborted) return;
    setCheckingStart(false);
    if (blocked) {
      setArt(null);
      setError(blocked);
      return;
    }
    clear();
    const model = createPitTeamRound(pair, reverse, profile);
    refs.current.round = model;
    setSnap(model);
    setPaused(false);
    setRun(true);
  }
  useEffect(() => {
    if (!run) return;
    function suspend() {
      clear();
      setPaused(true);
    }
    function onHidden() {
      if (document.hidden) suspend();
    }
    window.addEventListener("blur", suspend);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("blur", suspend);
      document.removeEventListener("visibilitychange", onHidden);
      clear();
    };
  }, [run]);
  useEffect(() => {
    if (!run || paused || !art) return;
    focus.current?.focus({
      preventScroll: true
    });
    let frame = 0,
      last = 0,
      rest = 0;
    function tick(now: number) {
      const r = refs.current;
      rest += last ? Math.min(now - last, 100) : 0;
      last = now;
      const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected) ?? null;
      const btn = [!!pad?.buttons[swapPad ? 11 : 10]?.pressed, !!pad?.buttons[swapPad ? 10 : 11]?.pressed];
      if (!r.neutral) {
        if (!btn.some(Boolean) && (!pad || !pad.buttons.some(b => b.pressed))) r.neutral = true;
      } else if (!r.queued) {
        if (btn[0] && !r.oldPad[0]) r.queued = "ASSISTANCE";else if (btn[1] && !r.oldPad[1]) r.queued = "RELAIS";
      }
      r.oldPad = btn;
      while (rest >= 1000 / 60 && r.round.outcome === null) {
        rest -= 1000 / 60;
        const keyboard = pitInputFromControlCodes(1, r.pressed, controlBindings),
          p = r.neutral ? padInput(pad) : {};
        const input: PitInput = {
          ...keyboard
        };
        for (const k of ["left", "right", "down", "jump", "guardHigh", "guardLow", "resource", "throw"] as const) input[k] = !!(keyboard[k] || p[k]);
        input.attack = keyboard.attack ?? p.attack;
        for (const cmd of r.touch.values()) {
          if (cmd === "light" || cmd === "medium" || cmd === "heavy" || cmd === "technique") input.attack = cmd;else if (cmd === "left" || cmd === "right" || cmd === "jump" || cmd === "guardHigh" || cmd === "guardLow") input[cmd] = true;
        }
        let enemy: TeamCommand | null = null;
        if (!practice && r.round.combat.frame % 180 === 60) {
          const needsTag = r.round.combat.fighters[1].health < r.round.sides[1].reserve.health * .65;
          enemy = r.round.profile === "tag" ? needsTag ? "RELAIS" : null : r.round.profile === "hybrid" && needsTag ? "RELAIS" : "ASSISTANCE";
        }
        r.round = stepPitTeamRound(r.round, [input, practice ? {} : cpu(r.round.combat)], [r.queued, enemy]);
        r.queued = null;
      }
      if (canvas.current) paint(canvas.current, r.round, art!, highContrast, reducedGore);
      setSnap(r.round);
      if (r.round.outcome === null) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, paused, art, cpu, padInput, paint, practice, controlBindings, swapPad, highContrast, reducedGore]);
  function leave() {
    clear();
    setRun(false);
    setPaused(false);
  }
  return <section className={styles.screen} aria-label="The PIT · Combat d’équipe" data-pit-team-v209>
    <header><div><small>THE PIT / EXHIBITION</small><h2>Chasse coordonnée</h2></div>
      <button onClick={run ? leave : onExit}>{run ? "Changer d’équipe" : "Retour à The PIT"}</button></header>
    {!run ? <div className={styles.setup}>
      <label>Règles <select value={profile} onChange={e => setProfile(e.target.value as TeamProfile)}>
      <option value="hybrid">Hybride · assistance et relais</option><option value="tag">Tag à deux · relais</option><option value="assist">Assistance · un combattant actif</option></select></label>
      <label>Équipe <select disabled={!art || checkingStart} value={pair} onChange={e => setPair(Number(e.target.value) as Slot)}>{PIT_TEAM_PAIRS.map((ids, i) => <option value={i} key={i}>{ids.map(id => PIT_FIGHTERS[id].name).join(" / ")}</option>)}</select></label>
      <label>Meneur <select disabled={!art || checkingStart} value={reverse ? "1" : "0"} onChange={e => setReverse(e.target.value === "1")}>{PIT_TEAM_PAIRS[pair].map((id, i) => <option key={id} value={i}>{PIT_FIGHTERS[id].name}</option>)}</select></label>
      <p aria-live="polite">Actif · {PIT_FIGHTERS[PIT_TEAM_PAIRS[pair][reverse ? 1 : 0]].name}<br />{profile === "assist" ? "Soutien" : profile === "tag" ? "Réserve" : "Réserve et soutien"} · {PIT_FIGHTERS[PIT_TEAM_PAIRS[pair][reverse ? 0 : 1]].name}</p>
      <label>Adversaire <select value={practice ? "practice" : "cpu"} onChange={e => setPractice(e.target.value === "practice")}><option value="cpu">Équipe CPU</option><option value="practice">Entraînement · mannequin immobile</option></select></label>
      <p>{profile === "assist" ? "Le KO du meneur élimine son équipe. Le soutien peut frapper et être touché." : profile === "tag" ? "Deux combattants, deux vies. Le relais après KO est gratuit." : "Deux vies par équipe. Le soutien peut frapper et être touché. Un relais après KO est gratuit."} Un coup porté rapporte 10 unités et un coup gardé en rapporte 4.</p>
      <fieldset><legend>Commandes d’équipe</legend>{(["Assistance", "Relais"] as const).map((name, i) => profile === "tag" && i === 0 || profile === "assist" && i === 1 ? null : <label key={name}>{name} · {(swapPad ? 1 - i : i) === 0 ? "L3" : "R3"} <select value={effective[i]} onChange={e => setBind(i === 0 ? [e.target.value, effective[1]] : [effective[0], e.target.value])}>{candidates.filter(k => k !== effective[1 - i]).map(k => <option key={k}>{k}</option>)}</select></label>)}<label><input type="checkbox" checked={swapPad} onChange={e => setSwapPad(e.target.checked)} />Inverser L3 / R3</label></fieldset>
      <p>Exhibition libre. Tracker et Falconer chassent en binôme. Scar et Celtic représentent les jeunes chasseurs de Bouvetøya avant la chute de Celtic.</p>
      {error ? <><p role="alert">{error}</p><button onClick={() => setAttempt(v => v + 1)}>Réessayer</button></> : <button disabled={!art || checkingStart} onClick={launch}>{checkingStart ? "Vérification des packs…" : art ? "Entrer dans l’arène" : "Chargement des chasseurs…"}</button>}
    </div> : <div ref={focus} className={styles.fight} tabIndex={0} onKeyDown={e => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        clear();
        setPaused(v => !v);
        return;
      }
      const i = effective.indexOf(e.code);
      if (i >= 0) {
        e.preventDefault();
        if (!paused && !e.repeat) refs.current.queued = i === 0 ? "ASSISTANCE" : "RELAIS";
      } else if (reserved.includes(e.code)) {
        e.preventDefault();
        if (!paused) refs.current.pressed.add(e.code);
      }
    }} onKeyUp={e => refs.current.pressed.delete(e.code)}>
      <div className={styles.teams}><TeamHud round={snap} slot={0} /><TeamHud round={snap} slot={1} /></div>
      <canvas aria-label="Arène de combat par équipes" ref={canvas} width={PIT_ARENA.width} height={PIT_ARENA.height} />
      {snap.outcome !== null ? <div role="status">{snap.outcome === "draw" ? "Égalité" : snap.outcome === 0 ? "Victoire de votre équipe" : "Victoire de l’équipe adverse"} <button onClick={() => {
          leave();
        }}>Recomposer les équipes</button></div> : <>
        <div className={styles.commands}>
        <button onClick={() => {
            clear();
            setPaused(v => !v);
          }}>{paused ? "Reprendre" : "Pause"}</button>
        {(["ASSISTANCE", "RELAIS"] as const).map((cmd, i) => profile === "tag" && i === 0 || profile === "assist" && i === 1 ? null : <button key={cmd} disabled={paused || !canCallTeam(snap, 0, cmd)} onClick={() => {
            refs.current.queued = cmd;
            focus.current?.focus({
              preventScroll: true
            });
          }}>{i ? "Relais" : "Assistance"} · {i ? TEAM_RULES.tagCost : TEAM_RULES.assistCost}</button>)}
        </div><div className={styles.controls} aria-label="Commandes de combat tactiles">{actions.map(([key, label]) => <button key={key} type="button" disabled={paused} onPointerDown={e => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            refs.current.touch.set(e.pointerId, key);
          }} onPointerUp={e => refs.current.touch.delete(e.pointerId)} onPointerCancel={e => refs.current.touch.delete(e.pointerId)} onLostPointerCapture={e => refs.current.touch.delete(e.pointerId)}>{label}</button>)}</div></>}
    </div>}
  </section>;
}
