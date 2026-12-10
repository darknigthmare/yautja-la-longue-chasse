"use client";

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { SceneAudioPort } from './systems/sceneAudio';
import { ReserveHuntDeploymentAudioV1, type ReserveHuntDeploymentAudioFrameV1 } from './systems/reserveHuntDeploymentAudioV1';

export interface ReserveHuntDeploymentAudioPropsV1 extends ReserveHuntDeploymentAudioFrameV1 {
  createSceneAudio?(): SceneAudioPort | null;
  paused: boolean;
  /** The scene keeps the existing effects/master mix; zero sliders also stop
   * allocating voices. Changing volume cannot queue a missed sound for later. */
  enabled: boolean;
}

/** Call from the persistent field parent, which observes the natural handoff
 * tick after the deployment component disappears. No separate AudioContext,
 * gesture handler, simulation loop, wall-clock timer or persistent save field. */
export function useReserveHuntDeploymentAudioV1(options: ReserveHuntDeploymentAudioPropsV1) {
  const latest = useRef(options);
  const director = useRef<ReserveHuntDeploymentAudioV1 | null>(null);
  const { createSceneAudio, runId, tick, readout, paused, enabled } = options;
  const prepare = useCallback(() => {
    if (director.current) return director.current;
    const factory = latest.current.createSceneAudio;
    // Legacy/already completed sessions and an initially silent mix do not
    // acquire unused channels. Enabling sound later baselines the current tick.
    if (!factory || !latest.current.enabled || !latest.current.readout.enabled || !latest.current.readout.active) return null;
    const wind = factory();
    if (!wind) return null;
    const first = factory(), second = factory();
    if (!first || !second) { wind.dispose(); first?.dispose(); second?.dispose(); return null; }
    const next = new ReserveHuntDeploymentAudioV1({ wind, cues: [first, second] }, latest.current);
    director.current = next;
    return next;
  }, []);
  useEffect(() => { latest.current = { createSceneAudio, runId, tick, readout, paused, enabled }; },
    [createSceneAudio, runId, tick, readout, paused, enabled]);

  useEffect(() => {
    const stop = () => director.current?.stop();
    const visibility = () => { if (document.hidden) stop(); };
    window.addEventListener('blur', stop);
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('blur', stop);
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', visibility);
      director.current?.dispose(); director.current = null;
    };
  }, [createSceneAudio]);

  useEffect(() => {
    const audio = prepare();
    audio?.sync({ runId, tick, readout }, {
      enabled, paused: paused || document.hidden || !document.hasFocus(),
    });
  }, [createSceneAudio, runId, tick, readout, paused, enabled, prepare]);

  const unlock = useCallback(() => { prepare()?.unlock(); }, [prepare]);
  const stop = useCallback(() => { director.current?.stop(); }, []);
  const skip = useCallback(() => { director.current?.skip(); }, []);
  return useMemo(() => ({ unlock, stop, skip }), [unlock, stop, skip]);
}
