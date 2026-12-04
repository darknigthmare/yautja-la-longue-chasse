"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { WarRulesV6 } from "./systems/clanWarBibleV6";
import type { WarAssaultStepV115, WarAssaultV115, WarMissionActorV115 } from "./systems/clanWarOperationsV115";
import { clanWarFieldArt } from "./systems/clanWarFieldArt";
import { clanWarUnitSpriteSource, type ClanWarUnitFacing } from "./systems/clanWarUnitSprites";
import { CLAN_WAR_ASSAULT_ART_V234, clanWarAssaultArtV234, clanWarAssaultFrameV234,
  type ClanWarAssaultMotionV234 } from "./systems/clanWarAssaultArtV234";
import ClanWarUnitSprite from "./ClanWarUnitSprite";
import terrainArt from "./data/clanWarTerrainArtV234.json";
import styles from "./ClanWarAssaultStageV234.module.css";

interface Props {
  arena: WarAssaultV115;
  tick: number;
  missionId: string;
  title: string;
  rules: WarRulesV6;
  active: boolean;
  paused: boolean;
  onPause: () => void;
  lastStep?: WarAssaultStepV115 | null;
  teamName: (id: string) => string;
  children?: ReactNode;
}
type Track = { from: number; to: number; started: number; attackAt: number; hitAt: number; initialHp: number; facing: ClanWarUnitFacing };
const ground = 510;
const mapX = (x: number) => 70 + x * 14.6;
const lerp = (a: number, b: number, n: number) => a + (b - a) * Math.max(0, Math.min(1, n));
const trackX = (track: Track, time: number) => lerp(track.from, track.to, (time - track.started) / .64);

function FieldObject({ id, x, y, height, opacity = 1 }: { id: string; x: number; y: number; height: number; opacity?: number }) {
  const art = clanWarFieldArt(id, "props");
  if (!art) return null;
  const [rx, ry, rw, rh] = art.sourceRect;
  const scale = height / rh;
  return <svg x={x - (art.pivot[0] - rx) * scale} y={y - (art.pivot[1] - ry) * scale}
    width={rw * scale} height={height} viewBox={art.sourceRect.join(" ")} overflow="hidden" opacity={opacity}
    aria-hidden="true"><image href={art.src} width={art.width} height={art.height}/></svg>;
}

/** Oblique environment cutouts occupy the rear/foreground depth, outside the 1D combat lane. */
function TerrainDecoration({ id, x, y, height, opacity = 1 }: { id: string; x: number; y: number; height: number; opacity?: number }) {
  const art = terrainArt.entries.find(entry => entry.id === id);
  if (!art) return null;
  const scale = height / art.height;
  return <image href={art.src} x={x - art.pivot[0] * scale} y={y - art.pivot[1] * scale}
    width={art.width * scale} height={height} opacity={opacity}
    data-clan-war-depth-prop={art.id} aria-hidden="true"/>;
}

function AnimatedUnit({ actor, facing, motion, age, clock, bodyHeight, x, name }: {
  actor: WarMissionActorV115; motion: ClanWarAssaultMotionV234; age: number;
  bodyHeight: number; x: number; name: string; facing: ClanWarUnitFacing; clock: number;
}) {
  const art = clanWarAssaultArtV234(actor.unitId, facing, motion);
  if (!art) return <ClanWarUnitSprite unitId={actor.unitId} facing={facing}
    bodyHeight={bodyHeight} ground={{ x, y: ground }} label={name}/>;
  const frame = clanWarAssaultFrameV234(art, art.motion === "attack" ? age : clock), scale = bodyHeight / CLAN_WAR_ASSAULT_ART_V234.referenceBodyHeight;
  return <svg x={x - frame.pivot[0] * scale} y={ground - frame.pivot[1] * scale}
    width={frame.rect[2] * scale} height={frame.rect[3] * scale}
    viewBox={frame.rect.join(" ")} overflow="hidden" preserveAspectRatio="xMinYMin meet"
    role="img" aria-label={name} data-clan-war-unit={actor.unitId} data-clan-war-facing={facing}
    data-clan-war-pose={art.motion} data-clan-war-action={motion} data-clan-war-source={art.src}>
    <image href={art.src} width={art.width} height={art.height}/>
  </svg>;
}

