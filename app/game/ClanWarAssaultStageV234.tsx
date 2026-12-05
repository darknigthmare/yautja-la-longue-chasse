"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { WarRulesV6 } from "./systems/clanWarBibleV6";
import type { WarAssaultStepV115, WarAssaultV115, WarMissionActorV115 } from "./systems/clanWarOperationsV115";
import { clanWarFieldArt } from "./systems/clanWarFieldArt";
import { clanWarUnitSpriteSource, type ClanWarUnitFacing } from "./systems/clanWarUnitSprites";
import ClanWarUnitSprite from "./ClanWarUnitSprite";
import { getClanWarEffectV235, getClanWarTerrainV235, resolveCombatArtV235, combatFrameV235,
  CLAN_WAR_COMBAT_ART_V235, type CombatMotionV235 } from "./systems/clanWarCombatArtV235";
import { WAR_ASSAULT_LIMIT_V235, warAssaultKeyboardV235, type warAssaultBriefV235 } from "./systems/clanWarAssaultTacticsV235";
import { warAssaultCoverV236, warAssaultEnemyIntentV236, warAssaultOrderStatusV236,
  warAssaultPositionsV236, warAssaultPositionDistanceV238,
} from "./systems/clanWarAssaultTerrainV236";
import { warAssaultActorMaxHpV237 } from "./systems/clanWarAssaultReadinessV237";
import { warAssaultPatientPositionV237, warAssaultPatientGraphPositionV238, warAssaultSupportIntentV237, warAssaultSupportStatusV237 } from "./systems/clanWarAssaultCareV237";
import {warAssaultLayoutV238,warAssaultActorPointV238,warAssaultMapActorVisibleV238,warAssaultPointV238,warAssaultScenarioV238,warAssaultNodePositionV238, type WarAssaultPostV238,
  warAssaultScreenActiveV239,warAssaultEdgeBlockedV239,warAssaultTerrainStatusV239,warAssaultGalleryCollapsedV239} from "./systems/clanWarAssaultMapsV238";
import {warAssaultLocalActorsV242,warAssaultLocalVisibleV242} from "./systems/clanWarAssaultLiaisonV242";
import {warAssaultPostVisibleV243,warAssaultDistributionOpenV243} from "./systems/clanWarAssaultDiversionV243";
import {warAssaultCarriedCargoV241} from "./systems/clanWarAssaultLogisticsV241";
import {warAssaultRouteV238} from "./systems/clanWarAssaultNavigationV238";
import { combatShotSemanticV237 } from "./systems/clanWarCombatPresentationV237";
import terrainArt from "./data/clanWarTerrainArtV234.json";
import styles from "./ClanWarAssaultStageV234.module.css";

function assaultPostArtV240(post: WarAssaultPostV238, done: boolean): string {
  if (post.id === "lay-trail") return "mission-false-trail";
  if (post.id === "depot-core") return done ? "mission-collapse-rubble" : "mission-arsenal-rack-closed";
  if (post.id === "cut-distribution") return done ? "mission-arsenal-feed-closed" : "mission-arsenal-feed-open";
  if (post.id === "silence-watch") return done ? "relay-disabled" : "relay-active";
  if (post.id === "restore-link" || post.id === "receive-link") return done ? "beacon-active" : "beacon-disabled";
  if (post.id === "contact-guet") return "mission-relay-box-intact";
  if (post.id === "open-window" || post.id === "open-maintenance-exit") return done ? "mission-lock-inactive" : "mission-lock-active";
  if (post.id === "main-gate" || post.id === "secondary-gate") return done ? "mission-lock-active" : "mission-lock-inactive";
  if (post.id === "manual-drive") return done ? "mission-dock-lever-held" : "mission-dock-lever-idle";
  if (post.id === "reserve-cell") return done ? "mission-circuit-destroyed" : "mission-circuit-intact";
  if (post.id === "door-frame" || post.id === "door-drive" || post.id === "open-maintenance") return done ? "mission-lock-inactive" : "mission-lock-active";
  return post.kind === "barrier" ? done ? "assault-breastwork-breached" : "assault-breastwork-intact"
    : post.kind === "repair" ? done ? "beacon-active" : "beacon-disabled"
    : post.kind === "lock" ? done ? "mission-lock-inactive" : "mission-lock-active"
    : done ? "relay-disabled" : "relay-active";
}

interface Props {
  arena: WarAssaultV115;
  tick: number;
  missionId: string;
  title: string;
  rules: WarRulesV6;
  active: boolean;
  paused: boolean;
  onPause: () => void;
  onAdvance: () => void;
  brief: NonNullable<ReturnType<typeof warAssaultBriefV235>>;
  selectedTeamId: string;
  onSelectTeam: (id: string) => void;
  onPositionOrder: (id: string) => void;
  teamIds: string[];
  lastStep?: WarAssaultStepV115 | null;
  teamName: (id: string) => string;
  children?: ReactNode;
}
type Track = { from: number; to: number; fromHeight:number;toHeight:number;lastMovementAt:number; started: number; attackAt: number; hitAt: number; initialHp: number; facing: ClanWarUnitFacing; attackSemantic: string };
const ground = 510;
const mapX = (x: number) => 70 + x * 14.6;
const lerp = (a: number, b: number, n: number) => a + (b - a) * Math.max(0, Math.min(1, n));
const trackX = (track: Track, time: number) => lerp(track.from, track.to, (time - track.started) / .64);
const trackHeight=(track:Track,time:number)=>lerp(track.fromHeight,track.toHeight,(time-track.started)/.64);
const mapY=(height:number)=>ground-height*8;

function FieldObject({ id, x, y, height, opacity = 1 }: { id: string; x: number; y: number; height: number; opacity?: number }) {
  const independent = getClanWarTerrainV235(id);
  if (independent) {
    const scale = height / (independent.referenceHeight??independent.height);
    return <image href={independent.src} x={x - independent.pivot[0] * scale} y={y - independent.pivot[1] * scale}
      width={independent.width * scale} height={independent.height*scale} opacity={opacity} aria-hidden="true"/>;
  }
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
  const art = getClanWarTerrainV235(id) ?? terrainArt.entries.find(entry => entry.id === id);
  if (!art) return null;
  const scale = height / ("referenceHeight" in art&&art.referenceHeight?art.referenceHeight:art.height);
  return <image href={art.src} x={x - art.pivot[0] * scale} y={y - art.pivot[1] * scale}
    width={art.width * scale} height={art.height*scale} opacity={opacity}
    data-clan-war-depth-prop={art.id} aria-hidden="true"/>;
}

/** Generated effect frames are only requested by verified movement/combat/extraction events. */
function CombatEffect({ id, age, x, y, height, opacity = 1, rotation = 0, fallback }: {
  id: string; age: number; x: number; y: number; height: number; opacity?: number; rotation?: number; fallback?: ReactNode;
}) {
  const art = getClanWarEffectV235(id, age);
  if (!art) return <>{fallback}</>;
  const scale = height / art.height;
  return <image href={art.src} x={x - art.pivot[0] * scale} y={y - art.pivot[1] * scale}
    width={art.width * scale} height={height} opacity={opacity} transform={rotation ? `rotate(${rotation} ${x} ${y})` : undefined}
    data-assault-effect={id} aria-hidden="true"/>;
}

function AnimatedUnit({ actor, facing, motion, age, clock, bodyHeight, x, name, actionSemantic }: {
  actor: WarMissionActorV115; motion: CombatMotionV235; age: number;
  bodyHeight: number; x: number; name: string; facing: ClanWarUnitFacing; clock: number; actionSemantic: string;
}) {
  const art = resolveCombatArtV235(actor.unitId, facing, motion, actionSemantic);
  if (!art) return <ClanWarUnitSprite unitId={actor.unitId} facing={facing}
    bodyHeight={bodyHeight} ground={{ x, y: ground }} label={name}/>;
  const frame = combatFrameV235(art, art.motion === "attack"||art.motion==="stabilize"||art.motion==="work" ? age : clock), scale = bodyHeight / art.referenceBodyHeight;
  return <svg x={x - frame.pivot[0] * scale} y={ground - frame.pivot[1] * scale}
    width={frame.rect[2] * scale} height={frame.rect[3] * scale}
    viewBox={frame.rect.join(" ")} overflow="hidden" preserveAspectRatio="xMinYMin meet"
    role="img" aria-label={name} data-clan-war-unit={actor.unitId} data-clan-war-facing={facing}
    data-clan-war-pose={art.motion} data-clan-war-action={motion} data-clan-war-source={frame.src}>
    <image href={frame.src} width={frame.width} height={frame.height}/>
  </svg>;
}

