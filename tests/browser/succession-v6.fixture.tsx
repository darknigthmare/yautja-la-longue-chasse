/** The production FrontEnd owns every menu/slot operation below. Only the
 * destination session is a read-only fixture; it does not play the nursery. */
import { createRoot } from 'react-dom/client';
import CampaignFrontEnd, { type CampaignSessionEntry } from '../../app/game/CampaignFrontEnd';
import { TrainingPortraitV214 } from '../../app/game/TrainingBodyChoiceV214';
import { loadSaveWithStatus, writeSaveWithStatus, SAVE_STORAGE_KEY } from '../../app/game/save';
import { loadCampaignSlots, migrateLegacyCampaignSlot, saveCampaignCheckpoint, campaignSlotStorageKey } from '../../app/game/systems/campaignSlots';
import { lifePathRetiredV1 } from '../../app/game/systems/lifePathsV1';
import { successionReadoutV6 } from '../../app/game/systems/successionV6';
import { ARCHIVE_TRANSFER_JOURNAL_KEY } from '../../app/game/systems/archiveTransferGuard';
import type { SaveGame } from '../../app/game/types';

type Write = { key: string; bytes: number; fault: boolean };
type Fault = 'none' | 'quota-target' | 'activation-once';
declare global {
  interface Window {
    __successionQa: {
      ready: boolean; fault: Fault; writes: Write[];
      disk: () => Record<string, string | null>;
      save: () => SaveGame;
      catalog: typeof loadCampaignSlots;
      mutateSource: () => Promise<{ ok: boolean; failure?: string | null }>;
    };
  }
}
const nativeSet = Storage.prototype.setItem;
const writes: Write[] = [];
window.__successionQa = {
  ready: false, fault: 'none', writes,
  disk: () => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])),
  save: () => loadSaveWithStatus().save, catalog: loadCampaignSlots,
  mutateSource: async () => {
    const current = loadSaveWithStatus().save, catalog = loadCampaignSlots();
    // A retired hunter's history is protected. A legitimate settings write in
    // another tab still changes the reviewed archive and must stale the token.
    const saved = writeSaveWithStatus({ ...current,
      settings: { ...current.settings, screenShake: !current.settings.screenShake } });
    if (!saved.persisted) return { ok: false, failure: saved.failure };
    const result = await saveCampaignCheckpoint(1, { kind: 'auto', expectedRevision: catalog.slots[0].revision });
    return { ok: result.ok, failure: result.failure };
  },
};
Storage.prototype.setItem = function (key, value) {
  let fault = window.__successionQa.fault === 'quota-target' && key === campaignSlotStorageKey(2);
  if (window.__successionQa.fault === 'activation-once' && key === ARCHIVE_TRANSFER_JOURNAL_KEY && localStorage.getItem(campaignSlotStorageKey(2))) {
    fault = true; window.__successionQa.fault = 'none';
  }
  writes.push({ key, bytes: new TextEncoder().encode(String(value)).byteLength, fault });
  if (fault) throw new DOMException('Refus de stockage injecté par la recette', 'QuotaExceededError');
  return nativeSet.call(this, key, value);
};

function SessionFixture({ entry, onMainMenu }: { entry: CampaignSessionEntry; onMainMenu: () => void }) {
  const saved = loadSaveWithStatus(), save = saved.save, retired = lifePathRetiredV1(save), memory = successionReadoutV6(save);
  return <main className="succession-qa-session" data-qa-succession-session={entry.slotId} data-owner={entry.ownerCreatedAt}
    data-location={entry.location} data-retired={retired}>
    <p className="succession-qa-eyebrow">Session de destination · frontière de qualification</p>
    <h1>{retired ? 'Chronique de Kha’ra conservée' : 'Une nouvelle chronique à la nurserie'}</h1>
    <p>Cette vue lit la campagne réellement activée par le menu. Elle ne simule aucun déplacement, exercice ou rite d’enfance.</p>
    <div className="succession-qa-readout"><TrainingPortraitV214 appearance={save.appearance} /><dl>
      <div><dt>Nom</dt><dd data-qa-heir-name>{save.profile.hunterName}</dd></div>
      <div><dt>Partie / destination</dt><dd>{entry.slotId} / {entry.location}</dd></div>
      <div><dt>Propriétaire de la chronique</dt><dd data-qa-owner>{save.createdAt}</dd></div>
      <div><dt>Origine / gabarit</dt><dd data-qa-origin>{save.originV151?.originId} / {save.appearance.bodyMorphId} / {save.appearance.bodyBuildIdV180}</dd></div>
      <div><dt>Honneur enregistré</dt><dd data-qa-honor>{save.profile.honor}</dd></div>
      <div><dt>Rang de la chronique</dt><dd data-qa-rank>{memory.rank}</dd></div>
      <div><dt>Prologue</dt><dd data-qa-nursery>{save.prologue?.status ?? 'chronique adulte'} / {save.prologue?.checkpoint.phase ?? memory.closure?.label}</dd></div>
      <div><dt>Legs reçu</dt><dd data-qa-heritage>{save.heritageV152?.inheritance?.testament.id ?? 'aucun legs reçu'}</dd></div>
    </dl></div>
    {retired && <p data-qa-closed-memory>{memory.closure?.label}. Le testament et la vie précédente restent dans cette partie.</p>}
    <button type="button" onClick={onMainMenu}>Retour au menu principal</button>
  </main>;
}

async function boot() {
  const params = new URLSearchParams(location.search);
  if (!localStorage.getItem(SAVE_STORAGE_KEY)) {
    const fixtures = await fetch('/fixture-data.json').then(response => response.json()) as Record<string, SaveGame>;
    const source = params.get('source') === 'living' ? fixtures.living : fixtures.retired;
    const saved = writeSaveWithStatus(source);
    if (!saved.persisted) throw new Error('Précondition de campagne : ' + saved.failure);
    const migrated = await migrateLegacyCampaignSlot();
    if (!migrated.ok) throw new Error('Migration de précondition : ' + migrated.message);
  }
  window.__successionQa.ready = true;
  const root = createRoot(document.getElementById('root')!);
  if (params.has('writer')) root.render(<p>Onglet secondaire de la recette : écritures par les services de campagne actuels.</p>);
  else root.render(<CampaignFrontEnd SessionComponent={SessionFixture} />);
}
void boot();
