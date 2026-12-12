/** Isolated browser QA campaign. This module is never imported by the game. */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveHuntCommandV1 from '../../app/game/ReserveHuntCommandV1';
import ReserveHuntFieldV1 from '../../app/game/ReserveHuntFieldV1';
import ReserveHuntFieldV2 from '../../app/game/ReserveHuntFieldV2';
import { defaultSave, writeSaveWithStatus, parseSaveImport } from '../../app/game/save';
import { runReserveHuntCommand, getReserveHuntView, type ReserveHuntCommandV1 as Command } from '../../app/game/systems/reserveHuntV1';
import type { ReserveHuntInputV1 } from '../../app/game/systems/reserveHuntSimulationV1';
import { reserveHuntCanCaptureV2 } from '../../app/game/systems/reserveHuntSimulationV2';
import { recruitExpeditionMember, assignExpeditionMember } from '../../app/game/systems/planetInsertion';
import { recruitHoundV147, emptyHuntingHoundsV147 } from '../../app/game/systems/huntingHoundsV147';
import { normalizeHuntAccessibilityV112, rebindHuntGamepadV112 } from '../../app/game/systems/huntAccessibilityV112';
import * as worlds from '../../app/game/systems/reserveHuntWorldsV2';
import { reserveHuntDriverV2 } from '../helpers/reserve-hunt-driver-v2.mjs';
import type { SaveGame } from '../../app/game/types';

