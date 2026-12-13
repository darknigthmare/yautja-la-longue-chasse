/** The Isles V1 · Infestation · sounds made by the code (answer 48 of the brief): hisses, clicks, the alarm of the seeder,
 * the murmur of the hive, the warning before a parasite leaps, and the sounds of the kit (acid, tracker, fire tool).
 * No file: every sound is a recipe of tones and filtered noises (app/game/data/islesInfestationKitV1.json, key `audio`)
 * in the vocabulary of the scene voices (app/game/systems/sceneAudio.ts SceneAudioSound), so the mode's audio engine
 * (islesAudioEngineV1.ts) can play them on the effects bus of its GameAudio.
 * The logic is pure: what sounds, how loud, on which side and when is worked out here without any AudioContext; the
 * small player at the end only hands the result to voices it is given. */
import {islesAudioLoopGainV1, islesAudioPanV1, islesAudioStepV1} from "./islesAudioV1";
import kitJson from "../data/islesInfestationKitV1.json";

/** A tone of a recipe (same fields as SceneAudioTone). */
export interface InfestationToneV1 { frequency: number; endFrequency?: number; duration?: number; delay?: number; gain?: number;
  type?: "sine" | "square" | "sawtooth" | "triangle"; filterFrequency?: number }
/** A filtered noise of a recipe (same fields as SceneAudioNoise). */
export interface InfestationNoiseV1 { duration?: number; delay?: number; gain?: number; filterFrequency?: number; endFilterFrequency?: number;
  filterType?: "lowpass" | "highpass" | "bandpass" }
/** A sound ready for a scene voice. */
export interface InfestationSoundV1 { tones?: InfestationToneV1[]; noises?: InfestationNoiseV1[] }

export type InfestationCueIdV1 = "hiss" | "clicks" | "leap-warning" | "egg-open" | "seeder-alarm" | "hive-drip" | "acid-sizzle" | "tracker-ping" | "queen-shriek";
export type InfestationLoopIdV1 = "hive" | "fire";

export interface InfestationCueRuleV1 extends InfestationSoundV1 {
  /** Caption for the subtitles of sounds. */
  caption: string;
  audibleMeters: number; minIntervalSeconds: number; priority: number; pitchSpread: number;
  /** Never quieter than this share of its gain while audible, and never dropped by the cap of a step. */
  floorGain?: number;
  /** The recipe is played `count` times (a draw between the two bounds), `intervalSeconds` apart (a draw each time). */
  repeat?: {count: [number, number]; intervalSeconds: [number, number]};
}
export interface InfestationLoopRuleV1 extends InfestationSoundV1 { caption: string; near: number; far: number; gain: number;
  /** Share of the gain a just-born hive already has; the rest comes with its size. */
  sizeFloor: number }
export interface InfestationAudioRulesV1 {
  steps: number; voices: number; maxCuesPerStep: number; nearShare: number;
  cues: Record<InfestationCueIdV1, InfestationCueRuleV1>;
  loops: Record<InfestationLoopIdV1, InfestationLoopRuleV1>;
  alarm: {periodSeconds: number};
  hiveDrip: {minSeconds: number; maxSeconds: number};
}

/** The rules of the data file. */
export const ISLES_INFESTATION_AUDIO_RULES_V1 = (kitJson as unknown as {audio: InfestationAudioRulesV1}).audio;

const unit = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
const draw = (random: () => number) => unit(random());

/** Gain 0..1 of a signal heard `meters` away: whole close by, fading to nothing at `audibleMeters`. */
export function infestationCueGainV1(rules: InfestationAudioRulesV1, id: InfestationCueIdV1, meters: number): number {
  const cue = rules.cues[id];
  if (!cue || !(meters >= 0) || !(meters < cue.audibleMeters)) return 0;
  const near = cue.audibleMeters * unit(rules.nearShare);
  const gain = meters <= near ? 1 : (cue.audibleMeters - meters) / (cue.audibleMeters - near);
  return Math.max(gain, unit(cue.floorGain ?? 0));
}

