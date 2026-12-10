import type { MimicryRecordingIdV275 } from "../sound";
import { calculateLineOfSightOcclusion, type AiOccluder } from "./huntSystems";
import {
  MAX_MIMICRY_TRAPS_V275, MIMICRY_HEARING_RADIUS_V275, mimicryClipV275,
  type MimicryClipIdV275, type MimicryTrapAudioV275,
} from "./mimicryTrapsV275";
import type { GameSceneAudio } from "./sceneAudio";
import type { WorldPoint } from "./worldBlueprints";
import type { YautjaVocalAudio, YautjaVocalReceipt } from "./yautjaVocalAudio";

type PlaybackStatus = Partial<Pick<GameSceneAudio, "isPlaying">>;
export type MimicryRecordedChannelV275 = Pick<GameSceneAudio, "playRecorded" | "setSpatial" | "stop" | "dispose"> & PlaybackStatus;
export type MimicryVocalChannelV275 = Pick<YautjaVocalAudio, "cue" | "setSpatial" | "stop" | "dispose"> & PlaybackStatus;
export interface MimicryAudioOptionsV275 {
  /** Both factories return a fresh, exclusively owned channel on GameAudio's effects bus. */
  createSceneAudio?: () => MimicryRecordedChannelV275 | null;
  createYautjaVocalAudio?: () => MimicryVocalChannelV275 | null;
}
export interface MimicryAudioSourceV275 extends WorldPoint { id: string }
export interface MimicryAudioFrameV275 {
  elapsedSeconds: number;
  listener: WorldPoint;
  /** If supplied, removal immediately releases the speaker; moving corpse anchors stay audible here. */
  sources?: readonly MimicryAudioSourceV275[];
  obstacles?: readonly AiOccluder[];
  paused?: boolean;
  alive?: boolean;
  hidden?: boolean;
}
export const MIMICRY_RECORDINGS_V275: Readonly<Partial<Record<MimicryClipIdV275, MimicryRecordingIdV275>>> = Object.freeze({
  "congo-releve": "mimicry-congo-releve",
  "congo-pirogue": "mimicry-congo-pirogue",
  "congo-guetteur": "mimicry-congo-guetteur",
});
/** Authored distances in Canvas world pixels, not film acoustics. */
export const MIMICRY_AUDIO_LIMITS_V275 = Object.freeze({
  channels: MAX_MIMICRY_TRAPS_V275, rememberedDevices: 4096,
  nearPixels: 24, panPixels: 96, maximumGain: .86,
});
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const point = (value: unknown): value is WorldPoint => object(value) && finite(value.x) && finite(value.y) &&
  Math.abs(value.x) <= 10_000_000 && Math.abs(value.y) <= 10_000_000;
const identifier = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 160 &&
  !/[\u0000-\u001f]/.test(value) && !["__proto__", "constructor", "prototype"].includes(value);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export function mimicrySpatialAudioV275(
  listener: WorldPoint, source: WorldPoint, obstacles: readonly AiOccluder[] = [],
) {
  if (!point(listener) || !point(source)) return { gain: 0, pan: 0, lowpassHz: 750, distance: Infinity, occlusion: 1 };
  const dx = source.x - listener.x, distance = Math.hypot(dx, source.y - listener.y);
  const validObstacles = obstacles.filter(obstacle => point(obstacle) && finite(obstacle.width) && obstacle.width > 0 &&
    finite(obstacle.height) && obstacle.height > 0 && finite(obstacle.protection));
  const occlusion = calculateLineOfSightOcclusion(listener, source, validObstacles);
  const falloff = clamp(1 - (distance - MIMICRY_AUDIO_LIMITS_V275.nearPixels) /
    (MIMICRY_HEARING_RADIUS_V275 - MIMICRY_AUDIO_LIMITS_V275.nearPixels), 0, 1);
  return {
    distance, occlusion,
    gain: MIMICRY_AUDIO_LIMITS_V275.maximumGain * falloff * falloff * (1 - .65 * occlusion),
    pan: clamp(dx / Math.max(MIMICRY_AUDIO_LIMITS_V275.panPixels, distance), -1, 1),
    lowpassHz: 12_000 - 11_250 * occlusion,
  };
}

type Channel = MimicryRecordedChannelV275 | MimicryVocalChannelV275;
type Playing = { channel: Channel; source: WorldPoint; until: number; receipt: YautjaVocalReceipt | null };

/** Consume only fresh trap.audio emissions from the current simulation tick.
 * No player receipt, facial cue, onSound dispatch, URL fetch, private context or unlock queue.
 * Stop keeps consumed serials: a paused, inaudible or unavailable recording never replays later. */
