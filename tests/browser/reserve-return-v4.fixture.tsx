/** Production Reserve UI with its real writer; fixture-only persistence faults
 * and a read-only navigation pilot are explicitly observed by the recipe. */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveHuntCommandV1 from '../../app/game/ReserveHuntCommandV1';
import ReserveHuntFieldV2 from '../../app/game/ReserveHuntFieldV2';
import { loadSaveWithStatus, writeSaveWithStatus } from '../../app/game/save';
import { getReserveHuntView, runReserveHuntCommand, type ReserveHuntCommandV1 as Command } from '../../app/game/systems/reserveHuntV1';
import { reserveHuntDriverV2 } from '../helpers/reserve-hunt-driver-v2.mjs';
import * as worlds from '../../app/game/systems/reserveHuntWorldsV2';
import type { ReserveHuntInputV1 } from '../../app/game/systems/reserveHuntSimulationV1';
import type { SaveGame } from '../../app/game/types';

const KEY = 'reserve-return-qa-v4';
const context = JSON.parse(localStorage.getItem(KEY + '-context') ?? 'null') ?? undefined;
const pilot = reserveHuntDriverV2(worlds);
declare global {
  interface Window {
    __reserveReturnQaV4(): { save: SaveGame; view: ReturnType<typeof getReserveHuntView>; commands: { command: Command; persisted: boolean }[] };
    __reserveReturnPilotV4(): ReserveHuntInputV1;
    __reserveReturnRejectNextV4?: boolean;
  }
}
const storage: Storage = {
  get length() { return localStorage.length; }, key: index => localStorage.key(index),
  getItem: key => localStorage.getItem(key), removeItem: key => localStorage.removeItem(key), clear: () => localStorage.clear(),
  setItem(key, value) {
    if (key === KEY && window.__reserveReturnRejectNextV4) {
      window.__reserveReturnRejectNextV4 = false;
      throw new DOMException('Declared QA quota refusal', 'QuotaExceededError');
    }
    localStorage.setItem(key, value);
  },
};
function initialSave() {
  const result = loadSaveWithStatus(storage, KEY);
  if (!result.loaded || result.source !== 'primary') throw new Error('A declared durable campaign is required: ' + result.failure);
  return result.save;
}
function Fixture() {
  const [save, setSave] = useState(initialSave), latest = useRef(save), commands = useRef<{ command: Command; persisted: boolean }[]>([]);
  const [closed, setClosed] = useState(false), exitRef = useRef<{ saveAndExit(): void } | null>(null);
  useEffect(() => {
    window.__reserveReturnQaV4 = () => ({ save: structuredClone(latest.current), view: getReserveHuntView(latest.current, context), commands: structuredClone(commands.current) });
    window.__reserveReturnPilotV4 = () => {
      const field = structuredClone(latest.current.reserveHuntV1?.active);
      const node = document.querySelector<HTMLElement>('[data-reserve-managed-field]');
      if (!field?.hybrid || !node) return {};
      // These edits update a private observation, never live state or storage.
      field.player.x = Number(node.dataset.fieldX); field.player.y = Number(node.dataset.fieldY);
      field.hybrid.sceneId = node.dataset.fieldScene!; field.hybrid.player.sceneId = field.hybrid.sceneId;
      field.hybrid.player.z = Number(node.dataset.fieldZ); field.hybrid.player.grounded = field.hybrid.player.z === 0;
      const extraction = worlds.reserveHuntWorldV2(field.worldId)!.extraction;
      return field.hybrid.sceneId !== extraction.sceneId ? pilot.travel(field, extraction.sceneId)
        : { ...pilot.toward(field, extraction), extract: field.hybrid.player.grounded && pilot.distance(field.player, extraction) < extraction.radius - 5 };
    };
  }, []);
  function onCommand(command: Command) {
    const trace = { command: structuredClone(command), persisted: false }; commands.current.push(trace);
    const result = runReserveHuntCommand(latest.current, command, context);
    if (!result.ok) return result;
    const written = writeSaveWithStatus({ ...latest.current, ...result.update }, storage, KEY);
    // Same retryable contract as GameClient.orderReserveHunt on a refused write.
    if (!written.persisted) return { ok: false, retryable: true, message: 'Écriture de recette refusée : la campagne confirmée est conservée.' };
    latest.current = written.save; trace.persisted = true; setSave(written.save); return result;
  }
  return closed ? <p role="status">Scène fermée, sauvegarde conservée.</p> : <ReserveHuntCommandV1 save={save} context={context} onCommand={onCommand}
    onClose={() => exitRef.current ? exitRef.current.saveAndExit() : setClosed(true)}
    fieldSlot={save.reserveHuntV1?.active ? <ReserveHuntFieldV2 key={save.reserveHuntV1.active.runId} save={save} onCommand={onCommand}
      onExit={() => setClosed(true)} exitRef={exitRef} reducedMotion={new URLSearchParams(location.search).has('reduce')} /> : null} />;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
