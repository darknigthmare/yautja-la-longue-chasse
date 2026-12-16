"use client";
/**
 * In-play biomask HUD of The Isles (ISLES-HUD-AAA).
 *
 * A diegetic layer drawn over the scene: lens and vision tint, compass tape and
 * objective, engagement reading, directional damage arcs, hit markers, vitals
 * and weapon readouts (isometric view only: the first-person canvas already
 * draws its own gauges), subtitles of spoken room lines and transition banners.
 *
 * Every value shown here is one the host already published in its HUD frame.
 * Numbers are game telemetry in Arabic digits, not a translation of a film
 * glyph set; the marks are original geometric shapes of this campaign.
 */
import {useEffect, useRef, useState, type CSSProperties} from "react";
import type {IslesHudFeedSnapshotV1} from "./islesHudFeedV1";
import {islesCompassTargetV1, islesCompassTicksV1, islesDistanceTextV1} from "./islesHudCompassV1";
import {advanceIslesHudStateV1, createIslesHudStateV1, islesHudActiveBannerV1, type IslesHudFrameInputV1} from "./islesHudStateV1";
import {useIslesHudPrefsV1} from "./islesHudPrefsV1";
import {ISLES_HUD_BIOMASK_V2, ISLES_HUD_TIMING_V1} from "./islesHudTokensV1";
import {islesHudTintV2} from "./islesHudLayoutV2";
import styles from "./IslesBiomaskHudV1.module.css";

/** The part of the Isles HUD frame this layer reads (structural subset of the host frame). */
export interface IslesBiomaskHudInputV1 {
  aiming: boolean; thermal: boolean; vision: string; maskWorn: boolean; paused: boolean;
  actor: {cloaked: boolean; cloakEnergy: number};
  stamina: number; maxStamina: number;
  weapon: string; ammo: number | null; magazine: number | null; magazineCapacity: number; reloading: number;
  heat: number; overheated: boolean; medicomps: number; healing: number;
  field: {wristcomp: {pin: {x: number; z: number; label?: string} | null}};
  reverse?: {health: number; heat: number; overheated: boolean; log: string[]; extractionText: string; jammed: boolean; alert: {level: number} | null};
  free?: {health: number; heat: number; overheated: boolean; alert: number; log: string[]; mission: string | null; trial: string | null};
  world?: {health: number; alert: number; log: string[]; mission: string | null; chat: {name: string; text: string}[]};
  feedV1?: IslesHudFeedSnapshotV1;
  /** Short notice of the host; shown as a fading notification in the Bio-mask layout. */
  notice?: string;
}

/** Host presentation and accessibility choices the layer follows. */
export interface IslesBiomaskHudPropsV1 {
  hud: IslesBiomaskHudInputV1;
  presentation: string;
  /** Capacity of the cloak battery, for the energy ratio. */
  cloakMax: number;
  /** huntAccessibility of the hunter: the "classic" interface drops the lens effects. */
  accessibility?: {hudStyle?: string};
}

const ratio = (value: number, max: number) => max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(1, value / max)) : 0;
const percent = (value: number) => Math.round(value * 100) + " %";

function frameInput(hud: IslesBiomaskHudInputV1, cloakMax: number, mode: IslesHudFrameInputV1["mode"]): IslesHudFrameInputV1 {
  const r = hud.reverse, f = hud.free, w = hud.world;
  return {
    feed: hud.feedV1, mode,
    health: r?.health ?? f?.health ?? w?.health ?? null,
    cloak: ratio(hud.actor.cloakEnergy, cloakMax), cloaked: hud.actor.cloaked,
    stamina: ratio(hud.stamina, hud.maxStamina), heat: r?.heat ?? f?.heat ?? hud.heat,
    reloading: hud.reloading > 0, aiming: hud.aiming,
    alert: r?.alert?.level ?? f?.alert ?? w?.alert ?? 0,
    objective: !!(w?.mission || f?.mission || f?.trial || hud.field.wristcomp.pin),
    log: r?.log ?? f?.log ?? w?.log ?? [], mission: w?.mission ?? f?.mission ?? null, speech: w?.chat, notice: hud.notice || null,
  };
}

/** One segmented biomask gauge. The numeric value is always printed beside the bar. */
function Gauge({kind, label, value, warn}: {kind: string; label: string; value: number; warn?: boolean}) {
  return <div className={styles.gauge} data-kind={kind} data-warn={warn ? "true" : "false"}>
    <span className={styles.gaugeLabel}>{label}</span>
    <span className={styles.gaugeTrack}><span className={styles.gaugeFill} style={{"--v": value} as CSSProperties}/></span>
    <span className={styles.gaugeValue}>{percent(value)}</span>
  </div>;
}

