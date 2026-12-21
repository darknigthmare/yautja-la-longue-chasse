/** Ask the host once. The host alone acquires and releases the probe context. */
export function checkSpeeAvailability(probe: () => boolean):
  {ok: true} | {ok: false; reason: 'no-webgl2' | 'probe-error'} {
  try {
    return probe() === true ? {ok: true} : {ok: false, reason: 'no-webgl2'};
  } catch {
    return {ok: false, reason: 'probe-error'};
  }
}

/** A single in-memory trial. There is no world, native owner or checkpoint. */
export interface TemporarySpeeSession {
  /** Opaque identity unique to this attempt, dropped on disposal. */
  readonly profile: symbol | null;
  /** Admit one start unless the host already cancelled the attempt. */
  start(signal: AbortSignal): Promise<void>;
  /** Release immediately, including before start. Safe to call repeatedly. */
  dispose(): Promise<void>;
}

/** Create an isolated handle synchronously so the host can own it before start. */
export function createTemporarySpeeSession(): TemporarySpeeSession {
  let profile: symbol | null = Symbol();
  let started = false;
  return {
    get profile() { return profile; },
    async start(signal) {
      if (signal.aborted) throw signal.reason ?? new Error('Cancelled');
      if (profile === null || started) throw new Error('Inactive or already started');
      started = true;
    },
    async dispose() { profile = null; },
  };
}
