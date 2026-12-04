'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PitCombatState } from './systems/pitCombat';
import { PIT_DLC_CATALOGUE } from './systems/pitDlcCatalogue';
import { isPitDlcPackAvailable } from './systems/pitDlcRuntime';
import {
  createPitDlcChallengeSession, finishPitDlcChallenges, loadPitDlcProgress,
  recordPitDlcChallengeFrame, savePitDlcProgress, pitDlcProgressStorageKey,
  type PitDlcChallengeOptions, type PitDlcChallengeSession, type PitDlcProgress,
} from './systems/pitDlcChallenges';

type StoredProgress = ReturnType<typeof loadPitDlcProgress>;
const EMPTY_PROGRESS: StoredProgress = { progress: null, failure: null };
const UNAVAILABLE_PROGRESS: StoredProgress = { progress: null, failure: 'unavailable' };
const progressCache = new Map<string, { serialized: string | null; value: StoredProgress }>();
const progressListeners = new Set<() => void>();
const serverProgress = () => EMPTY_PROGRESS;
function readStoredProgress(owner: string | undefined): StoredProgress {
  if (!owner || typeof window === 'undefined') return EMPTY_PROGRESS;
  try {
    const serialized = window.localStorage.getItem(pitDlcProgressStorageKey(owner));
    const cached = progressCache.get(owner);
    if (cached?.serialized === serialized) return cached.value;
    const value = loadPitDlcProgress(owner);
    progressCache.set(owner, { serialized, value });
    return value;
  } catch { return UNAVAILABLE_PROGRESS; }
}

/** Observes live ticks without changing combat, canonical saves, or replay data. */
export function usePitDlcProgress(owner: string | undefined) {
  const subscribe = useCallback((listener: () => void) => {
    progressListeners.add(listener);
    window.addEventListener('storage', listener);
    return () => { progressListeners.delete(listener); window.removeEventListener('storage', listener); };
  }, []);
  const getSnapshot = useCallback(() => readStoredProgress(owner), [owner]);
  const stored = useSyncExternalStore(subscribe, getSnapshot, serverProgress);
  const progress: PitDlcProgress | null = stored.progress;
  const [noticeState, setNoticeState] = useState<{ owner: string | undefined; text: string } | null>(null);
  const [equippedState, setEquippedState] = useState<{ owner: string | undefined; ids: readonly string[] } | null>(null);
  const equippedIds = equippedState && equippedState.owner === owner ? equippedState.ids : [];
  const notice = noticeState && noticeState.owner === owner ? noticeState.text
    : !owner ? 'Une sauvegarde de profil est nécessaire pour conserver les défis.'
    : stored.failure ? 'La progression des packs est indisponible ; son contenu a été conservé.' : '';
  const setNotice = useCallback((text: string) => setNoticeState({ owner, text }), [owner]);
  const session = useRef<PitDlcChallengeSession | null>(null);
  const clear = useCallback(() => { session.current = null; }, []);
  useEffect(() => clear, [owner, clear]);
  const begin = useCallback((state: PitCombatState, resultId: string, mode: PitDlcChallengeOptions['mode']) => {
    session.current = owner ? createPitDlcChallengeSession(state, {
      resultId, ownerSaveCreatedAt: owner, playerSlot: 0, mode,
      installedPackIds: PIT_DLC_CATALOGUE.packs.filter(pack => isPitDlcPackAvailable(pack.id)).map(pack => pack.id),
    }) : null;
    setNotice('');
  }, [owner, setNotice]);
  const observe = useCallback((state: PitCombatState) => {
    if (!session.current) return;
    if (session.current.ownerSaveCreatedAt !== owner || !isPitDlcPackAvailable(session.current.packId)) { clear(); return; }
    session.current = recordPitDlcChallengeFrame(session.current, state);
    if (state.phase !== 'match-over' || !owner) return;
    const loaded = loadPitDlcProgress(owner);
    const result = loaded.progress ? finishPitDlcChallenges(session.current, state, loaded.progress) : null;
    clear();
    if (!result?.accepted) return;
    if (!savePitDlcProgress(result.progress)) {
      setNotice('Les défis de ce duel n’ont pas pu être enregistrés. La progression précédente est conservée.');
      return;
    }
    progressListeners.forEach(listener => listener());
    if (result.unlockedChallengeIds.length) setNotice(`${result.unlockedChallengeIds.length} défi(s) du pack accompli(s) · récompenses ajoutées à la collection.`);
  }, [owner, clear, setNotice]);
  const equip = useCallback((id: string) => {
    if (!progress?.unlockedCosmeticIds.includes(id)) return;
    const definitions = PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.rewardDefinitions);
    const reward = definitions.find(entry => entry.id === id);
    if (!reward) return;
    setEquippedState(previous => {
      const current = previous && previous.owner === owner ? previous.ids : [];
      return { owner, ids: current.includes(id) ? current.filter(entry => entry !== id)
        : [...current.filter(entry => definitions.find(definition => definition.id === entry)?.type !== reward.type), id] };
    });
  }, [progress, owner]);
  const equipped = PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.rewardDefinitions).filter(reward => equippedIds.includes(reward.id));
  return { progress, notice, equippedIds, equipped, equip, begin, observe, clear };
}
