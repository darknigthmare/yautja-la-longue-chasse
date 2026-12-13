/** Presentation only: the saved deployment ticks remain the sole timeline.
 * Transport effects are original synth cues on GameAudio's existing effects bus;
 * they are not film recordings, voices, or information supplied to the prey AI. */
import type { ReserveHuntDeploymentReadoutV1 } from './reserveHuntDeploymentV1';
import type { SceneAudioPort, SceneAudioSound } from './sceneAudio';

export const RESERVE_DEPLOYMENT_AUDIO_TIMING_V1 = Object.freeze({
  ticksPerSecond: 30, maxLatenessTicks: 8, maxAdvanceTicks: 15, cueChannels: 2,
});

/** Short latch, canopy, braking and ground-contact sounds. No mask signal or
 * vocalisation is invented for an unequipped hunter. A readiness cue is the last
 * harness/strap contact, including when the chosen challenge is unarmed. */
export const RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1 = {
  release: {
    tones: [{ frequency: 150, endFrequency: 65, duration: .12, gain: .016, type: 'triangle', filterFrequency: 500 }],
    noises: [{ duration: .26, gain: .026, filterFrequency: 950, endFilterFrequency: 220 }],
  },
  canopy: {
    noises: [{ duration: .06, gain: .032, filterType: 'highpass', filterFrequency: 1_900, endFilterFrequency: 550 },
      { duration: .28, gain: .038, filterType: 'lowpass', filterFrequency: 820, endFilterFrequency: 190 }],
  },
  podBrake: {
    tones: [{ frequency: 78, endFrequency: 45, duration: .25, gain: .022, type: 'triangle', filterFrequency: 300 }],
    noises: [{ duration: .28, gain: .032, filterType: 'lowpass', filterFrequency: 960, endFilterFrequency: 330 }],
  },
  heavyBrake: {
    tones: [{ frequency: 58, endFrequency: 34, duration: .28, gain: .025, type: 'triangle', filterFrequency: 220 }],
    noises: [{ duration: .3, gain: .037, filterType: 'lowpass', filterFrequency: 720, endFilterFrequency: 240 }],
  },
  land: {
    tones: [{ frequency: 72, endFrequency: 38, duration: .14, gain: .039 }],
    noises: [{ duration: .26, gain: .04, filterType: 'lowpass', filterFrequency: 470, endFilterFrequency: 110 }],
  },
  cargoLand: {
    tones: [{ frequency: 105, endFrequency: 46, duration: .2, gain: .047, type: 'triangle', filterFrequency: 420 }],
    noises: [{ duration: .28, gain: .036, filterFrequency: 950, endFilterFrequency: 220 }],
  },
  heavyLand: {
    tones: [{ frequency: 61, endFrequency: 29, duration: .28, gain: .052 }],
    noises: [{ duration: .3, gain: .043, filterType: 'lowpass', filterFrequency: 430, endFilterFrequency: 100 }],
  },
  ready: {
    tones: [{ frequency: 260, endFrequency: 160, duration: .07, gain: .01, type: 'triangle', filterFrequency: 500 }],
    noises: [{ duration: .22, gain: .016, filterFrequency: 1_200, endFilterFrequency: 480 }],
  },
  freefallWind: { noises: [{ filterType: 'lowpass', filterFrequency: 1_300, gain: .025 }] },
  canopyWind: { noises: [{ filterType: 'lowpass', filterFrequency: 650, gain: .012 }] },
  brakingWind: { noises: [{ filterType: 'lowpass', filterFrequency: 420, gain: .019 }] },
} as const satisfies Record<string, SceneAudioSound>;

type SoundId = keyof typeof RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1;
type Event = ReserveHuntDeploymentReadoutV1['events'][number];
export interface ReserveHuntDeploymentSoundCueV1 {
  id: string; actorId: string; actorKind: Event['kind']; sceneId: string;
  kind: 'release' | 'open' | 'land' | 'ready'; atTick: number; soundId: SoundId;
}
export interface ReserveHuntDeploymentAudioFrameV1 {
  runId: string; tick: number; readout: ReserveHuntDeploymentReadoutV1;
}
export interface ReserveHuntDeploymentAudioOptionsV1 { enabled: boolean; paused: boolean }
export interface ReserveHuntDeploymentAudioPortsV1 {
  wind: SceneAudioPort;
  /** Exactly two independently owned short-cue channels bound the live voices. */
  cues: readonly [SceneAudioPort, SceneAudioPort];
}

export function reserveHuntDeploymentSoundCuesV1(readout: ReserveHuntDeploymentReadoutV1): ReserveHuntDeploymentSoundCueV1[] {
  if (!readout.enabled) return [];
  return readout.events.flatMap(event => {
    const make = (kind: ReserveHuntDeploymentSoundCueV1['kind'], atTick: number, soundId: SoundId): ReserveHuntDeploymentSoundCueV1 => ({
      id: `${event.id}:${kind}:${atTick}`, actorId: event.id, actorKind: event.kind, sceneId: event.sceneId, kind, atTick, soundId,
    });
    return [make('release', event.releaseTick, 'release'),
      make('open', event.openTick, event.transport === 'parachute' ? 'canopy' : event.transport === 'heavy' ? 'heavyBrake' : 'podBrake'),
      make('land', event.landTick, event.transport === 'heavy' ? 'heavyLand' : event.kind === 'cargo' ? 'cargoLand' : 'land'),
      ...(event.kind === 'player' ? [make('ready', event.readyTick, 'ready')] : [])];
  }).sort((a, b) => a.atTick - b.atTick || a.id.localeCompare(b.id));
}

