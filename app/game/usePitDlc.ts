'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { getPitDlcSnapshot, subscribePitDlc, refreshPitDlc, PIT_DLC_INITIAL_SNAPSHOT } from './systems/pitDlcRuntime';

export function usePitDlc() {
  const value = useSyncExternalStore(subscribePitDlc, getPitDlcSnapshot, () => PIT_DLC_INITIAL_SNAPSHOT);
  useEffect(() => { void refreshPitDlc(); }, []);
  return value;
}
