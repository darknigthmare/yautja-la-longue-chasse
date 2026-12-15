"use client";

import { useCallback, useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from "react";
import type { WarRulesV6 } from "./systems/clanWarBibleV6";
import {
  currentWarRtsObjectiveV234, warRtsObjectiveStatusV234,
  visibleWarRts25dEnemiesV234,
} from "./systems/clanWarRts25dV234";
import {
  warRtsLogisticsBalanceV235, type WarRtsPostV235,
} from "./systems/clanWarRtsLogisticsV235";
import {
  createWarRts25dV244, commandWarRts25dV244, stepWarRts25dV244,
  serializeWarRts25dV244, restoreWarRts25dV244, type WarRtsStateV244,
  warRtsMissionObjectivesV244, warRtsMissionTargetsV244, warRtsMissionContractV244, isWarRtsPhysicalMissionV244,
  warRtsUnitLevelV243, warRtsUnitAvailableV243, warRtsVisiblePointV243, type WarRtsLevelIdV239,
} from "./systems/clanWarRtsFieldMissionsV244";
import ClanWarRtsTacticsPanelV236, { type RtsPlanningV236, type RtsPlanningModeV236, type RtsBuildIdV236 } from "./ClanWarRtsTacticsPanelV236";
import { WAR_SOURCE_RTS_IDS_V129 } from "./systems/clanWarRtsSourceMissionsV129";
import {
  drawRts25dV234, drawRtsMinimapV234, rtsWorldToScreenV234, rtsScreenToWorldV234,
  rtsHitUnitV234, panRtsCameraV234, resetRtsPresentationV237, type RtsCameraV234, type FieldPointV234,
  type RtsDragV234, type RtsViewportV234,
} from "./clanWarRts25dRendererV234";
import ClanWarCombatSpriteV235 from "./ClanWarCombatSpriteV235";
import ClanWarRtsLogisticsPanelV235 from "./ClanWarRtsLogisticsPanelV235";
import ClanWarRtsMissionPanelV243 from "./ClanWarRtsMissionPanelV243";
import { GameAudio } from "./sound";
import type { SceneAudioPort, RecordedSceneAudioPort } from "./systems/sceneAudio";
import { RTS_ICE_CRACK_SOUND_V243, updateRtsIceSoundMemoryV243, type RtsIceSoundMemoryV243 } from "./systems/clanWarRtsIceAudioV243";
import { createRtsCheckpointStoreV238, type RtsCheckpointViewV238, type RtsCheckpointSlotV238, type RtsCheckpointIssueV238, type RtsCheckpointLockV238 } from "./systems/clanWarRtsCheckpointV238";
import styles from "./ClanWarRts25dV234.module.css";

type WarRts25dCommandV243 = Parameters<typeof commandWarRts25dV244>[1];
const STORAGE = "yautja.clan-war.rts25d.v244";
const PREVIOUS_STORAGE = ["yautja.clan-war.rts25d.v243", "yautja.clan-war.rts25d.v242", "yautja.clan-war.rts25d.v241", "yautja.clan-war.rts25d.v240", "yautja.clan-war.rts25d.v239", "yautja.clan-war.rts25d.v238", "yautja.clan-war.rts25d.v237", "yautja.clan-war.rts25d.v236", "yautja.clan-war.rts25d.v235", "yautja.clan-war.rts25d.v234"];
const bounded = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const timeLabel = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
type Formation = "line" | "wedge" | "column";
type Gesture = { start: FieldPointV234; last: FieldPointV234; mode: "select" | "pan" | "plan"; shifted: boolean; pointerId: number };
type MandateOutcome = WarRtsStateV244["phase"] | "legacy";
type MandateTrace = { id: string; source: string; outcome: MandateOutcome };
const outcomeLabels: Record<MandateOutcome, string> = {
  victory: "Victoire", retreat: "Repli", defeat: "Défaite", active: "Sortie entamée", legacy: "Anciennes règles",
};
const outcomeOrder = ["victory", "retreat", "defeat", "active", "legacy"] as const;
const noArchives: readonly RtsCheckpointSlotV238[] = [];

// These local records never apply campaign progress or award a second victory
// when an exported report also exists in the primary slot and several archives.
function mandateTrace(state: WarRtsStateV244): MandateTrace | null {
  if (state.time <= 0) return null;
  const id = state.mission.id, mode = warRtsMissionContractV244(state).mode;
  const current = mode === (isWarRtsPhysicalMissionV244(id) ? "physical" : "baseline");
  return { id, source: state.sourceSha, outcome: current ? state.phase : "legacy" };
}

function readMandateTraces(rules: WarRulesV6, slots: readonly RtsCheckpointSlotV238[]) {
  const traces: MandateTrace[] = [];
  const seen = new Set<string>();
  for (const { raw } of slots) {
    if (seen.has(raw)) continue;
    seen.add(raw);
    const state = restoreWarRts25dV244(raw, rules);
    const trace = state && mandateTrace(state);
    if (trace) traces.push(trace);
  }
  return traces;
}

interface MandatePickerProps {
  snapshot?: WarRtsStateV244;
  slot?: RtsCheckpointSlotV238 | null;
  archives?: readonly RtsCheckpointSlotV238[];
  reports?: readonly MandateTrace[];
  rules: WarRulesV6;
  currentId: string;
  missionChoice: string;
  saving: boolean;
  onSelect(id: string): void;
  onPrepare(id: string): void;
}

/** Read the public brief from the loaded workbook. Only confirmation prepares a new game. */
export function RtsMandatePickerV234({ rules, currentId, missionChoice, saving, onSelect, onPrepare,
  snapshot, slot, archives = noArchives, reports = [] }: MandatePickerProps) {
  const previewId = useId();
  const mandates = useMemo(() => new Map(rules.entries
    .filter(row => row.sheet === "Scénarios RTS")
    .map(row => [row.id, row] as const)), [rules.entries]);
  const selector = useRef<HTMLSelectElement>(null);
  const savedTraces = useMemo(() => readMandateTraces(rules, archives), [rules, archives]);
  const saved = useMemo(() => slot && readMandateTraces(rules, [slot])[0], [rules, slot]);
  const current = useMemo(() => snapshot && mandateTrace(snapshot), [snapshot]);
  const live = snapshot && current?.source === rules.metadata.sha256 && snapshot.mission.id === missionChoice
    ? warRtsMissionObjectivesV244(snapshot) : null;
  const outcomes = new Map<string, Set<MandateOutcome>>();
  for (const trace of [...savedTraces, ...reports, saved, current]) {
    if (!trace || trace.source !== rules.metadata.sha256 || !mandates.has(trace.id)) continue;
    const records = outcomes.get(trace.id) ?? new Set<MandateOutcome>();
    records.add(trace.outcome);
    outcomes.set(trace.id, records);
  }
  const known = WAR_SOURCE_RTS_IDS_V129.filter(id => mandates.has(id));
  const won = (id: string) => outcomes.get(id)?.has("victory") ?? false;
  const nextIndex = known.findIndex(id => id === missionChoice) + 1;
  const remaining = [...known.slice(nextIndex), ...known.slice(0, nextIndex)].filter(id => id !== missionChoice && !won(id));
  const retry = remaining.find(id => outcomes.get(id)?.has("retreat") || outcomes.get(id)?.has("defeat"));
  const show = (id: string) => { onSelect(id); selector.current?.focus(); };
  const labels = (id: string) => outcomeOrder.filter(key => outcomes.get(id)?.has(key)).map(key => outcomeLabels[key]);
  const victories = known.filter(won).length;
  const selected = mandates.get(missionChoice);
  const field = (column: "C" | "D" | "E" | "G" | "H") =>
    String(selected?.fields.find(item => item.column === column)?.value ?? "").trim();
  const mapId = field("C");
  const mapName = rules.entries.find(row => row.sheet === "Cartes des escarmouches" && row.id === mapId)?.title;
  const rank = field("D"), objective = field("E"), command = field("G"), supply = field("H");

  return <div className={styles.missionPicker}>
    <label>Choisir un mandat
      <select ref={selector} value={missionChoice} aria-describedby={previewId} onChange={event => onSelect(event.target.value)}>
        {WAR_SOURCE_RTS_IDS_V129.map(id => <option value={id} key={id} disabled={!mandates.has(id)}>
          {id} · {mandates.get(id)?.title ?? "Indisponible"}{isWarRtsPhysicalMissionV244(id) ? " · contrat physique" : " · objectifs génériques"}{outcomes.has(id) && " · " + labels(id)[0]}
        </option>)}
      </select>
    </label>
    <div className={styles.mandatePreview} id={previewId} role="status" aria-atomic="true" data-rts-mandate-preview={missionChoice}>
      {selected ? <>
        <strong>{selected.title}</strong>
        <span>{mapName ?? mapId}{rank && <> · Rang minimal {rank}</>}</span>
        <p>{objective}</p>
        <span>{command && <>{command} PC max.</>}{command && supply && " · "}{supply && <>Ravitaillement de départ {supply}</>}</span>
        <span className={styles.mandateOutcomes} data-rts-outcomes={missionChoice}>
          {outcomes.has(missionChoice) ? labels(missionChoice).join(" · ") : "Aucune trace de sortie conservée"}
          {live && snapshot && <span data-rts-live-progress> · {live.filter(entry => entry.completed).length} / {live.length} objectifs · {timeLabel(snapshot.time)}</span>}
        </span>
        {currentId !== missionChoice && <span className={styles.mandateCurrent}>Mandat en cours · {currentId}</span>}
      </> : "Mandat absent des règles chargées."}
    </div>
    <button type="button" disabled={saving || !selected} onClick={() => onPrepare(missionChoice)}>Préparer ce mandat</button>
    <div className={styles.mandateTrail}>
      <strong data-rts-victories={victories}>Mandats remportés · {victories} / {known.length}</strong>
      <span>La session, la position enregistrée et les archives lisibles témoignent de vos sorties. Les victoires sous d’anciennes règles restent à part.</span>
      <div>
        <button type="button" disabled={!remaining.length} onClick={() => show(remaining[0])}>Voir le suivant sans victoire</button>
        <button type="button" disabled={!retry} onClick={() => { if (retry) show(retry); }}>Voir un repli ou une défaite</button>
      </div>
    </div>
  </div>;
}

interface Props { rules: WarRulesV6; active?: boolean; onClose?: () => void; initialMissionId?: string; standalone?: boolean; createSceneAudio?: () => SceneAudioPort | RecordedSceneAudioPort | null }
function initialize(id: string, rules: WarRulesV6) { const state = createWarRts25dV244(id, rules); return { ...state, paused: true }; }
type CheckpointStoreV238 = ReturnType<typeof createRtsCheckpointStoreV238<WarRtsStateV244>>;
const checkpointMessages: Record<RtsCheckpointIssueV238, string> = {
  none: "Enregistrement automatique actif pour cette partie.",
  occupied: "Une position est déjà conservée. Reprenez-la, ou archivez-la avant d’enregistrer cette partie.",
  invalid: "La position conservée n’est pas lisible avec cette version. Vous pouvez l’exporter ; elle reste intacte.",
  conflict: "La position a changé dans un autre onglet. Reprenez-la ou conservez une archive avant de la remplacer.",
  unavailable: "L’enregistrement local est indisponible. Exportez votre partie pour la conserver.",
  "no-lock": "Ce navigateur ne permet pas l’enregistrement local protégé. Vous pouvez exporter et importer votre partie.",
  superseded: "L’enregistrement de la partie précédente a été annulé.",
};
function archiveLabel(key: string) {
  const match = key.split(".archive.").at(-1)?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})/);
  const version = key.match(/\.v(\d+)\.archive\./)?.[1];
  const date = match ? new Date(`${match[1]}T${match[2]}:${match[3]}:${match[4]}Z`).toLocaleString("fr-FR") : "Position archivée";
  return version ? `${date} · V${version}` : date;
}
function downloadCheckpoint(raw: string, label: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const link = document.createElement("a"); link.href = url; link.download = `${label}.json`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function knownPost(state: WarRtsStateV244, post: WarRtsPostV235) {
  return post.owner === "ally" || warRtsVisiblePointV243(state, post);
}
function hitLogisticsPost(point: FieldPointV234, state: WarRtsStateV244, camera: RtsCameraV234, viewport: RtsViewportV234) {
  if ((camera.level ?? 0) !== 0) return null;
  let closest: WarRtsPostV235 | null = null, best = Infinity;
  for (const post of state.logisticsV235.posts) {
    if (!knownPost(state, post)) continue;
    const projected = rtsWorldToScreenV234(post, state, camera, viewport);
    const distance = Math.hypot((point.x - projected.x) / .85, point.y - (projected.y - 20 * camera.zoom));
    if (distance < Math.max(26, 48 * camera.zoom) && distance < best) { closest = post; best = distance; }
  }
  return closest;
}
function hitMissionTarget(point: FieldPointV234, state: WarRtsStateV244, camera: RtsCameraV234, viewport: RtsViewportV234) {
  if (warRtsMissionContractV244(state).mode !== "physical") return null;
  const targets = warRtsMissionTargetsV244(state).filter(target => target.known);
  let closest: typeof targets[number] | null = null, best = Infinity;
  for (const target of targets) {
    const connection = target.kind === "connection" ? warRtsMissionContractV244(state).connections.find(item => item.id === target.id) : null;
    const endpoint = connection ? [connection.from, connection.to].find(item => item.level === (camera.level ?? 0)) : null;
    if ((endpoint?.level ?? target.level ?? 0) !== (camera.level ?? 0)) continue;
    const projected = rtsWorldToScreenV234(endpoint ?? target, state, camera, viewport);
    const distance = Math.hypot((point.x - projected.x) / .85, point.y - (projected.y - 17 * camera.zoom));
    if (distance < Math.max(25, 40 * camera.zoom) && distance < best) { closest = target; best = distance; }
  }
  return closest;
}

/** W3 mission source, continuous simulation and a dedicated checkpoint.
 * Campaign ownership and the historical command console keep their own stores. */
export default function ClanWarRts25dV234({ rules, active = true, onClose, initialMissionId = "W3-RTS01", standalone = false, createSceneAudio }: Props) {
  const [snapshot, setSnapshot] = useState(() => initialize(initialMissionId, rules));
  const stateRef = useRef(snapshot);
  const [selection, setSelection] = useState<string[]>([]);
  const selectionRef = useRef(new Set<string>());
  const [formation, setFormation] = useState<Formation>("wedge");
  const formationRef = useRef(formation);
  const [attackMove, setAttackMove] = useState(false);
  const attackRef = useRef(false);
  const [menu, setMenu] = useState<"briefing" | "pause" | null>("briefing");
  const menuRef = useRef(menu);
  const [missionChoice, setMissionChoice] = useState(initialMissionId);
  const [reports, setReports] = useState<MandateTrace[]>([]);
  const [feedback, setFeedback] = useState("Les détachements attendent votre signal.");
  const [saveNotice, setSaveNotice] = useState("");
  const [savedAvailable, setSavedAvailable] = useState(false);
  const rulesRef = useRef(rules);
  const checkpointRef = useRef<CheckpointStoreV238 | null>(null);
  const [checkpointView, setCheckpointView] = useState<RtsCheckpointViewV238 | null>(null);
  const [checkpointArchives, setCheckpointArchives] = useState<RtsCheckpointSlotV238[]>([]);
  const [archiveChoice, setArchiveChoice] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false), importInput = useRef<HTMLInputElement>(null), loadGeneration = useRef(0);
  const saveRef = useRef<(replace?: boolean) => Promise<boolean>>(async () => false);
  const [immersive, setImmersive] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [logisticsOpen, setLogisticsOpen] = useState(false);
  const logisticsRef = useRef(false);
  const [tacticsOpen, setTacticsOpen] = useState(false);
  const tacticsRef = useRef(false);
  const tacticsHost = useRef<HTMLDivElement>(null);
  const [missionOpen, setMissionOpen] = useState(false);
  const missionRef = useRef(false);
  const missionHost = useRef<HTMLDivElement>(null);
  const [missionTargetId, setMissionTargetId] = useState<string | null>(null);
  const [planning, setPlanning] = useState<RtsPlanningV236 | null>(null);
  const planningRef = useRef<RtsPlanningV236 | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const logisticsHost = useRef<HTMLDivElement>(null), dialogRef = useRef<HTMLElement>(null);
  const logisticsReturnFocus = useRef<HTMLElement | null>(null), immersiveReturnFocus = useRef<HTMLElement | null>(null);
  const identifier = useId().replace(/:/g, ""), controlsId = `rts-controls-${identifier}`, logisticsId = `rts-logistics-${identifier}`;
  const [groups, setGroups] = useState<Record<string, string[]>>({});
  const groupsRef = useRef(groups);
  const [help, setHelp] = useState(false);
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);
  const activeRef = useRef(active);
  const reducedRef = useRef(false);
  const [assetIssue, setAssetIssue] = useState("");
  const rootRef = useRef<HTMLElement>(null), canvasRef = useRef<HTMLCanvasElement>(null), miniRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<RtsViewportV234>({ width: 1200, height: 720 });
  const camera = useRef<RtsCameraV234>({ x: snapshot.terrain.start.x + 120, y: snapshot.terrain.start.y - 100, zoom: 1.05 });
  const [activeLevel, setActiveLevel] = useState<WarRtsLevelIdV239>(0);
  const selectionPlane = useRef<WarRtsLevelIdV239 | null>(null);
  const gesture = useRef<Gesture | null>(null), dragRef = useRef<RtsDragV234 | null>(null), pointerRef = useRef<FieldPointV234 | null>(null);
  const keys = useRef(new Set<string>());
  const lastPaint = useRef(0);
  const [zoomLabel, setZoomLabel] = useState(105);
  const [terrainSounds, setTerrainSounds] = useState(true);
  const terrainSoundsRef = useRef(true), standaloneRef = useRef(standalone), audioFactoryRef = useRef(createSceneAudio);
  const sceneAudioRef = useRef<SceneAudioPort | RecordedSceneAudioPort | null>(null);
  const ownedAudioRef = useRef<GameAudio | null>(null);
  const soundMemoryRef = useRef<RtsIceSoundMemoryV243 | null>(null);

  // Imperative callbacks and the frame loop observe committed React values.
  useLayoutEffect(() => {
    formationRef.current = formation; menuRef.current = menu; rulesRef.current = rules;
    logisticsRef.current = logisticsOpen; tacticsRef.current = tacticsOpen; missionRef.current = missionOpen;
    groupsRef.current = groups; activeRef.current = active;
    terrainSoundsRef.current = terrainSounds; standaloneRef.current = standalone; audioFactoryRef.current = createSceneAudio;
  }, [formation, menu, rules, logisticsOpen, tacticsOpen, missionOpen, groups, active, terrainSounds, standalone, createSceneAudio]);

  // The host owns the normal effects bus. Only an independently mounted field
  // creates its own engine, and only after a real pointer/keyboard gesture.
  const prepareSceneAudio = useCallback(() => {
    if (!activeRef.current || hiddenRef.current || !terrainSoundsRef.current) return;
    if (!sceneAudioRef.current) {
      if (audioFactoryRef.current) sceneAudioRef.current = audioFactoryRef.current();
      else if (standaloneRef.current) {
        ownedAudioRef.current ??= new GameAudio();
        sceneAudioRef.current = ownedAudioRef.current.createSceneAudio();
      }
    }
    sceneAudioRef.current?.unlock();
  }, []);
  useLayoutEffect(() => {
    if (!active || hidden || menu || snapshot.paused || snapshot.phase !== "active" || !terrainSounds) sceneAudioRef.current?.stop();
  }, [active, hidden, menu, snapshot.paused, snapshot.phase, terrainSounds]);
  useEffect(() => () => {
    sceneAudioRef.current?.dispose(); sceneAudioRef.current = null;
    ownedAudioRef.current?.dispose(); ownedAudioRef.current = null;
    soundMemoryRef.current = null;
  }, [createSceneAudio, standalone]);

  const setSelected = useCallback((ids: string[]) => {
    const live = new Set(stateRef.current.units.filter(u => u.side === "ally" && u.status === "active" && u.hp > 0).map(u => u.id));
    const next = [...new Set(ids)].filter(id => live.has(id)); selectionRef.current = new Set(next); setSelection(next);
    const levels = [...new Set(next.map(id => warRtsUnitLevelV243(stateRef.current, id)))];
    selectionPlane.current = levels.length === 1 ? levels[0] : null;
    if (levels.length === 1) { camera.current = { ...camera.current, level: levels[0] }; setActiveLevel(levels[0]); }
  }, []);
  function armAttack(enabled: boolean) { if (enabled) cancelPlanning(); attackRef.current = enabled; setAttackMove(enabled); }
  const updateSnapshot = useCallback((state: WarRtsStateV244) => { stateRef.current = state; setSnapshot(state); }, []);
  const command = useCallback((cmd: WarRts25dCommandV243) => {
    if (!activeRef.current || hiddenRef.current) return false;
    if ("postId" in cmd) {
      const post = stateRef.current.logisticsV235.posts.find(item => item.id === cmd.postId);
      if (!post || !knownPost(stateRef.current, post)) { setFeedback("Reconnaissez ce poste avant de lui affecter une formation."); return false; }
    }
    let order = cmd;
    if ("unitIds" in cmd) {
      const available = new Set(stateRef.current.units.filter(u => u.side === "ally" && u.hp > 0 && u.status === "active").map(u => u.id));
      const ids = cmd.unitIds.filter(id => available.has(id));
      if (!ids.length && cmd.kind !== "mission-action") { setFeedback("Sélectionnez un combattant apte."); return false; }
      order = { ...cmd, unitIds: ids };
    }
    const result = commandWarRts25dV244(stateRef.current, order);
    if (result.accepted) updateSnapshot(result.state);
    setFeedback(result.message); return result.accepted;
  }, [updateSnapshot]);
  function centerAt(point: FieldPointV234) {
    const state = stateRef.current;
    const unit = point.id ? state.units.find(unit => unit.id === point.id) : null;
    const requestedLevel = point.level ?? (unit ? warRtsUnitLevelV243(state, unit) : 0);
    const level = requestedLevel === 1 || requestedLevel === 2 ? requestedLevel : 0;
    camera.current = { ...camera.current, x: bounded(point.x, 0, state.terrain.width), y: bounded(point.y, 0, state.terrain.height), level };
    setActiveLevel(level);
  }
  function chooseLevel(level: WarRtsLevelIdV239) {
    const state = stateRef.current, plane = warRtsMissionContractV244(state).levels.find(item => item.id === level);
    if (!plane) return;
    cancelPlanning(); gesture.current = null; dragRef.current = null; keys.current.clear();
    camera.current = { ...camera.current, level }; setActiveLevel(level);
    setSelected([...selectionRef.current].filter(id => warRtsUnitLevelV243(state, id) === level && warRtsUnitAvailableV243(state, id)));
    setFeedback(`${plane.label} : les ordres de déplacement restent sur ce niveau. Utilisez une liaison pour changer de hauteur.`);
  }
  function focusSelection() {
    const selected = stateRef.current.units.filter(u => selectionRef.current.has(u.id) && u.hp > 0);
    if (selected.length) {
      const state = stateRef.current, first = selected.find(unit => warRtsUnitLevelV243(state, unit) === (camera.current.level ?? 0)) ?? selected[0];
      const level = warRtsUnitLevelV243(state, first), plane = selected.filter(unit => warRtsUnitLevelV243(state, unit) === level);
      centerAt({ x: plane.reduce((n, unit) => n + unit.x, 0) / plane.length, y: plane.reduce((n, unit) => n + unit.y, 0) / plane.length, level });
    }
    else centerAt(stateRef.current.terrain.start);
  }
  function focusObjective() {
    const state = stateRef.current;
    const objective = warRtsMissionObjectivesV244(state).find(item => !item.completed);
    const target = warRtsMissionTargetsV244(state).find(item => item.known && item.id === objective?.targetId);
    centerAt(target ?? (warRtsMissionContractV244(state).mode === "physical" ? warRtsMissionContractV244(state).extraction : currentWarRtsObjectiveV234(state) ?? state.terrain.extraction));
  }
  function choosePost(id: string) {
    const post = stateRef.current.logisticsV235.posts.find(item => item.id === id);
    if (!post || !knownPost(stateRef.current, post)) { setFeedback("Ce poste doit être reconnu avant d’être inspecté."); return; }
    setSelectedPostId(post.id);
  }
  function focusLogistics(point: FieldPointV234) {
    const state = stateRef.current;
    const post = state.logisticsV235.posts.find(item => item.x === point.x && item.y === point.y);
    const recordedCargo = state.logisticsV235.drops.some(item => item.x === point.x && item.y === point.y);
    if (post && !knownPost(state, post) && !recordedCargo) { setFeedback("Ce poste se trouve hors de votre champ de reconnaissance."); return; }
    // Dropped cargo came from our own carriers: its recorded location is known.
    centerAt(point);
  }
  function openLogistics(postId?: string) {
    if (!activeRef.current || hiddenRef.current || menuRef.current) return;
    if (postId) choosePost(postId);
    logisticsReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setLogisticsOpen(true); setTacticsOpen(false); setMissionOpen(false); cancelPlanning(); setHelp(false); armAttack(false); keys.current.clear();
  }
  function closeLogistics() {
    setLogisticsOpen(false);
    const previous = logisticsReturnFocus.current;
    if (previous?.isConnected) previous.focus({ preventScroll: true }); else canvasRef.current?.focus();
  }
  function updatePlanning(next: RtsPlanningV236 | null) { planningRef.current = next; setPlanning(next); }
  function cancelPlanning() { updatePlanning(null); if (gesture.current?.mode === "plan") gesture.current = null; }
  function closeTactics() { setTacticsOpen(false); canvasRef.current?.focus(); }
  function openTactics() {
    if (!activeRef.current || hiddenRef.current || menuRef.current) return;
    setTacticsOpen(true); setLogisticsOpen(false); setMissionOpen(false); setHelp(false); cancelPlanning(); armAttack(false); keys.current.clear();
  }
  function closeMission() { setMissionOpen(false); canvasRef.current?.focus(); }
  function openMission(targetId?: string) {
    if (!activeRef.current || hiddenRef.current || menuRef.current) return;
    setMissionTargetId(targetId ?? null); setMissionOpen(true); setLogisticsOpen(false); setTacticsOpen(false);
    setHelp(false); cancelPlanning(); armAttack(false); keys.current.clear();
  }
  function interactWithMission() {
    if (warRtsMissionContractV244(stateRef.current).mode === "physical") openMission();
    else command({ kind: "interact", unitIds: [...selectionRef.current] });
  }
  function startPlanning(kind: RtsPlanningModeV236, structureId?: RtsBuildIdV236) {
    const first = stateRef.current.units.find(unit => selectionRef.current.has(unit.id) && unit.side === "ally" && unit.hp > 0 && warRtsUnitAvailableV243(stateRef.current, unit));
    if (!first) { setFeedback("Sélectionnez les chasseurs qui exécuteront cet ordre."); return; }
    if ([...selectionRef.current].some(id => warRtsUnitLevelV243(stateRef.current, id) !== (camera.current.level ?? 0))) { setFeedback("Choisissez un détachement sur le niveau affiché pour préparer son déplacement."); return; }
    if (kind === "build-structure" && (camera.current.level ?? 0) > 0) { setFeedback("Les ouvrages de terrain se montent au sol. Rejoignez un accès pour redescendre les constructeurs."); return; }
    armAttack(false); setTacticsOpen(false); setLogisticsOpen(false); setMissionOpen(false); setHelp(false); keys.current.clear();
    updatePlanning({ kind, structureId, points: [], facing: first.facing });
    setFeedback(kind === "patrol" ? "Patrouille : choisissez le premier point, puis le second." : kind === "build-structure" ? "Choisissez un emplacement libre. R tourne l’ouvrage ; Échap annule." : "Cliquez sur la position, puis glissez pour orienter le détachement.");
    canvasRef.current?.focus();
  }
  function placePlan(point: FieldPointV234) {
    const plan = planningRef.current; if (!plan) return;
    const ids = [...selectionRef.current], world = rtsScreenToWorldV234(point, stateRef.current, camera.current, viewportRef.current);
    if (plan.kind === "patrol") {
      if (!plan.points.length) { updatePlanning({ ...plan, points: [world] }); setFeedback("Premier repère posé. Choisissez le second pour lancer la patrouille."); return; }
      if (command({ kind: "patrol", unitIds: ids, points: [...plan.points, world], formation: formationRef.current, facing: plan.facing })) cancelPlanning();
    } else if (plan.kind === "build-structure" && plan.structureId) {
      if (command({ kind: "build-structure", structureId: plan.structureId, point: world, facing: plan.facing, unitIds: ids })) cancelPlanning();
    } else if (plan.kind === "formation" || plan.kind === "guard-position") {
      if (command({ kind: plan.kind, point: plan.anchor ?? world, facing: plan.facing, formation: formationRef.current, unitIds: ids })) cancelPlanning();
    }
  }
  function rotatePlanning(reverse = false) { const plan = planningRef.current; if (plan) updatePlanning({ ...plan, facing: Math.atan2(Math.sin(plan.facing + (reverse ? -1 : 1) * Math.PI / 4), Math.cos(plan.facing + (reverse ? -1 : 1) * Math.PI / 4)) }); }
  async function toggleImmersive() {
    if (standalone) {
      try {
        if (document.fullscreenElement === rootRef.current) await document.exitFullscreen();
        else await rootRef.current?.requestFullscreen();
      } catch { setFeedback("Le plein écran du navigateur est indisponible ; le terrain occupe déjà toute la fenêtre."); }
      return;
    }
    if (!immersive) immersiveReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setImmersive(value => !value);
    if (immersive) immersiveReturnFocus.current?.focus({ preventScroll: true });
    else requestAnimationFrame(() => canvasRef.current?.focus());
  }
  const checkpointStore = useCallback(() => {
    if (!checkpointRef.current) {
      const lock: RtsCheckpointLockV238 | undefined = navigator.locks?.request
        ? (name, work) => navigator.locks.request(name, { mode: "exclusive" }, () => work()) : undefined;
      checkpointRef.current = createRtsCheckpointStoreV238({
        storage: localStorage, key: STORAGE, previousKeys: PREVIOUS_STORAGE,
        decode: raw => restoreWarRts25dV244(raw, rulesRef.current), lock,
        archiveId: () => `${new Date().toISOString().replaceAll(":", "-")}-${crypto.randomUUID()}`,
      });
    }
    return checkpointRef.current;
  }, []);
  const refreshCheckpoint = useCallback(() => {
    try {
      const store = checkpointStore(), view = store.inspect();
      setCheckpointView(view); setSavedAvailable(view.readable);
      const archives = store.archives();
      setCheckpointArchives(previous => previous.length === archives.length && previous.every((slot, index) =>
        slot.key === archives[index].key && slot.raw === archives[index].raw) ? previous : archives);
      return view;
    } catch { setCheckpointArchives([]); setSavedAvailable(false);
      setCheckpointView({ slot: null, readable: false, canWrite: false, automatic: false, issue: "unavailable" }); setSaveNotice(checkpointMessages.unavailable); return null; }
  }, [checkpointStore]);
  function startCheckpointSession() {
    try { checkpointStore().startNew(); } catch { /* Local storage must not block playing or importing. */ }
    return refreshCheckpoint();
  }
  async function save(replace = false) {
    if (savingRef.current || !activeRef.current) return false;
    savingRef.current = true; setSaving(true);
    try {
      const result = await checkpointStore().write(serializeWarRts25dV244(stateRef.current), replace);
      refreshCheckpoint();
      setSaveNotice(result.saved ? result.archivedKey ? "Ancienne position archivée ; cette partie est enregistrée." : "Position, objets, passages et personnes enregistrés." : checkpointMessages[result.issue]);
      return result.saved;
    } catch { setSaveNotice(checkpointMessages.unavailable); return false; }
    finally { savingRef.current = false; setSaving(false); }
  }
  useLayoutEffect(() => { saveRef.current = save; });
  function exportCurrent() {
    try { downloadCheckpoint(serializeWarRts25dV244(stateRef.current), `yautja-rts-${stateRef.current.mission.id.toLowerCase()}-v${stateRef.current.missionV244 ? "244" : "243"}`); }
    catch { setSaveNotice("La position courante ne peut pas être exportée."); }
  }
  function exportStored(slot?: RtsCheckpointSlotV238) {
    const stored = slot ?? refreshCheckpoint()?.slot;
    if (stored) downloadCheckpoint(stored.raw, `yautja-rts-position-conservee-${new Date().toISOString().slice(0, 10)}`);
  }
  // A quick restart can precede the next automatic save. Retain only the
  // distinct outcomes seen in this session, never a copy of a battle.
  function rememberReport() {
    if (stateRef.current.phase === "active") return;
    const report = mandateTrace(stateRef.current);
    if (!report) return;
    setReports(previous => {
      const sameRules = previous.filter(item => item.source === report.source);
      if (sameRules.some(item => item.id === report.id && item.outcome === report.outcome)) return previous;
      return [...sameRules, report];
    });
  }
  function applyResumed(state: WarRtsStateV244, notice: string) {
    rememberReport();
    loadGeneration.current++;
    resetRtsPresentationV237(canvasRef.current);
    updateSnapshot({ ...state, paused: true }); setSelected(state.units.filter(u => u.side === "ally" && u.hp > 0 && u.status === "active" && warRtsUnitAvailableV243(state, u) && warRtsUnitLevelV243(state, u) === 0).map(u => u.id));
    setMissionChoice(state.mission.id); setMenu(state.phase === "active" ? "pause" : null); setLogisticsOpen(false); setTacticsOpen(false); setMissionOpen(false); setMissionTargetId(null); cancelPlanning(); setSelectedPostId(null); setGroups({});
    armAttack(false); setSaveNotice(notice);
    const unit = state.units.find(u => u.side === "ally" && u.status === "active"); centerAt(unit ?? state.terrain.start);
  }
  async function importCheckpoint(file: File | undefined) {
    if (!file) return;
    const request = ++loadGeneration.current;
    if (file.size > 2 * 1024 * 1024) { setSaveNotice("Ce fichier dépasse la taille d’une position RTS prise en charge."); return; }
    try {
      const raw = await file.text();
      if (request !== loadGeneration.current) return;
      const state = restoreWarRts25dV244(raw, rulesRef.current);
      if (!state) { setSaveNotice("Ce fichier ne correspond pas à une position valide pour les règles chargées."); return; }
      startCheckpointSession();
      applyResumed(state, "Position importée en pause. Les positions et archives locales sont conservées.");
    } catch { if (request === loadGeneration.current) setSaveNotice("Ce fichier n’a pas pu être lu. La partie courante reste disponible."); }
  }
  function restart(id: string) {
    loadGeneration.current++;
    try {
      const state = initialize(id, rules); rememberReport(); startCheckpointSession(); setSaveNotice(""); resetRtsPresentationV237(canvasRef.current); updateSnapshot(state); setSelected([]); setGroups({});
      setLogisticsOpen(false); setTacticsOpen(false); setMissionOpen(false); setMissionTargetId(null); cancelPlanning(); setSelectedPostId(null);
      camera.current = { x: state.terrain.start.x + 100, y: state.terrain.start.y - 80, zoom: 1.05, level: 0 };
      setActiveLevel(0); setZoomLabel(105); armAttack(false); setMissionChoice(id); setFeedback("Les détachements sont en place. Donnez le signal du départ."); setMenu("briefing");
    } catch { setFeedback("Ce mandat ne peut pas être ouvert avec les règles chargées."); }
  }
  function resumeSaved() {
    loadGeneration.current++;
    try {
      const state = checkpointStore().resume(); refreshCheckpoint();
      if (!state) { setSaveNotice("Cette position ne peut pas être reprise avec les règles actuelles ; ses données restent conservées."); return; }
      applyResumed(state, state.phase === "active" ? "Position reprise en pause. Les identités et réserves enregistrées sont conservées." : "Rapport du mandat repris.");
    } catch { setSaveNotice(checkpointMessages.unavailable); }
  }
  async function returnToClan() {
    if (!onClose) return;
    loadGeneration.current++;
    if (stateRef.current.time > 0 && !await save()) {
      command({ kind: "pause", paused: true }); setMenu("pause");
      return;
    }
    onClose();
  }
  function deploy() {
    // A newer decision to play takes precedence over a delayed file read.
    loadGeneration.current++;
    command({ kind: "pause", paused: false }); setMenu(null); setHelp(false);
    if (!selectionRef.current.size) setSelected(stateRef.current.units.filter(u => u.side === "ally" && u.status === "active" && warRtsUnitAvailableV243(stateRef.current, u) && warRtsUnitLevelV243(stateRef.current, u) === 0).map(u => u.id));
    canvasRef.current?.focus();
  }
  function togglePause() {
    loadGeneration.current++;
    const paused = !stateRef.current.paused;
    command({ kind: "pause", paused }); if (!paused) setMenu(null);
  }
  function openPause() { command({ kind: "pause", paused: true }); setMenu("pause"); setLogisticsOpen(false); setTacticsOpen(false); setMissionOpen(false); cancelPlanning(); keys.current.clear(); }
  function setZoom(value: number, anchor?: FieldPointV234) {
    const state = stateRef.current, view = viewportRef.current, old = camera.current;
    const point = anchor ?? { x: view.width / 2, y: view.height / 2 };
    const before = rtsScreenToWorldV234(point, state, old, view);
    const next = { ...old, zoom: bounded(value, .4, 2.4) };
    // Camera elevation changes while the anchor is corrected. Iterate the
    // inverse so the terrain under the pointer stays fixed on a slope.
    for (let i = 0; i < 4; i++) {
      const after = rtsScreenToWorldV234(point, state, next, view);
      next.x = bounded(next.x + before.x - after.x, 0, state.terrain.width);
      next.y = bounded(next.y + before.y - after.y, 0, state.terrain.height);
    }
    camera.current = next;
    setZoomLabel(Math.round(next.zoom * 100));
  }
  function atCanvas(event: { clientX: number; clientY: number }): FieldPointV234 {
    const box = canvasRef.current!.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top };
  }
  function issueAt(point: FieldPointV234, queued: boolean) {
    const state = stateRef.current, ids = [...selectionRef.current];
    if (!ids.length) { setFeedback("Sélectionnez un combattant ou un détachement."); return; }
    if (ids.some(id => warRtsUnitLevelV243(state, id) !== (camera.current.level ?? 0))) { setFeedback("Sélectionnez les combattants du niveau affiché avant de donner un ordre sur le terrain."); return; }
    const enemy = rtsHitUnitV234(point, state, camera.current, viewportRef.current, "enemy");
    if (enemy) command({ kind: "attack", unitIds: ids, targetId: enemy.id, queued });
    else command({ kind: attackRef.current ? "attack-move" : "move", unitIds: ids, point: rtsScreenToWorldV234(point, state, camera.current, viewportRef.current), formation: formationRef.current, queued });
    armAttack(false);
  }
  function pointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!active || hiddenRef.current || menuRef.current || stateRef.current.phase !== "active") return;
    const p = atCanvas(event); pointerRef.current = p; event.currentTarget.focus();
    const plan = planningRef.current;
    if (plan && event.button === 2) { event.preventDefault(); cancelPlanning(); setFeedback("Ordre de placement annulé."); return; }
    if (plan && event.button === 0) {
      if (plan.kind === "patrol" || plan.kind === "build-structure") { placePlan(p); return; }
      updatePlanning({ ...plan, anchor: rtsScreenToWorldV234(p, stateRef.current, camera.current, viewportRef.current) });
      gesture.current = { start: p, last: p, mode: "plan", shifted: event.shiftKey, pointerId: event.pointerId };
      event.currentTarget.setPointerCapture(event.pointerId); return;
    }
    if (event.button === 2) { event.preventDefault(); issueAt(p, event.shiftKey); return; }
    if (event.button !== 0 && event.button !== 1) return;
    gesture.current = { start: p, last: p, mode: event.button === 1 || event.altKey ? "pan" : "select", shifted: event.shiftKey, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const p = atCanvas(event); pointerRef.current = p;
    const current = gesture.current; if (!current) return;
    if (current.mode === "plan" && planningRef.current?.anchor) {
      const plan = planningRef.current, anchor = plan.anchor!;
      const world = rtsScreenToWorldV234(p, stateRef.current, camera.current, viewportRef.current);
      if (Math.hypot(p.x - current.start.x, p.y - current.start.y) > 5) updatePlanning({ ...plan, facing: Math.atan2(world.y - anchor.y, world.x - anchor.x) });
    } else if (current.mode === "pan") camera.current = panRtsCameraV234(camera.current, (current.last.x - p.x) / camera.current.zoom, (current.last.y - p.y) / camera.current.zoom, stateRef.current);
    else if (Math.hypot(p.x - current.start.x, p.y - current.start.y) > 7) dragRef.current = { start: current.start, end: p };
    current.last = p;
  }
  function pointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    const current = gesture.current; if (!current || event.pointerId !== current.pointerId) return;
    const point = atCanvas(event), drag = dragRef.current; gesture.current = null; dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (current.mode === "pan" || !activeRef.current || hiddenRef.current || menuRef.current || stateRef.current.phase !== "active") return;
    if (current.mode === "plan") { placePlan(point); return; }
    const state = stateRef.current;
    if (drag) {
      const x1 = Math.min(drag.start.x, drag.end.x), x2 = Math.max(drag.start.x, drag.end.x), y1 = Math.min(drag.start.y, drag.end.y), y2 = Math.max(drag.start.y, drag.end.y);
      const inside = state.units.filter(u => { if (u.side !== "ally" || !warRtsUnitAvailableV243(state, u) || warRtsUnitLevelV243(state, u) !== (camera.current.level ?? 0)) return false; const p = rtsWorldToScreenV234(u, state, camera.current, viewportRef.current); return p.x >= x1 && p.x <= x2 && p.y - 24 * camera.current.zoom >= y1 && p.y - 24 * camera.current.zoom <= y2; }).map(u => u.id);
      setSelected(current.shifted ? [...selectionRef.current, ...inside] : inside); return;
    }
    const unit = rtsHitUnitV234(point, state, camera.current, viewportRef.current, "ally");
    if (unit && !attackRef.current) setSelected(current.shifted ? selectionRef.current.has(unit.id) ? [...selectionRef.current].filter(id => id !== unit.id) : [...selectionRef.current, unit.id] : [unit.id]);
    else {
      const enemy = rtsHitUnitV234(point, state, camera.current, viewportRef.current, "enemy");
      const target = !attackRef.current && !enemy ? hitMissionTarget(point, state, camera.current, viewportRef.current) : null;
      const post = !attackRef.current && !enemy ? hitLogisticsPost(point, state, camera.current, viewportRef.current) : null;
      if (target) { openMission(target.id); setFeedback(`${target.label} : choisissez une action avec les opérateurs sélectionnés.`); }
      else if (post) { openLogistics(post.id); setFeedback(`${post.name} sélectionné. Affectez les chasseurs depuis la logistique.`); }
      else issueAt(point, current.shifted);
    }
  }
  function chooseSquad(ids: string[], add: boolean) { setSelected(add ? [...selectionRef.current, ...ids] : ids); canvasRef.current?.focus(); }
  function groupKey(key: string, record: boolean) {
    if (record) { if (selectionRef.current.size) { const next = { ...groupsRef.current, [key]: [...selectionRef.current] }; groupsRef.current = next; setGroups(next); setFeedback(`Groupe ${key} affecté.`); } }
    else if (groupsRef.current[key]) { setSelected(groupsRef.current[key]); setFeedback(`Groupe ${key} sélectionné.`); }
  }
  function keyboard(event: React.KeyboardEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (event.nativeEvent.isComposing || !active) return;
    const key = event.key.toLowerCase();
    const modal = menuRef.current !== null || stateRef.current.phase !== "active";
    const scope = modal ? dialogRef.current : immersive || nativeFullscreen ? rootRef.current : null;
    if (key === "tab" && scope) {
      const controls = [...scope.querySelectorAll<HTMLElement>("button:not(:disabled),select:not(:disabled),a[href],input:not(:disabled),[tabindex='0']")]
        .filter(element => element.getClientRects().length > 0);
      const first = controls[0], last = controls[controls.length - 1];
      if (first && last && (event.shiftKey && (document.activeElement === first || !scope.contains(document.activeElement))
        || !event.shiftKey && (document.activeElement === last || !scope.contains(document.activeElement)))) {
        event.preventDefault(); (event.shiftKey ? last : first).focus();
      }
      return;
    }
    if (target.closest("input,select,textarea,[contenteditable=true]")) return;
    if (key === "escape") {
      event.preventDefault(); event.stopPropagation();
      if (planningRef.current) { cancelPlanning(); setFeedback("Ordre de placement annulé."); }
      else if (missionRef.current) closeMission();
      else if (tacticsRef.current) closeTactics();
      else if (logisticsRef.current) closeLogistics();
      else if (help) setHelp(false);
      else if (menuRef.current === "pause" && stateRef.current.phase === "active") deploy();
      else if (!menuRef.current && stateRef.current.phase === "active") openPause();
      return;
    }
    if (modal) return;
    const groupDigit = /^Digit[1-9]$/.test(event.code) ? event.code.slice(5) : /^[1-9]$/.test(key) ? key : null;
    if (groupDigit) { event.preventDefault(); event.stopPropagation(); groupKey(groupDigit, event.ctrlKey || event.metaKey); return; }
    if (key === " " && !target.closest("button")) { event.preventDefault(); togglePause(); return; }
    if (target.closest("button")) return;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "z", "q", "s", "d", "w"].includes(key)) { event.preventDefault(); event.stopPropagation(); keys.current.add(key); return; }
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (["a", "e", "h", "x", "f", "home", "c", "l", "p", "g", "t", "b", "r", "m"].includes(key)) { event.preventDefault(); event.stopPropagation(); }
    if (key === "m") { if (missionRef.current) closeMission(); else openMission(); }
    if (key === "p") startPlanning("patrol");
    if (key === "g") startPlanning("guard-position");
    if (key === "t" || key === "b") { if (tacticsRef.current) closeTactics(); else openTactics(); }
    if (key === "r") rotatePlanning(event.shiftKey);
    if (key === "a") armAttack(!attackRef.current);
    if (key === "e") interactWithMission();
    if (key === "h") command({ kind: "hold", unitIds: [...selectionRef.current] });
    if (key === "x") command({ kind: "stop", unitIds: [...selectionRef.current] });
    if (key === "f") focusObjective();
    if (key === "home") focusSelection();
    if (key === "l") { if (logisticsRef.current) closeLogistics(); else openLogistics(); }
    if (key === "c") { const live = stateRef.current.units.filter(u => u.side === "ally" && u.hp > 0 && u.status === "active"), index = live.findIndex(u => selectionRef.current.has(u.id)); if (live.length) { setSelected([live[(index + 1) % live.length].id]); } }
  }

  useEffect(() => {
    const visibility = () => { hiddenRef.current = document.hidden; setHidden(document.hidden); keys.current.clear(); gesture.current = null; dragRef.current = null; if (document.hidden) sceneAudioRef.current?.stop(); };
    const blur = () => { keys.current.clear(); gesture.current = null; dragRef.current = null; };
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => { reducedRef.current = preference.matches; }; changed(); hiddenRef.current = document.hidden;
    // Browser-only checkpoint/visibility state is read after the initial render,
    // keeping the server and first client markup identical.
    const initialFrame = requestAnimationFrame(() => {
      refreshCheckpoint();
      visibility();
    });
    const storageChanged = (event: StorageEvent) => {
      if (event.key === null || event.key === STORAGE || [STORAGE, ...PREVIOUS_STORAGE].some(key => event.key!.startsWith(`${key}.archive.`)) || PREVIOUS_STORAGE.includes(event.key)) refreshCheckpoint();
    };
    document.addEventListener("visibilitychange", visibility); window.addEventListener("blur", blur); window.addEventListener("storage", storageChanged); preference.addEventListener("change", changed);
    return () => { cancelAnimationFrame(initialFrame); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("blur", blur); window.removeEventListener("storage", storageChanged); preference.removeEventListener("change", changed); };
  }, [rules, refreshCheckpoint]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (!activeRef.current || hiddenRef.current || menuRef.current === "briefing" || stateRef.current.time === 0) return; void saveRef.current(); }, 5000);
    const pagehide = () => {
      if (activeRef.current && stateRef.current.time > 0) {
        try { void checkpointRef.current?.write(serializeWarRts25dV244(stateRef.current)); } catch { /* Preserve the previous checkpoint and live state. */ }
      }
    };
    const hide = () => { if (document.hidden) pagehide(); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", pagehide);
    return () => { loadGeneration.current = loadGeneration.current + 1; clearInterval(timer); window.removeEventListener("pagehide", pagehide); document.removeEventListener("visibilitychange", hide); pagehide(); };
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false }); if (!context) { setAssetIssue("Le rendu Canvas n’est pas disponible dans ce navigateur."); return; }
    const resize = () => { const box = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); viewportRef.current = { width: box.width, height: box.height }; canvas.width = Math.max(1, Math.round(box.width * dpr)); canvas.height = Math.max(1, Math.round(box.height * dpr)); context.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    let frame = 0, previous = 0, accumulator = 0, lastMini = 0;
    const draw = (stamp: number) => {
      const dt = previous ? Math.min(.1, Math.max(0, (stamp - previous) / 1000)) : 0; previous = stamp;
      const running = activeRef.current && !hiddenRef.current && !menuRef.current;
      if (running) {
        const held = keys.current; let dx = 0, dy = 0;
        if (held.has("arrowleft") || held.has("q")) dx -= 1;
        if (held.has("arrowright") || held.has("d")) dx += 1;
        if (held.has("arrowup") || held.has("z") || held.has("w")) dy -= 1;
        if (held.has("arrowdown") || held.has("s")) dy += 1;
        if (dx || dy) camera.current = panRtsCameraV234(camera.current, dx * 560 * dt / camera.current.zoom, dy * 560 * dt / camera.current.zoom, stateRef.current);
        if (!stateRef.current.paused && stateRef.current.phase === "active") {
          accumulator += dt; let steps = 0;
          while (accumulator >= 1 / 30 && steps < 3) { stateRef.current = stepWarRts25dV244(stateRef.current, 1 / 30); accumulator -= 1 / 30; steps++; }
        } else accumulator = 0;
      } else accumulator = 0;
      const current = stateRef.current;
      const heard = updateRtsIceSoundMemoryV243(soundMemoryRef.current, {
        missionId: current.mission.id, time: current.time, enabled: terrainSoundsRef.current,
        running: running && !current.paused && current.phase === "active",
        cracks: current.missionV243 ? warRtsMissionContractV244(current).ice?.cracks ?? [] : [],
      });
      soundMemoryRef.current = heard.memory;
      const voice = sceneAudioRef.current;
      if (voice && "play" in voice) for (let index = 0; index < heard.audibleIds.length; index++) voice.play(RTS_ICE_CRACK_SOUND_V243);
      if (activeRef.current && !hiddenRef.current) {
        if ((stateRef.current.missionV239 || stateRef.current.missionV240 || stateRef.current.missionV241 || stateRef.current.missionV242 || stateRef.current.missionV243) && selectionRef.current.size) {
          const levels = [...new Set([...selectionRef.current].filter(id => warRtsUnitAvailableV243(stateRef.current, id)).map(id => warRtsUnitLevelV243(stateRef.current, id)))];
          if (levels.length === 1) {
            if (selectionPlane.current !== null && levels[0] !== selectionPlane.current) { camera.current = { ...camera.current, level: levels[0] }; setActiveLevel(levels[0]); }
            selectionPlane.current = levels[0];
          }
        }
        drawRts25dV234(context, stateRef.current, { camera: camera.current, viewport: viewportRef.current, selected: selectionRef.current, drag: dragRef.current, pointer: pointerRef.current, attackMove: attackRef.current, planning: planningRef.current, formation: formationRef.current, reducedMotion: reducedRef.current });
        if (stamp - lastMini > 180) { const mini = miniRef.current?.getContext("2d"); if (mini) drawRtsMinimapV234(mini, stateRef.current, camera.current, viewportRef.current); lastMini = stamp; }
      }
      if (stamp - lastPaint.current > 160) { lastPaint.current = stamp; setSnapshot(stateRef.current); }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, []);
  useEffect(() => { if (!active) { keys.current.clear(); gesture.current = null; dragRef.current = null; } }, [active]);
  useEffect(() => {
    const live = new Set(snapshot.units.filter(u => u.side === "ally" && u.status === "active" && u.hp > 0).map(u => u.id));
    if ([...selectionRef.current].some(id => !live.has(id))) setSelected([...selectionRef.current].filter(id => live.has(id)));
  }, [snapshot.units, setSelected]);
  useEffect(() => {
    const element = canvasRef.current; if (!element) return;
    const wheel = (event: WheelEvent) => { if (menuRef.current || !activeRef.current) return; event.preventDefault(); const box = element.getBoundingClientRect(); setZoom(camera.current.zoom * Math.exp(-event.deltaY * .001), { x: event.clientX - box.left, y: event.clientY - box.top }); };
    element.addEventListener("wheel", wheel, { passive: false }); return () => element.removeEventListener("wheel", wheel);
  }, []);
  useEffect(() => { if (!active || (!immersive && !standalone)) return; const previous = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = previous; }; }, [immersive, standalone, active]);
  useEffect(() => {
    const changed = () => setNativeFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", changed); changed();
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    if (!logisticsOpen || !active) return;
    const frame = requestAnimationFrame(() => logisticsHost.current?.querySelector<HTMLButtonElement>("button")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [logisticsOpen, active]);
  useEffect(() => {
    if (!active || (!menu && snapshot.phase === "active")) return;
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>("button:not(:disabled),select:not(:disabled)")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [menu, snapshot.phase, active]);

  useEffect(() => {
    if (!tacticsOpen || !active) return;
    const frame = requestAnimationFrame(() => tacticsHost.current?.querySelector<HTMLButtonElement>("button")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [tacticsOpen, active]);

  useEffect(() => {
    if (!missionOpen || !active) return;
    const frame = requestAnimationFrame(() => missionHost.current?.querySelector<HTMLButtonElement>("button")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [missionOpen, active]);

  const selectedUnits = snapshot.units.filter(u => selection.includes(u.id) && u.side === "ally" && u.hp > 0 && u.status === "active");
  const allies = snapshot.units.filter(u => u.side === "ally"), aliveAllies = allies.filter(u => u.status === "active" && u.hp > 0);
  const squads = useMemo(() => [...new Set(allies.map(u => u.squadId))].map(id => ({ id, units: allies.filter(u => u.squadId === id) })), [allies]);
  const missionObjectives = warRtsMissionObjectivesV244(snapshot);
  const objective = missionObjectives.find(item => !item.completed), objectiveIndex = objective ? missionObjectives.indexOf(objective) : missionObjectives.length;
  const sourceObjective = currentWarRtsObjectiveV234(snapshot);
  const missionContract = warRtsMissionContractV244(snapshot);
  const physicalMission = missionContract.mode === "physical";
  const objectiveStatus = objective?.status || warRtsObjectiveStatusV234(snapshot);
  const visibleEnemies = visibleWarRts25dEnemiesV234(snapshot);
  const logisticsBalance = warRtsLogisticsBalanceV235(snapshot);
  const pendingReinforcements = snapshot.logisticsV235.reinforcements.filter(order => order.status === "pending");
  const nextArrival = [...pendingReinforcements].sort((a, b) => a.readyAt - b.readyAt)[0];
  const logisticsPost = snapshot.logisticsV235.posts.find(post => post.id === selectedPostId && knownPost(snapshot, post))
    ?? snapshot.logisticsV235.posts.find(post => post.kind === "depot" && knownPost(snapshot, post))
    ?? snapshot.logisticsV235.posts.find(post => knownPost(snapshot, post));
  const blocked = !active || hidden || snapshot.phase !== "active" || menu !== null;
  const canFieldOrder = selectedUnits.length > 0 && selectedUnits.every(unit => warRtsUnitAvailableV243(snapshot, unit) && warRtsUnitLevelV243(snapshot, unit) === activeLevel);
  const selectedHp = selectedUnits.reduce((n, u) => n + u.hp, 0), selectedMax = selectedUnits.reduce((n, u) => n + u.maxHp, 0);
  const complete = snapshot.phase !== "active";
  const fieldHelpVisible = help && !menu && !complete;
  const instructions = <><p>Cliquer ou tracer un rectangle pour sélectionner. <b>Maj</b> ajoute à la sélection. Double-clic : même rôle. <b>C</b> : combattant suivant.</p><p><b>Clic droit</b> sur le terrain : déplacement. Sur un adversaire visible : attaque. <b>Maj + ordre</b> : ajouter au trajet.</p><p><b>Flèches / ZQSD</b> : caméra. <b>Molette</b> : zoom. <b>Molette enfoncée</b> ou <b>Alt + glisser</b> : déplacer la vue.</p><p><b>L</b> ou clic sur un poste reconnu : logistique. Sécuriser les postes, ramener les cargaisons et recruter depuis le dépôt.</p><p><b>P</b> : patrouille en deux points. <b>G</b> : position défensive. <b>T</b> : tactique et constructions. Glisser pour orienter une formation ; <b>R</b> tourne un ouvrage.</p><p><b>M</b> : objets, opérateurs et personnes du mandat. <b>E</b> ouvre les actions de mission ; sélectionnez le rôle indiqué avant de l’affecter.</p>{missionContract.levels.length > 1 && <p><b>Niveaux</b> : observez le sol, les passerelles ou les branches. Les grimpeurs sécurisent les ancrages dans les ordres de mission ; un clic de déplacement conserve la hauteur.</p>}{missionContract.boarding && <p><b>Barque</b> : ouvrez les ordres de mission pour naviguer, embarquer ou débarquer. Les passagers à bord ne reçoivent pas d’ordres de marche.</p>}<p><b>Espace</b> : pause tactique. <b>Échap</b> : fermer le panneau ou ouvrir le menu. <b>Tab</b> parcourt les commandes. Sur écran tactile : sélectionner un détachement, puis toucher sa destination.</p></>;
  return <section ref={rootRef} className={`${styles.root} ${immersive ? styles.immersive : ""} ${standalone ? styles.standalone : ""}`} data-testid="clan-rts25d-v234"
    data-rts-phase={snapshot.phase} data-rts-time={snapshot.time.toFixed(2)} data-rts-paused={snapshot.paused || !active || hidden || menu !== null}
    data-rts-selection={selection.join(",")} data-rts-mission={snapshot.mission.id} data-rts-mission-contract={missionContract.mode} data-rts-contract-version={missionContract.version} data-logistics-open={(logisticsOpen || tacticsOpen || missionOpen) && !menu} data-planning={planning?.kind ?? ""} data-standalone={standalone}
    data-rts-level={activeLevel} data-save-protected={!!checkpointView && !checkpointView.automatic && !menu && !complete}
    role={immersive ? "dialog" : "region"} aria-modal={immersive || undefined}
    onPointerDownCapture={prepareSceneAudio} onKeyDownCapture={prepareSceneAudio}
    onKeyDown={keyboard} onKeyUp={event => keys.current.delete(event.key.toLowerCase())} aria-label="Guerre des clans, commandement RTS en 2,5D">
    <div className={styles.viewport}>
      <canvas ref={canvasRef} className={styles.canvas} tabIndex={active ? 0 : -1} role="application" aria-label="Champ de bataille. Glisser pour sélectionner. Clic droit pour ordonner. Cliquer sur un poste reconnu pour sa logistique. Flèches pour la caméra. Espace pour suspendre."
        aria-keyshortcuts="Space A E H X F L C P G T R M"
        aria-describedby={controlsId} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={() => { gesture.current = null; dragRef.current = null; }} onContextMenu={event => event.preventDefault()}
        onDoubleClick={event => { const u = rtsHitUnitV234(atCanvas(event), stateRef.current, camera.current, viewportRef.current, "ally"); if (u) setSelected(stateRef.current.units.filter(a => a.side === "ally" && a.unitId === u.unitId && warRtsUnitAvailableV243(stateRef.current, a) && warRtsUnitLevelV243(stateRef.current, a) === (camera.current.level ?? 0)).map(a => a.id)); }} />
      <header className={styles.topbar}>
        <div className={styles.identity}><svg viewBox="0 0 42 46" aria-hidden="true"><path d="M5 8 21 3 37 8 35 28 28 38 21 43 14 38 7 28Z"/><path d="m12 16 6 3-5 5m17-8-6 3 5 5M16 30l5 6 5-6M21 7v17"/></svg><div><span>LA LONGUE CHASSE</span><strong>GUERRE DES CLANS</strong></div></div>
        <div className={styles.resources} aria-label="Ressources et effectifs du mandat">
          <span title={missionContract.ice || snapshot.missionV244 ? "Ravitaillement disponible pour les tirs et les actions du détachement" : "Ravitaillement immédiatement disponible pour les tirs, les renforts et les soins"}><small>RAV</small><b>{Math.floor(logisticsBalance.available)}</b></span>
          <span title={`Commandement engagé, dont ${logisticsBalance.reservedCommand} PC réservés aux renforts en route`}><small>PC</small><b>{logisticsBalance.commandPoints}<em> / {logisticsBalance.commandMaximum}</em></b></span>
          <span className={styles.logisticStock} title={`${logisticsBalance.inCaches} RAV dans les réserves, ${logisticsBalance.carried} transportés, ${logisticsBalance.dropped} au sol`}><small>À LIVRER</small><b>{logisticsBalance.inCaches + logisticsBalance.carried + logisticsBalance.dropped}<em> RAV</em></b></span>
          <span><small>CHASSEURS</small><b>{aliveAllies.length}<em> / {allies.length}</em></b></span><time>{timeLabel(snapshot.time)}</time>
        </div>
        <div className={styles.topActions}>
          <button type="button" className={styles.logisticsToggle} onClick={() => tacticsOpen ? closeTactics() : openTactics()} disabled={!active || menu !== null || complete} aria-expanded={tacticsOpen} aria-controls={`rts-tactics-${identifier}`} aria-keyshortcuts="T">Tactique</button>
          <button type="button" className={styles.logisticsToggle} onClick={() => logisticsOpen ? closeLogistics() : openLogistics()}
            disabled={!active || menu !== null || complete} aria-expanded={logisticsOpen} aria-controls={logisticsId} aria-keyshortcuts="L">
            Logistique{pendingReinforcements.length > 0 && <span className={styles.arrivalBadge} aria-label={`${pendingReinforcements.length} renforts attendus`}>{pendingReinforcements.length}</span>}
          </button>
          <button type="button" onClick={togglePause} disabled={complete || !active || menu !== null} aria-label={snapshot.paused ? "Reprendre la bataille" : "Suspendre la bataille"}>{snapshot.paused ? "Reprendre" : "Pause"}</button>
          <button type="button" className={styles.iconButton} onClick={() => void toggleImmersive()} aria-pressed={standalone ? nativeFullscreen : immersive}
            aria-label={standalone ? nativeFullscreen ? "Quitter le plein écran du navigateur" : "Afficher le terrain en plein écran" : immersive ? "Réduire le champ de bataille" : "Agrandir le champ de bataille"}>{(standalone ? nativeFullscreen : immersive) ? "⊟" : "⛶"}</button>
          <button type="button" className={styles.iconButton} onClick={openPause} aria-label="Ouvrir le menu de commandement">☰</button>
        </div>
      </header>
      {checkpointView && !checkpointView.automatic && !menu && !complete && <button type="button" className={styles.saveGuardBadge} onClick={openPause} aria-label="Ouvrir les positions et archives : enregistrement automatique suspendu">Position à conserver · ouvrir le menu</button>}
      <aside className={styles.objective} aria-label="Objectif actuel">
        <span className={styles.kicker}>{snapshot.map.planetName} · {snapshot.mission.id}</span>
        <h3>{snapshot.mission.name}</h3>
        <div className={styles.objectiveTask}><span className={styles.objectiveNumber}>{objective ? String(objectiveIndex + 1).padStart(2, "0") : "✓"}</span><div><strong>{objective?.title ?? "Ramener les survivants à l’extraction"}</strong><p>{objectiveStatus || (objective ? "Rejoignez le repère avec vos détachements." : "Les objectifs du mandat sont accomplis.")}</p></div></div>
        <div className={styles.objectiveProgress}>{missionObjectives.map((o, index) => <span key={o.id} data-completed={o.completed} data-current={index === objectiveIndex} style={{ "--progress": `${o.completed ? 100 : bounded(o.progress / Math.max(1, o.required) * 100, 0, 100)}%` } as React.CSSProperties}><i/></span>)}</div>
        <button type="button" onClick={focusObjective}>Localiser l’objectif <kbd>F</kbd></button>
        <button type="button" disabled={blocked} aria-expanded={missionOpen} aria-controls={`rts-mission-${identifier}`} onClick={() => missionOpen ? closeMission() : openMission()}>Ordres de mission <kbd>M</kbd></button>
        {!physicalMission && sourceObjective?.requiresPower && !snapshot.power && <button type="button" disabled={blocked || !selectedUnits.length} onClick={() => command({ kind: "power", unitIds: [...selectionRef.current] })}>Rétablir le circuit</button>}
        {!physicalMission && sourceObjective?.requiresPressure && !snapshot.airlockStable && <button type="button" disabled={blocked || !selectedUnits.length} onClick={() => command({ kind: "stabilize", unitIds: [...selectionRef.current] })}>Stabiliser la pression</button>}
        {nextArrival && <button type="button" className={styles.arrivalNotice} disabled={blocked} onClick={() => openLogistics()}>
          <span>{nextArrival.readyAt > snapshot.time ? `Renfort dans ${Math.ceil(nextArrival.readyAt - snapshot.time)} s` : "Renfort en attente d’arrivée"}</span><span>Logistique →</span>
        </button>}
      </aside>
      <div className={styles.cameraTools} aria-label="Caméra"><button type="button" onClick={() => setZoom(camera.current.zoom / 1.2)} aria-label="Dézoomer">−</button><output>{zoomLabel}%</output><button type="button" onClick={() => setZoom(camera.current.zoom * 1.2)} aria-label="Zoomer">+</button><button type="button" onClick={focusSelection} aria-label="Centrer sur la sélection">◎</button></div>
      {missionContract.levels.length > 1 && <div className={styles.levelTools} role="toolbar" aria-label="Plan de commandement"><span>NIVEAU</span><div>{missionContract.levels.map(plane => <button key={plane.id} type="button" disabled={blocked} aria-pressed={plane.id === activeLevel} onClick={() => chooseLevel(plane.id)}>{plane.label}</button>)}</div></div>}
      {(snapshot.paused || !active || hidden) && menu === null && !complete && <div className={styles.pauseMarker}>BATAILLE SUSPENDUE <span>Les ordres peuvent être préparés.</span></div>}
      {planning && !menu && !complete && <div className={styles.planBanner} role="status">
        <div><b>{planning.kind === "patrol" ? `Patrouille · repère ${planning.points.length + 1}/2` : planning.kind === "build-structure" ? "Implanter l’ouvrage" : planning.kind === "guard-position" ? "Orienter la défense" : "Déployer la formation"}</b><span>{planning.kind === "patrol" ? "Cliquez sur le terrain pour fixer les deux extrémités." : planning.kind === "build-structure" ? "Le contour indique la validité. Cliquez pour confirmer." : "Cliquez puis glissez pour choisir le front."}</span></div>
        {planning.kind !== "patrol" && <button type="button" onClick={() => rotatePlanning()}>Tourner <kbd>R</kbd></button>}<button type="button" onClick={cancelPlanning}>Annuler <kbd>Échap</kbd></button>
      </div>}
      <div className={styles.feedback} role="status" aria-live="polite">{assetIssue || feedback}</div>
      <footer className={styles.commandDeck}>
        <div className={styles.minimapBlock}><div className={styles.minimapLabel}><span>RELEVÉ TACTIQUE</span><b>{visibleEnemies.length} contact{visibleEnemies.length > 1 ? "s" : ""}</b></div><canvas ref={miniRef} width={220} height={138} className={styles.minimap} role="img" aria-label="Minicarte. Cliquer pour déplacer la caméra." onPointerDown={event => { const box = event.currentTarget.getBoundingClientRect(); centerAt({ x: (event.clientX - box.left) / box.width * snapshot.terrain.width, y: (event.clientY - box.top) / box.height * snapshot.terrain.height, level: camera.current.level ?? 0 }); }}/><div className={styles.minimapFoot}>{missionContract.levels.length > 1 ? <button type="button" className={styles.levelShortcut} onClick={() => openMission()} aria-label="Changer de niveau depuis les ordres de mission">{activeLevel === 0 ? "Sol" : activeLevel === 1 ? "Passerelles" : "Branches"} ▴</button> : <span>{snapshot.map.biome}</span>}<button type="button" onClick={() => setHelp(!help)} aria-label="Afficher les commandes">?</button></div></div>
        <div className={styles.squadPanel}><div className={styles.deckTitle}><span>DÉTACHEMENTS</span><button type="button" onClick={() => setSelected(aliveAllies.filter(unit => warRtsUnitAvailableV243(snapshot, unit) && warRtsUnitLevelV243(snapshot, unit) === activeLevel).map(unit => unit.id))}>Tous à ce niveau</button></div><div className={styles.squads}>{squads.map((squad, index) => { const living = squad.units.filter(u => u.status === "active" && u.hp > 0), lead = squad.units[0], selected = living.some(u => selection.includes(u.id)); return <button type="button" key={squad.id} className={styles.squad} data-selected={selected} disabled={!living.length} aria-pressed={selected} aria-label={`Sélectionner ${lead.name}, ${living.length} combattants`} onClick={event => chooseSquad(living.map(u => u.id), event.shiftKey)} onDoubleClick={() => { chooseSquad(living.map(u => u.id), false); centerAt(living[0] ?? snapshot.terrain.start); }}><span className={styles.squadIndex}>{String(index + 1).padStart(2, "0")}</span><ClanWarCombatSpriteV235 unitId={lead.unitId} facing="right" bodyHeight={66} decorative/><strong>{lead.name}</strong><span className={styles.squadCount}>{living.length} / {squad.units.length}</span><i style={{ width: `${squad.units.reduce((n, u) => n + Math.max(0, u.hp), 0) / squad.units.reduce((n, u) => n + u.maxHp, 0) * 100}%` }}/></button>; })}</div><div className={styles.groupRow}><span>GROUPES</span>{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" data-filled={!!groups[String(n)]?.length} aria-label={`Groupe ${n}. Majuscule et clic pour affecter la sélection.`} onClick={event => groupKey(String(n), event.shiftKey)} title="Maj + clic pour affecter">{n}</button>)}<small>Ctrl + chiffre pour affecter</small></div></div>
        <div className={styles.selectionPanel}><div className={styles.deckTitle}><span>{selectedUnits.length ? `${selectedUnits.length} CHASSEUR${selectedUnits.length > 1 ? "S" : ""} SÉLECTIONNÉ${selectedUnits.length > 1 ? "S" : ""}` : "SÉLECTION"}</span><b>{selectedHp}<small> / {selectedMax} PV</small></b></div><div className={styles.orderGrid}>
          <button type="button" data-active={attackMove} disabled={blocked || !canFieldOrder} onClick={() => armAttack(!attackMove)}><span>⌖</span>Avancer et combattre<kbd>A</kbd></button>
          <button type="button" disabled={blocked || !canFieldOrder} onClick={() => command({ kind: "hold", unitIds: [...selectionRef.current] })}><span>◇</span>Tenir la position<kbd>H</kbd></button>
          <button type="button" disabled={blocked || !canFieldOrder} onClick={() => command({ kind: "stop", unitIds: [...selectionRef.current] })}><span>■</span>Arrêter<kbd>X</kbd></button>
          <button type="button" disabled={blocked || !physicalMission && !selectedUnits.length} onClick={interactWithMission}><span>◎</span>{physicalMission ? "Actions de mission" : "Accomplir l’objectif"}<kbd>E</kbd></button>
          <button type="button" disabled={blocked || !canFieldOrder || physicalMission && activeLevel !== 0} onClick={() => command(physicalMission ? { kind: "mission-evacuate", unitIds: [...selectionRef.current] } : { kind: "extract", unitIds: aliveAllies.map(u => u.id) })}><span>⌂</span>{physicalMission ? "Évacuer la sélection" : "Extraction"}</button>
          <button type="button" disabled={blocked} onClick={focusSelection}><span>⊙</span>Voir la sélection<kbd>↖</kbd></button>
        </div><div className={styles.formation}><span>FORMATION</span>{(["line", "wedge", "column"] as const).map(f => <button type="button" key={f} aria-pressed={formation === f} onClick={() => { setFormation(f); formationRef.current = f; }}>{f === "line" ? "Ligne" : f === "wedge" ? "Pointe" : "Colonne"}</button>)}</div></div>
      </footer>
      {logisticsOpen && !menu && !complete && <div ref={logisticsHost} id={logisticsId} className={styles.logisticsHost}>
        <ClanWarRtsLogisticsPanelV235 state={snapshot} selected={selection} postId={logisticsPost?.id ?? null} blocked={blocked}
          fixedRosterNotice={missionContract.ice ? "Ce départ conserve ses huit chasseurs. Aucun renfort ne sera recruté ; ramenez chaque personne encore présente." : undefined}
          onPost={choosePost} onFocus={focusLogistics} onCommand={command} onClose={closeLogistics}/>
      </div>}
      {tacticsOpen && !menu && !complete && <div ref={tacticsHost} id={`rts-tactics-${identifier}`} className={styles.logisticsHost}>
        <ClanWarRtsTacticsPanelV236 state={snapshot} selected={selection} blocked={blocked} onPlan={startPlanning} onCommand={command} onFocus={centerAt} onClose={closeTactics}/>
      </div>}
      {missionOpen && !menu && !complete && <div ref={missionHost} id={`rts-mission-${identifier}`} className={styles.logisticsHost}>
        <ClanWarRtsMissionPanelV243 state={snapshot} selected={selection} targetId={missionTargetId} blocked={blocked} feedback={feedback} activeLevel={activeLevel} onLevel={chooseLevel} onCommand={command} onFocus={centerAt} onSelect={setSelected} onClose={closeMission}/>
      </div>}
      {fieldHelpVisible && <aside className={styles.help} id={controlsId}><button type="button" className={styles.helpClose} onClick={() => setHelp(false)} aria-label="Fermer l’aide">×</button><h4>COMMANDER LES DÉTACHEMENTS</h4>{instructions}</aside>}
      <p className={styles.srOnly} id={!fieldHelpVisible && !(help && menu) ? controlsId : undefined}>Clic et glisser pour sélectionner. Clic droit pour les ordres. A pour avancer en combattant, E pour l’objectif, H pour tenir, X pour arrêter. M ouvre les ordres de mission, L ouvre la logistique, C sélectionne le combattant suivant. Tab parcourt les commandes. Maj permet d’enchaîner les destinations. Flèches, ZQSD et molette contrôlent la caméra. Espace pour suspendre.</p>
      {menu && <div className={styles.scrim}><section ref={dialogRef} className={styles.menu} role="dialog" aria-modal="true" aria-label={menu === "briefing" ? "Briefing de la mission" : "Menu de commandement"}>
        <span className={styles.kicker}>POSTE DE COMMANDEMENT · {snapshot.map.planetName}</span><h2>{menu === "briefing" ? "LE CLAN ATTEND VOS ORDRES" : "LA CHASSE EST SUSPENDUE"}</h2><p className={styles.menuIntro}>{snapshot.mission.name}</p><p>{snapshot.mission.sourceObjective}</p>
        <ol className={styles.missionSteps}>{missionObjectives.map(o => <li key={o.id} data-done={o.completed}>{o.completed ? "✓ " : ""}{o.title}</li>)}</ol>
        <div className={styles.briefStats}><span><b>{aliveAllies.length}</b> chasseurs</span><span><b>{snapshot.ravRemaining}</b> ravitaillement</span><span><b>{squads.length}</b> détachements</span></div>
        {menu === "briefing" && <p className={styles.logisticsBrief}>{missionContract.ice ? "Le dépôt de retour est au refuge sud. Le ravitaillement finance les tirs et les actions disponibles. Ce départ conserve ses huit chasseurs ; aucun renfort n’y est recruté." : "Une partie du ravitaillement attend dans les réserves du terrain. Sécurisez-les et ramenez leur cargaison au dépôt pour financer vos tirs, vos renforts et vos soins."}</p>}
        {menu === "briefing" && physicalMission && <p className={styles.missionBrief}>Les charges restent liées à leur porteur et les dispositifs à leurs opérateurs. Ouvrez les <b>ordres de mission (M)</b> pour affecter les bons rôles. Chaque personne rejoint physiquement l’extraction.</p>}
        <button type="button" className={styles.primary} onClick={deploy} autoFocus disabled={!active || complete}>{menu === "briefing" ? "Déployer les détachements" : "Reprendre le commandement"}</button>
        <div className={styles.menuButtons}>{menu === "pause" && <button type="button" disabled={saving || !checkpointView?.automatic} onClick={() => { void save(); }}>Enregistrer la position</button>}{savedAvailable && <button type="button" onClick={resumeSaved}>Reprendre la position enregistrée</button>}<button type="button" onClick={() => setHelp(!help)}>Commandes</button>{(standalone || createSceneAudio) && <button type="button" aria-pressed={terrainSounds} onClick={() => { const enabled = !terrainSoundsRef.current; terrainSoundsRef.current = enabled; setTerrainSounds(enabled); if (enabled) prepareSceneAudio(); else sceneAudioRef.current?.stop(); }}>Sons du terrain : {terrainSounds ? "actifs" : "coupés"}</button>}</div>
        <section className={styles.checkpointTools} aria-label="Positions et archives">
          <p role="status">{checkpointView ? checkpointMessages[checkpointView.issue] : "Lecture de la position conservée…"}</p>
          <div className={styles.menuButtons}>
            <button type="button" onClick={exportCurrent}>Exporter cette partie</button>
            <button type="button" onClick={() => importInput.current?.click()}>Importer une position</button>
            {checkpointView?.slot && <button type="button" onClick={() => exportStored()}>Exporter la position conservée</button>}
            {checkpointView && !checkpointView.automatic && (checkpointView.slot || checkpointView.canWrite) && <button type="button" disabled={saving || !checkpointView.canWrite} onClick={() => { void save(true); }}>{checkpointView.slot ? "Archiver et enregistrer cette partie" : "Réessayer l’enregistrement"}</button>}
          </div>
          <input ref={importInput} type="file" accept=".json,application/json" hidden aria-label="Importer une position RTS" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void importCheckpoint(file); }}/>
          {checkpointArchives.length > 0 && <div className={styles.archivePicker}><label>Archives conservées<select value={checkpointArchives.some(slot => slot.key === archiveChoice) ? archiveChoice : checkpointArchives[0].key} onChange={event => setArchiveChoice(event.target.value)}>{checkpointArchives.map(slot => <option key={slot.key} value={slot.key}>{archiveLabel(slot.key)}</option>)}</select></label><button type="button" onClick={() => exportStored(checkpointArchives.find(slot => slot.key === archiveChoice) ?? checkpointArchives[0])}>Exporter l’archive</button></div>}
        </section>
        {help && <div className={styles.inlineHelp} id={controlsId} tabIndex={0} aria-label="Aide aux commandes">{instructions}</div>}
        {!physicalMission && (sourceObjective?.requiresPower || sourceObjective?.requiresPressure) && <div className={styles.menuButtons}>{sourceObjective.requiresPower && <button type="button" onClick={() => { command({ kind: "power", unitIds: [...selectionRef.current] }); }}>Actionner le circuit</button>}{sourceObjective.requiresPressure && <button type="button" onClick={() => { command({ kind: "stabilize", unitIds: [...selectionRef.current] }); }}>Stabiliser la pression</button>}</div>}
        <RtsMandatePickerV234 rules={rules} currentId={snapshot.mission.id} missionChoice={missionChoice}
          snapshot={snapshot} reports={reports} slot={checkpointView?.slot} archives={checkpointArchives}
          saving={saving} onSelect={setMissionChoice} onPrepare={restart} />
        {onClose && <button type="button" className={styles.exit} disabled={saving} onClick={() => { void returnToClan(); }}>Retour au commandement du clan</button>}
        {onClose && snapshot.time > 0 && checkpointView && !checkpointView.automatic && <button type="button" className={styles.exit} disabled={saving} onClick={onClose}>Quitter sans enregistrer cette partie</button>}
        <a className={styles.atelierLink} href="/clan-war/atelier" target="_blank" rel="noopener noreferrer">Atelier visuel · sprites et effets <span aria-label="dans un nouvel onglet">↗</span></a>
        <p className={styles.menuNote}>{saveNotice || (missionContract.mode === "legacy" ? "Cette bataille conserve les conditions de son départ. Préparez un nouveau mandat pour jouer les nouvelles actions de mission." : "La position du mandat est enregistrée séparément de votre campagne.")}</p>
      </section></div>}
      {complete && !menu && <div className={styles.scrim}><section ref={dialogRef} className={styles.menu} role="dialog" aria-modal="true" aria-label="Rapport de bataille"><span className={styles.kicker}>RAPPORT DE MANDAT</span><h2>{snapshot.phase === "victory" ? physicalMission ? "MANDAT ACCOMPLI" : "HONNEUR AU CLAN" : snapshot.phase === "defeat" ? "LE FRONT EST PERDU" : "REPLI DU DÉTACHEMENT"}</h2><p>{physicalMission ? missionContract.report.summary : snapshot.lastMessage}</p>{physicalMission && <p className={styles.reportManifest}>{missionContract.report.extractedUnitIds.length} revenus · {missionContract.report.lostUnitIds.length} perdus · {missionContract.report.leftBehindUnitIds.length} laissés sur place · {missionContract.report.objectIds.length} objets livrés ou ramenés</p>}<div className={styles.briefStats}><span><b>{missionObjectives.filter(o => o.completed).length}/{missionObjectives.length}</b> objectifs</span><span><b>{allies.filter(u => u.status === "evacuated").length}</b> évacués</span><span><b>{timeLabel(snapshot.time)}</b> durée</span></div><button type="button" className={styles.primary} onClick={() => restart(snapshot.mission.id)}>Reprendre ce mandat</button><button type="button" onClick={() => { setMenu("briefing"); }}>Choisir une autre mission</button>{onClose && <button type="button" disabled={saving} onClick={() => { void returnToClan(); }}>Retour au clan</button>}</section></div>}
    </div>
  </section>;
}