/** The montage follows its camera. Other sectors cannot announce unseen
 * landings, and a head start on the ground has no continuing freefall wind. */
export function reserveHuntDeploymentWindV1(readout: ReserveHuntDeploymentReadoutV1): SoundId | null {
  if (!readout.enabled || !readout.active) return null;
  const visible = readout.events.filter(event => event.sceneId === readout.focusSceneId && readout.focusActorIds.includes(event.id));
  if (visible.some(event => event.phase === 'freefall')) return 'freefallWind';
  if (visible.some(event => event.phase === 'braking' && event.transport !== 'parachute')) return 'brakingWind';
  return visible.some(event => event.phase === 'braking') ? 'canopyWind' : null;
}

const priority = (cue: ReserveHuntDeploymentSoundCueV1) =>
  ({ player: 1_000, cargo: 500, support: 200, prey: 0 }[cue.actorKind]) +
  ({ ready: 100, land: 90, open: 70, release: 30 }[cue.kind]);

/** No timeout schedules a future action. The director consumes observations,
 * including muted/paused observations, and never writes an audio cursor to a
 * save. Reload baselines, reverse observations and explicit skip cannot replay
 * old releases. Short tails keep their own channels when the wind stops. */
export class ReserveHuntDeploymentAudioV1 {
  private readonly ports: ReserveHuntDeploymentAudioPortsV1;
  private runId: string;
  private consumedTick: number;
  private windKey: string | null = null;
  private channel = 0;
  private live = false;
  private stopped = false;
  private skipped = false;
  private disposed = false;

  constructor(ports: ReserveHuntDeploymentAudioPortsV1, saved: Pick<ReserveHuntDeploymentAudioFrameV1, 'runId' | 'tick'>) {
    this.ports = ports;
    this.runId = saved.runId;
    this.consumedTick = Number.isSafeInteger(saved.tick) && saved.tick >= 0 ? saved.tick : 0;
  }

  /** Called by the existing resume gesture; blocked autoplay retains no cue. */
  unlock(): void {
    if (this.disposed || this.skipped) return;
    this.stopped = false;
    this.live = true;
    this.ports.wind.unlock();
    for (const voice of this.ports.cues) voice.unlock();
  }

  sync(frame: ReserveHuntDeploymentAudioFrameV1, options: ReserveHuntDeploymentAudioOptionsV1): void {
    if (this.disposed) return;
    const { tick, readout } = frame;
    if (!Number.isSafeInteger(tick) || tick < 0) { this.silence(); return; }
    if (frame.runId !== this.runId) {
      this.silence(); this.runId = frame.runId; this.consumedTick = tick;
      this.stopped = false; this.skipped = false; this.channel = 0;
    }
    const previous = this.consumedTick;
    this.consumedTick = Math.max(previous, tick);
    if (!readout.enabled || !options.enabled || options.paused || this.stopped || this.skipped || tick < previous) {
      this.silence(); return;
    }
    const seek = tick - previous > RESERVE_DEPLOYMENT_AUDIO_TIMING_V1.maxAdvanceTicks;
    if (seek) this.silence();
    const wind = reserveHuntDeploymentWindV1(readout);
    if (wind) {
      this.windKey = `${frame.runId}:${readout.focusSceneId}:${wind}`;
      this.live = true;
      this.ports.wind.loop(this.windKey, RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1[wind]);
    } else if (this.windKey !== null) {
      this.ports.wind.stop(); this.windKey = null;
    }
    // Both endpoints of a large external jump are still consumed. A camera
    // arriving at another sector likewise cannot reveal its past sounds.
    if (seek || tick === previous) return;
    const due = reserveHuntDeploymentSoundCuesV1(readout).filter(cue => cue.atTick > previous && cue.atTick <= tick &&
      tick - cue.atTick <= RESERVE_DEPLOYMENT_AUDIO_TIMING_V1.maxLatenessTicks && cue.sceneId === readout.focusSceneId &&
      readout.focusActorIds.includes(cue.actorId));
    due.sort((a, b) => priority(b) - priority(a) || b.atTick - a.atTick || a.id.localeCompare(b.id));
    for (const cue of due.slice(0, RESERVE_DEPLOYMENT_AUDIO_TIMING_V1.cueChannels)) {
      const voice = this.ports.cues[this.channel];
      this.channel = (this.channel + 1) % this.ports.cues.length;
      voice.stop(); // Reusing a channel cannot accumulate still-playing pulses.
      this.live = true;
      voice.play(RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1[cue.soundId], {
        offsetSeconds: (tick - cue.atTick) / RESERVE_DEPLOYMENT_AUDIO_TIMING_V1.ticksPerSecond,
      });
    }
  }

  /** Immediate lifecycle latch: a queued React observation cannot restart the
   * wind between a blur/pause event and the paused render. Resume must unlock. */
  stop(): void { if (!this.disposed) { this.stopped = true; this.silence(); } }

  /** Unlike a frame gap, an intentional one-tick skip also suppresses ready. */
  skip(): void { if (!this.disposed) { this.skipped = true; this.silence(); } }

  private silence(): void {
    if (!this.live) return;
    this.live = false; this.windKey = null;
    this.ports.wind.stop();
    for (const voice of this.ports.cues) voice.stop();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true; this.live = false; this.windKey = null;
    this.ports.wind.dispose();
    for (const voice of this.ports.cues) voice.dispose();
  }
}
