"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";
/* eslint-disable @next/next/no-img-element -- unchanged public game bitmaps */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import type { SaveGame } from "./types";
import { controlKeyCodeFromInput, matchesControlAction } from "./systems/controlBindings";
import { controlActionShortcut } from "./controlBindingLabels";
import { useMenuGamepad } from "./useMenuGamepad";
import HomeworldModularHunter from "./HomeworldModularHunter";
import { KILLER_OF_KILLERS_ID, KILLER_OF_KILLERS_URL } from "./systems/killerOfKillersDlc";
import MausoleumCinemaM058 from "./MausoleumCinemaM058";
import { PRESERVED_FERAL_GALLERY_V62 } from "./biomaskCatalogueV62";
import { trophyWallVisualForDefinitionId } from "./trophyVisualRegistry";
import {
  HERITAGE_LINEAGE_POSTS_V152, heritageFieldRouteV152, heritageLineageInquiryV152, heritageLineageNearV152,
  heritageMaskSrcV152, normalizeHeritageV152, type HeritageLineageAttemptV152,
} from "./systems/heritageV152";
import {
  CINEMA_GALLERY_M058, CINEMA_CRADLE_X_M058, CINEMA_MASK_X_M058, canHandleCinemaMaskM058,
} from "./systems/mausoleumCinemaM058";
import {
  MAUSOLEUM_ALCOVE_PAGE_SIZE, MAUSOLEUM_CABINET_REACH, MAUSOLEUM_CABINET_X, MAUSOLEUM_WALL_X, MAUSOLEUM_DLC_LABELS,
  MAUSOLEUM_CHRONICLES, MAUSOLEUM_GALLERIES, MAUSOLEUM_PHASE_LABELS, MAUSOLEUM_RITUAL_PHASES,
  canConsultMausoleum, canVisitMausoleumGallery, defaultMausoleumProgress, mausoleumAccess, mausoleumAlcoveEntries,
  atMausoleumWall, canReadMausoleumWall, hasReadMausoleumWall, mausoleumDlcState,
  launchMausoleumChronicle, mausoleumPlayerSignal, mausoleumReturnPosition, MAUSOLEUM_INSTALLED_CAMPAIGNS,
  recordMausoleumCabinetReading, recordMausoleumVisit, recordMausoleumWallVisit,
  type MausoleumChronicle, type MausoleumProgress, type MausoleumRitualPhase,
} from "./systems/mausoleum";
import { PREY_ROOT, hasPreyCampaigns, preyAdapter, preyCompleted, preySaveKey } from "./systems/preyMausoleum";
import {
  ARCHIVE_DLC_PACKS, ARCHIVE_DLC_ERROR_MESSAGE, ARCHIVE_DLC_RETURN_MESSAGE,
  archiveDlcAdapter, archiveDlcForChronicle, inspectArchiveDlcInstallation, isArchiveDlcMessage,
} from "./systems/archiveDlcMausoleum";
import styles from "./Mausoleum.module.css";
import { createHeldDirectionV94 } from "./systems/heldDirectionV94";
import { createPhaseClockV94 } from "./systems/phaseClockV94";
import { pageActivitySnapshotV94, serverPageActivityV94, subscribePageActivityV94 } from "./systems/pageActivityV94";

// Parent and child own separate keyboard event streams. Keep Tab inside this
// same-origin player without handling the embedded game's other controls.
function localPlayerDocument(frame: HTMLIFrameElement | null): Document | null {
  if (!frame) return null;
  try {
    const source = new URL(frame.src, window.location.href);
    if (source.origin !== window.location.origin || source.protocol !== window.location.protocol ||
        source.host !== window.location.host) return null;
    return frame.contentDocument;
  } catch { return null; }
}

function playerTabStops(doc: Document): HTMLElement[] {
  return Array.from(doc.querySelectorAll<HTMLElement>(
    'a[href], area[href], button, input, select, textarea, iframe, [tabindex], [contenteditable="true"]',
  )).filter(element => element.tabIndex >= 0 && !element.matches(":disabled") &&
    !element.closest("[hidden], [inert]") && element.getClientRects().length > 0 &&
    doc.defaultView?.getComputedStyle(element).visibility !== "hidden")
    .sort((left, right) => {
      const first = left.tabIndex > 0 ? left.tabIndex : Number.MAX_SAFE_INTEGER;
      const second = right.tabIndex > 0 ? right.tabIndex : Number.MAX_SAFE_INTEGER;
      return first - second;
    });
}

function CabinetTranscript({ chronicle, paused }: { chronicle: MausoleumChronicle; paused: boolean }) {
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [notice, setNotice] = useState("");
  const stopVoice = useCallback(() => {
    if (!utterance.current) return;
    utterance.current = null;
    window.speechSynthesis.cancel();
  }, []);
  useEffect(() => stopVoice, [stopVoice]);
  useEffect(() => {
    if (paused) stopVoice();
  }, [paused, stopVoice]);
  const speak = () => {
    if (paused) return;
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function") {
      setNotice("La lecture vocale est indisponible sur cet appareil. La transcription reste accessible.");
      return;
    }
    stopVoice();
    const voice = new SpeechSynthesisUtterance([chronicle.title, chronicle.era, chronicle.summary, ...chronicle.archive].join(". "));
    voice.lang = "fr-FR";
    const finish = () => {
      if (utterance.current === voice) utterance.current = null;
    };
    voice.onend = finish;
    voice.onerror = () => {
      if (utterance.current !== voice) return;
      finish();
      setNotice("La lecture vocale est indisponible sur cet appareil. La transcription reste accessible.");
    };
    utterance.current = voice;
    setNotice("");
    window.speechSynthesis.speak(voice);
  };
  return <>
    <h3>{chronicle.title}</h3>
    <p>{chronicle.era} · {chronicle.summary}</p>
    <ul>{chronicle.archive.map(entry => <li key={entry}>{entry}</li>)}</ul>
    <div className={styles.actions}>
      <button type="button" onClick={speak}>Lire à voix haute</button>
      <button type="button" onClick={stopVoice}>Arrêter la voix</button>
    </div>
    {notice && <p role="status">{notice}</p>}
  </>;
}