export interface InfestationCueSoundV1 { sound: InfestationSoundV1; gain: number; caption: string;
  /** Seconds until its last layer ends. */
  seconds: number }

/** The sound of one signal heard `meters` away, or null when it is too far. The draws vary its pitch and, for the
 * repeated ones (clicks, alarm, warning), their number and their spacing. */
export function infestationCueSoundV1(rules: InfestationAudioRulesV1, id: InfestationCueIdV1, meters: number, random: () => number): InfestationCueSoundV1 | null {
  const cue = rules.cues[id], gain = infestationCueGainV1(rules, id, meters);
  if (!cue || !(gain > 0)) return null;
  const pitch = 1 + (draw(random) * 2 - 1) * cue.pitchSpread;
  const [low, high] = cue.repeat?.count ?? [1, 1];
  const count = Math.max(1, Math.min(32, Math.round(low + draw(random) * (high - low))));
  const tones: InfestationToneV1[] = [], noises: InfestationNoiseV1[] = [];
  let offset = 0, seconds = 0;
  for (let i = 0; i < count; i++) {
    if (i > 0) { const [a, b] = cue.repeat!.intervalSeconds; offset += a + draw(random) * (b - a); }
    for (const tone of cue.tones ?? []) {
      tones.push({...tone, frequency: tone.frequency * pitch, ...(tone.endFrequency !== undefined ? {endFrequency: tone.endFrequency * pitch} : {}),
        delay: (tone.delay ?? 0) + offset, gain: (tone.gain ?? 1) * gain});
      seconds = Math.max(seconds, (tone.delay ?? 0) + offset + (tone.duration ?? 0));
    }
    for (const noise of cue.noises ?? []) {
      noises.push({...noise, delay: (noise.delay ?? 0) + offset, gain: (noise.gain ?? 1) * gain});
      seconds = Math.max(seconds, (noise.delay ?? 0) + offset + (noise.duration ?? 0));
    }
  }
  return {sound: {...(tones.length ? {tones} : {}), ...(noises.length ? {noises} : {})}, gain, caption: cue.caption, seconds};
}

export interface InfestationLoopSoundV1 { key: string; sound: InfestationSoundV1; gain: number; caption: string }

/** The loop of the hive (or of the fire tool) heard `meters` away, for a hive of `size` 0..1; null when silent. The gain
 * moves by steps, so the loop is rebuilt only when it crosses one (its key then changes). */
export function infestationLoopSoundV1(rules: InfestationAudioRulesV1, id: InfestationLoopIdV1, meters: number, size = 1): InfestationLoopSoundV1 | null {
  const loop = rules.loops[id];
  if (!loop) return null;
  const raw = islesAudioLoopGainV1(loop, meters) * (loop.sizeFloor + (1 - loop.sizeFloor) * unit(size));
  const gain = islesAudioStepV1(rules, raw, loop.gain);
  if (!(gain > 0)) return null;
  return {key: id + ":" + gain.toFixed(4), gain, caption: loop.caption,
    sound: {tones: (loop.tones ?? []).map(tone => ({...tone, gain: (tone.gain ?? 1) * gain})), noises: (loop.noises ?? []).map(noise => ({...noise, gain: (noise.gain ?? 1) * gain}))}};
}

// ───────────────────────────── What sounds this step ─────────────────────────────

/** What the mode reports each step (positions in metres). */
export interface InfestationAudioFrameV1 {
  seconds: number; yaw: number; listener: {x: number; z: number};
  /** Things that just happened: a creature hissed, an egg opened, a parasite is about to leap… */
  events: readonly {cue: InfestationCueIdV1; x: number; z: number}[];
  /** The nearest hive or nest, with its size 0..1; null when there is none. */
  hive: {x: number; z: number; size: number} | null;
  /** The seeder; `alarm`: it is laying, or its capsule just landed. */
  seeder: {x: number; z: number; alarm: boolean} | null;
  /** The hunter's fire tool is burning. */
  fire?: boolean;
}
export interface InfestationAudioStateV1 { lastAt: Partial<Record<InfestationCueIdV1, number>>; nextAlarm: number; nextDrip: number | null }
export interface InfestationCuePlayV1 extends InfestationCueSoundV1 { cue: InfestationCueIdV1; meters: number;
  /** Left/right −1..1 for the camera of the frame. */
  pan: number }
