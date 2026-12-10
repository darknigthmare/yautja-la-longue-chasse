import type { SceneAudioSound } from "./sceneAudio.ts";

export interface RtsHeardCrackV243 {
  id: string;
  at: number;
  heardByUnitIds: readonly string[];
}
export interface RtsIceSoundMemoryV243 {
  missionId: string;
  time: number;
  seen: Set<string>;
}

/** An original short ice-fracture cue on the game's existing effects bus.
 * It represents an audible material event, not speech, a scan or a film sample. */
export const RTS_ICE_CRACK_SOUND_V243: SceneAudioSound = {
  tones: [
    { frequency: 820, endFrequency: 260, duration: .075, gain: .025, type: "triangle", filterFrequency: 2200 },
    { frequency: 180, endFrequency: 52, duration: .28, delay: .025, gain: .04 },
  ],
  noises: [
    { duration: .055, gain: .055, filterType: "highpass", filterFrequency: 2400, endFilterFrequency: 900 },
    { duration: .16, delay: .065, gain: .035, filterFrequency: 1600, endFilterFrequency: 450 },
    { duration: .25, delay: .09, gain: .025, filterType: "lowpass", filterFrequency: 420, endFilterFrequency: 120 },
  ],
};

/** Only newly heard simulation events produce one-shots. Loading, switching
 * scenes, pausing and a blocked audio device never queue old cracks to replay.
 * No position or structural state can be inferred from this interface. */
export function updateRtsIceSoundMemoryV243(previous: RtsIceSoundMemoryV243 | null, frame: {
  missionId: string;
  time: number;
  enabled: boolean;
  running: boolean;
  cracks: readonly RtsHeardCrackV243[];
}): { memory: RtsIceSoundMemoryV243; audibleIds: string[] } {
  const memory = { missionId: frame.missionId, time: frame.time, seen: new Set(frame.cracks.map(event => event.id)) };
  if (!previous || previous.missionId !== frame.missionId || !frame.enabled || !frame.running ||
      !Number.isFinite(frame.time) || frame.time <= previous.time || frame.time - previous.time > .5) {
    return { memory, audibleIds: [] };
  }
  const emitted = new Set<string>();
  const audibleIds = frame.cracks.filter(event => {
    if (previous.seen.has(event.id) || emitted.has(event.id) || !event.heardByUnitIds.length ||
        !Number.isFinite(event.at) || event.at <= previous.time || event.at > frame.time || frame.time - event.at > .3) return false;
    emitted.add(event.id);
    return true;
  }).slice(0, 4).map(event => event.id);
  return { memory, audibleIds };
}