/** Rendering consumes committed combat receipts. It never advances combat or spends AP. */
export default function ClanWarAssaultStageV234({ arena, tick, missionId, title, rules, active, paused, onPause, onAdvance,
  brief, selectedTeamId, onSelectTeam, onPositionOrder, teamIds, lastStep, teamName, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const uid = useId().replace(/:/g, "");
  const [clock, setClock] = useState(0);
  const time = useRef(0);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const expandedReturnFocus = useRef<HTMLElement | null>(null);
  const [fullscreenIssue, setFullscreenIssue] = useState("");
  const enabled = active && !paused && !hidden;
  const attackReceipt = lastStep?.field.id === missionId ? lastStep : null;
  const map=warAssaultLayoutV238(arena.mapV238?.layoutId),limit=map?.limit??WAR_ASSAULT_LIMIT_V235;
  const localVisibleV242=warAssaultLocalVisibleV242(arena,rules);
  const presentedActorsV242=[...arena.actors,...(localVisibleV242?warAssaultLocalActorsV242(arena):[])];
  const presentedDefeatedV242=attackReceipt?.defeated.filter(actor=>actor.id!==arena.mapV238?.liaisonV242?.garrisonId||localVisibleV242)??[];
  const cavernV243=!!map?.arsenalV243, fjordV243=!!map?.diversionV243;
  const coastalV242=!!map?.liaisonV242, filterV242=!!map?.crossingV242, authoredV242=coastalV242||filterV242||!!map?.diversionV243||!!map?.arsenalV243;
  const unitArtKey = [...new Set(presentedActorsV242.map(actor => actor.unitId))].sort().join(",");
  const [presentation,setPresentation]=useState<{
    arena:WarAssaultV115|null;receipt:WarAssaultStepV115|null;enabled:boolean;reducedMotion:boolean;
    tracks:Map<string,Track>;receiptAt:number;extractedIds:Set<string>;extractions:{id:string;x:number;at:number}[];
  }>(()=>({arena:null,receipt:null,enabled,reducedMotion,tracks:new Map(),receiptAt:-10,extractedIds:new Set(),extractions:[]}));

  useEffect(() => {
    const unitIds = new Set(unitArtKey.split(","));
    const frames = [...CLAN_WAR_COMBAT_ART_V235.entries.filter(entry => unitIds.has(entry.unitId)).flatMap(entry => entry.frames),
      ...CLAN_WAR_COMBAT_ART_V235.effects.flatMap(effect => effect.frames)];
    const images = frames.map(frame => { const image = new Image(); image.decoding = "async"; image.src = frame.src; return image; });
    return () => { for (const image of images) image.onload = null; };
  }, [unitArtKey]);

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
    if (!immersive) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    root.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = overflow; expandedReturnFocus.current?.focus({ preventScroll: true }); };
  }, [immersive]);
  // Retain the previous committed presentation in React state. Updating it
  // only when its input snapshot changes avoids a second effect render and
  // keeps interpolation, pause and single-step positions in one snapshot.
  if(presentation.arena!==arena||presentation.receipt!==attackReceipt||presentation.enabled!==enabled||presentation.reducedMotion!==reducedMotion){
    const stamp=clock,tracks=new Map(presentation.tracks),extractions=[...presentation.extractions];
    const freshShot = attackReceipt !== null && presentation.receipt !== attackReceipt;
    for (const id of arena.extractedIds ?? []) {
      const previous = tracks.get(id);
      if (!presentation.extractedIds.has(id) && previous) extractions.push({ id, x: previous.to, at: stamp });
    }
    const liveIds = new Set(presentedActorsV242.map(actor => actor.id));
    for (const id of tracks.keys()) if (!liveIds.has(id)) tracks.delete(id);
    for (const actor of presentedActorsV242) {
      const previous = tracks.get(actor.id);
      const hit = freshShot && attackReceipt.shots.some(shot => shot.targetId === actor.id);
      const attacking = freshShot && (attackReceipt.shots.some(shot => shot.attackerId === actor.id) ||
        !!attackReceipt.terrainEvents?.some(event => event.kind === "net" && event.actorId === actor.id)||
        !!attackReceipt.mapEventsV238?.some(event=>event.kind==="post-hit"&&event.actorId===actor.id));
      const arrived = freshShot && attackReceipt.deployedTeamIds?.includes(actor.teamId ?? "");
      const oldX = previous ? trackX(previous, stamp) : arrived ? 5 : freshShot && actor.id === `rival-${tick}` ? 95 : actor.x;
      const height=warAssaultActorPointV238(actor,arena.mapV238?.layoutId).height,oldHeight=previous?trackHeight(previous,stamp):height;
      const unchanged=previous?.to===actor.x&&previous.toHeight===height;
      const net=attacking?attackReceipt.terrainEvents?.find(event=>event.kind==="net"&&event.actorId===actor.id):undefined;
      const targetId = attacking ? net?.targetId??attackReceipt.shots.find(shot => shot.attackerId === actor.id)?.targetId : undefined;
      const postHit=attacking?attackReceipt.mapEventsV238?.find(event=>event.kind==="post-hit"&&event.actorId===actor.id):undefined;
      const postNode=postHit?map?.posts.find(post=>post.id===postHit.postId)?.nodeId:undefined;
      const target = targetId ? presentedActorsV242.find(unit => unit.id === targetId) ?? presentedDefeatedV242.find(unit => unit.id === targetId) : map?.nodes.find(node=>node.id===postNode);
      const nativeHp = warAssaultActorMaxHpV237(actor,rules);
      tracks.set(actor.id, {
        from: reducedMotion || !enabled ? actor.x : unchanged ? previous!.from : oldX, to: actor.x,
        fromHeight:reducedMotion||!enabled?height:unchanged?previous!.fromHeight:oldHeight,toHeight:height,
        lastMovementAt:unchanged?previous!.lastMovementAt:stamp,
        started: !enabled ? stamp - .64 : unchanged ? previous!.started : stamp,
        attackAt: attacking ? stamp : previous?.attackAt ?? -10,
        attackSemantic: attacking ? net ? "net-launch" : combatShotSemanticV237(actor.unitId) : previous?.attackSemantic ?? combatShotSemanticV237(actor.unitId),
        hitAt: hit ? stamp : previous?.hitAt ?? -10,
        initialHp: Math.max(actor.hp, nativeHp, previous?.initialHp ?? actor.hp),
        facing: target ? target.x < actor.x ? "left" : "right"
          : Math.abs(actor.x - oldX) > .04 ? actor.x < oldX ? "left" : "right"
          : previous?.facing ?? (actor.side === "ally" ? "right" : "left"),
      });
    }
    setPresentation({arena,receipt:attackReceipt,enabled,reducedMotion,tracks,
      receiptAt:freshShot?stamp:presentation.receiptAt,extractedIds:new Set(arena.extractedIds??[]),
      extractions:extractions.filter(effect=>stamp-effect.at<.7)});
  }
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
    if (immersive) { setImmersive(false); return; }
    expandedReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    try { if (document.fullscreenElement === root.current) await document.exitFullscreen(); else await root.current?.requestFullscreen(); }
    catch { setImmersive(true); setFullscreenIssue("Vue agrandie dans la page · Échap pour revenir."); }
  }
  const fighters = presentedActorsV242.filter(actor => actor.hp > 0&&warAssaultMapActorVisibleV238(arena,actor,rules));
  const allies = fighters.filter(actor => actor.side === "ally");
  const front = allies.length ? Math.max(...allies.map(actor => actor.x)) : 5;
  const parallax = reducedMotion ? 0 : (front - 5) * .35;
  const receiptAge = clock - presentation.receiptAt;
  const nextWaveUnit = rules.units.find(unit => unit.id === brief.waves.next?.unitId);
  const selectedActor = allies.find(actor => actor.teamId === selectedTeamId);
  const tactics = arena.tacticsV236;
  const positions = tactics ? warAssaultPositionsV236(tactics.territoryId, rules,arena.mapV238?.layoutId) : [];
  const currentOrder = tactics?.orders[selectedTeamId];
  const support=arena.supportV237;
  const returning=support?.retreatRequestedAtTick!=null;
  const supportIntent=selectedActor?warAssaultSupportIntentV237(selectedActor,arena):null;
  return <section ref={root} className={`${styles.stage} ${immersive ? styles.immersive : ""}`} data-testid="clan-assault-stage-v234"
    data-paused={!enabled} data-assault-tick={tick} data-urgency={brief.urgency} tabIndex={active ? 0 : -1}
    aria-label="Champ de bataille de l’assaut latéral" aria-keyshortcuts="Space N 1 2 3 4"
    onKeyDown={event => {
      if (immersive && event.key === "Escape") { event.preventDefault(); setImmersive(false); setFullscreenIssue(""); return; }
      if (immersive && event.key === "Tab") {
        const controls = Array.from(root.current?.querySelectorAll<HTMLElement>("button:not(:disabled),[tabindex='0'],a[href]") ?? []);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      const target = event.target as Element;
      const action = warAssaultKeyboardV235({ ...event, key: event.key, paused,
        blocked: !active || hidden, editing: !!target.closest("input,textarea,select,button,a,summary,[contenteditable=true],[role=button]") });
      if (action === null) return;
      event.preventDefault();
      if (action === "pause") onPause();
      else if (action === "step") onAdvance();
      else if (teamIds[action]) onSelectTeam(teamIds[action]);
    }}>
    <header className={styles.bar}><div><span className={styles.eyebrow}>GUERRE DES CLANS · ASSAUT LATÉRAL</span><h5>{title}</h5></div>
      <div className={styles.tools}><button type="button" disabled={!active} onClick={onPause} aria-pressed={paused} aria-keyshortcuts="Space">{paused ? tick === 0 ? "Lancer l’assaut" : "Reprendre" : "Pause"}</button>
        <button type="button" disabled={!active || !paused} onClick={onAdvance} title="Avance un échange réel pendant la pause." aria-keyshortcuts="N">1 échange</button>
        <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullScreen || immersive ? "Réduire l’assaut" : "Afficher l’assaut en plein écran"}>{fullScreen || immersive ? "Réduire" : "Plein écran"}</button></div></header>
    <div className={styles.briefing}>
      <div className={styles.objective}><span className={styles.eyebrow}>OBJECTIF DU MANDAT</span><strong>{returning?"Ramener les survivants à la sortie":arena.mapV238?warAssaultScenarioV238(arena.mapV238.scenarioId)?.operation.missionType:"Abattre le bastion adverse"}</strong><span>{returning||arena.mapV238?"Retour physique et extraction à 10 AP par formation. Les porteurs ramènent leur patient.":"Votre bastion doit survivre."} Échéance : {limit} échanges.{tactics && ` Positions atteintes : ${tactics.reachedPositionIds.length} / ${positions.length}.`}</span></div>
      <div className={styles.countdown}><strong>{brief.exchangesRemaining}</strong><span>échanges restants</span><progress max={limit} value={brief.exchangesRemaining} aria-label="Échanges avant la fin du mandat"/></div>
      <div className={styles.waves}><span>RENFORTS ADVERSES <strong>{brief.waves.issued} / {brief.waves.total}</strong></span>
        <div className={styles.waveTrack} aria-hidden="true">{Array.from({ length: brief.waves.total }, (_, index) => <i key={index} data-arrived={index < brief.waves.issued}/>)}</div>
        <small>{!warAssaultDistributionOpenV243(arena) ? "Distribution coupée : aucune nouvelle sortie par ce dépôt" : map?.arsenalV243&&(arena.mapV238?.elapsedV239??0)<map.arsenalV243.distributionAt ? `Créneau de distribution annoncé : échange ${map.arsenalV243.distributionAt}` : brief.waves.next ? brief.waves.waiting ? "Prochaine arrivée retenue à l’entrée du front"
          : `${nextWaveUnit?.name ?? brief.waves.next.unitId} · dans ${brief.waves.untilNext} échange${brief.waves.untilNext === 1 ? "" : "s"}`
          : "Aucune autre arrivée prévue"}</small></div>
    </div>
    <p className={styles.alert} role="status" aria-live="polite">{returning?"Repli en cours : les blessés restés dehors conservent leur position pour une récupération ultérieure.":brief.alert}{!!support?.patients.filter(patient=>patient.phase==="waiting").length&&` ${support.patients.filter(patient=>patient.phase==="waiting").length} blessé(s) attendent les porteurs W3-U17.`}</p>
    {arena.mapV238&&warAssaultTerrainStatusV239(arena.mapV238)&&<p className={styles.terrainWarning} data-collapsed={warAssaultGalleryCollapsedV239(arena.mapV238)} role="status">{warAssaultTerrainStatusV239(arena.mapV238)}</p>}
    <div className={styles.viewport} onPointerDown={event => {
      if (!(event.target as Element).closest("[role=button]")) root.current?.focus({ preventScroll: true });
    }}>
    <svg className={styles.scene} viewBox="0 0 1600 680" role="group" aria-label="Front latéral, bastions et formations Yautja">
      <defs>
        <linearGradient id={`${uid}-sky`} x2="0" y2="1"><stop stopColor={cavernV243?"#152832":fjordV243?"#306177":coastalV242?"#233f50":filterV242?"#253342":"#384d3c"}/><stop offset=".65" stopColor={cavernV243?"#3b5361":authoredV242?"#80979d":"#a19461"}/><stop offset="1" stopColor={authoredV242?"#4c6873":"#586c45"}/></linearGradient>
        <linearGradient id={`${uid}-mist`} x2="0" y2="1"><stop stopColor="#f2d89a" stopOpacity="0"/><stop offset="1" stopColor="#d9c386" stopOpacity=".42"/></linearGradient>
        <linearGradient id={`${uid}-soil`} x2="0" y2="1"><stop stopColor="#41472b"/><stop offset=".22" stopColor="#25372a"/><stop offset="1" stopColor="#081711"/></linearGradient>
        <radialGradient id={`${uid}-sun`}><stop stopColor="#fff0c1" stopOpacity=".65"/><stop offset=".2" stopColor="#e5c27a" stopOpacity=".22"/><stop offset="1" stopColor="#e5c27a" stopOpacity="0"/></radialGradient>
        <pattern id={`${uid}-strata`} width="180" height="50" patternUnits="userSpaceOnUse"><path d="M0 22q24-9 47 0t45 2 44-3 44 2M29 46l44-3 51 3" fill="none" stroke="#708059" strokeOpacity=".2" strokeWidth="2"/></pattern>
        <pattern id={`${uid}-threshold`} width="22" height="22" patternUnits="userSpaceOnUse"><path d="M-6 22 22-6M16 28 28 16" stroke="#d7ac68" strokeWidth="2" opacity=".45"/></pattern>
        <marker id={`${uid}-order-arrow`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7Z" fill="#d5d99c"/></marker>
      </defs>
      <rect width="1600" height="680" fill={`url(#${uid}-sky)`}/>
      {!cavernV243&&<><circle cx="1110" cy="100" r="310" fill={`url(#${uid}-sun)`}/><circle cx="1110" cy="100" r="46" fill="#dacb9b" opacity=".55"/></>}
      {cavernV243&&<g data-assault-atmosphere="salt-cavern" aria-hidden="true"><path d="M0 0H1600V45L1460 82 1335 55 1210 112 1080 54 920 90 790 46 610 103 450 72 340 117 210 66 90 95 0 57Z" fill="#14242d"/>{Array.from({length:24},(_,i)=><circle key={i} cx={40+i*67} cy={38+i%5*11} r={i%3+1} fill="#9cc6c6" opacity=".5"/>)}</g>}
      <g transform={`translate(${-parallax * .3},0)`} fill="#385647" opacity=".6">
        <path d="M-80 365 70 180 180 182 225 220 315 219 365 130 462 115 510 270 624 210 695 257 770 157 848 164 910 301 1040 265 1115 165 1185 158 1305 299 1408 207 1538 160 1700 310V500H-80Z"/>
        <path d="M-80 400 55 319 150 287 250 340 353 245 465 325 579 281 701 338 785 271 960 349 1101 314 1231 275 1400 341 1550 294 1700 365V510H-80Z" fill="#294d3f"/>
      </g>
      {!authoredV242&&<g transform={`translate(${-parallax * .7},0)`} fill="#203e30">
        {[25, 177, 370, 613, 833, 1002, 1285, 1475, 1640].map((x, index) => <g key={x} transform={`translate(${x},${90 + index % 3 * 28})`}>
          <path d="M-5 370 1 124 11 124 18 370Z" fill="#244332"/>
          <path d="M6 156C-58 168-79 112-66 89-38 130-16 120 6 137-3 96 24 65 51 66 40 95 35 123 9 141 56 105 93 125 105 146 68 139 40 164 8 159Z"/>
          <path d="M-13 218c-44-11-65 4-77 25 36-8 61-5 82-13m26-21c32-20 62-18 83 0-35 3-56 14-80 15" fill="#244b37"/>
        </g>)}
      </g>}
      <rect y="270" width="1600" height="240" fill={`url(#${uid}-mist)`}/>
      <path d="M0 480Q170 460 340 476T710 478 1050 469 1330 478 1600 472V525H0Z" fill="#526747"/>
      <g transform={`translate(${-parallax * .85},0)`} data-assault-depth="rear" aria-hidden="true">
        {!authoredV242&&<TerrainDecoration id="jungle-tree" x={188} y={487} height={390} opacity={.88}/>} 
        <TerrainDecoration id="ruined-arch" x={1100} y={485} height={280} opacity={.8}/>
        <TerrainDecoration id="spire" x={350} y={490} height={238} opacity={.88}/>
        {!authoredV242&&<TerrainDecoration id="fern" x={559} y={491} height={117}/>}
        <TerrainDecoration id="boulder" x={799} y={493} height={136}/>
        {!authoredV242&&<TerrainDecoration id="bioluminescent" x={1010} y={488} height={103}/>}
        {!authoredV242&&<TerrainDecoration id="stump" x={1320} y={490} height={210} opacity={.92}/>}
        {authoredV242&&<TerrainDecoration id="cliff" x={1320} y={490} height={270} opacity={.8}/>}
      </g>
      <path d="M0 499Q150 493 280 500T530 498 820 502 1120 498 1400 502 1600 500V680H0Z" fill={`url(#${uid}-soil)`}/>
      <path d="M0 510H1600V680H0Z" fill={`url(#${uid}-strata)`}/>
      <path d="M0 503Q180 492 350 505T650 502 1050 504 1300 501 1600 504" fill="none" stroke="#a89a68" strokeWidth="4" opacity=".6"/>
      {Array.from({ length: 28 }, (_, i) => <path key={i} d={`M${i * 61 - 8} ${512 + i % 4 * 3}l9-10 14 2 7 11Z`} fill={i % 2 ? "#596240" : "#3e5135"}/>)}
      {map&&<g data-assault-layout={map.id}>
        {map.screens.filter(screen=>warAssaultScreenActiveV239(arena.mapV238!,screen)).map(screen=><g key={screen.id} data-assault-screen={screen.id}><rect x={mapX(screen.x)} y={mapY(screen.height+screen.rise)} width={screen.width*14.6} height={screen.rise*8} rx="10" fill="#273329" stroke="#70816a" strokeWidth="3"/>
          {!screen.disabledBy&&!screen.enabledByV241&&!screen.crossingGateV242&&<TerrainDecoration id={authoredV242?"boulder":"mission-collapse-rubble"} x={mapX(screen.x+screen.width/2)} y={mapY(screen.height)} height={screen.rise*8+23}/>}
          <text x={mapX(screen.x+screen.width/2)} y={mapY(screen.height+screen.rise/2)} textAnchor="middle" className={styles.mapHint}>{screen.whenCollapsed?"ÉBOULEMENT":screen.id==="arsenal-rubble"?"CHENAL ENCOMBRÉ":screen.enabledByV241||screen.crossingGateV242?"PORTE FERMÉE":screen.disabledBy?"OUVRAGE OPAQUE":"RELIEF OPAQUE"}</text></g>)}
        {map.edges.map(edge=>{const a=map.nodes.find(node=>node.id===edge.from)!,b=map.nodes.find(node=>node.id===edge.to)!,closed=warAssaultEdgeBlockedV239(arena.mapV238!,edge);
          return <g key={edge.id} data-assault-path={edge.id} data-closed={!!closed}>
            <path d={`M${mapX(a.x)} ${mapY(a.height)+5}L${mapX(b.x)} ${mapY(b.height)+5}`} stroke="#14281f" strokeWidth="25"/>
            <path d={`M${mapX(a.x)} ${mapY(a.height)}L${mapX(b.x)} ${mapY(b.height)}`} stroke={closed?"#a06c4e":edge.kind==="bridge"?"#c3ba86":"#93a07a"} strokeWidth="8" strokeDasharray={closed?"10 9":edge.kind==="tunnel"?"3 5":undefined}/>
            {edge.kind==="bridge"&&<path d={`M${mapX(a.x)} ${mapY(a.height)+13}L${mapX(b.x)} ${mapY(b.height)+13}`} stroke="#766d4d" strokeWidth="4"/>}
            <title>{edge.name} · {edge.maxPc} PC max · vitesse ×{edge.speed}{closed?" · fermé":""}</title>
          </g>;})}
        {map.posts.map(post=>{
          const node=map.nodes.find(item=>item.id===post.nodeId)!,saved=arena.mapV238!.posts.find(item=>item.id===post.id)!;
          const contractV243=!!map.diversionV243||!!map.arsenalV243, visible=!contractV243||warAssaultPostVisibleV243(arena,post.nodeId,rules);
          const groundWork=["lay-trail","brace-islet","inspect-rack","watch-arsenal","clear-life-ruins"].includes(post.id);
          const showProp=(!contractV243||visible||saved.done)&&(!groundWork||post.id==="lay-trail"&&saved.done);
          const label=post.id==="lay-trail"?"PISTE":post.id==="inspect-rack"?"INSPECTION":post.id==="cut-distribution"?"VANNE":post.id==="depot-core"?"DÉPÔT":post.id==="clear-life-ruins"?"DÉBLAIEMENT":post.id==="watch-arsenal"?"SURVEILLANCE":post.kind==="barrier"?"REMPART":post.fire?"BATTERIE":post.kind==="occupy"?"CRÊTE":post.kind==="repair"?"OUVRAGE":"VERROU";
          return <g key={post.id} data-assault-map-post={post.id} data-completed={saved.done} data-currently-visible={visible}>
            <title>{post.name}{!visible?" · emplacement indiqué au briefing, état présent hors de vue":""}</title>
            {showProp&&<FieldObject id={assaultPostArtV240(post,saved.done)} x={mapX(node.x)+(post.id==="lay-trail"?0:post.kind==="barrier"?58:35)} y={mapY(node.height)} height={post.id==="lay-trail"?22:post.kind==="lock"||post.kind==="barrier"?110:95}/>}
            {groundWork&&<ellipse cx={mapX(node.x)} cy={mapY(node.height)+3} rx="27" ry="6" fill="none" stroke={saved.done?"#a6c68b":"#b2baa1"} strokeDasharray={saved.done?undefined:"5 4"}/>}
            <text x={mapX(node.x)} y={mapY(node.height)-(post.id==="inspect-rack"?140:post.id==="brace-islet"?47:post.id==="lay-trail"?25:112)} textAnchor="middle" className={styles.mapPost}>{saved.done?"✓ ":""}{!visible&&!saved.done&&post.hp>0?`${label} SIGNALÉ`:`${label} ${post.hp>0?`${saved.hp} PV`:`${saved.progress}/${post.work}`}`}</text>
            {post.fire&&!saved.done&&<text x={mapX(node.x)} y={mapY(node.height)-93} textAnchor="middle" className={styles.mapHint}>TIR / {post.fire.every} ÉCHANGES</text>}
          </g>;})}
      </g>}
      {positions.map(position => {
        const integrity = tactics!.covers.find(cover => cover.id === position.id)?.integrity ?? 0;
        const x = mapX(position.x);
        return <g key={position.id} data-assault-terrain={position.id} data-cover-integrity={integrity} transform={map?`translate(0,${-(position.height??0)*8})`:undefined}>
          {!map&&position.kind === "passage" && <><rect x={mapX(position.x - 6)} y={ground + 7} width={12 * 14.6} height="57" fill={`url(#${uid}-threshold)`}/>
            <text x={x} y={ground + 79} textAnchor="middle" className={styles.terrainHint}>PASSAGE RALENTI</text></>}
          <TerrainDecoration id={position.kind === "passage" ? "fallen-log" : "boulder"} x={x + 22} y={ground + 3}
            height={map?integrity?44:25:integrity ? position.kind === "passage" ? 70 : 97 : 46} opacity={integrity ? .9 : .38}/>
          <path d={`M${mapX(position.x - position.radius)} ${ground + 6}H${mapX(position.x + position.radius)}`} stroke={integrity ? "#9ba577" : "#876344"} strokeWidth="5" strokeDasharray={integrity ? undefined : "6 6"}/>
        </g>;
      })}
      <FieldObject id={arena.ownBase < 40 ? "barrier-damaged" : "barrier-intact"} x={82} y={ground + 4} height={290}/>
      {!map&&<FieldObject id={arena.rivalBase < 40 ? "barrier-damaged" : "barrier-intact"} x={1517} y={ground + 4} height={290}/>}
      <FieldObject id="beacon-active" x={66} y={ground - 2} height={145}/>
      <FieldObject id="relay-active" x={1540} y={ground - 2} height={145}/>
      <g fontSize="18" fill="#efe4bc" letterSpacing="2"><text x="45" y="46">BASTION DU CLAN</text><text x="1555" y="46" textAnchor="end">FRONT ADVERSE</text></g>
      {[{ x: 45, value: arena.ownBase, color: "#acd49a" }, ...(!map?[{ x: 1275, value: arena.rivalBase, color: "#d79b7f" }]:[])].map(bar => <g key={bar.x}>
        <rect x={bar.x} y="65" width="280" height="8" rx="4" fill="#14251e"/>
        <rect x={bar.x} y="65" width={Math.max(0, Math.min(80, bar.value)) / 80 * 280} height="8" rx="4" fill={bar.color}/>
        <text x={bar.x} y="101" fill="#e9dfbe" fontSize="20">{bar.value} / 80</text>
      </g>)}
      {selectedActor && (() => {
        const track = presentation.tracks.get(selectedActor.id), x = mapX(track ? trackX(track, clock) : selectedActor.x);
        const range = Math.max(5, Math.min(22, (rules.units.find(unit => unit.id === selectedActor.unitId)?.range ?? 1) * 2 + 3)) * 14.6;
        if(map){
          const height=track?trackHeight(track,clock):warAssaultActorPointV238(selectedActor,map.id).height,y=mapY(height);
          const nodeId=arena.mapV238!.orders[selectedTeamId]?.nodeId??(currentOrder?.kind==="retreat"||returning?"entry":null);
          const cargoOrder=arena.mapV238!.orders[selectedTeamId]?.cargoIdV241;
          const cargoGoal=cargoOrder?arena.mapV238!.cargoV241?.lots.find(lot=>lot.id===cargoOrder&&lot.phase==="waiting")?.position:undefined;
          const route=cargoGoal?warAssaultRouteV238(arena.mapV238!,selectedActor,cargoGoal,rules):nodeId?warAssaultRouteV238(arena.mapV238!,selectedActor,warAssaultNodePositionV238(map,nodeId),rules):null;
          return <g aria-hidden="true"><ellipse cx={x} cy={y} rx={range} ry={range/14.6*8} stroke="#d5c58a" strokeWidth="1.5" strokeDasharray="7 8" fill="none" opacity=".4"/>
            {route?.legs.map((leg,index)=>{const a=warAssaultPointV238(map,{edgeId:leg.edgeId,offset:leg.from}),b=warAssaultPointV238(map,{edgeId:leg.edgeId,offset:leg.to});return <path key={index} d={`M${mapX(a.x)} ${mapY(a.height)+22}L${mapX(b.x)} ${mapY(b.height)+22}`} stroke="#e9d39b" strokeWidth="3" strokeDasharray="7 7" markerEnd={`url(#${uid}-order-arrow)`}/>;})}
            <ellipse cx={x} cy={y+3} rx="49" ry="10" fill="#d5c58a" fillOpacity=".12" stroke="#e9d39b" strokeWidth="2"/></g>;
        }
        return <g aria-hidden="true"><path d={`M${Math.max(70, x - range)} ${ground + 7}H${Math.min(1530, x + range)}`} stroke="#d5c58a" strokeWidth="3" strokeDasharray="7 8" opacity=".55"/>
          {(supportIntent??currentOrder) && Math.abs((supportIntent??currentOrder)!.targetX - selectedActor.x) > 4 && <path d={`M${x} ${ground + 58}H${mapX((supportIntent??currentOrder)!.targetX)}`} stroke="#d5d99c" strokeWidth="2" strokeDasharray="7 7" markerEnd={`url(#${uid}-order-arrow)`} opacity=".8"/>}
          <ellipse cx={x} cy={ground + 3} rx="49" ry="10" fill="#d5c58a" fillOpacity=".12" stroke="#e9d39b" strokeWidth="2"/></g>;
      })()}
      {fighters.map(actor => {
        const track = presentation.tracks.get(actor.id);
        const x = mapX(track ? trackX(track, clock) : actor.x);
        const height=track?trackHeight(track,clock):warAssaultActorPointV238(actor,map?.id).height;
        const attackAge = track ? clock - track.attackAt : 10;
        const moving = !!track && Math.hypot(track.to - trackX(track, clock),track.toHeight-trackHeight(track,clock)) > .04;
        const attacking = attackAge >= 0 && attackAge < .5;
        const carried=actor.teamId?support?.patients.find(patient=>patient.phase==="carried"&&patient.carrierTeamId===actor.teamId):undefined;
        const medical=actor.teamId?support?.medicalOrders[actor.teamId]:undefined;
        const stabilizing=!!medical&&medical.progress>0;
        const cargo=warAssaultCarriedCargoV241(arena,actor.teamId);
        const workReceipt=receiptAge>=0&&receiptAge<.8&&attackReceipt?.mapEventsV238?.some(event=>event.actorId===actor.id&&
          ((["W3-U01","W3-U05","W3-U20"].includes(actor.unitId)&&(event.kind==="work"||event.kind==="post-done"))||(actor.unitId==="W3-U19"&&(event.kind==="cargo-work"||event.kind==="cargo-checked"))));
        const motion: CombatMotionV235 = carried?"carry":stabilizing?"stabilize":workReceipt?"work":cargo?"carry":attacking ? "attack" : moving ? "walk" : "idle";
        const definition = rules.units.find(unit => unit.id === actor.unitId);
        const name = actor.teamId ? teamName(actor.teamId) : definition?.name ?? actor.unitId;
        const facing = track?.facing ?? (actor.side === "ally" ? "right" : "left");
        const actionSemantic=carried?"carry-wounded":stabilizing?"field-stabilize":workReceipt?actor.unitId==="W3-U20"?"artisan-work":["W3-U01","W3-U05"].includes(actor.unitId)?"track-read":"cargo-haul":cargo?"carry-cargo":track?.attackSemantic??combatShotSemanticV237(actor.unitId);
        const available = resolveCombatArtV235(actor.unitId, facing, motion, actionSemantic) ?? clanWarUnitSpriteSource(actor.unitId, facing, definition?.name);
        const hit = !!track && clock - track.hitAt < .3;
        const shot = attackReceipt?.shots.find(item => item.targetId === actor.id);
        const attacker = shot ? presentedActorsV242.find(unit => unit.id === shot.attackerId) ?? presentedDefeatedV242.find(unit => unit.id === shot.attackerId) : undefined;
        const selectable = actor.side === "ally" && actor.teamId !== null;
        const cover = tactics ? warAssaultCoverV236(actor, tactics, rules) : null;
        const enemyIntent = actor.side === "rival" && tactics&&!map ? warAssaultEnemyIntentV236(actor, arena, rules) : null;
        const snared = (tactics?.snares[actor.id]?.until ?? 0) > tick;
        const locked = actor.teamId && (tactics?.lockedUntil[actor.teamId] ?? 0) > tick;
        const spriteClock=reducedMotion?0:(carried||cargo)&&!moving?Math.min(clock,(track?.lastMovementAt??0)+.64):clock;
        const medicalTarget=medical?presentedActorsV242.find(other=>other.teamId===medical.targetTeamId):undefined;
        const supportFacing=medicalTarget?medicalTarget.x<actor.x?"left":"right":facing;
        return <g key={actor.id} opacity={actor.assaultCloak?.active ? .36 : 1} transform={map?`translate(0,${-height*8})`:undefined}
          role={selectable ? "button" : undefined} tabIndex={selectable && active ? 0 : undefined}
          aria-label={selectable ? `Sélectionner ${name}, ${actor.hp} points de vie` : undefined}
          aria-pressed={selectable ? actor.teamId === selectedTeamId : undefined}
          onClick={selectable ? () => onSelectTeam(actor.teamId!) : undefined}
          onKeyDown={selectable ? event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); onSelectTeam(actor.teamId!); } } : undefined}
          className={selectable ? styles.selectableActor : undefined}
          data-war-assault-actor={actor.id} data-war-assault-unit={actor.unitId} data-war-assault-hp={actor.hp}
          data-war-assault-motion={motion} data-war-assault-world-x={actor.x} data-war-assault-height={height}>
          <ellipse cx={x} cy={ground + 1} rx="39" ry="8" fill="#07110c" opacity=".6"/>
          {available ? <AnimatedUnit actor={actor} facing={stabilizing?supportFacing:facing} motion={motion} actionSemantic={actionSemantic} age={stabilizing||workReceipt?Math.max(0,receiptAge):attackAge} clock={spriteClock} bodyHeight={carried?180:170} x={x} name={name}/>
            : <g transform={`translate(${x},${ground - 50})`}><path d="M0-31 16-9 10 16 21 50H-21L-10 16-16-9Z" fill={actor.side === "ally" ? "#9aad91" : "#ba8a76"}/><title>{name} · repère tactique</title></g>}
          {moving && !reducedMotion && <CombatEffect id="dust-step" age={clock % .38} x={x} y={ground + 8} height={44} opacity={.55}/>}
          {snared && <g aria-label="Immobilisé par un filet" className={styles.snare}><CombatEffect id="net-snare"
            age={!reducedMotion && attackReceipt?.terrainEvents?.some(event => event.kind === "net" && event.targetId === actor.id) ? Math.max(0, Math.min(.375, receiptAge)) : .375}
            x={x} y={ground + 6} height={140} fallback={<path d={`M${x - 32} ${ground - 82}l64 75m-64-48 54 48m-54-21 64-54m-64 75 54-75M${x - 35} ${ground - 87}l70 8-7 80-57-4Z`} fill="none" stroke="#b9d1bd" strokeWidth="2.5"/>}/><text x={x} y={ground - 210} textAnchor="middle">FILET · {tactics!.snares[actor.id].until - tick}</text></g>}
          {locked && <ellipse cx={x} cy={ground + 4} rx="56" ry="13" fill="#adbe7244" stroke="#d5d99c" strokeWidth="3"/>}
          {cover && <path d={`M${x - 42} ${ground - 17}l7 7 7-7v-12h-14Z`} fill="#b9ca8d" stroke="#20351e" strokeWidth="2"><title>{cover.name} · protection de terrain</title></path>}
          {enemyIntent && enemyIntent.kind !== "advance" && !snared && <text x={x} y={ground - 217} textAnchor="middle" className={styles.intentLabel}>{enemyIntent.label}</text>}
          {arena.mapV238?.liaisonV242?.garrisonId===actor.id&&<text x={x} y={ground-212} textAnchor="middle" className={styles.careLabel}>GUET LOCAL · AUTONOME</text>}
          {actor.teamId&&arena.mapV238?.isolatedTeamIds.includes(actor.teamId)&&<text x={x} y={ground-212} textAnchor="middle" className={styles.careLabel}>GROUPE ISOLÉ</text>}
          {actor.teamId&&warAssaultSupportStatusV237(arena,actor.teamId)&&<text x={x} y={ground-235} textAnchor="middle" className={styles.careLabel}>
            {support?.medicalOrders[actor.teamId]?`STABILISATION ${support.medicalOrders[actor.teamId].progress}/2`:support?.patients.some(patient=>patient.carrierTeamId===actor.teamId)?"PATIENT TRANSPORTÉ":support?.rescueOrders[actor.teamId]?"VERS LE BLESSÉ":"RETOUR"}</text>}
          {hit && !reducedMotion && <CombatEffect id={attackReceipt?.terrainEvents?.some(event => event.kind === "brace-hit" && event.targetId === actor.id) ? "brace-impact" : attacker?.unitId === "W3-U14" ? "plasma-impact" : (arena.bracedUntil?.[actor.teamId ?? ""] ?? 0) > tick ? "shield-hit" : "sparks-impact"}
            age={clock - track.hitAt} x={x} y={ground - 75} height={100}
            fallback={<circle cx={x} cy={ground - 83} r={22 * (1 - (clock - track.hitAt) / .3)} fill="#d5e59b" opacity=".65"/>}/>}
          <rect x={x - 30} y={ground + 13} width="60" height="4" rx="2" fill="#101913"/>
          <rect x={x - 30} y={ground + 13} width={60 * actor.hp / Math.max(actor.hp, track?.initialHp ?? actor.hp)} height="4" rx="2" fill={actor.side === "ally" ? "#a9d894" : "#de9d85"}/>
          <text x={x} y={ground + 37} textAnchor="middle" fill={actor.side === "ally" ? "#d7e4c4" : "#e5bfab"} className={styles.actorLabel}>{actor.hp} PV</text>
        </g>;
      })}
      {map&&arena.mapV238?.cargoV241?.lots.map((lot,index)=>{
        const carrier=lot.carrierTeamId?fighters.find(actor=>actor.teamId===lot.carrierTeamId):undefined,track=carrier?presentation.tracks.get(carrier.id):undefined;
        const point=warAssaultPointV238(map,lot.position),x=mapX(track?trackX(track,clock):point.x),height=track?trackHeight(track,clock):point.height;
        const held=lot.phase==="carried",offset=held?(track?.facing==="left"?-30:30):0;
        return <g key={lot.id} role="img" aria-label={`Lot ${index+1} · ${lot.phase==="returned"?"revenu":held?"transporté":lot.phase==="lost"?"perdu":"déposé"}`}
          data-assault-cargo-sprite={lot.id} data-phase={lot.phase} opacity={lot.phase==="lost"?.5:1}>
          <FieldObject id={held||lot.phase==="returned"?"mission-cargo-crate-secured":"mission-cargo-crate-ground"} x={x+offset} y={mapY(height)-(held?64:0)} height={held?62:68}/>
          <text x={x} y={mapY(height)+(held?-150:58)} textAnchor="middle" className={styles.careLabel}>{`LOT ${index+1} · ${lot.phase==="returned"?"REVENU":lot.phase==="lost"?"PERDU":lot.checkedAtElapsed!==null?"CONTRÔLÉ":`${lot.proofProgress}/2 AU PALIER`}`}</text>
        </g>;
      })}
      {support?.patients.filter(patient=>patient.phase!=="evacuated").map(patient=>{
        const carrier=patient.carrierTeamId?fighters.find(actor=>actor.teamId===patient.carrierTeamId):undefined;
        const track=carrier?presentation.tracks.get(carrier.id):undefined;
        const x=mapX(track?trackX(track,clock):warAssaultPatientPositionV237(patient,arena));
        const graphPosition=warAssaultPatientGraphPositionV238(patient,arena);
        const height=track?trackHeight(track,clock):map&&graphPosition?warAssaultPointV238(map,graphPosition).height:0;
        const y=patient.phase==="carried"?ground-34:ground+8;
        return <g key={patient.id} className={styles.patientMarker} data-assault-field-patient={patient.id} data-phase={patient.phase} transform={map?`translate(0,${-height*8})`:undefined}
          role="img" aria-label={`${patient.memberId}, ${patient.phase==="carried"?"transporté vers la sortie":"blessé à récupérer sur le terrain"}`}>
          {patient.phase!=="carried"&&<><ellipse cx={x} cy={y+8} rx="27" ry="8" fill="#071710" opacity=".8"/>
          <rect x={x-23} y={y-10} width="46" height="12" rx="4" fill="#788b66" stroke="#e1c68e" strokeWidth="2"/></>}
          <circle cx={x} cy={y-26} r="12" fill="#173329" stroke="#d8c692" strokeWidth="2"/>
          <path d={`M${x-6} ${y-26}h12M${x} ${y-32}v12`} stroke="#e3d3a9" strokeWidth="3"/>
          <text x={x} y={y+30} textAnchor="middle">{patient.phase==="carried"?`PORTAGE · ${patient.memberId}`:"BLESSÉ · "+patient.unitId}</text>
          <title>{patient.memberId} · {patient.id}</title>
        </g>;
      })}
      {attackReceipt?.careEvents?.filter(event=>event.kind==="healed"&&event.amount).map((event,index)=>receiptAge>=0&&receiptAge<.65&&<g key={`care-${index}`} aria-hidden="true" transform={map?`translate(0,${-warAssaultActorPointV238(presentedActorsV242.find(actor=>actor.id===event.targetId)??{x:event.x},map.id).height*8})`:undefined}>
        {!reducedMotion&&<CombatEffect id="heal-pulse" age={receiptAge} x={mapX(event.x)} y={ground-40} height={145}/>}
        <text x={mapX(event.x)} y={ground-198-(reducedMotion?0:receiptAge*30)} textAnchor="middle" className={styles.careLabel}>+{event.amount} PV</text>
      </g>)}
      {!reducedMotion && attackReceipt?.shots.map((shot, i) => {
        const post=map?.posts.find(item=>item.id===shot.attackerId&&item.fire),position=post?warAssaultNodePositionV238(map!,post.nodeId):undefined;
        const actor = presentedActorsV242.find(unit => unit.id === shot.attackerId) ?? presentedDefeatedV242.find(unit => unit.id === shot.attackerId) ??
          (post&&position?{id:post.id,x:warAssaultPointV238(map!,position).x,unitId:post.fire!.unitId,assaultPositionV238:position}:undefined);
        const target = presentedActorsV242.find(unit => unit.id === shot.targetId) ?? presentedDefeatedV242.find(unit => unit.id === shot.targetId);
        const track = presentation.tracks.get(shot.attackerId);
        const age = receiptAge;
        if (!actor || !target || age < 0 || age > .22) return null;
        const x1 = mapX(track ? trackX(track, clock) : actor.x), x2 = mapX(target.x);
        const y1=mapY(track?trackHeight(track,clock):warAssaultActorPointV238(actor,map?.id).height),y2=mapY(warAssaultActorPointV238(target,map?.id).height);
        const rotation=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
        const source = rules.units.find(unit => unit.id === actor.unitId);
        const close = (source?.range ?? 1) <= 1;
        return <g key={`${tick}-${i}`} opacity={1 - age / .22} aria-hidden="true">
          {close ? <path d={`M${x1} ${y1 - 110}Q${(x1 + x2) / 2} ${Math.min(y1,y2) - 175} ${x2} ${y2 - 80}`} stroke="#e9e9bd" strokeWidth="5" fill="none"/>
            : actor.unitId === "W3-U14" ? <><CombatEffect id="plasma-muzzle" age={age} x={x1} y={y1 - 104} height={74} rotation={rotation}/>
              <CombatEffect id="plasma-shot" age={age} x={lerp(x1, x2, age / .16)} y={lerp(y1,y2,age/.16) - 96} height={48} rotation={rotation}
                fallback={<path d={`M${x1} ${y1 - 107}L${x2} ${y2 - 90}`} stroke="#b0e8ff" strokeWidth="5" fill="none"/>}/></>
              : <path d={`M${x1} ${y1 - 107}L${x2} ${y2 - 90}`} stroke="#d9b677" strokeWidth="2" fill="none"/>}
        </g>;
      })}
      {attackReceipt && receiptAge >= 0 && receiptAge < .65 && attackReceipt.shots.map((shot, index) => {
        const target = presentedActorsV242.find(actor => actor.id === shot.targetId) ?? presentedDefeatedV242.find(actor => actor.id === shot.targetId);
        if (!target) return null;
        return <text key={`damage-${index}`} x={mapX(target.x)} y={mapY(warAssaultActorPointV238(target,map?.id).height) - 195 - (reducedMotion ? 0 : receiptAge * 45)} textAnchor="middle"
          className={styles.damage} opacity={Math.min(1, (1 - receiptAge / .65) * 2)} fill={target.side === "ally" ? "#ffc49a" : "#edf1b9"} aria-hidden="true">−{shot.damage}</text>;
      })}
      {attackReceipt?.terrainEvents?.map((event, index) => {
        const position = positions.find(item => item.id === event.positionId);
        if (!position || receiptAge < 0 || receiptAge > .65 || !event.amount) return null;
        return <g key={`terrain-event-${index}`} aria-hidden="true" transform={map?`translate(0,${-(position.height??0)*8})`:undefined}>
          {!reducedMotion && <CombatEffect id={event.kind === "cover-break" ? "cover-break" : "sparks-impact"} age={receiptAge} x={mapX(position.x)} y={ground - 35} height={event.kind === "rupture" || event.kind === "cover-break" ? 140 : 75}/>}
          <text x={mapX(position.x)} y={ground - 135 - receiptAge * 30} textAnchor="middle" className={styles.damage} fill="#e6c286">Couvert −{event.amount}</text>
        </g>;
      })}
      {map&&attackReceipt?.mapEventsV238?.map((event,index)=>{
        if(receiptAge<0||receiptAge>.65||event.kind==="post-shot")return null;const post=map.posts.find(item=>item.id===event.postId),edge=map.edges.find(item=>item.id===event.edgeId),node=map.nodes.find(item=>item.id===post?.nodeId);
        if(!node)return null;const a=edge?map.nodes.find(item=>item.id===edge.from)!:node,b=edge?map.nodes.find(item=>item.id===edge.to)!:node,x=mapX((a.x+b.x)/2),y=mapY((a.height+b.height)/2);
        return <g key={`map-event-${index}`} aria-hidden="true">{(event.kind==="post-hit"||event.kind==="arsenal-explosion"||event.kind==="path-collapse"&&map.instability?.kindV242!=="ice")&&!reducedMotion&&<CombatEffect id={event.kind==="path-collapse"||event.kind==="arsenal-explosion"?"cover-break":"sparks-impact"} age={receiptAge} x={x+35} y={y-65} height={95}/>}
          <text x={x} y={y-140-receiptAge*15} textAnchor="middle" className={styles.careLabel}>{event.kind==="post-hit"?`−${event.amount} PV`:event.kind==="path-collapse"?(map.instability?.kindV242==="ice"?"PASSERELLE GELÉE":fjordV243?"PASSAGE SUBMERGÉ":"GALERIE FERMÉE"):event.kind==="path-restored"?"PASSAGE RÉTABLI":event.kind==="path-warning"?(map.instability?.kindV242==="ice"?"GEL IMMINENT":fjordV243?"CRUE IMMINENTE":"ÉBOULEMENT IMMINENT"):event.kind==="link-emitted"?"MESSAGE ÉMIS":event.kind==="link-received"?"MESSAGE REÇU":event.kind==="garrison-contact"?"CONTACT CONFIRMÉ":event.kind==="crossing-opened"?"FENÊTRE OUVERTE":event.kind==="crossing-closed"?"FENÊTRE FERMÉE":event.kind==="false-trail-laid"?"PISTE POSÉE":event.kind==="patrol-displacement-observed"?"DÉPLACEMENT CONSTATÉ":event.kind==="lure-exposed"?"POSE DÉCOUVERTE":event.kind==="arsenal-inspected"?"RACCORD INSPECTÉ":event.kind==="distribution-stopped"?"DISTRIBUTION COUPÉE":event.kind==="arsenal-guarded"?"SURVEILLANCE ÉTABLIE":event.kind==="arsenal-explosion"?"DÉPÔT DÉTRUIT · CHENAL FERMÉ":event.kind==="post-done"?"ÉTAPE RÉALISÉE":event.kind==="interrupted"?"INTERROMPU":"INTERVENTION"}</text></g>;
      })}
      {!reducedMotion && receiptAge >= 0 && receiptAge < .6 && attackReceipt?.baseDamage && <>
        {attackReceipt.baseDamage.own > 0 && <CombatEffect id="sparks-impact" age={receiptAge} x={94} y={ground - 95} height={155}/>}
        {attackReceipt.baseDamage.rival > 0 && <CombatEffect id="sparks-impact" age={receiptAge} x={1510} y={ground - 95} height={155}/>}
      </>}
      {!reducedMotion && presentation.extractions.map(effect => clock - effect.at < .7 && <CombatEffect key={effect.id} id="extraction-ring"
        age={clock - effect.at} x={mapX(effect.x)} y={ground + 8} height={94} opacity={1 - (clock - effect.at) / .7}/>)}
      {!allies.length && <text x="800" y="350" textAnchor="middle" className={styles.empty}>{arena.launched.length ? "LA LIGNE ATTEND VOS RÉSERVES" : "DÉPLOYEZ VOTRE PREMIÈRE FORMATION"}</text>}
      {!cavernV243&&!fjordV243&&<g fill="#10271a" opacity=".9">{[10, 260, 435, 900, 1190, 1490].map(x => <path key={x} d={`M${x} 680q-55-93-42-126 31 16 47 69-3-88 22-111 12 55-2 112 31-63 63-65-15 54-57 121Z`}/>)}</g>}
      <g data-assault-depth="foreground" aria-hidden="true">
        {!cavernV243&&!fjordV243&&<TerrainDecoration id="fern-dense" x={185} y={674} height={145}/>}
        <TerrainDecoration id={cavernV243||fjordV243?"boulder":"fallen-log"} x={910} y={664} height={105}/>
        <TerrainDecoration id="glow-mushrooms" x={1200} y={671} height={132}/>
        <TerrainDecoration id="boulder" x={1510} y={676} height={118}/>
      </g>
      {positions.map(position => {
        const integrity = tactics!.covers.find(cover => cover.id === position.id)?.integrity ?? 0;
        const selected = currentOrder?.positionId === position.id;
        const canOrder = active && !!selectedActor && arena.ap >= 4 && !selected&&!returning&&!arena.mapV238?.isolatedTeamIds.includes(selectedTeamId)&&!arena.mapV238?.work[selectedTeamId]&&!support?.rescueOrders[selectedTeamId]&&!support?.medicalOrders[selectedTeamId]&&(!map||!!warAssaultRouteV238(arena.mapV238!,selectedActor,warAssaultNodePositionV238(map,position.id),rules));
        const x = mapX(position.x);
        const y=map?mapY(position.height??0)+30:600,width=map?154:248;
        const occupiedBy = fighters.some(actor => actor.side === "ally" && warAssaultPositionDistanceV238(actor,position,map?.id) <= position.radius) ? "ally"
          : fighters.some(actor => actor.side === "rival" && warAssaultPositionDistanceV238(actor,position,map?.id) <= position.radius) ? "rival" : "neutral";
        return <g key={`position-command-${position.id}`} role="button" tabIndex={active ? 0 : -1} aria-disabled={!canOrder}
          aria-pressed={selected} aria-label={`Occuper ${position.name}, couvert ${integrity} sur ${position.integrity}, 4 AP`}
          className={styles.positionMarker} data-occupied={occupiedBy} data-selected={selected} data-assault-position={position.id}
          onClick={() => { if (canOrder) onPositionOrder(position.id); }}
          onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); if (canOrder) onPositionOrder(position.id); } }}>
          <rect x={x - width/2} y={y} width={width} height={map?45:54} rx="5"/>
          <text x={x} y={y+18} textAnchor="middle" className={styles.positionName}>{map?position.id.toUpperCase():position.name}</text>
          <text x={x} y={y+36} textAnchor="middle" className={styles.positionValue}>{map?`h ${position.height??0} · couvert ${integrity} · 4 AP`:<>{integrity ? `Couvert ${integrity}/${position.integrity}` : "Couvert détruit"} · {selected ? "ORDRE EN COURS" : "OCCUPER · 4 AP"}</>}</text>
          <title>{position.kind === "passage" ? "Le seuil ralentit la marche. Les lanciers peuvent y verrouiller le passage." : "Un couvert absorbe au maximum deux dégâts d’un tir à distance, jusqu’à épuisement de son intégrité."}</title>
        </g>;
      })}
    </svg>
    {!enabled && <div className={styles.pauseCover}><span>{paused ? tick === 0 ? "PRÉPAREZ VOS FORMATIONS" : "PAUSE TACTIQUE" : "COMMANDEMENT SUSPENDU"}</span></div>}
    </div>
    {tactics && <div className={styles.tacticalReadout} role="status"><strong>{selectedActor ? warAssaultOrderStatusV236(selectedActor, arena, rules, tick) : "Sélectionnez une formation, puis une position sur le terrain"}</strong>
      <span>Couvert : −2 dégâts maximum par tir lointain, jusqu’à destruction. La mêlée passe la protection. {map?"Les hauteurs et masses opaques coupent la ligne de vue ; les rampes et gabarits gouvernent le trajet. Le contrat exige ensuite le retour réel.":"Les positions atteintes restent des étapes ; le bastion est l’objectif."}</span></div>}
    {children && <div className={styles.deployment} aria-label="Déployer les formations">{children}</div>}
    <footer className={styles.readout} aria-live="off"><span><i className={styles.live}/>{enabled ? "Front actif" : "Front suspendu"}</span>
      <span>Coordination <strong>{Math.floor(arena.ap)} AP</strong></span><span>Formations <strong>{allies.length}</strong></span>
      <span>Échange <strong>{tick} / {limit}</strong></span>
      <span className={styles.shortcuts}>Espace · pause &nbsp; N · 1 échange &nbsp; 1–4 · formations</span></footer>
    {fullscreenIssue && <p className={styles.fullscreenIssue} role="status">{fullscreenIssue}</p>}
  </section>;
}