export interface InfestationAudioStepV1 {
  state: InfestationAudioStateV1;
  cues: InfestationCuePlayV1[];
  loops: Record<InfestationLoopIdV1, (InfestationLoopSoundV1 & {pan: number}) | null>;
  /** Audible signals left out this step (too soon after the same one, or over the cap). */
  dropped: number;
}

/** Nothing has sounded yet. */
export function createInfestationAudioStateV1(): InfestationAudioStateV1 { return {lastAt: {}, nextAlarm: 0, nextDrip: null}; }

/** One step: the signals to play now (the nearest of each kind, the most urgent first, the warning of a leap always),
 * the alarm of the seeder at its period, the drips of a near hive at drawn delays, and the loops with their gain. */
export function stepInfestationAudioV1(state: InfestationAudioStateV1, rules: InfestationAudioRulesV1, frame: InfestationAudioFrameV1, random: () => number): InfestationAudioStepV1 {
  const at = frame.listener, far = (p: {x: number; z: number}) => Math.hypot(p.x - at.x, p.z - at.z);
  const lastAt = {...state.lastAt};
  let {nextAlarm, nextDrip} = state, dropped = 0;
  const wanted: {cue: InfestationCueIdV1; x: number; z: number; meters: number; order: number}[] = [];
  const want = (cue: InfestationCueIdV1, p: {x: number; z: number}) => {
    const meters = far(p);
    if (rules.cues[cue] && infestationCueGainV1(rules, cue, meters) > 0) wanted.push({cue, x: p.x, z: p.z, meters, order: wanted.length});
  };
  for (const event of frame.events) want(event.cue, event);
  // The alarm of the seeder: a two-tone call every period while it lays, starting at once.
  if (frame.seeder?.alarm) {
    if (frame.seconds >= nextAlarm) { want("seeder-alarm", frame.seeder); nextAlarm = frame.seconds + rules.alarm.periodSeconds; }
  } else nextAlarm = 0;
  // Drips of a near hive, at delays drawn between two bounds.
  const hiveMeters = frame.hive ? far(frame.hive) : Infinity;
  if (frame.hive && infestationCueGainV1(rules, "hive-drip", hiveMeters) > 0) {
    const delay = () => rules.hiveDrip.minSeconds + draw(random) * (rules.hiveDrip.maxSeconds - rules.hiveDrip.minSeconds);
    if (nextDrip === null) nextDrip = frame.seconds + delay();
    else if (frame.seconds >= nextDrip) { want("hive-drip", frame.hive); nextDrip = frame.seconds + delay(); }
  } else nextDrip = null;

  wanted.sort((a, b) => rules.cues[b.cue].priority - rules.cues[a.cue].priority || a.meters - b.meters || a.order - b.order);
  const cues: InfestationCuePlayV1[] = [], played = new Set<InfestationCueIdV1>();
  let capped = 0;
  for (const item of wanted) {
    const cue = rules.cues[item.cue], always = cue.floorGain !== undefined;
    const tooSoon = cue.minIntervalSeconds > 0 && (played.has(item.cue) || frame.seconds - (lastAt[item.cue] ?? -Infinity) < cue.minIntervalSeconds);
    if (tooSoon || !always && capped >= rules.maxCuesPerStep) { dropped++; continue; }
    const sound = infestationCueSoundV1(rules, item.cue, item.meters, random);
    if (!sound) continue;
    if (!always) capped++;
    played.add(item.cue); lastAt[item.cue] = frame.seconds;
    cues.push({...sound, cue: item.cue, meters: item.meters, pan: islesAudioPanV1(item.x - at.x, item.z - at.z, frame.yaw)});
  }
  const hive = frame.hive ? infestationLoopSoundV1(rules, "hive", hiveMeters, frame.hive.size) : null;
  const fire = frame.fire ? infestationLoopSoundV1(rules, "fire", 0) : null;
  return {state: {lastAt, nextAlarm, nextDrip}, cues, dropped,
    loops: {hive: hive && frame.hive ? {...hive, pan: islesAudioPanV1(frame.hive.x - at.x, frame.hive.z - at.z, frame.yaw)} : null, fire: fire ? {...fire, pan: 0} : null}};
}