export function createMimicryAudioV275(options: MimicryAudioOptionsV275) {
  const playing = new Map<string, Playing>(), consumed = new Map<string, number>();
  let closed = false, lastNow = -Infinity, started = 0, suppressed = 0, failures = 0, released = 0;
  const release = (id: string) => {
    const voice = playing.get(id);
    if (!voice) return;
    playing.delete(id);
    try { voice.channel.stop(); } catch { failures++; }
    try { voice.channel.dispose(); } catch { failures++; }
    released++;
  };
  const stop = () => { for (const id of playing.keys()) release(id); };
  const refresh = (frame: MimicryAudioFrameV275) => {
    if (closed) return false;
    const validNow = finite(frame.elapsedSeconds) && frame.elapsedSeconds >= 0;
    const backwards = validNow && frame.elapsedSeconds < lastNow;
    if (validNow) lastNow = frame.elapsedSeconds;
    if (!validNow || backwards || !point(frame.listener) || frame.paused || frame.hidden || frame.alive === false) {
      stop(); return false;
    }
    const sources = frame.sources === undefined ? null : new Map(frame.sources
      .filter(source => identifier(source.id) && point(source)).map(source => [source.id, source]));
    for (const [id, voice] of playing) {
      const current = sources?.get(id);
      if ((sources && !current) || frame.elapsedSeconds >= voice.until) { release(id); continue; }
      if (current) voice.source = { x: current.x, y: current.y };
      try {
        // Native channels end with their actual sources. Older/custom ports
        // without this signal still have the bounded simulation deadline.
        if (voice.channel.isPlaying?.() === false) { release(id); continue; }
        if (voice.receipt) {
          const age = voice.receipt.time();
          if (!finite(age) || age < 0 || age >= voice.receipt.duration) { release(id); continue; }
        }
      } catch { failures++; release(id); continue; }
      const spatial = mimicrySpatialAudioV275(frame.listener, voice.source, frame.obstacles);
      if (spatial.gain <= 0) { release(id); continue; }
      try { voice.channel.setSpatial(spatial.gain, spatial.pan, spatial.occlusion > 0 ? spatial.lowpassHz : null); } catch { failures++; release(id); }
    }
    return true;
  };
  return {
    play(event: MimicryTrapAudioV275, frame: MimicryAudioFrameV275): boolean {
      const ready = refresh(frame);
      if (closed) return false;
      if (!object(event) || !identifier(event.deviceId) || !Number.isSafeInteger(event.serial) || event.serial <= 0 || event.serial > 1024) {
        suppressed++; return false;
      }
      const previous = consumed.get(event.deviceId);
      if (event.serial <= (previous ?? 0)) { suppressed++; return false; }
      // Never evict a tombstone and accidentally make an old emission playable again.
      if (previous === undefined && consumed.size >= MIMICRY_AUDIO_LIMITS_V275.rememberedDevices) { suppressed++; return false; }
      consumed.set(event.deviceId, event.serial);
      const clip = mimicryClipV275(event.clipId);
      if (!ready || !clip || !point(event) || !finite(event.playbackSeconds) || event.playbackSeconds <= 0) {
        suppressed++; return false;
      }
      const source = frame.sources?.find(item => item.id === event.deviceId);
      if (frame.sources && (!source || !point(source))) { suppressed++; return false; }
      const position = source ?? event;
      const spatial = mimicrySpatialAudioV275(frame.listener, position, frame.obstacles);
      if (spatial.gain <= 0) { suppressed++; return false; }
      release(event.deviceId);
      if (playing.size >= MIMICRY_AUDIO_LIMITS_V275.channels) { suppressed++; return false; }
      let channel: Channel | null = null, receipt: YautjaVocalReceipt | null = null;
      try {
        const recording = MIMICRY_RECORDINGS_V275[clip.id];
        if (recording) {
          const recorded = options.createSceneAudio?.() ?? null;
          channel = recorded;
          if (recorded) {
            recorded.setSpatial(spatial.gain, spatial.pan, spatial.occlusion > 0 ? spatial.lowpassHz : null);
            // Obstruction belongs to the moving channel. Keeping it in the
            // sample filter would leave the recording muffled after a wall clears.
            if (!recorded.playRecorded(recording, { gain: 1, pan: 0, lowpassHz: 12_000, preserveEnvelope: true })) {
              recorded.stop(); recorded.dispose(); channel = null; released++;
            }
          }
        } else {
          const vocal = options.createYautjaVocalAudio?.() ?? null;
          channel = vocal;
          if (vocal) {
            receipt = vocal.cue(clip.id === "yautja-roar" ? "roar" : "click", {
              maskClosed: false, variant: (event.serial - 1) % 3, gain: spatial.gain, pan: spatial.pan,
              lowpassHz: spatial.occlusion > 0 ? spatial.lowpassHz : null,
            });
            if (!receipt) { vocal.stop(); vocal.dispose(); channel = null; released++; }
          }
        }
        if (!channel) { suppressed++; return false; }
        playing.set(event.deviceId, { channel, source: { x: position.x, y: position.y }, receipt,
          until: frame.elapsedSeconds + Math.min(event.playbackSeconds, clip.playbackSeconds) });
        started++; return true;
      } catch {
        failures++;
        if (channel) {
          try { channel.stop(); } catch { failures++; }
          try { channel.dispose(); } catch { failures++; }
          released++;
        }
        return false;
      }
    },
    update(frame: MimicryAudioFrameV275): void { refresh(frame); },
    stop,
    dispose(): void { if (closed) return; closed = true; stop(); consumed.clear(); },
    stats: () => ({ active: playing.size, rememberedDevices: consumed.size, started, suppressed, failures, released, disposed: closed }),
  };
}
export type MimicryAudioControllerV275 = ReturnType<typeof createMimicryAudioV275>;