export default function Mausoleum({ save, suspended = false, source = "homeworld", onProgress, onExit, onSound, heritage, onLineage }: {
  save: SaveGame | null; suspended?: boolean; source?: "homeworld" | "menu";
  /** V152: niche des lignées et legs, fournie par la session de campagne. */
  heritage?: ReactNode;
  onLineage?(attempt: HeritageLineageAttemptV152): { ok: boolean; message: string };
  onProgress?(progress: MausoleumProgress): boolean; onExit(): void;
  onSound?(id: "select" | "mask-on" | "mask-off" | "scan"): void;
}) {
  const wornAppearance = useMemo(() => save ? resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance : undefined, [save]);
  const access = mausoleumAccess(save), progress = save?.homeworld.mausoleum ?? defaultMausoleumProgress();
  const [arrival] = useState(() => mausoleumReturnPosition(progress, save?.createdAt, source, access));
  const [gallery, setGallery] = useState(arrival?.gallery ?? "first"), [page, setPage] = useState(arrival?.page ?? 0);
  const [x, setX] = useState(arrival?.x ?? 90);
  const target = useRef(arrival?.x ?? 90), heldKeys = useRef(createHeldDirectionV94()), ritualClock = useRef(createPhaseClockV94());
  const pageActive = useSyncExternalStore(subscribePageActivityV94, pageActivitySnapshotV94, serverPageActivityV94);
  const paused = suspended || !pageActive;
  const [selected, setSelected] = useState<MausoleumChronicle | null>(null), [maskIndex, setMaskIndex] = useState(0), [phase, setPhase] = useState<MausoleumRitualPhase | null>(null), [notice, setNotice] = useState("");
  const [cabinetOpen, setCabinetOpen] = useState(false), [cabinetId, setCabinetId] = useState<string | null>(null);
  const [cinemaMaskHeld, setCinemaMaskHeld] = useState(false), [cinemaOpen, setCinemaOpen] = useState(false);
  const [playerUrl, setPlayerUrl] = useState<string | null>(null);
  const [preyInstalled, setPreyInstalled] = useState(false), [preyFinished, setPreyFinished] = useState(false);
  const [archiveInstalled, setArchiveInstalled] = useState<readonly string[]>([]);
  const [playerError, setPlayerError] = useState(false);
  const playerFrame = useRef<HTMLIFrameElement>(null), playerDialog = useRef<HTMLDialogElement>(null);
  const playerReturn = useRef<HTMLButtonElement>(null);
  const playerFocusCleanup = useRef<(() => void) | null>(null);
  const releasePlayerFocus = useCallback(() => {
    playerFocusCleanup.current?.();
    playerFocusCleanup.current = null;
  }, []);
  useEffect(() => releasePlayerFocus, [releasePlayerFocus]);
  const focusPlayerBoundary = useCallback((last: boolean) => {
    const frame = playerFrame.current, doc = localPlayerDocument(frame);
    const stops = doc ? playerTabStops(doc) : [];
    const target = last ? stops.at(-1) : stops[0];
    if (target) target.focus();
    else frame?.focus();
  }, []);
  const installPlayerFocus = useCallback(() => {
    releasePlayerFocus();
    const frame = playerFrame.current, doc = localPlayerDocument(frame);
    if (!doc) return;
    const onTab = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Tab" || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
          !playerDialog.current?.open || playerDialog.current.inert || playerFrame.current !== frame ||
          localPlayerDocument(frame) !== doc) return;
      const stops = playerTabStops(doc), active = doc.activeElement;
      if (stops.length === 0 || active === doc.body || active === doc.documentElement ||
          (event.shiftKey ? active === stops[0] : active === stops.at(-1))) {
        event.preventDefault();
        event.stopPropagation();
        playerReturn.current?.focus();
      }
    };
    doc.addEventListener("keydown", onTab);
    playerFocusCleanup.current = () => doc.removeEventListener("keydown", onTab);
  }, [releasePlayerFocus]);
  const launchPending = useRef(false);
  const owner = save?.createdAt;
  useEffect(() => {
    // Published web builds omit this local content. Avoid probing the remote sprite fallback.
    if (window.location.protocol !== "yautja:" && !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) &&
        process.env.NODE_ENV !== "development") return;
    const abort = new AbortController();
    fetch(PREY_ROOT + "installed.json", { signal: abort.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (!abort.signal.aborted) setPreyInstalled(hasPreyCampaigns(data)); })
      .catch(() => { if (!abort.signal.aborted) setPreyInstalled(false); });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { setPreyFinished(!!owner && preyCompleted(localStorage.getItem(preySaveKey(owner)))); }
      catch { setPreyFinished(false); }
    });
    return () => cancelAnimationFrame(frame);
  }, [owner, playerUrl]);
  useEffect(() => {
    // The local/PC packages use the same distribution boundary as PREY.
    if (window.location.protocol !== "yautja:" && !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) &&
        process.env.NODE_ENV !== "development") return;
    const abort = new AbortController();
    void Promise.all(ARCHIVE_DLC_PACKS.map(async pack =>
      await inspectArchiveDlcInstallation(pack, abort.signal) ? pack.id : null,
    )).then(ids => { if (!abort.signal.aborted) setArchiveInstalled(ids.filter((id): id is string => id !== null)); });
    return () => abort.abort();
  }, []);
  const adapters = useMemo(() => [
    ...MAUSOLEUM_INSTALLED_CAMPAIGNS,
    ...ARCHIVE_DLC_PACKS.filter(pack => archiveInstalled.includes(pack.id) && !MAUSOLEUM_INSTALLED_CAMPAIGNS.some(adapter => adapter.chronicleId === pack.chronicleId)).map(pack => archiveDlcAdapter(pack)),
    ...(preyInstalled ? [preyAdapter(preyFinished)] : []),
  ], [archiveInstalled, preyFinished, preyInstalled]);
  const [wallOpen, setWallOpen] = useState(false);
  const [lineageOpen, setLineageOpen] = useState(false);
  const activeDialog = !!selected || cabinetOpen || cinemaOpen || wallOpen || lineageOpen;
  const root = useRef<HTMLElement>(null), scene = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDivElement>(null), held = useRef(0), xRef = useRef(arrival?.x ?? 90), returnX = useRef(arrival?.x ?? 90), readArchive = useRef(false), trigger = useRef<HTMLElement | null>(null), progressRef = useRef(progress);
  useEffect(() => { progressRef.current = progress; }, [progress]);
  const stopMovement = useCallback(() => {
    heldKeys.current.reset(); held.current = 0; target.current = xRef.current;
  }, []);
  const resetPosition = useCallback((position: number) => {
    heldKeys.current.reset(); held.current = 0; target.current = position; xRef.current = position; setX(position);
  }, []);
  useEffect(() => { if (!paused && !activeDialog) scene.current?.focus(); }, [paused, activeDialog]);
  const entries = MAUSOLEUM_CHRONICLES.filter(entry => entry.gallery === gallery);
  const visible = mausoleumAlcoveEntries(gallery, page);
  const cabinetEntry = visible.find(entry => entry.id === cabinetId);
  const alcove = { galleryId: gallery, page }, wallAccess = canReadMausoleumWall(alcove, access);
  const wallRegistered = hasReadMausoleumWall(progress, alcove);
  const nearWall = atMausoleumWall({ ...alcove, actorX: x }, access);
  const heritageRecord = save?.heritageV152;
  const inheritance = useMemo(() => owner ? normalizeHeritageV152(heritageRecord, owner)?.inheritance : null, [heritageRecord, owner]);
  const lineageGallery = gallery === "lineage";
  const inquiry = useMemo(() => inheritance ? heritageLineageInquiryV152(inheritance) : null, [inheritance]);
  const field = useMemo(() => heritageFieldRouteV152(inheritance ?? null), [inheritance]);
  const nearLineage = lineageGallery && !!inquiry && heritageLineageNearV152(inquiry.id, x);
  const lineageMask = heritageMaskSrcV152(inheritance?.testament.maskId ?? null);
  const lineageTrophy = trophyWallVisualForDefinitionId(inheritance?.testament.provenance?.definitionId);
  const cinemaGallery = gallery === CINEMA_GALLERY_M058;
  const nearCinemaMask = cinemaGallery && canHandleCinemaMaskM058(access, x, "take");
  const nearCinemaCradle = cinemaGallery && cinemaMaskHeld && canHandleCinemaMaskM058(access, x, "place");
  const nearCabinet = visible.length > 0 && Math.abs(x - MAUSOLEUM_CABINET_X) <= MAUSOLEUM_CABINET_REACH;
  const positions = visible.map((_, index) => 180 + index * 270);
  const nearIndex = positions.findIndex(position => Math.abs(x - position) < 76), nearest = visible[nearIndex];
  const displayedMask = selected?.masks[maskIndex] ?? selected?.masks[0];
  const blocked = paused || activeDialog || !!phase;
  const persistVisit = useCallback((next: MausoleumProgress) => {
    if (JSON.stringify(next) === JSON.stringify(progressRef.current)) return true;
    let persisted = false;
    try { persisted = onProgress?.(next) === true; } catch { /* Preserve the visit for explicit retry. */ }
    if (!persisted) { setNotice("Consultation non enregistrée : sauvegarde indisponible. Aucun DLC ni trophée n’a été accordé."); return false; }
    progressRef.current = next; return true;
  }, [onProgress]);
  const saveVisit = useCallback((id: string, kind: "examined" | "consulted") => {
    const currentAccess = mausoleumAccess(save);
    if (currentAccess.preview) return true;
    return persistVisit(recordMausoleumVisit(progressRef.current, id, kind, currentAccess));
  }, [persistVisit, save]);
  const close = useCallback(() => {
    ritualClock.current.reset(); resetPosition(returnX.current);
    setSelected(null); setPhase(null); setCabinetOpen(false); setCabinetId(null); setCinemaOpen(false); setWallOpen(false); setLineageOpen(false); setNotice("");
    requestAnimationFrame(() => (trigger.current?.isConnected ? trigger.current : scene.current)?.focus());
  }, [resetPosition, setPhase]);
  const playerProtocol = selected ? adapters.find(item => item.chronicleId === selected.id)?.player : undefined;
  const playChronicle = async () => {
    if (!selected || !owner || paused || phase || playerUrl || launchPending.current) return;
    launchPending.current = true;
    setPlayerError(false);
    try {
    const result = await launchMausoleumChronicle(
      { ownerCreatedAt: owner, chronicleId: selected.id, galleryId: gallery, actorX: returnX.current, source }, access,
      ticket => persistVisit({ ...progressRef.current, lastCampaignReturn: ticket }), adapters,
    );
    if (result.started && result.playerUrl) setPlayerUrl(result.playerUrl);
    else if (!result.started) setNotice(result.reason ?? "Impossible de lancer la chronique.");
    } catch { setNotice("Le démarrage est indisponible. Le retour au piédestal reste conservé."); }
    finally { launchPending.current = false; }
  };
  const leavePlayer = useCallback(() => {
    releasePlayerFocus();
    setPlayerUrl(null);
    close();
  }, [close, releasePlayerFocus]);
  useEffect(() => {
    if (!playerUrl) return;
    const leave = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== playerFrame.current?.contentWindow) return;
      if (playerProtocol?.returnMessage && event.data === playerProtocol.returnMessage) leavePlayer();
      const pack = selected && !playerProtocol && archiveDlcForChronicle(selected.id);
      if (!pack || event.source !== playerFrame.current?.contentWindow) return;
      if (isArchiveDlcMessage(event.data, ARCHIVE_DLC_RETURN_MESSAGE, pack, owner)) leavePlayer();
      if (isArchiveDlcMessage(event.data, ARCHIVE_DLC_ERROR_MESSAGE, pack, owner)) setPlayerError(true);
    };
    window.addEventListener("message", leave);
    return () => window.removeEventListener("message", leave);
  }, [playerUrl, leavePlayer, selected, owner, playerProtocol]);
  const syncPlayerPause = useCallback(() => {
    const child = playerFrame.current?.contentWindow;
    if (!child || !selected) return;
    if (playerProtocol) {
      const signal = mausoleumPlayerSignal(selected.id, paused, playerProtocol);
      if (signal?.kind === "event") child.dispatchEvent(new CustomEvent(signal.type, { detail: signal.paused }));
      else if (signal) child.postMessage(signal.data, window.location.origin);
    } else if (archiveDlcForChronicle(selected.id)) {
      const bridge = (child as (Window & { YautjaArchiveHost?: { setPaused(value: boolean): void } }) | null)?.YautjaArchiveHost;
      bridge?.setPaused(paused);
    } else if (paused && selected) {
      child?.postMessage(`yautja:${selected.id}:suspend`, window.location.origin);
    }
  }, [paused, selected, playerProtocol]);
  useEffect(syncPlayerPause, [syncPlayerPause]);
  useEffect(() => {
    if (!playerUrl || suspended) return;
    const player = playerDialog.current;
    if (player && !player.open) player.showModal();
    return () => player?.close();
  }, [playerUrl, suspended]);
  const remove = useCallback(() => { if (paused || phase === "remove" || phase === "replace") return; if (phase) { ritualClock.current.pause(performance.now()); setPhase("remove"); } else close(); }, [phase, close, paused, setPhase]);
  const examine = () => {
    if (!nearest || blocked) return;
    trigger.current = document.activeElement as HTMLElement; returnX.current = x;
    stopMovement(); setMaskIndex(0); setSelected(nearest); setNotice("");
    saveVisit(nearest.id, "examined"); onSound?.("select");
  };
  const openCabinet = () => {
    if (blocked || !nearCabinet) return;
    trigger.current = document.activeElement as HTMLElement;
    returnX.current = xRef.current;
    stopMovement(); setCabinetId(null); setNotice(""); setCabinetOpen(true);
    onSound?.("select");
  };
  const openWall = () => {
    if (blocked || !atMausoleumWall({ ...alcove, actorX: xRef.current }, access)) return;
    trigger.current = document.activeElement as HTMLElement;
    returnX.current = xRef.current;
    stopMovement(); setNotice(""); setWallOpen(true);
    onSound?.("scan");
  };
  const fileWallVisit = () => {
    if (paused || !wallOpen) return;
    const visit = recordMausoleumWallVisit(progressRef.current, { ...alcove, actorX: xRef.current }, mausoleumAccess(save));
    if (visit && persistVisit(visit)) setNotice("Visite inscrite au Mur des Chasses.");
  };
  const handleCinemaMask = () => {
    if (blocked || !cinemaGallery || !canHandleCinemaMaskM058(access, xRef.current, "take")) return;
    stopMovement(); setCinemaMaskHeld(value => !value); onSound?.("select");
  };
  const placeCinemaMask = () => {
    if (blocked || !cinemaGallery || !cinemaMaskHeld || !canHandleCinemaMaskM058(access, xRef.current, "place")) return;
    trigger.current = document.activeElement as HTMLElement;
    returnX.current = xRef.current;
    stopMovement(); setCinemaMaskHeld(false); setCinemaOpen(true); onSound?.("select");
  };
  const approach = (position: number) => { stopMovement(); target.current = position; scene.current?.focus(); };
  const openLineage = () => {
    if (blocked || !lineageGallery || !inquiry || !heritageLineageNearV152(inquiry.id, xRef.current)) return;
    trigger.current = document.activeElement as HTMLElement;
    returnX.current = xRef.current;
    stopMovement();
    setNotice("");
    setLineageOpen(true);
    onSound?.("scan");
  };
  const answerLineage = (answer: string) => {
    if (paused || !lineageOpen || !inquiry || !onLineage) return;
    const result = onLineage({ post: inquiry.id, position: xRef.current, answer });
    if (result.ok) { onSound?.("select"); close(); }
    else setNotice(result.message);
  };
  const cinemaPrompt = nearCinemaCradle ? "Poser le masque au socle"
    : nearCinemaMask ? cinemaMaskHeld ? "Reposer le masque" : "Prendre le masque" : null;
  const interactCinema = () => {
    if (nearCinemaCradle) placeCinemaMask();
    else handleCinemaMask();
  };
  const fileCabinetReading = () => {
    if (paused || !cabinetOpen || !cabinetEntry) return;
    const next = recordMausoleumCabinetReading(
      progressRef.current, cabinetEntry.id, { galleryId: gallery, page, actorX: xRef.current }, mausoleumAccess(save),
    );
    if (!next) {
      setNotice("La lecture ne peut pas être inscrite. Vérifie l’accès à la galerie et la position du chasseur.");
      return;
    }
    if (persistVisit(next)) setNotice("Lecture inscrite au registre du mausolée.");
  };
  useEffect(() => {
    if (!activeDialog || playerUrl || paused) return;
    dialog.current?.focus();
  }, [activeDialog, playerUrl, paused]);
  useEffect(() => {
    if (blocked) return;
    let frame = 0, previous = 0;
    const tick = (now: number) => {
      const dt = Math.min(.05, previous ? (now - previous) / 1000 : 0); previous = now;
      const current = xRef.current, delta = target.current - current;
      const next = held.current ? Math.max(40, Math.min(860, current + held.current * dt * 270))
        : Math.abs(delta) < dt * 270 ? target.current : current + Math.sign(delta) * dt * 270;
      if (next !== current) { xRef.current = next; setX(next); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); stopMovement(); };
  }, [blocked, stopMovement]);
  useEffect(() => {
    const release = () => { stopMovement(); if (!pageActivitySnapshotV94()) ritualClock.current.pause(performance.now()); };
    window.addEventListener("blur", release); document.addEventListener("visibilitychange", release);
    return () => { window.removeEventListener("blur", release); document.removeEventListener("visibilitychange", release); };
  }, [stopMovement]);
  useEffect(() => {
    if (!phase || phase === "archive") { ritualClock.current.reset(); return; }
    if (paused) return;
    const clock = ritualClock.current;
    const timing = clock.resume(phase, phase === "boot" ? 1200 : 650, performance.now());
    if (timing.playSound && phase === "boot") onSound?.("mask-on");
    if (timing.playSound && phase === "remove") onSound?.("mask-off");
    const timeout = window.setTimeout(() => {
      if (!pageActivitySnapshotV94() || !clock.finish(phase, timing.token)) return;
      const index = MAUSOLEUM_RITUAL_PHASES.indexOf(phase);
      if (phase === "replace") { if (readArchive.current && selected && !saveVisit(selected.id, "consulted")) { setPhase("archive"); return; } close(); return; }
      const next = MAUSOLEUM_RITUAL_PHASES[index + 1];
      if (next === "archive") { readArchive.current = true; onSound?.("scan"); }
      setPhase(next);
    }, timing.remainingMs);
    return () => { clearTimeout(timeout); clock.pause(performance.now()); };
  }, [phase, paused, selected, saveVisit, close, onSound]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (blocked || event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const left = save ? matchesControlAction("hunt.moveLeft", event.nativeEvent, save.settings.controlBindings) : event.key === "ArrowLeft";
    const right = save ? matchesControlAction("hunt.moveRight", event.nativeEvent, save.settings.controlBindings) : event.key === "ArrowRight";
    if (left || right) {
      event.preventDefault();
      const code = controlKeyCodeFromInput(event.nativeEvent);
      if (code) held.current = heldKeys.current.press(code, left ? -1 : 1, event.repeat);
      if (held.current) target.current = xRef.current;
      return;
    }
    if (save ? matchesControlAction("hunt.interact", event.nativeEvent, save.settings.controlBindings) : event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) {
        if (lineageGallery) openLineage();
        else if (cinemaPrompt) interactCinema();
        else if (nearCabinet) openCabinet();
        else if (nearWall) openWall();
        else examine();
      }
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    const code = controlKeyCodeFromInput(event.nativeEvent);
    if (!code) return;
    const before = held.current;
    held.current = heldKeys.current.release(code);
    if (before && !held.current) target.current = xRef.current;
  };
  const isBack = (event: KeyboardEvent<HTMLElement>) => save
    ? matchesControlAction("hunt.pause", event.nativeEvent, save.settings.controlBindings)
    : event.key === "Escape";
  const onDialogKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (paused) return;
    if (isBack(event)) { event.preventDefault(); event.stopPropagation(); remove(); }
    if (event.key === "Tab") {
      const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []), first = buttons[0], last = buttons.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) { event.preventDefault(); first?.focus(); }
    }
  };
  const gamepadBack = useCallback(() => {
    if (paused) return;
    if (activeDialog) remove(); else onExit();
  }, [activeDialog, remove, onExit, paused]);
  useMenuGamepad(root, !paused && !playerUrl, `${gallery}:${page}:${selected?.id}:${phase}:${cabinetOpen}:${cabinetId}:${cinemaOpen}:${wallOpen}:${lineageOpen}:${inquiry?.chapter}`, gamepadBack);
  const galleryLabel = lineageGallery ? "Galerie des lignées" : MAUSOLEUM_GALLERIES.find(entry => entry.id === gallery)?.name;
  const interactLabel = save ? controlActionShortcut("hunt.interact", save.settings.controlBindings) : "Entrée";
  return <section className={styles.root} ref={root} data-mausoleum data-mausoleum-source={source} data-mausoleum-phase={phase ?? "visit"} data-mausoleum-visited={progress.visited === true} aria-labelledby="mausoleum-title" onKeyDown={event => { if (isBack(event) && !event.defaultPrevented && !activeDialog && !paused) { event.preventDefault(); event.stopPropagation(); onExit(); } }}>
    <header className={styles.header}><div><p>Archives du clan · reconstitutions</p><h1 id="mausoleum-title">Mausolée des Grandes Chasses</h1></div><button type="button" disabled={activeDialog || paused} onClick={onExit}>← {source === "menu" ? "Retour au menu" : "Retour à la cité"}</button></header>
    {source === "menu" && <nav className={styles.galleries} aria-label="Campagnes jouables" inert={activeDialog || paused}>
      <button type="button" data-launch-dlc="killer-of-killers" onClick={() => window.location.assign(KILLER_OF_KILLERS_URL)}>Jouer à Predator · Killer of Killers</button>
    </nav>}
    <nav className={styles.galleries} aria-label="Galeries du mausolée" inert={activeDialog || paused}>{MAUSOLEUM_GALLERIES.map(entry => {
      const allowed = canVisitMausoleumGallery(access, entry.id);
      return <button key={entry.id} type="button" aria-pressed={gallery === entry.id} disabled={!allowed} title={allowed ? entry.description : `Accès requis : ${entry.requiredRank}`} onClick={() => { setGallery(entry.id); setPage(0); setCinemaMaskHeld(false); resetPosition(90); }}>{entry.name}{!allowed ? ` · ${entry.requiredRank}` : ""}</button>;
    })}{inheritance && onLineage && <button type="button" data-lineage-gallery aria-pressed={lineageGallery}
      onClick={() => { setGallery("lineage"); setPage(0); setCinemaMaskHeld(false); resetPosition(90); }}>
      Galerie des lignées
    </button>}</nav>
    <div className={styles.scene} ref={scene} tabIndex={0} role="region" aria-label={`Galerie physique · ${galleryLabel}`} data-mausoleum-x={Math.round(x)} data-lineage-progress={lineageGallery ? inheritance?.lineageCompleted ?? 0 : undefined} onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={event => { if (event.target === event.currentTarget || !event.currentTarget.contains(event.relatedTarget as Node | null)) stopMovement(); }} inert={activeDialog || paused}>
      <img className={styles.hall} src="/game/homeworld/v56/mausoleum-hall.png" alt="" draggable={false} />
      {wallAccess && <div className={styles.museumLight} data-mausoleum-light={nearWall || wallOpen} aria-hidden="true" />}
      <div className={styles.wall}><span>{lineageGallery ? "GALERIE DES LIGNÉES" : "LE MUR DES CHASSES"}</span><p>{lineageGallery
        ? inheritance?.testament.legend.hunterName || "Chronique familiale"
        : cinemaGallery ? "L’éclaireur de Korthas" : entries.map(entry => entry.title).join(" · ") || "Archives temporelles · contenu à produire"}</p></div>
      {lineageGallery && HERITAGE_LINEAGE_POSTS_V152.map(post => {
        const completed = post.chapter <= (inheritance?.lineageCompleted ?? 0);
        const fieldReview = field?.stage === "observed" && post.id === inquiry?.id;
        const image = post.id === "niche" ? lineageMask : post.id === "catalogue" ? lineageTrophy?.runtimeUrl : null;
        return <button type="button" key={post.id} className={styles.pedestal} style={{ left: `${post.x / 9}%` }}
          data-lineage-post={post.id} data-lineage-post-completed={completed} disabled={post.id !== inquiry?.id}
          aria-label={`Approcher ${post.place}`} onClick={() => approach(post.x)}>
          <img className={styles.stone} src="/game/homeworld/v56/mask-pedestal.png" alt="" draggable={false} />
          {image && <span className={styles.masks}><img src={image} alt="" draggable={false} /></span>}
          <span className={styles.caption}><strong>{post.place}</strong><small>{fieldReview ? "Relevé à viser" : completed ? "Preuve inscrite" : post.title}</small></span>
        </button>;
      })}
      {wallAccess && <button type="button" className={styles.wallMarker} style={{ left: MAUSOLEUM_WALL_X / 9 + "%" }}
        data-mausoleum-wall data-wall-registered={wallRegistered} aria-label="Approcher le Mur des Chasses"
        onClick={() => approach(MAUSOLEUM_WALL_X)}>{wallRegistered ? "Visite inscrite" : "Registre de visite"}</button>}
      {visible.map((entry, index) => <button type="button" key={entry.id} className={styles.pedestal} style={{ left: `${positions[index] / 9}%` }} aria-label={`Approcher le piédestal ${entry.title}`} data-mausoleum-pedestal={entry.id} data-mausoleum-dlc={entry.id} data-dlc-state={mausoleumDlcState(entry.id, adapters)} onClick={() => approach(positions[index])}>
        <img className={styles.stone} src="/game/homeworld/v56/mask-pedestal.png" alt="" draggable={false} />
        <span className={styles.masks}>{entry.portrait && <img src={entry.portrait.src} alt={entry.portrait.alt} draggable={false} />}{entry.masks.map(item => item.src ? <img key={item.id} src={item.src} alt={item.name} draggable={false} data-mausoleum-mask={item.id} /> : <span className={styles.missingMask} key={item.id} title={item.note}>Archive scellée</span>)}</span>
        <span className={styles.caption}><strong>{entry.title}</strong><small>{MAUSOLEUM_DLC_LABELS[mausoleumDlcState(entry.id, adapters)]}</small>{progress.consultedIds.includes(entry.id) && <em>Dossier étudié</em>}</span>
      </button>)}
      {cinemaGallery && <>
        <button type="button" className={styles.pedestal} style={{ left: `${CINEMA_MASK_X_M058 / 9}%` }}
          aria-label="Approcher le masque de chronique" data-m058-mask
          onClick={() => approach(CINEMA_MASK_X_M058)}>
          <img className={styles.stone} src="/game/homeworld/v56/mask-pedestal.png" alt="" draggable={false} />
          <span className={styles.masks}>{!cinemaMaskHeld && <img src={PRESERVED_FERAL_GALLERY_V62.runtimeUrl}
            alt="Crâne du Ravin, masque de chronique du clan" draggable={false} />}</span>
          <span className={styles.caption}><strong>Crâne du Ravin</strong><small>{cinemaMaskHeld ? "Masque porté" : "Masque de chronique"}</small></span>
        </button>
        <button type="button" className={styles.pedestal} style={{ left: `${CINEMA_CRADLE_X_M058 / 9}%` }}
          aria-label="Approcher le socle de transition" data-m058-cradle
          onClick={() => approach(CINEMA_CRADLE_X_M058)}>
          <img className={styles.stone} src="/game/homeworld/v56/mask-pedestal.png" alt="" draggable={false} />
          <span className={styles.caption}><strong>Socle de transition</strong></span>
        </button>
      </>}
      {visible.length > 0 && <button type="button" className={styles.cabinet}
        style={{ left: `${MAUSOLEUM_CABINET_X / 9}%` }} data-mausoleum-cabinet
        aria-label="Approcher le casier d’archives"
        onClick={() => approach(MAUSOLEUM_CABINET_X)}>
        <span aria-hidden="true" className={styles.drawers} /><span>Casier</span>
      </button>}
      <span className={styles.actorAnchor} style={{ left: `${x / 9}%` }} data-mausoleum-actor><HomeworldModularHunter morphId={wornAppearance?.bodyMorphId ?? "classic"} dreadStyleId={wornAppearance?.dreadStyleId ?? "classic"} appearance={wornAppearance} className={styles.hunterBody} /></span>
      <div className={styles.prompt}>{lineageGallery
        ? inquiry && nearLineage ? <button type="button" data-lineage-interact onClick={openLineage}>{interactLabel} · {inquiry.title}</button>
          : <p>{inquiry ? `Approche le poste de ta quête · ${inquiry.place}`
            : field?.stage === "travel" ? `Piste attestée · ${field.planetName} · ${field.missionTitle}`
              : "Chronique de la lignée inscrite."}</p>
        : cinemaPrompt ? <button type="button" data-m058-item-action
        onClick={interactCinema}>{interactLabel} · {cinemaPrompt}</button>
        : cinemaGallery ? <p>{cinemaMaskHeld ? "Porte le masque jusqu’au socle." : "Approche le masque de chronique."}</p>
        : nearCabinet ? <button type="button" onClick={openCabinet}>{interactLabel} · Ouvrir le casier</button>
        : nearWall ? <button type="button" onClick={openWall}>{interactLabel} · Lire le Mur des Chasses</button>
        : nearest ? <button type="button" onClick={examine}>{interactLabel} · Examiner {nearest.title}</button>
        : <p>Approche un piédestal · {save ? `${controlActionShortcut("hunt.moveLeft", save.settings.controlBindings)} / ${controlActionShortcut("hunt.moveRight", save.settings.controlBindings)}` : "flèches"} ou toucher</p>}</div>
    </div>
    {lineageGallery ? <footer className={styles.footer} inert={activeDialog || paused}><p role="status">
      {field?.stage === "observed" ? "Relevé obtenu. Présente-le à l’archiviste."
        : inquiry ? `Mission ${inquiry.chapter}/3 · ${inquiry.title}`
          : field?.stage === "travel" ? `Rejoins ${field.planetName} par le briefing « ${field.missionTitle} » lorsque la campagne l’ouvre.`
            : field?.stage === "filed" ? "Le relevé de terrain est visé et joint à la chronique."
              : "3/3 · L’archiviste a inscrit le nom de ton ancêtre au registre."}
    </p></footer> : <footer className={styles.footer} inert={activeDialog || paused}><div><button type="button" disabled={page === 0} onClick={() => { setPage(value => value - 1); resetPosition(90); }}>← Alcôves</button><span>{galleryLabel} · {page + 1}/{Math.max(1, Math.ceil(entries.length / MAUSOLEUM_ALCOVE_PAGE_SIZE))}</span><button type="button" disabled={(page + 1) * MAUSOLEUM_ALCOVE_PAGE_SIZE >= entries.length} onClick={() => { setPage(value => value + 1); resetPosition(90); }}>Alcôves →</button></div><p>{access.preview ? "Visite du catalogue sans charger ni modifier une partie. Le rituel d’étude nécessite un chasseur Young Blood." : "Les études du dossier sont sauvegardées ; elles ne terminent jamais un DLC."}</p><small>Architecture et dispositif d’archives : interprétation originale du projet. Les reproductions visibles ne sont pas certifiées 1:1.</small></footer>}
    {heritage && <div inert={activeDialog || paused}>{heritage}</div>}
    {lineageOpen && inquiry && <div className={styles.backdrop} inert={paused}>
      <div className={styles.dossier} role="dialog" aria-modal="true" aria-labelledby="lineage-title"
        data-lineage-open={inquiry.id} ref={dialog} tabIndex={-1} onKeyDown={onDialogKey}>
        <p className={styles.eyebrow}>{field?.stage === "observed" ? "Retour de terrain" : `Mission ${inquiry.chapter}/3`} · {inquiry.place}</p>
        <h2 id="lineage-title">{inquiry.title}</h2>
        {inquiry.id === "niche" && lineageMask && <div className={styles.inspect}><img src={lineageMask} alt="Masque transmis par le legs" /></div>}
        {inquiry.id === "catalogue" && lineageTrophy && <div className={styles.inspect}><img src={lineageTrophy.runtimeUrl} alt={lineageTrophy.name} /></div>}
        <p>{inquiry.observation}</p>
        <p>{inquiry.prompt}</p>
        <div className={styles.actions}>{inquiry.choices.map(choice => <button type="button" key={choice.id}
          data-lineage-answer={choice.id} onClick={() => answerLineage(choice.id)}>{choice.label}</button>)}</div>
        {notice && <p role="status">{notice}</p>}
        <div className={styles.actions}><button type="button" onClick={close}>Retour dans la galerie</button></div>
      </div>
    </div>}
    {cinemaOpen && save && <div className={styles.backdrop} inert={paused}>
      <div className={styles.dossier} role="dialog" aria-modal="true" aria-labelledby="mausoleum-cinema-title"
        ref={dialog} tabIndex={-1} onKeyDown={onDialogKey}>
        <MausoleumCinemaM058 save={save} access={access} paused={paused} onClose={close} />
      </div>
    </div>}
    {wallOpen && <div className={styles.backdrop} inert={paused}>
      <div className={styles.dossier} role="dialog" aria-modal="true" aria-labelledby="mausoleum-wall-title"
        data-mausoleum-wall-open ref={dialog} tabIndex={-1} onKeyDown={onDialogKey}>
        <h2 id="mausoleum-wall-title">Mur des Chasses</h2>
        <p>{galleryLabel} · Alcôve {page + 1}</p>
        <dl className={styles.wallLedger}>
          {visible.map(entry => {
            const state = mausoleumDlcState(entry.id, adapters);
            return <div key={entry.id} data-wall-title={entry.id} data-dlc-state={state}>
              <dt>{entry.title}</dt>
              <dd>{MAUSOLEUM_DLC_LABELS[state]}{progress.consultedIds.includes(entry.id) && " · Dossier étudié"}</dd>
            </div>;
          })}
        </dl>
        <p role="status" aria-live="polite">{notice || (wallRegistered ? "Visite inscrite au Mur des Chasses." : "")}</p>
        <div className={styles.actions}>
          <button type="button" disabled={wallRegistered} onClick={fileWallVisit}>Inscrire la visite</button>
          <button type="button" onClick={close}>Revenir à la galerie</button>
        </div>
      </div>
    </div>}
    {cabinetOpen && <div className={styles.backdrop} inert={paused}>
      <div className={styles.dossier} role="dialog" aria-modal="true" aria-labelledby="mausoleum-cabinet-title"
        data-mausoleum-cabinet-open ref={dialog} tabIndex={-1} onKeyDown={onDialogKey}>
        <h2 id="mausoleum-cabinet-title">Casier d’archives</h2>
        <div className={styles.maskChoices} role="group" aria-label="Chroniques de cette alcôve">
          {visible.map(entry => <button type="button" key={entry.id} aria-pressed={cabinetId === entry.id}
            onClick={() => { setCabinetId(entry.id); setNotice(""); }}>
            {entry.title}{progress.cabinetReadIds?.includes(entry.id) && " · lecture inscrite"}
          </button>)}
        </div>
        {cabinetEntry && <>
          <CabinetTranscript key={cabinetEntry.id} chronicle={cabinetEntry} paused={paused} />
          {mausoleumDlcState(cabinetEntry.id, adapters) === "unavailable"
            ? <p className={styles.unavailable}>{cabinetEntry.unavailableReason}</p>
            : cabinetEntry.production === "standalone" && <p className={styles.unavailable}>Le lecteur des deux campagnes se trouve au piédestal de Badlands.</p>}
        </>}
        <p role="status" aria-live="polite">{notice}</p>
        <div className={styles.actions}>
          {cabinetEntry && <button type="button" disabled={!canConsultMausoleum(access, cabinetEntry.id)}
            onClick={fileCabinetReading}>Inscrire la lecture au registre</button>}
          <button type="button" onClick={close}>Fermer le casier</button>
        </div>
      </div>
    </div>}
    {selected && !playerUrl && <div className={styles.backdrop} inert={paused}><div className={styles.dossier} role="dialog" aria-modal="true" aria-labelledby="mausoleum-dossier-title" ref={dialog} tabIndex={-1} onKeyDown={onDialogKey}>
      <p className={styles.eyebrow}>{phase ? MAUSOLEUM_PHASE_LABELS[phase] : "EXAMINER LA CHASSE"}</p><h2 id="mausoleum-dossier-title">{selected.title}</h2>
      <div className={styles.inspect} data-ritual-pose={phase ?? "inspect"}>{displayedMask?.src ? <img src={displayedMask.src} alt={`${displayedMask.name} · reproduction d’étude`} draggable={false} style={{ animationPlayState: paused ? "paused" : "running" }} /> : selected.portrait ? <img src={selected.portrait.src} alt={selected.portrait.alt} draggable={false} /> : <p>{displayedMask?.note}</p>}</div>
      <p>{displayedMask && displayedMask.name + " · "}{selected.era}</p>
      {!phase && selected.masks.length > 1 && <div className={styles.maskChoices}>{selected.masks.map((item, index) => <button type="button" key={item.id} aria-pressed={maskIndex === index} onClick={() => setMaskIndex(index)}>{item.name}</button>)}</div>}
      {(!phase || phase === "archive") && <><p>{selected.summary}</p><ul>{selected.archive.map(value => <li key={value}>{value}</li>)}</ul><p className={styles.lore}>Données tactiques, capteurs, témoignages et scans peuvent servir à une reconstitution. Ton chasseur ne devient pas littéralement la proie. Ce dispositif de consultation est une adaptation du projet, pas une technologie déclarée canonique.</p>{mausoleumDlcState(selected.id, adapters) === "unavailable"
        ? <p className={styles.unavailable}>{selected.unavailableReason}</p>
        : selected.production === "standalone" && <p className={styles.unavailable}>{canConsultMausoleum(access, selected.id) ? "La progression des deux campagnes est enregistrée séparément pour ce chasseur."
          : "Avec un chasseur au rang Blooded, rends-toi au Mausolée depuis l’esplanade du monde natal, puis dans Grandes Chasses, deuxième alcôve."}</p>}</>}
      <p role="status" aria-live="polite">{notice}</p>{notice && <button type="button" onClick={close}>Quitter sans enregistrer cette consultation</button>}
      <div className={styles.actions}>{!phase ? <>{displayedMask && <button type="button" disabled={!displayedMask.src || !canConsultMausoleum(access, selected.id)} onClick={() => { readArchive.current = false; ritualClock.current.reset(); setPhase("take"); }}>Revêtir une reproduction d’étude</button>}{mausoleumDlcState(selected.id, adapters) === "unavailable"
          ? <button type="button" disabled title={selected.unavailableReason}>Lancer la chronique · non installée</button>
          : selected.id === KILLER_OF_KILLERS_ID && access.preview
            // Preview visitors cannot save a return ticket; they open the standalone Killer of Killers page instead.
            ? <button type="button" data-start-killer-of-killers disabled={paused} onClick={() => window.location.assign(KILLER_OF_KILLERS_URL)}>Jouer à {selected.title}</button>
            : <button type="button" disabled={!canConsultMausoleum(access, selected.id) || paused} data-launch-chronicle={selected.id} onClick={() => void playChronicle()}>Jouer à {selected.title}</button>}<button type="button" onClick={close}>Reposer / fermer</button></> : <button type="button" onClick={remove} disabled={phase === "remove" || phase === "replace"}>{phase === "archive" ? "Retirer le masque et revenir" : "Interrompre le rituel"}</button>}</div>
      {displayedMask && <p className={styles.lore}>Visualisation animée du masque en 2D. La cinématique corporelle de saisie et de port, ainsi que l’examen 3D, restent à produire.</p>}
      {!phase && displayedMask && !canConsultMausoleum(access, selected.id) && <p>Étude rituelle : rang Young Blood et galerie autorisée requis. La visite ne change jamais le rang.</p>}
    </div></div>}
    {selected && playerUrl && <dialog ref={playerDialog} className={styles.campaignPlayer} inert={suspended} aria-label={playerProtocol?.label ?? selected.title}
      data-chronicle-player={selected.id}
      onCancel={event => { event.preventDefault(); leavePlayer(); }}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === "Tab" && !event.defaultPrevented && !event.ctrlKey && !event.altKey && !event.metaKey && event.target === playerReturn.current) {
          event.preventDefault(); focusPlayerBoundary(event.shiftKey);
        }
      }}>
      <div className={styles.playerToolbar}><strong>{playerProtocol?.label ?? selected.title} · {selected.era}</strong>
        {playerProtocol?.hint && <small>{playerProtocol.hint}</small>}
        <button ref={playerReturn} type="button" onClick={leavePlayer}>Retour au piédestal</button>
      </div>
      {playerError && <p className={styles.playerError} role="alert">La chronique {selected.title} n’a pas pu démarrer. Tu peux revenir au piédestal.</p>}
      <iframe ref={playerFrame} src={playerUrl} title={playerProtocol?.frameTitle ?? selected.title}
        onError={() => { releasePlayerFocus(); setPlayerError(true); }} onLoad={() => {
          releasePlayerFocus();
          const frame = playerFrame.current;
          if (!frame) return;
          const { readySelector, readyGlobal } = playerProtocol ?? {};
          if ((readySelector && !frame.contentDocument?.querySelector(readySelector)) ||
              (readyGlobal && !(frame.contentWindow as unknown as Record<string, unknown> | null)?.[readyGlobal])) {
            setPlayerError(true); return;
          }
          const archive = !playerProtocol && archiveDlcForChronicle(selected.id);
          if (archive) {
            const doc = localPlayerDocument(frame);
            const bridge = (doc?.defaultView as (Window & { YautjaArchiveHost?: { id: string; version: string; owner: string; ready: boolean } }) | null)?.YautjaArchiveHost;
            if (!bridge?.ready || bridge.id !== archive.id || bridge.version !== archive.version || bridge.owner !== owner ||
                doc?.documentElement.dataset.archiveState !== "ready") { setPlayerError(true); return; }
          }
          installPlayerFocus();
          syncPlayerPause();
          frame.focus();
        }} />
    </dialog>}
  </section>;
}