/** Rendering consumes committed combat receipts. It never advances combat or spends AP. */
export default function ClanWarAssaultStageV234({ arena, tick, missionId, title, rules, active, paused, onPause, lastStep, teamName, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const uid = useId().replace(/:/g, "");
  const [clock, setClock] = useState(0);
  const time = useRef(0);
  const tracks = useRef(new Map<string, Track>());
  const seenStep = useRef<WarAssaultStepV115 | null>(null);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [fullscreenIssue, setFullscreenIssue] = useState("");
  const enabled = active && !paused && !hidden;
  const attackReceipt = lastStep?.field.id === missionId ? lastStep : null;

  useEffect(() => {
    const visibility = () => setHidden(document.hidden);
    const fullscreen = () => setFullScreen(document.fullscreenElement === root.current);
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => setReducedMotion(query.matches);
    visibility(); preference();
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", fullscreen);
    query.addEventListener("change", preference);
    return () => { document.removeEventListener("visibilitychange", visibility); document.removeEventListener("fullscreenchange", fullscreen); query.removeEventListener("change", preference); };
  }, []);
  useEffect(() => {
    const stamp = time.current;
    const freshShot = attackReceipt !== null && seenStep.current !== attackReceipt;
    if (freshShot) seenStep.current = attackReceipt;
    const liveIds = new Set(arena.actors.map(actor => actor.id));
    for (const id of tracks.current.keys()) if (!liveIds.has(id)) tracks.current.delete(id);
    for (const actor of arena.actors) {
      const previous = tracks.current.get(actor.id);
      const hit = freshShot && attackReceipt.shots.some(shot => shot.targetId === actor.id);
      const attacking = freshShot && attackReceipt.shots.some(shot => shot.attackerId === actor.id);
      const oldX = previous ? trackX(previous, stamp) : actor.x;
      const targetId = attacking ? attackReceipt.shots.find(shot => shot.attackerId === actor.id)?.targetId : undefined;
      const target = targetId ? arena.actors.find(unit => unit.id === targetId) ?? attackReceipt?.defeated.find(unit => unit.id === targetId) : undefined;
      tracks.current.set(actor.id, {
        from: reducedMotion ? actor.x : previous?.to === actor.x ? previous.from : oldX, to: actor.x,
        started: previous?.to === actor.x ? previous.started : stamp,
        attackAt: attacking ? stamp : previous?.attackAt ?? -10,
        hitAt: hit ? stamp : previous?.hitAt ?? -10,
        initialHp: Math.max(actor.hp, previous?.initialHp ?? actor.hp),
        facing: target ? target.x < actor.x ? "left" : "right"
          : Math.abs(actor.x - oldX) > .04 ? actor.x < oldX ? "left" : "right"
          : previous?.facing ?? (actor.side === "ally" ? "right" : "left"),
      });
    }
  }, [arena, attackReceipt, reducedMotion]);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0, last = 0, painted = 0;
    const render = (stamp: number) => {
      if (last) time.current += Math.min(.06, (stamp - last) / 1000);
      last = stamp;
      if (stamp - painted > 32) { painted = stamp; setClock(time.current); }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [enabled]);
  async function toggleFullscreen() {
    setFullscreenIssue("");
    try { if (document.fullscreenElement === root.current) await document.exitFullscreen(); else await root.current?.requestFullscreen(); }
    catch { setFullscreenIssue("Le navigateur ne permet pas le plein écran ici."); }
  }
  const fighters = arena.actors.filter(actor => actor.hp > 0);
  const allies = fighters.filter(actor => actor.side === "ally");
  const front = allies.length ? Math.max(...allies.map(actor => actor.x)) : 5;
  const parallax = reducedMotion ? 0 : (front - 5) * .35;
  return <section ref={root} className={styles.stage} data-testid="clan-assault-stage-v234"
    data-paused={!enabled} data-assault-tick={tick} aria-label="Champ de bataille de l’assaut latéral">
    <header className={styles.bar}><div><span className={styles.eyebrow}>GUERRE DES CLANS · ASSAUT LATÉRAL</span><h5>{title}</h5></div>
      <div className={styles.tools}><button type="button" disabled={!active} onClick={onPause} aria-pressed={paused}>{paused ? "Reprendre" : "Pause"}</button>
        <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullScreen ? "Quitter le plein écran de l’assaut" : "Afficher l’assaut en plein écran"}>{fullScreen ? "Réduire" : "Plein écran"}</button></div></header>
    <svg className={styles.scene} viewBox="0 0 1600 680" role="img" aria-label="Front latéral, bastions et formations Yautja">
      <defs>
        <linearGradient id={`${uid}-sky`} x2="0" y2="1"><stop stopColor="#384d3c"/><stop offset=".65" stopColor="#a19461"/><stop offset="1" stopColor="#586c45"/></linearGradient>
        <linearGradient id={`${uid}-mist`} x2="0" y2="1"><stop stopColor="#f2d89a" stopOpacity="0"/><stop offset="1" stopColor="#d9c386" stopOpacity=".42"/></linearGradient>
        <linearGradient id={`${uid}-soil`} x2="0" y2="1"><stop stopColor="#41472b"/><stop offset=".22" stopColor="#25372a"/><stop offset="1" stopColor="#081711"/></linearGradient>
        <radialGradient id={`${uid}-sun`}><stop stopColor="#fff0c1" stopOpacity=".65"/><stop offset=".2" stopColor="#e5c27a" stopOpacity=".22"/><stop offset="1" stopColor="#e5c27a" stopOpacity="0"/></radialGradient>
        <pattern id={`${uid}-strata`} width="180" height="50" patternUnits="userSpaceOnUse"><path d="M0 22q24-9 47 0t45 2 44-3 44 2M29 46l44-3 51 3" fill="none" stroke="#708059" strokeOpacity=".2" strokeWidth="2"/></pattern>
      </defs>
      <rect width="1600" height="680" fill={`url(#${uid}-sky)`}/>
      <circle cx="1110" cy="100" r="310" fill={`url(#${uid}-sun)`}/>
      <circle cx="1110" cy="100" r="46" fill="#dacb9b" opacity=".55"/>
      <g transform={`translate(${-parallax * .3},0)`} fill="#385647" opacity=".6">
        <path d="M-80 365 70 180 180 182 225 220 315 219 365 130 462 115 510 270 624 210 695 257 770 157 848 164 910 301 1040 265 1115 165 1185 158 1305 299 1408 207 1538 160 1700 310V500H-80Z"/>
        <path d="M-80 400 55 319 150 287 250 340 353 245 465 325 579 281 701 338 785 271 960 349 1101 314 1231 275 1400 341 1550 294 1700 365V510H-80Z" fill="#294d3f"/>
      </g>
      <g transform={`translate(${-parallax * .7},0)`} fill="#203e30">
        {[25, 177, 370, 613, 833, 1002, 1285, 1475, 1640].map((x, index) => <g key={x} transform={`translate(${x},${90 + index % 3 * 28})`}>
          <path d="M-5 370 1 124 11 124 18 370Z" fill="#244332"/>
          <path d="M6 156C-58 168-79 112-66 89-38 130-16 120 6 137-3 96 24 65 51 66 40 95 35 123 9 141 56 105 93 125 105 146 68 139 40 164 8 159Z"/>
          <path d="M-13 218c-44-11-65 4-77 25 36-8 61-5 82-13m26-21c32-20 62-18 83 0-35 3-56 14-80 15" fill="#244b37"/>
        </g>)}
      </g>
      <rect y="270" width="1600" height="240" fill={`url(#${uid}-mist)`}/>
      <path d="M0 480Q170 460 340 476T710 478 1050 469 1330 478 1600 472V525H0Z" fill="#526747"/>
      <g transform={`translate(${-parallax * .85},0)`} data-assault-depth="rear" aria-hidden="true">
        <TerrainDecoration id="spire" x={350} y={490} height={238} opacity={.88}/>
        <TerrainDecoration id="fern" x={559} y={491} height={117}/>
        <TerrainDecoration id="boulder" x={799} y={493} height={136}/>
        <TerrainDecoration id="bioluminescent" x={1010} y={488} height={103}/>
        <TerrainDecoration id="stump" x={1320} y={490} height={210} opacity={.92}/>
      </g>
      <path d="M0 499Q150 493 280 500T530 498 820 502 1120 498 1400 502 1600 500V680H0Z" fill={`url(#${uid}-soil)`}/>
      <path d="M0 510H1600V680H0Z" fill={`url(#${uid}-strata)`}/>
      <path d="M0 503Q180 492 350 505T650 502 1050 504 1300 501 1600 504" fill="none" stroke="#a89a68" strokeWidth="4" opacity=".6"/>
      {Array.from({ length: 28 }, (_, i) => <path key={i} d={`M${i * 61 - 8} ${512 + i % 4 * 3}l9-10 14 2 7 11Z`} fill={i % 2 ? "#596240" : "#3e5135"}/>)}
      <FieldObject id={arena.ownBase < 40 ? "barrier-damaged" : "barrier-intact"} x={82} y={ground + 4} height={290}/>
      <FieldObject id={arena.rivalBase < 40 ? "barrier-damaged" : "barrier-intact"} x={1517} y={ground + 4} height={290}/>
      <FieldObject id="beacon-active" x={66} y={ground - 2} height={145}/>
      <FieldObject id="relay-active" x={1540} y={ground - 2} height={145}/>
      <g fontSize="18" fill="#efe4bc" letterSpacing="2"><text x="45" y="46">BASTION DU CLAN</text><text x="1555" y="46" textAnchor="end">FRONT ADVERSE</text></g>
      {[{ x: 45, value: arena.ownBase, color: "#acd49a" }, { x: 1275, value: arena.rivalBase, color: "#d79b7f" }].map(bar => <g key={bar.x}>
        <rect x={bar.x} y="65" width="280" height="8" rx="4" fill="#14251e"/>
        <rect x={bar.x} y="65" width={Math.max(0, Math.min(80, bar.value)) / 80 * 280} height="8" rx="4" fill={bar.color}/>
        <text x={bar.x} y="101" fill="#e9dfbe" fontSize="20">{bar.value} / 80</text>
      </g>)}
      {fighters.map(actor => {
        const track = tracks.current.get(actor.id);
        const x = mapX(track ? trackX(track, clock) : actor.x);
        const attackAge = track ? clock - track.attackAt : 10;
        const moving = !!track && Math.abs(track.to - trackX(track, clock)) > .04;
        const attacking = attackAge >= 0 && attackAge < .5;
        const motion: ClanWarAssaultMotionV234 = attacking ? "attack" : moving ? "walk" : "idle";
        const definition = rules.units.find(unit => unit.id === actor.unitId);
        const name = actor.teamId ? teamName(actor.teamId) : definition?.name ?? actor.unitId;
        const facing = track?.facing ?? (actor.side === "ally" ? "right" : "left");
        const native = clanWarUnitSpriteSource(actor.unitId, facing, definition?.name);
        const hit = !!track && clock - track.hitAt < .3;
        return <g key={actor.id} opacity={actor.assaultCloak?.active ? .36 : 1}
          data-war-assault-actor={actor.id} data-war-assault-unit={actor.unitId} data-war-assault-hp={actor.hp}
          data-war-assault-motion={motion} data-war-assault-world-x={actor.x}>
          <ellipse cx={x} cy={ground + 1} rx="39" ry="8" fill="#07110c" opacity=".6"/>
          {native ? <AnimatedUnit actor={actor} facing={facing} motion={motion} age={attackAge} clock={reducedMotion ? 0 : clock} bodyHeight={170} x={x} name={name}/>
            : <g transform={`translate(${x},${ground - 50})`}><path d="M0-31 16-9 10 16 21 50H-21L-10 16-16-9Z" fill={actor.side === "ally" ? "#9aad91" : "#ba8a76"}/><title>{name} · repère tactique</title></g>}
          {hit && !reducedMotion && <circle cx={x} cy={ground - 83} r={22 * (1 - (clock - track.hitAt) / .3)} fill="#d5e59b" opacity=".65"/>}
          <rect x={x - 30} y={ground + 13} width="60" height="4" rx="2" fill="#101913"/>
          <rect x={x - 30} y={ground + 13} width={60 * actor.hp / Math.max(actor.hp, track?.initialHp ?? actor.hp)} height="4" rx="2" fill={actor.side === "ally" ? "#a9d894" : "#de9d85"}/>
          <text x={x} y={ground + 37} textAnchor="middle" fill={actor.side === "ally" ? "#d7e4c4" : "#e5bfab"} className={styles.actorLabel}>{actor.hp} PV</text>
        </g>;
      })}
      {!reducedMotion && attackReceipt?.shots.map((shot, i) => {
        const actor = arena.actors.find(unit => unit.id === shot.attackerId);
        const target = arena.actors.find(unit => unit.id === shot.targetId) ?? attackReceipt.defeated.find(unit => unit.id === shot.targetId);
        const track = tracks.current.get(shot.attackerId);
        const age = track ? clock - track.attackAt : 10;
        if (!actor || !target || age < 0 || age > .22) return null;
        const x1 = mapX(track ? trackX(track, clock) : actor.x), x2 = mapX(target.x);
        const source = rules.units.find(unit => unit.id === actor.unitId);
        const close = (source?.range ?? 1) <= 1;
        return <g key={`${tick}-${i}`} opacity={1 - age / .22} aria-hidden="true">
          {close ? <path d={`M${x1} ${ground - 110}Q${(x1 + x2) / 2} ${ground - 175} ${x2} ${ground - 80}`} stroke="#e9e9bd" strokeWidth="5" fill="none"/>
            : <path d={`M${x1} ${ground - 107}L${x2} ${ground - 90}`} stroke={actor.unitId === "W3-U14" ? "#b0e8ff" : "#d9b677"} strokeWidth={actor.unitId === "W3-U14" ? 5 : 2} fill="none"/>}
        </g>;
      })}
      {!allies.length && <text x="800" y="350" textAnchor="middle" className={styles.empty}>DÉPLOYEZ VOTRE PREMIÈRE FORMATION</text>}
      <g fill="#10271a" opacity=".9">{[10, 260, 435, 900, 1190, 1490].map(x => <path key={x} d={`M${x} 680q-55-93-42-126 31 16 47 69-3-88 22-111 12 55-2 112 31-63 63-65-15 54-57 121Z`}/>)}</g>
      <g data-assault-depth="foreground" aria-hidden="true">
        <TerrainDecoration id="fern" x={185} y={674} height={145}/>
        <TerrainDecoration id="fallen-log" x={910} y={664} height={105}/>
        <TerrainDecoration id="bioluminescent" x={1200} y={671} height={132}/>
        <TerrainDecoration id="boulder" x={1510} y={676} height={118}/>
      </g>
    </svg>
    {!enabled && <div className={styles.pauseCover}><span>{paused ? "PAUSE TACTIQUE" : "COMMANDEMENT SUSPENDU"}</span></div>}
    {children && <div className={styles.deployment} aria-label="Déployer les formations">{children}</div>}
    <footer className={styles.readout} aria-live="off"><span><i className={styles.live}/>{enabled ? "Front actif" : "Front suspendu"}</span>
      <span>Coordination <strong>{Math.floor(arena.ap)} AP</strong></span><span>Formations <strong>{allies.length}</strong></span>
      <span>Échange <strong>{tick}</strong></span></footer>
    {fullscreenIssue && <p role="status">{fullscreenIssue}</p>}
  </section>;
}