// ───────────────────────────── Player ─────────────────────────────

/** A scene voice (GameAudio.createSceneAudio() gives one): the only thing that touches Web Audio. */
export interface InfestationVoiceV1 {
  play(sound: InfestationSoundV1): boolean;
  loop(key: string, sound: InfestationSoundV1): void;
  stop(): void;
  setSpatial?(gain: number, pan: number): void;
  dispose?(): void;
}

/** Plays the steps on voices it is given: `voices` one-shot voices taken in turn (so each keeps its own side), and
 * one voice per loop. It never creates an AudioContext; with voices that record what they are asked it runs in a test. */
export class IslesInfestationAudioV1 {
  private state = createInfestationAudioStateV1();
  private readonly shots: InfestationVoiceV1[] = [];
  private readonly loops: Record<InfestationLoopIdV1, InfestationVoiceV1>;
  private readonly keys: Partial<Record<InfestationLoopIdV1, string>> = {};
  private turn = 0;
  private paused = false;
  private disposed = false;
  private counts: Record<string, number> = {};
  private captions: {text: string; at: number}[] = [];

  constructor(private readonly rules: InfestationAudioRulesV1, createVoice: () => InfestationVoiceV1, private readonly random: () => number) {
    for (let i = 0; i < Math.max(1, rules.voices); i++) this.shots.push(createVoice());
    this.loops = {hive: createVoice(), fire: createVoice()};
  }

  /** The mode is paused: the loops stop, nothing new sounds. */
  setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    if (paused) for (const id of Object.keys(this.loops) as InfestationLoopIdV1[]) { this.loops[id].stop(); delete this.keys[id]; }
  }

  /** Called each frame with what the mode reports. Returns the captions of the sounds that just started. */
  update(frame: InfestationAudioFrameV1): string[] {
    if (this.disposed || this.paused) return [];
    const step = stepInfestationAudioV1(this.state, this.rules, frame, this.random);
    this.state = step.state;
    const started: string[] = [];
    for (const cue of step.cues) {
      const voice = this.shots[this.turn++ % this.shots.length];
      voice.setSpatial?.(1, cue.pan);
      if (!voice.play(cue.sound)) continue;
      this.counts[cue.cue] = (this.counts[cue.cue] ?? 0) + 1;
      started.push(cue.caption); this.captions.push({text: cue.caption, at: frame.seconds});
    }
    for (const id of Object.keys(this.loops) as InfestationLoopIdV1[]) {
      const loop = step.loops[id], voice = this.loops[id];
      if (!loop) { if (this.keys[id] !== undefined) { voice.stop(); delete this.keys[id]; } continue; }
      voice.setSpatial?.(1, loop.pan);
      if (this.keys[id] === loop.key) continue;
      if (this.keys[id] === undefined) { started.push(loop.caption); this.captions.push({text: loop.caption, at: frame.seconds}); }
      this.keys[id] = loop.key; voice.loop(loop.key, loop.sound);
      this.counts["loop:" + id] = (this.counts["loop:" + id] ?? 0) + 1;
    }
    this.captions = this.captions.slice(-8);
    return started;
  }

  /** What was asked of the audio so far (QA): counts by signal, the loops playing, the last captions. */
  report(): {counts: Record<string, number>; loops: Partial<Record<InfestationLoopIdV1, string>>; captions: {text: string; at: number}[]} {
    return {counts: {...this.counts}, loops: {...this.keys}, captions: [...this.captions]};
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const voice of [...this.shots, ...Object.values(this.loops)]) { voice.stop(); voice.dispose?.(); }
  }
}
