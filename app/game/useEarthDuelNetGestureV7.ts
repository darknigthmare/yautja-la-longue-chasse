import { useEffect, useState, useSyncExternalStore } from 'react';
import { useHomeworldReducedMotionV77 } from './useHomeworldReducedMotionV77';
import { createEarthDuelNetPresentationV7, type EarthDuelNetWitnessV7 } from './earthDuelNetGestureV7';

const subscribeVisibility = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
};
const hidden = () => document.visibilityState === 'hidden';
const serverVisible = () => false;

/** A cancellable presentation RAF, only after an observed accepted gesture.
 * It owns no action, damage, capture witness, timer or command in the game. */
export function useEarthDuelNetGestureV7(witness: EarthDuelNetWitnessV7 | null, blocked: boolean, reducedMotion: boolean) {
  const pageHidden = useSyncExternalStore(subscribeVisibility, hidden, serverVisible);
  const mediaReduced = useHomeworldReducedMotionV77();
  const suspended = blocked || pageHidden, reduced = reducedMotion || mediaReduced;
  const [store] = useState(() => createEarthDuelNetPresentationV7(witness, { suspended, reducedMotion: reduced }));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const encoded = JSON.stringify(witness);
  useEffect(() => {
    store.observe(JSON.parse(encoded) as EarthDuelNetWitnessV7 | null, { suspended, reducedMotion: reduced });
    if (suspended || reduced || !store.getSnapshot().active) return;
    let request = 0, last: number | null = null;
    const renderFrame = (now: number) => {
      if (last !== null) store.advance(now - last);
      last = now;
      if (store.getSnapshot().active) request = requestAnimationFrame(renderFrame);
    };
    request = requestAnimationFrame(renderFrame);
    return () => { cancelAnimationFrame(request); last = null; };
  }, [store, encoded, suspended, reduced]);
  return snapshot;
}
