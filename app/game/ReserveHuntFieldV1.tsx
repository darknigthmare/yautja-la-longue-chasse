"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

/* Native game assets are preloaded at their registered sizes; optimization must
 * not replace their URLs or resample transparent actor layers. */
/* eslint-disable @next/next/no-img-element */

import { useMemo, useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type PointerEvent, type Ref } from "react";
import type { SaveGame, WeaponId } from "./types";
import HunterRigPreview from "./HunterRigPreview";
import ReserveHuntActorArtV5 from "./ReserveHuntActorArtV5";
import { reserveHuntRequiredAssetSourcesV9 } from "./systems/reserveHuntRequiredAssetsV9";
import { reserveIslesNativeWorldSizeV9 } from "./systems/reserveIslesNativeArtV9";
import { hunterAppearanceHasMask } from "./userHunterVariants";
import { shipForId, shipProfileAssetPath } from "./shipCatalogue";
import type { HunterRigPose } from "./hunterRig";
import { controlActionShortcut } from "./controlBindingLabels";
import { expeditionMemberAppearance, expeditionMemberLoadout, type ExpeditionMemberId } from "./systems/planetInsertion";
import { companionWardrobeAppearanceV21, companionWardrobeForV21, isOriginalYautjaWardrobeEligibleV21 } from "./systems/companionWardrobeV21";
import { acolyteBracerAppearanceV24, acolyteBracerForV24 } from "./systems/companionBracerV24";
import { normalizeHuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import { mobilitySourceArt } from "./systems/mobility/sourceArt";
import companions from "./data/companionCatalogueV56.json";
import { COMPANION_PILOT_ART } from "./companionPilotArt";
import { reservePreyV1, reservePreyLabelV1, reserveWorldV1, type ReserveArtV1, type ReserveTransportV1 } from "./systems/reserveHuntCatalogueV1";
import { stepReserveHuntField, RESERVE_HUNT_HZ_V1, type ReserveHuntInputV1, type ReserveHuntFieldV1 as FieldState,
  type ReserveFieldSupportV1 } from "./systems/reserveHuntSimulationV1";
import type { ReserveHuntCommandV1 } from "./systems/reserveHuntV1";
import styles from "./ReserveHuntFieldV1.module.css";

export interface ReserveHuntFieldPropsV1 {
  save: SaveGame;
  externallyPaused?: boolean;
  reducedMotion?: boolean;
  exitRef?: Ref<{ saveAndExit(): void }>;
  onCommand(command: ReserveHuntCommandV1): { ok: boolean; message: string };
  onExit(): void | Promise<unknown>;
  onSettings?(): void;
}
const ACTIONS = { left: "hunt.moveLeft", right: "hunt.moveRight", stun: "hunt.melee", lethal: "hunt.weaponPrimary",
  interact: "hunt.interact", cloak: "hunt.toggleCloak", mount: "hunt.useGearTwo", pause: "hunt.pause" } as const;
type HeldAction = Exclude<keyof typeof ACTIONS, "pause">;
const done = (field: FieldState) => field.phase === "returned" || field.phase === "incapacitated";
const seconds = (ticks: number) => `${Math.floor(ticks / RESERVE_HUNT_HZ_V1 / 60)}:${String(Math.floor(ticks / RESERVE_HUNT_HZ_V1) % 60).padStart(2, "0")}`;

/** Atlas cells keep their native 256×192 aspect ratio. V7 contains six poses,
 * not eight; a whole contact sheet is never displayed as one character. */
function FieldArt({ art, facing = 1, frame = 0, width = 145 }: { art: ReserveArtV1; facing?: number; frame?: number; width?: number }) {
  const columns = art.columns ?? 1;
  return art.kind === "sheet" ? <span className={styles.sheet} aria-hidden="true" style={{
    width, height: width * .75, backgroundImage: `url("${art.src}")`, backgroundSize: `${columns * 100}% 100%`,
    backgroundPosition: `${columns === 1 ? 0 : (Math.min(columns - 1, frame) / (columns - 1)) * 100}% 0`, transform: `scaleX(${facing})`,
  }} /> : <img alt="" className={styles.still} src={art.src} draggable={false} style={{ width, transform: `scaleX(${facing})` }} />;
}

function DropDevice({ transport, visible }: { transport: ReserveTransportV1; visible: boolean }) {
  if (!visible) return null;
  return <svg className={styles.dropDevice} viewBox="0 0 180 170" aria-hidden="true" data-reserve-drop={transport}>
    {transport === "parachute" ? <>
      <path d="M12 48C20-7 160-7 168 48Q145 37 128 48Q108 36 90 48Q70 36 52 48Q30 37 12 48Z" fill="#68795bdd" stroke="#c5c6a1" />
      <path d="M12 48 78 144M52 48 82 144M128 48 98 144M168 48 102 144M52 48Q57 3 90 6Q123 3 128 48" fill="none" stroke="#c5c6a1" />
      <path d="m76 142 6 19m22-19-6 19M80 152h20" fill="none" stroke="#2d3025" strokeWidth="6" />
    </> : <>
      <path d={transport === "heavy" ? "M15 107 34 49H146L165 107V155H15Z" : "M55 22 90 6 125 22 142 143 122 163H58L38 143Z"}
        fill="#182726cc" stroke="#819688" strokeWidth="3" />
      <path d="M65 36h50M57 132h66M45 151v14m90-14v14" fill="none" stroke="#d5ab66" strokeWidth="3" />
      <path d="m43 165 5-12 5 12m75 0 5-12 5 12" stroke="#75c8b9" fill="none" />
    </>}
  </svg>;
}

function supportArt(actor: ReserveFieldSupportV1, save: SaveGame): ReserveArtV1 | null {
  if (actor.kind === "mount") {
    const art = mobilitySourceArt(actor.id);
    return art ? { src: art.src, kind: "image" } : null;
  }
  const hound = save.houndsV147?.hounds.find(item => item.id === actor.id);
  const nativeId = hound?.catalogueId ?? actor.id;
  const original = Object.hasOwn(COMPANION_PILOT_ART, nativeId)
    ? COMPANION_PILOT_ART[nativeId as keyof typeof COMPANION_PILOT_ART] : null;
  const entry = companions.entries.find(item => item.id === hound?.catalogueId);
  return original ? { src: original.src, kind: "image" } : entry ? { src: entry.imagePath, kind: "image" } : null;
}

/** The view predicts the same deterministic inputs the campaign owner replays.
 * Each acknowledged batch advances the revision once. Failure freezes the exact
 * batch and command ID, so Retry cannot debit or settle the session twice. */
export default function ReserveHuntFieldV1(props: ReserveHuntFieldPropsV1) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(props.save, "campaign", normalizeHunterAppearanceV146).appearance, [props.save]);
  const initial = props.save.reserveHuntV1!.active!;
  const latest = useRef(props), field = useRef(initial), durable = useRef(initial);
  const revision = useRef(props.save.reserveHuntV1!.revision), frames = useRef<ReserveHuntInputV1[]>([]);
  const pending = useRef<ReserveHuntCommandV1 | null>(null), pausedRef = useRef(true);
  const [supportSpeeds, setSupportSpeeds] = useState<Record<string, number>>({});
  const keys = useRef(new Set<string>()), held = useRef(new Set<HeldAction>()), blocked = useRef(new Set<string>());
  const viewRef = useRef<HTMLDivElement>(null), firstButton = useRef<HTMLButtonElement>(null);
  const [snapshot, setSnapshot] = useState(initial), [paused, setPaused] = useState(true), [failure, setFailure] = useState("");
  const [viewport, setViewport] = useState({ width: 1200, height: 480 }), [moving, setMoving] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false), [assetError, setAssetError] = useState("");
  useEffect(() => { latest.current = props; }, [props]);
  const clear = useCallback(() => {
    for (const key of keys.current) blocked.current.add(key);
    keys.current.clear(); held.current.clear(); setMoving(false);
  }, []);
  const flush = useCallback((): boolean => {
    if (!frames.current.length && !pending.current) return true;
    const current = latest.current;
    const command = pending.current ?? { type: "field-advance" as const, ownerCreatedAt: current.save.createdAt,
      expectedRevision: revision.current, commandId: `field:${revision.current}:${durable.current.tick}`, frames: [...frames.current] };
    pending.current = command;
    const result = current.onCommand(command);
    if (!result.ok) {
      pausedRef.current = true; setPaused(true); setFailure(result.message); clear(); return false;
    }
    revision.current = command.expectedRevision + 1;
    durable.current = field.current; frames.current = []; pending.current = null; setFailure("");
    return true;
  }, [clear]);
  const pause = useCallback(() => {
    pausedRef.current = true; setPaused(true); clear(); flush();
  }, [clear, flush]);
  const resume = useCallback(() => {
    if (latest.current.externallyPaused || !assetsReady || assetError || done(field.current) || !flush()) return;
    clear(); pausedRef.current = false; setPaused(false); firstButton.current?.blur(); viewRef.current?.focus();
  }, [assetError, assetsReady, clear, flush]);
  const exit = useCallback(() => {
    pausedRef.current = true; setPaused(true); clear();
    if (flush()) void latest.current.onExit();
  }, [clear, flush]);
  useImperativeHandle(props.exitRef, () => ({ saveAndExit: exit }), [exit]);

  useEffect(() => {
    const element = viewRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setViewport({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let active = true;
    const current = initial;
    const sources = reserveHuntRequiredAssetSourcesV9({
      preyArt: current.prey.map(prey => reservePreyV1(prey.definitionId)!.art),
      baseUrl: document.baseURI,
      requiredSources: [reserveWorldV1(current.worldId)!.background, shipProfileAssetPath(current.shipId),
        ...current.supports.map(actor => supportArt(actor, latest.current.save)?.src).filter((src): src is string => !!src)],
      observedSources: Array.from(viewRef.current?.querySelectorAll<HTMLImageElement>("img") ?? []).map(img => img.currentSrc || img.src),
    });
    Promise.all(sources.map(src => new Promise<void>((resolve, reject) => {
      const image = new Image(); image.onload = () => image.naturalWidth ? resolve() : reject(new Error(src));
      image.onerror = () => reject(new Error(src)); image.src = src;
    }))).then(() => { if (active) setAssetsReady(true); }, () => {
      if (active) setAssetError("Une ressource du terrain est indisponible. Le manifeste reste sauvegardé ; recharge la scène avant de reprendre.");
    });
    return () => { active = false; };
  // The parent keys the component by run ID; these are its immutable art sources.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (latest.current.externallyPaused) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input,select,textarea,[contenteditable=true]")) return;
      if (latest.current.save.settings.controlBindings[ACTIONS.pause].includes(event.code)) {
        event.preventDefault(); if (!event.repeat) { if (pausedRef.current) resume(); else pause(); } return;
      }
      if (target?.closest("button,a,summary")) return;
      if (Object.values(ACTIONS).some(action => latest.current.save.settings.controlBindings[action].includes(event.code))) {
        event.preventDefault();
        if (!event.repeat && !blocked.current.has(event.code)) keys.current.add(event.code);
      }
    };
    const up = (event: KeyboardEvent) => { keys.current.delete(event.code); blocked.current.delete(event.code); };
    const blur = () => { pausedRef.current = true; setPaused(true); clear(); };
    const hidden = () => { if (document.hidden) blur(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    window.addEventListener("blur", blur); document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur); document.removeEventListener("visibilitychange", hidden); };
  }, [clear, pause, resume]);

  useEffect(() => {
    let raf = 0, previous = 0, accumulator = 0, wasPadPause = false, hadPad = false;
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick);
      const p = latest.current;
      if (p.externallyPaused && !pausedRef.current) {
        pausedRef.current = true; setPaused(true); clear();
      }
      let pad: Gamepad | null = null;
      try { pad = Array.from(navigator.getGamepads?.() ?? []).find(value => value?.connected && value.mapping === "standard") ?? null; } catch { /* Keyboard and touch stay available. */ }
      const map = normalizeHuntAccessibilityV112(p.save.settings.huntAccessibility).gamepadButtons;
      const pressed = (index: number) => pad?.buttons[index]?.pressed === true;
      const padPause = pressed(map.pause);
      if (!p.externallyPaused && padPause && !wasPadPause) { if (pausedRef.current) resume(); else pause(); }
      wasPadPause = padPause;
      if (hadPad && !pad) pause(); hadPad = !!pad;
      const elapsed = previous ? Math.min(120, time - previous) : 0; previous = time;
      if (pausedRef.current || p.externallyPaused || document.hidden || !assetsReady || assetError || pending.current || done(field.current)) { accumulator = 0; return; }
      const has = (id: HeldAction) => held.current.has(id) || p.save.settings.controlBindings[ACTIONS[id]].some(key => keys.current.has(key));
      const left = has("left") || pressed(14) || (pad?.axes[0] ?? 0) < -.35;
      const right = has("right") || pressed(15) || (pad?.axes[0] ?? 0) > .35;
      const interact = has("interact") || pressed(map.interact);
      const input: ReserveHuntInputV1 = { move: left === right ? 0 : left ? -1 : 1,
        ...(has("lethal") || pressed(map.weapon) ? { attack: "lethal" as const } : has("stun") || pressed(map.melee) ? { attack: "stun" as const } : {}),
        capture: interact, extract: interact, cloak: has("cloak") || pressed(map.cloak), mount: has("mount") || pressed(map.gearTwo) };
      accumulator += elapsed;
      while (accumulator >= 1000 / RESERVE_HUNT_HZ_V1) {
        accumulator -= 1000 / RESERVE_HUNT_HZ_V1;
        const previousField = field.current;
        field.current = stepReserveHuntField(previousField, input); frames.current.push(input);
        const nextSpeeds: Record<string, number> = {};
        for (const actor of field.current.supports) {
          const previousActor = previousField.supports.find(value => value.id === actor.id);
          nextSpeeds[actor.id] = previousActor ? Math.abs(actor.x - previousActor.x) * RESERVE_HUNT_HZ_V1 : 0;
        }
        setSupportSpeeds(nextSpeeds);
        if (frames.current.length >= 30 || done(field.current)) {
          if (!flush() || done(field.current)) { pausedRef.current = true; setPaused(true); clear(); break; }
        }
      }
      setSnapshot(field.current); setMoving(input.move !== 0 && field.current.phase === "hunt");
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [assetError, assetsReady, clear, flush, pause, resume]);

  const hold = (id: HeldAction, event: PointerEvent<HTMLButtonElement>) => {
    if (pausedRef.current || props.externallyPaused) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); held.current.add(id);
  };
  const release = (id: HeldAction) => held.current.delete(id);
  const world = reserveWorldV1(snapshot.worldId)!;
  const scale = viewport.height / 540, width = viewport.width / Math.max(.1, scale);
  const camera = Math.max(0, Math.min(world.width - width, snapshot.player.x - width * .3));
  const stageStyle: CSSProperties = { width: world.width, height: 540, transform: `translateX(${-camera * scale}px) scale(${scale})` };
  const player = snapshot.player, standard = snapshot.draft.equipment === "standard";
  const weaponIds: readonly WeaponId[] = standard ? snapshot.loadout.weaponIds : snapshot.draft.equipment === "blades" ? ["wristblades"] : [];
  const pose: HunterRigPose = player.y < 438 ? "fall" : player.mounted ? "mounted" : moving ? "run" : "idle";
  const captured = snapshot.prey.filter(prey => prey.status === "captured").length;
  const countdown = Math.max(0, Math.ceil((player.landTick - snapshot.tick) / RESERVE_HUNT_HZ_V1));
  const escapeCountdown = Math.max(0, Math.ceil((player.landTick + 1800 - snapshot.tick) / RESERVE_HUNT_HZ_V1));
  const hint = snapshot.phase === "insertion" ? `Déploiement · arrivée du chasseur dans ${countdown} s`
    : snapshot.phase === "extraction" ? "Rappel en cours · les alliés rejoignent la navette"
    : done(snapshot) ? snapshot.lastEvent : Math.abs(player.x - world.returnX) < 75 ? "Maintiens Interagir pour rappeler le groupe et repartir"
      : snapshot.prey.some(prey => prey.status === "stunned" && Math.abs(prey.x - player.x) <= 85)
        ? "Maintiens Interagir pour placer la proie vivante en stase" : "Neutralise, approche, sécurise. La navette de retour reste à l’ouest.";
  return <section className={styles.field} aria-label={`Chasse préparée · ${world.name}`} data-reserve-managed-field
    data-run-id={snapshot.runId} data-field-tick={snapshot.tick} data-field-phase={snapshot.phase} data-field-x={Math.round(player.x)}
    data-field-paused={paused || !!props.externallyPaused} data-field-captured={captured}>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>LIEN DE CHASSE / {world.name.toUpperCase()}</span><strong>{done(snapshot) ? "Chasse close · bilan confirmé" : snapshot.phase === "insertion" ? "Insertion du manifeste" : "La réserve est ouverte"}</strong></div>
      <div className={styles.vitals}><label>Intégrité <meter value={player.hp} min={0} max={100} /> <b>{Math.ceil(player.hp)}</b></label><span>{seconds(snapshot.tick)}</span></div>
      <button type="button" onClick={pause} disabled={done(snapshot)}>Pause</button>
    </header>
    <div ref={viewRef} className={styles.viewport} tabIndex={-1} aria-label="Terrain de chasse. Commandes disponibles sous le terrain."
      style={{ backgroundImage: `linear-gradient(180deg,#07121033,#07121000 50%,#050e0bbb),url("${world.background}")`, backgroundPosition: `${50 + camera / world.width * 20}% center` }}>
      <div className={styles.stage} style={stageStyle}>
        <div className={styles.ground} />
        <div className={styles.extraction} style={{ left: world.returnX - 70 }}>
          <img src={shipProfileAssetPath(snapshot.shipId)} alt={`Transport de retour · ${shipForId(snapshot.shipId).name}`} draggable={false} />
          <span>POINT DE RETOUR</span><i />
        </div>
        <div className={styles.escape} style={{ left: world.escapeX - 55 }}><span>VOIE D’ÉVASION</span><i /></div>
        {[700, 1450, 2260, 3200].map((x, index) => <div key={x} className={styles.marker} style={{ left: x }}><small>SECTEUR {String(index + 1).padStart(2, "0")}</small><i /></div>)}
        {snapshot.prey.filter(prey => prey.status !== "escaped").map(prey => {
          const definition = reservePreyV1(prey.definitionId)!;
          const nativeSize = reserveIslesNativeWorldSizeV9(definition.art);
          const pose = prey.status === "dead" ? "dead" : prey.status === "stunned" ? "restrained"
            : prey.status === "captured" ? "stasis" : prey.cooldown > 50 ? "attack" : prey.status === "active" ? "walk" : "idle";
          return <div key={prey.id} className={`${styles.actor} ${styles.prey}`} style={{ left: prey.x, top: prey.y }}
            data-prey-id={prey.id} data-prey-status={prey.status}>
            <i className={styles.shadow} />
            <div className={styles.actorArt} style={{ opacity: prey.status === "dead" ? .5 : 1 }}>
              <ReserveHuntActorArtV5 art={definition.art} definitionId={definition.id} pose={pose} tick={snapshot.tick}
                reducedMotion={props.reducedMotion} facing={prey.facing} view="side"
                width={nativeSize?.width ?? (definition.species === "human" ? 145 : 168)} maxHeight={nativeSize?.maxHeight ?? 138} />
              <DropDevice transport={prey.transport} visible={prey.status === "descending"} />
              {prey.status === "captured" && <div className={styles.stasisCage}><span>STASE</span></div>}
            </div>
            <span className={styles.actorName}>{reservePreyLabelV1(prey.definitionId, prey.id)}{prey.status === "stunned" ? " · IMMOBILISÉ" : snapshot.draft.preyArmament === "disarmed" && definition.species !== "alien" ? " · ARMEMENT NEUTRALISÉ" : ""}</span>
            {prey.status === "active" && <div className={styles.actorMeter}><i style={{ width: `${prey.hp / definition.maxHealth * 100}%` }} /></div>}
            {prey.captureTicks > 0 && prey.status !== "captured" && <div className={styles.captureMeter}><i style={{ width: `${prey.captureTicks / 45 * 100}%` }} /></div>}
          </div>;
        })}
        {snapshot.supports.filter(actor => actor.status !== "extracted").map(actor => {
          const acolyte = actor.kind === "acolyte", art = supportArt(actor, props.save);
          const loadout = acolyte ? expeditionMemberLoadout(actor.id as ExpeditionMemberId) : null;
          const appearance = acolyte ? acolyteBracerAppearanceV24(
            companionWardrobeAppearanceV21(expeditionMemberAppearance(actor.id as ExpeditionMemberId),
              isOriginalYautjaWardrobeEligibleV21(actor.id)
                ? companionWardrobeForV21(props.save.companionResidence, actor.id) : null),
            acolyteBracerForV24(props.save.companionResidence, actor.id)) : null;
          const actorSpeed = supportSpeeds[actor.id] ?? 0;
          const actorPose: HunterRigPose = actor.status === "descending" ? "fall"
            : actor.status === "active" && actorSpeed > 1 ? "run" : "idle";
          return <div key={actor.id} className={`${styles.actor} ${styles.support}`} data-support-id={actor.id} style={{ left: actor.x, top: actor.y }}>
            <i className={styles.shadow} />
            <div className={styles.actorArt} style={{ opacity: actor.status === "down" ? .45 : 1,
              transform: actor.status === "down" ? "translateX(-50%) rotate(72deg)" : undefined, transformOrigin: "50% 100%" }}>
              {acolyte && loadout && appearance ? <HunterRigPreview appearance={appearance} armorId={loadout.armorId}
                weaponIds={loadout.weaponIds} gearIds={loadout.gearIds} size={105} facing={actor.facing} pose={actorPose}
                phase={props.reducedMotion ? 0 : snapshot.tick / 18} speed={props.reducedMotion ? 0 : actorSpeed}
                aiming={actor.status === "active" && actor.cooldown > 25} bladesExtended={actor.status === "active" && actor.cooldown > 25} />
                : art ? <FieldArt art={art} facing={actor.facing} width={actor.kind === "mount" ? 210 : 135} />
                  : <div className={styles.telemetry}>Signal de {actor.name}</div>}
              <DropDevice transport={actor.transport} visible={actor.status === "descending"} />
            </div>
            <span className={styles.actorName}>{actor.name}{actor.status === "down" ? " · À SECOURIR" : ""}</span>
          </div>;
        })}
        <div className={`${styles.actor} ${styles.player}`} style={{ left: player.x, top: player.y, opacity: player.cloak ? .32 : 1 }} data-reserve-hunter data-mounted={player.mounted}>
          <i className={styles.shadow} />
          <div className={styles.actorArt}>
            <HunterRigPreview appearance={wornAppearance} armorId={snapshot.loadout.armorId} weaponIds={weaponIds}
              gearIds={standard ? snapshot.loadout.gearIds : []} size={112} facing={player.facing} pose={pose}
              showArmor={standard} showGauntlet={standard} maskWorn={standard && hunterAppearanceHasMask(wornAppearance)}
              label={`${props.save.profile.hunterName} · ${standard ? "équipement personnel" : snapshot.draft.equipment === "blades" ? "lames seules" : "sans armes, armure ni appareils"}`}
              phase={props.reducedMotion ? 0 : snapshot.tick / 18} speed={moving ? player.mounted ? 235 : 180 : 0}
              aiming={player.cooldown > 12 && standard} bladesExtended={player.cooldown > 0 && weaponIds.includes("wristblades")}
              style={{ filter: snapshot.draft.equipment === "unarmed" ? "saturate(.8)" : undefined }} />
            <DropDevice transport="pod" visible={snapshot.phase === "insertion" && player.y > 0} />
          </div>
          <span className={styles.actorName}>{props.save.profile.hunterName}</span>
        </div>
      </div>
      <div className={styles.topHud}><span>{captured} / {snapshot.prey.length} EN STASE</span><span>{escapeCountdown > 0 ? `ÉVASION POSSIBLE DANS ${escapeCountdown} s` : "ÉVASION POSSIBLE"}</span><span>{player.cloak ? "CAMOUFLAGE ACTIF" : snapshot.draft.equipment === "unarmed" ? "SANS ÉQUIPEMENT" : snapshot.draft.equipment === "blades" ? "LAMES SEULES" : "TRANSPONDEUR ACTIF"}</span></div>
      <div className={styles.hint}>{hint}</div>
      {(paused || props.externallyPaused || assetError || failure) && !done(snapshot) && <div className={styles.pause} role="group" aria-label="Pause de chasse">
        <span className={styles.eyebrow}>MANIFESTE CONSERVÉ</span><h3>{failure ? "Confirmation requise" : assetError ? "Terrain en attente" : "Chasse en pause"}</h3>
        <p>{failure || assetError || "Le temps et les déplacements sont arrêtés. Reprends quand tu es prêt."}</p>
        <div><button ref={firstButton} type="button" disabled={!!props.externallyPaused || !assetsReady || !!assetError} onClick={resume}>{failure ? "Réessayer et reprendre" : "Reprendre la chasse"}</button>
          {props.onSettings && <button type="button" onClick={() => { if (flush()) props.onSettings?.(); }}>Commandes et réglages</button>}
          <button type="button" onClick={exit} disabled={!!props.externallyPaused}>Sauvegarder et quitter</button></div>
      </div>}
    </div>
    <div className={styles.events} role="status" aria-live="polite">{failure || snapshot.lastEvent}</div>
    <div className={styles.controls} aria-label="Commandes tactiles de chasse">
      {([["left", "◀"], ["right", "▶"], ["stun", "Neutraliser"], ["lethal", "Attaquer"], ["interact", "Capturer / extraire"], ["cloak", "Camouflage"], ["mount", player.mounted ? "Descendre" : "Monter"]] as const).map(([action, label]) =>
        <button key={action} type="button" aria-label={action === "left" ? "Marcher à gauche" : action === "right" ? "Marcher à droite" : label}
          disabled={paused || !!props.externallyPaused || done(snapshot) || action === "lethal" && snapshot.draft.equipment === "unarmed" || action === "cloak" && !standard || action === "mount" && !player.mounted && !snapshot.supports.some(actor => actor.kind === "mount" && actor.status === "active" && Math.abs(actor.x - player.x) <= 95)}
          onPointerDown={event => hold(action, event)} onPointerUp={() => release(action)} onPointerCancel={() => release(action)} onLostPointerCapture={() => release(action)}
          onKeyDown={event => { if ((event.key === " " || event.key === "Enter") && !pausedRef.current) { event.preventDefault(); held.current.add(action); } }}
          onKeyUp={event => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); release(action); } }} onBlur={() => release(action)}>
          <span>{label}</span><kbd>{controlActionShortcut(ACTIONS[action], props.save.settings.controlBindings)}</kbd>
        </button>)}
    </div>
    {done(snapshot) && <p className={styles.terminal}>Le terrain est clos. Confirme le bilan pour rapprocher les caissons et l’état du groupe, puis préparer une nouvelle sortie.</p>}
  </section>;
}
