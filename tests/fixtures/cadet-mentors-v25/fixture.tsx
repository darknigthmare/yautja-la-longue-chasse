import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CadetSparringArenaV24 from '../../../app/game/CadetSparringArenaV24';
import CompanionResidencePanel from '../../../app/game/CompanionResidencePanel';
import CompanionQuartersScene from '../../../app/game/CompanionQuartersScene';
import { actCompanionResidence, type CompanionResidenceAction, type CompanionResidenceObservation } from '../../../app/game/systems/companionResidence';
import { CLAN_SHIP_INTERIOR_ROOMS } from '../../../app/game/systems/clanShipInterior';
import type { CadetSparringFrameV24 } from '../../../app/game/systems/cadetSparringV24';
import type { CadetSparringMentorIdV25 } from '../../../app/game/systems/cadetMentorsV25';
import type { AcolyteCandidateIdV1 } from '../../../app/game/systems/acolyteProfilesV1';
import type { SaveGame } from '../../../app/game/types';
import { exportSave, parseSaveImport } from '../../../app/game/save';

// Only the RAF clock and persistence fault switches are test controls. Movement,
// input events, replay validation, residence transactions and rendering are real.
let clock = 0, sequence = 0;
const frames = new Map<number, FrameRequestCallback>();
window.requestAnimationFrame = callback => { const id = ++sequence; frames.set(id, callback); return id; };
window.cancelAnimationFrame = id => { frames.delete(id); };
const STORAGE_KEY = 'yautja-cadet-mentors-v25-qa';
const SHIP = 'classic-predator-spaceship' as const;
interface Qa {
  received: CadetSparringFrameV24[][];
  writer: 'accept' | 'reject' | 'throw';
  cancels: number;
  ready: boolean;
  pending: () => number;
  advance: (count: number) => number;
  setEnabled: (value: boolean) => void;
  select: (id: AcolyteCandidateIdV1, mentor: CadetSparringMentorIdV25) => void;
  readSave: () => SaveGame | null;
  actions: { type: string; changed: boolean }[];
}
declare global { interface Window { __cadetMentorQa: Qa } }
const qa: Qa = {
  received: [], writer: 'accept', cancels: 0, ready: false,
  pending: () => frames.size,
  advance(count) {
    let callbacks = 0;
    for (let i = 0; i < count; i++) {
      clock += 1000 / 30 + .001;
      const batch = [...frames.values()]; frames.clear(); callbacks += batch.length;
      batch.forEach(callback => callback(clock));
    }
    return callbacks;
  },
  setEnabled: () => {}, select: () => {}, readSave: () => null, actions: [],
};
window.__cadetMentorQa = qa;

function ArenaFixture() {
  const [id, setId] = useState<AcolyteCandidateIdV1>('cadet-sable');
  const [mentor, setMentor] = useState<CadetSparringMentorIdV25>('lance-fendue');
  const [enabled, setEnabled] = useState(true), [session, setSession] = useState(1);
  useEffect(() => {
    qa.setEnabled = setEnabled;
    qa.select = (id, mentor) => { setId(id); setMentor(mentor); setSession(value => value + 1); };
    qa.ready = true;
  }, []);
  return <main className="arena-fixture"><button id="outside">Hors de l’arène</button>
    <CadetSparringArenaV24 cadetId={id} mentorId={mentor} sessionRevision={session} enabled={enabled}
      onComplete={tape => {
        if (qa.writer === 'throw') throw new Error('Injected QA writer failure');
        qa.received.push(tape); return qa.writer === 'accept';
      }} onCancel={() => { qa.cancels++; return true; }} />
  </main>;
}

function CampaignFixture({ initial }: { initial: SaveGame }) {
  const [save, setSave] = useState<SaveGame>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return initial;
    const restored = parseSaveImport(stored);
    if (!restored.save) throw new Error(`Invalid QA save: ${restored.failure}`);
    return restored.save;
  });
  const [suspended, setSuspended] = useState(false);
  useEffect(() => { qa.readSave = () => structuredClone(save); }, [save]);
  useEffect(() => { qa.setEnabled = value => setSuspended(!value); qa.ready = true; }, []);
  function write(action: CompanionResidenceAction, observation: CompanionResidenceObservation) {
    if (qa.writer === 'throw') throw new Error('Injected QA writer failure');
    if (qa.writer === 'reject') return false;
    const result = actCompanionResidence(action, {
      save, site: 'clan', selectedShipId: SHIP, ownedShipIds: [SHIP, 'wolf-ship'], active: !suspended, observation,
    });
    if (!result.accepted) return false;
    const next = result.changed ? { ...save, companionResidence: result.state,
      profile: { ...save.profile, clanMarks: result.clanMarks },
      ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) } : save;
    localStorage.setItem(STORAGE_KEY, exportSave(next));
    setSave(next); qa.actions.push({ type: action.type, changed: result.changed }); return true;
  }
  return <main className="campaign-fixture"><h1>Cercle du Clan Ship · fixture de vérification</h1>
    <CompanionResidencePanel controlled={{ save, selectedShipId: SHIP, ownedShipIds: [SHIP, 'wolf-ship'], onAction: write }}
      site="clan" suspended={suspended} stationId="entrainement"
      observe={() => ({ site: 'clan', roomId: 'entrainement', ...CLAN_SHIP_INTERIOR_ROOMS.entrainement.servicePoint })}
      onNavigate={() => {}} />
    <div className="quarters-fixture" aria-label="Projection du cercle">
      <CompanionQuartersScene save={save} site="clan" shipId="avp-predator-mothership" roomId="entrainement" />
    </div>
  </main>;
}

const container = document.getElementById('root')!;
if (new URLSearchParams(location.search).get('mode') === 'panel') {
  fetch('/ready.json').then(response => response.json()).then((save: SaveGame) => {
    createRoot(container).render(<CampaignFixture initial={save} />);
  });
} else createRoot(container).render(<ArenaFixture />);