const context = { shipId: 'game-preserve-ship', personalShipAvailable: true } as const;
const KEY = 'reserve-qa';
const pilot = reserveHuntDriverV2(worlds);
type Goal = string | { x: number; y: number };
declare global {
  interface Window {
    __reserveQa: { save: SaveGame; view: ReturnType<typeof getReserveHuntView> };
    __rejectNext?: boolean;
    __commandTrace: { command: Command; persisted: boolean }[];
    __setExternalPause: (paused: boolean) => void;
    __pilot: (goal: Goal, previous?: ReserveHuntInputV1) => ReserveHuntInputV1;
    __fieldExit?: boolean;
    __closed?: boolean;
  }
}
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index),
  getItem: key => localStorage.getItem(key),
  removeItem: key => localStorage.removeItem(key),
  clear: () => localStorage.clear(),
  setItem: (key, value) => {
    if (window.__rejectNext && key === KEY) {
      window.__rejectNext = false;
      throw new DOMException('QA quota refusal', 'QuotaExceededError');
    }
    localStorage.setItem(key, value);
  },
};
function initialSave() {
  const raw = storage.getItem(KEY);
  if (raw) {
    const parsed = parseSaveImport(raw);
    if (!parsed.save) throw new Error(`QA reload: ${parsed.failure}`);
    return parsed.save;
  }
  const state = defaultSave('2026-12-08T14:00:00.000Z');
  // Established legacy fixture, not a way to award ranks or companions in play.
  state.prologue = null;
  state.profile = { ...state.profile, rankId: 'elite', acquiredRankIdV166: 'elite', hunterName: 'Darknigthmare', clanMarks: 3000 };
  if (new URLSearchParams(location.search).has('controls')) {
    state.settings = { ...state.settings, huntAccessibility: rebindHuntGamepadV112(normalizeHuntAccessibilityV112(state.settings.huntAccessibility), 'jump', 2) };
  }
  // A separate established loadout exercises the real downward net projectile.
  // It is fixed before the campaign's initial write, never injected mid-hunt.
  if (new URLSearchParams(location.search).has('canopy')) {
    state.inventory = { ...state.inventory, unlockedGearIds: [...state.inventory.unlockedGearIds, 'netgun'] };
    state.loadout = { ...state.loadout, gearIds: ['netgun', 'motion-sensor'] };
  }
  if (new URLSearchParams(location.search).has('crew')) {
    state.expeditionRoster = assignExpeditionMember(recruitExpeditionMember(null, state.createdAt, 'karhek'), state.createdAt, context.shipId, 'karhek');
    const recruited = recruitHoundV147(emptyHuntingHoundsV147(), { id: 'hound-qa-breche', name: 'Brèche', catalogueId: 'breche' });
    if (!recruited.ok) throw new Error(`QA companion fixture: ${recruited.reason}`);
    state.houndsV147 = recruited.state;
  }
  // Only legacy traversal recipes refer to the original Vharuun sectors and perches.
  // Configure the draft once, before the first write. Reloads always use the saved route.
  if (new URLSearchParams(location.search).get('terrain') === 'legacy') {
    const { state: reserve } = getReserveHuntView(state, context);
    const prepared = runReserveHuntCommand(state, {
      type: 'configure', ownerCreatedAt: state.createdAt, expectedRevision: reserve.revision,
      commandId: 'reserve-qa:legacy-terrain', draft: { ...reserve.draft, worldId: 'vharuun' },
    }, context);
    if (!prepared.ok) throw new Error(`QA terrain: ${prepared.message}`);
    Object.assign(state, prepared.update);
  }
  const initial = writeSaveWithStatus(state, storage, KEY);
  if (!initial.persisted) throw new Error(`QA fixture: ${initial.failure}`);
  return initial.save;
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [externallyPaused, setExternallyPaused] = useState(false);
  const latest = useRef(save), exitRef = useRef<{ saveAndExit(): void } | null>(null);
  function onCommand(command: Command) {
    const trace = { command: structuredClone(command), persisted: false };
    (window.__commandTrace ??= []).push(trace);
    const result = runReserveHuntCommand(latest.current, command, context);
    if (result.ok) {
      const written = writeSaveWithStatus({ ...latest.current, ...result.update }, storage, KEY);
      if (!written.persisted) return { ok: false, message: written.failure === 'write-failed'
        ? 'QA : écriture refusée, aucun changement enregistré.' : `Sauvegarde refusée : ${written.failure}` };
      trace.persisted = true; latest.current = written.save; setSave(written.save);
      window.__reserveQa = { save: written.save, view: getReserveHuntView(written.save, context) };
    }
    return result;
  }
  useEffect(() => {
    window.__reserveQa = { save, view: getReserveHuntView(save, context) };
    window.__setExternalPause = setExternallyPaused;
    window.__pilot = (goal, previous = {}) => {
      const field = structuredClone(latest.current.reserveHuntV1?.active);
      const node = document.querySelector<HTMLElement>('[data-reserve-managed-field]');
      if (!field?.hybrid || !node) return {};
      // Read the displayed prediction between durable batches. These assignments
      // affect a private clone used by the pilot, never the live simulation.
      field.tick = Number(node.dataset.fieldTick);
      field.player.x = Number(node.dataset.fieldX); field.player.y = Number(node.dataset.fieldY);
      field.hybrid.sceneId = node.dataset.fieldScene!; field.hybrid.player.sceneId = field.hybrid.sceneId;
      field.hybrid.player.z = Number(node.dataset.fieldZ); field.hybrid.player.grounded = field.hybrid.player.z === 0;
      field.hybrid.player.previousJump = !!previous.jump; field.hybrid.player.previousInteract = !!previous.interact;
      if (goal === 'capture' || goal === 'approach') {
        const target = field.prey.find(prey => !['captured', 'dead', 'escaped'].includes(prey.status));
        if (!target) return {};
        if (field.hybrid.actors[target.id].sceneId !== field.hybrid.sceneId) return pilot.travel(field, field.hybrid.actors[target.id].sceneId);
        // E is contextual: requesting capture out of reach can climb a nearby
        // trunk instead. Hold it only when the native capture geometry allows it.
        return goal === 'approach' ? pilot.toward(field, target)
          : { ...pilot.toward(field, target), attack: 'stun', capture: reserveHuntCanCaptureV2(field, target.id) };
      }
      if (goal === 'return') {
        const extraction = worlds.reserveHuntWorldV2(field.worldId)!.extraction;
        return extraction.sceneId !== field.hybrid.sceneId ? pilot.travel(field, extraction.sceneId)
          : { ...pilot.toward(field, extraction), extract: field.hybrid.player.grounded && field.hybrid.player.z < 1
            && pilot.distance(field.player, extraction) <= extraction.radius };
      }
      return typeof goal === 'string' ? pilot.travel(field, goal) : pilot.toward(field, goal);
    };
  }, [save]);
  const Field = save.reserveHuntV1?.active?.hybrid ? ReserveHuntFieldV2 : ReserveHuntFieldV1;
  return <ReserveHuntCommandV1 save={save} context={context} onCommand={onCommand} blocked={externallyPaused}
    onClose={() => { if (exitRef.current) exitRef.current.saveAndExit(); else window.__closed = true; }}
    fieldSlot={save.reserveHuntV1?.active ? <Field key={save.reserveHuntV1.active.runId} save={save} onCommand={onCommand}
      onExit={() => { window.__fieldExit = true; }} onSettings={() => setExternallyPaused(true)}
      externallyPaused={externallyPaused} exitRef={exitRef} reducedMotion /> : null} />;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