/** The in-play HUD layer. Render it inside the play root, after the scene canvases. */
export function IslesBiomaskHudV1({hud, presentation, cloakMax, accessibility}: IslesBiomaskHudPropsV1) {
  const prefs = useIslesHudPrefsV1();
  const rootRef = useRef<HTMLDivElement>(null);
  // Keep the compass under the host's top bar, which wraps to more rows on narrow screens or with more chips.
  useEffect(() => {
    const root = rootRef.current, bar = root?.parentElement?.querySelector(":scope > header");
    if (!root || !bar || typeof ResizeObserver === "undefined") return;
    const place = () => root.style.setProperty("--ih-top-band", Math.max(0, bar.getBoundingClientRect().bottom - root.getBoundingClientRect().top) + 8 + "px");
    const observer = new ResizeObserver(place); observer.observe(bar); observer.observe(root); place();
    return () => observer.disconnect();
  }, []);
  // ISLES-HUD-BIOMASK-V2: publish the bottom of the compass block on the play root, so the story lines settle under it.
  const navRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const nav = navRef.current, host = rootRef.current?.parentElement;
    if (!nav || !host || typeof ResizeObserver === "undefined") return;
    const place = () => host.style.setProperty("--ih-nav-bottom", Math.ceil(nav.getBoundingClientRect().bottom - host.getBoundingClientRect().top) + "px");
    const observer = new ResizeObserver(place); observer.observe(nav); observer.observe(host); place();
    return () => { observer.disconnect(); host.style.removeProperty("--ih-nav-bottom"); };
  }, []);
  const [track, setTrack] = useState(() => ({key: null as IslesBiomaskHudInputV1 | null, state: createIslesHudStateV1()}));
  // Derived state, advanced once per published frame (React's "adjust state on prop change" pattern).
  if (track.key !== hud) setTrack({key: hud, state: advanceIslesHudStateV1(track.state, frameInput(hud, cloakMax, prefs.visibility))});
  const state = track.state, context = state.context, feed = hud.feedV1, at = feed?.at ?? state.at;
  const iso = presentation === "isometric", classic = accessibility?.hudStyle === "classic";
  const input = frameInput(hud, cloakMax, prefs.visibility);
  const health = input.health, critical = context?.critical ?? false;
  const ticks = feed ? islesCompassTicksV1(feed.heading) : [];
  const pin = hud.field.wristcomp.pin, target = feed && pin ? islesCompassTargetV1(feed.heading, feed.position, pin) : null;
  const objective = hud.world?.mission ?? hud.free?.mission ?? hud.free?.trial ?? (hud.reverse ? hud.reverse.extractionText : null) ?? (pin ? pin.label ?? "Repère du wristcomp" : null);
  const banner = islesHudActiveBannerV1(state, at);
  const arcs = (feed?.incoming ?? []).filter(hit => hit.angle !== null && hit.age <= ISLES_HUD_TIMING_V1.damageSeconds);
  const marker = [...(feed?.outgoing ?? [])].reverse().find(hit => hit.age <= ISLES_HUD_TIMING_V1.hitMarkerSeconds);
  const pulse = state.pulses.some(item => at - item.at <= 0.6) || (feed?.incoming ?? []).some(hit => hit.angle === null && hit.age <= 0.6);
  const situationText = context?.situation === "combat" ? "Engagé" + (feed?.engaged ? " · " + feed.engaged : "")
    : context?.situation === "danger" ? (feed?.searching ? "Fouille · " + feed.searching : critical ? "Blessure grave" : "Alerte")
    : context?.situation === "active" ? (hud.actor.cloaked ? "Camouflé" : hud.reloading > 0 ? "Réarmement" : "Visée") : "Calme";
  const tint = islesHudTintV2(hud.vision, hud.thermal);
  const lens = prefs.lens && !classic && hud.maskWorn;
  return <div ref={rootRef} className={styles.root} data-isles-hud-v1={iso ? "isometric" : "first-person"} data-isles-hud-situation={context?.situation ?? "calm"}
    data-isles-hud-vitals={context?.vitals ?? "shown"} data-isles-hud-weapon={context?.weapon ?? "shown"} data-isles-hud-nav={context?.nav ?? "shown"}
    data-isles-hud-critical={critical ? "true" : "false"} data-isles-hud-style={classic ? "classic" : "biomask"} data-isles-hud-paused={hud.paused ? "true" : "false"}
    data-isles-hud-layout={prefs.layout} data-isles-hud-tint={tint}
    style={{"--ih-scale": String(prefs.scale), "--ih-toast-life": ISLES_HUD_BIOMASK_V2.toastSeconds + "s"} as CSSProperties}>
    {lens && <div className={styles.lens} data-tint={tint} data-jammed={hud.reverse?.jammed ? "true" : "false"} aria-hidden="true"/>}
    {lens && <div className={styles.visor} data-isles-hud-visor aria-hidden="true">
      <i className={styles.corner}/><i className={styles.corner}/><i className={styles.corner}/><i className={styles.corner}/>
      <span className={styles.glyphRow} data-side="left" data-isles-hud-glyphs><b/><b/><b/><b/><b/></span>
      <span className={styles.glyphRow} data-side="right" data-isles-hud-glyphs><b/><b/><b/><b/><b/></span>
      <span className={styles.reticle} data-mode={iso ? "ring" : "fine"}><i/><i/><i/><i/></span>
    </div>}
    {(critical || pulse) && <div className={styles.edge} data-critical={critical ? "true" : "false"} data-pulse={pulse ? "true" : "false"} aria-hidden="true"/>}
    <div ref={navRef} className={styles.nav} data-group="nav">
      {feed && <div className={styles.compass} aria-hidden="true">
        <div className={styles.tape}>
          {ticks.map(tick => <span key={tick.bearing} className={tick.major ? styles.tickMajor : styles.tick} style={{left: 50 + tick.offset * 50 + "%"}}>{tick.label}</span>)}
          {target && <span className={styles.target} data-clamped={target.clamped ? "true" : "false"} style={{left: 50 + target.offset * 50 + "%"}}/>}
          <span className={styles.lubber}/>
        </div>
        <span className={styles.heading}>{String(Math.round(feed.heading) % 360).padStart(3, "0")}</span>
      </div>}
      {objective && <p className={styles.objective} data-isles-hud-objective>
        <span className={styles.objectiveMark} aria-hidden="true"/>{objective}{target ? " · " + islesDistanceTextV1(target.distance) : ""}</p>}
      <p className={styles.situation} data-situation={context?.situation ?? "calm"} role="status" aria-live="polite">
        <span className={styles.situationMark} aria-hidden="true"/>{situationText}</p>
    </div>
    {arcs.length > 0 && <div className={styles.damage} aria-hidden="true">{arcs.map(hit => <span key={hit.serial} className={styles.arc}
      style={{"--a": hit.angle + "deg", "--life": String(Math.max(0, 1 - hit.age / ISLES_HUD_TIMING_V1.damageSeconds))} as CSSProperties}/>)}</div>}
    {marker && <span key={marker.serial} className={styles.hit} data-kill={marker.kill ? "true" : "false"} data-isles-hud-hit={marker.kill ? "kill" : "hit"} aria-hidden="true">
      <i/><i/><i/><i/></span>}
    {iso && <div className={styles.vitals} data-group="vitals" aria-hidden="true">
      {health !== null && <Gauge kind="health" label="Santé" value={health} warn={critical}/>}
      <Gauge kind="cloak" label={hud.actor.cloaked ? "Camouflage" : "Énergie"} value={input.cloak ?? 0} warn={(input.cloak ?? 1) < 0.2}/>
      <Gauge kind="stamina" label="Endurance" value={input.stamina ?? 0}/>
      <span className={styles.medi}><span className={styles.mediMark}/>{hud.medicomps}{hud.healing > 0 ? " · soin " + hud.healing.toFixed(1) + " s" : ""}</span>
    </div>}
    {iso && <div className={styles.weapon} data-group="weapon" aria-hidden="true">
      <span className={styles.weaponName}>{hud.weapon}</span>
      <span className={styles.weaponCount}>
        {hud.magazine !== null ? <><b>{hud.magazine}</b><small>/{hud.magazineCapacity}</small></> : hud.ammo !== null ? <b>{hud.ammo}</b> : <b className={styles.noCount}>—</b>}
        {hud.magazine !== null && hud.ammo !== null && <small className={styles.reserve}>{hud.ammo}</small>}
      </span>
      {(input.heat ?? 0) > 0.01 && <Gauge kind="heat" label={(hud.reverse?.overheated ?? hud.free?.overheated ?? hud.overheated) ? "Surchauffe" : "Chaleur"} value={input.heat ?? 0}
        warn={hud.reverse?.overheated ?? hud.free?.overheated ?? hud.overheated}/>}
      {hud.reloading > 0 && <span className={styles.reload}>Réarmement · {hud.reloading.toFixed(1)} s</span>}
    </div>}
    {prefs.layout === "biomask" && state.notices.length > 0 && <ol className={styles.toasts} data-isles-hud-notices aria-live="polite">
      {state.notices.map(item => <li key={item.id} className={styles.toast}>{item.text}</li>)}</ol>}
    {state.caption && <p className={styles.caption} data-isles-hud-caption><b>{state.caption.speaker}</b> {state.caption.text}</p>}
    {banner && <div key={banner.id} className={styles.banner} data-kind={banner.kind} data-medal={banner.medal ?? "none"} data-isles-hud-banner={banner.kind} role="status">
      <span className={styles.bannerMark} aria-hidden="true">{banner.medal && <><i/><i/><i/></>}</span>
      <span className={styles.bannerText}><strong>{banner.title}</strong><span>{banner.detail}</span>{banner.reward && <small>{banner.reward}</small>}</span>
    </div>}
  </div>;
}
