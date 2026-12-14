/** The Isles V1 · the mode's sound, browser side (decision of 6 December 2026). It owns one GameAudio (app/game/sound.ts):
 * the recorded ambience of the biome and the recorded effects (footstep, plasma, hit, trophy, enemy-alert) of public/audio,
 * the saved master/music/effects volumes, the pause, and the browser rule — nothing sounds before a key or a click
 * (GameAudio.unlock refuses without user activation). Where no file exists it synthesizes on the same effects bus with
 * scene voices (app/game/systems/sceneAudio.ts): wind, surf, jungle, city, rain, the engine of the nearest road vehicle,
 * the rotor of the nearest helicopter, distant gunfire at high alert, and a music layer that changes with the alert.
 * The mix itself is pure (islesAudioV1.ts, rules in app/game/data/islesAmbientV1.json). */
import {GameAudio, type GameAudioBiome, type GameMusicContext, type GameSfxId} from "../sound";
import type {GameSceneAudio, SceneAudioSound} from "../systems/sceneAudio";
import {ISLES_BOSS_TELEGRAPH_V2} from "./islesActorSensesV2";
import {islesAudioAmbienceV1, islesAudioBedsV1, islesAudioGunfireDelayV1, islesAudioLoopGainV1, islesAudioMusicLayerV1, islesAudioMusicV1,
  islesAudioPanV1, islesAudioStepV1, type IslesAudioRulesV1, type IslesAudioSurroundV1} from "./islesAudioV1";

/** Volumes of the campaign settings (save.settings): master, music, effects, 0..1. */
export interface IslesAudioMixV1 { masterVolume: number; musicVolume: number; effectsVolume: number; muted?: boolean }

export interface IslesAudioFrameV1 {
  seconds: number; yaw: number;
  surround: IslesAudioSurroundV1; weather: string; night: number; altitude: number; underground: boolean; biome: string;
  alert: number; boss: boolean;
  hunter: {x: number; z: number; moving: boolean; running: boolean; grounded: boolean};
  /** Road vehicles and helicopters near the hunter (positions in metres). */
  vehicles: {x: number; z: number}[];
  helicopters: {x: number; z: number}[];
}

type LoopName = "wind" | "surf" | "jungle" | "city" | "rain" | "pines" | "engine" | "rotor" | "pad";
const LOOPS: LoopName[] = ["wind", "surf", "jungle", "city", "rain", "pines", "engine", "rotor", "pad"];

/** Original synthesized loops, built at a gain (no recording). */
const LOOP_SOUNDS: Record<Exclude<LoopName, "pad">, (gain: number) => SceneAudioSound> = {
  wind: gain => ({noises: [{gain, filterType: "lowpass", filterFrequency: 420}, {gain: gain * 0.35, filterType: "bandpass", filterFrequency: 950}]}),
  surf: gain => ({noises: [{gain, filterType: "lowpass", filterFrequency: 650}, {gain: gain * 0.5, filterType: "bandpass", filterFrequency: 240}]}),
  jungle: gain => ({noises: [{gain: gain * 0.6, filterType: "bandpass", filterFrequency: 4300}], tones: [{frequency: 3150, gain: gain * 0.08, type: "sine", filterFrequency: 6000},
    {frequency: 3420, gain: gain * 0.06, type: "sine", filterFrequency: 6000}]}),
  city: gain => ({noises: [{gain, filterType: "lowpass", filterFrequency: 190}], tones: [{frequency: 62, gain: gain * 0.25, type: "triangle", filterFrequency: 240}]}),
  // Wind in pine needles: a soft high hiss over a low sough, two thin tones a few hertz apart for the slow swell of the gusts.
  pines: gain => ({noises: [{gain: gain * 0.55, filterType: "bandpass", filterFrequency: 2100}, {gain, filterType: "lowpass", filterFrequency: 300}],
    tones: [{frequency: 174, gain: gain * 0.05, type: "sine", filterFrequency: 400}, {frequency: 177, gain: gain * 0.05, type: "sine", filterFrequency: 400}]}),
  rain: gain => ({noises: [{gain, filterType: "highpass", filterFrequency: 2600}, {gain: gain * 0.4, filterType: "bandpass", filterFrequency: 1200}]}),
  engine: gain => ({tones: [{frequency: 47, gain, type: "sawtooth", filterFrequency: 320}, {frequency: 94, gain: gain * 0.4, type: "triangle", filterFrequency: 500}],
    noises: [{gain: gain * 0.3, filterType: "lowpass", filterFrequency: 380}]}),
  // Two low tones six hertz apart beat like blades; a breath of noise for the wash.
  rotor: gain => ({tones: [{frequency: 71, gain, type: "triangle", filterFrequency: 420}, {frequency: 77, gain, type: "triangle", filterFrequency: 420},
    {frequency: 310, gain: gain * 0.12, type: "sawtooth", filterFrequency: 900}], noises: [{gain: gain * 0.6, filterType: "lowpass", filterFrequency: 750}]}),
};

const clampVolume = (n: number, fallback: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;

export class IslesAudioV1 {
  private readonly audio = new GameAudio();
  private readonly rules: IslesAudioRulesV1;
  private readonly voices = new Map<LoopName, GameSceneAudio>();
  private readonly oneShots: GameSceneAudio;
  private readonly musicShots: GameSceneAudio;
  private readonly telegraphShots: GameSceneAudio;
  private readonly keys = new Map<LoopName, string>();
  private mix: IslesAudioMixV1;
  private ambience: string | null = null;
  private music: string | null = null;
  private nextPulse = 0;
  private nextGunfire = 0;
  private lastAlert = 0;
  private stride = 0;
  private last: {x: number; z: number} | null = null;
  private rolls = 0x2f6b1d;
  private disposed = false;
  private paused = false;
  private counts: Record<string, number> = {};
  private pans: Record<string, number> = {};

  constructor(rules: IslesAudioRulesV1, mix: IslesAudioMixV1) {
    this.rules = rules;
    this.mix = mix;
    this.applyMix();
    for (const name of LOOPS) this.voices.set(name, this.audio.createSceneAudio({bus: name === "pad" ? "music" : "effects"}));
    this.oneShots = this.audio.createSceneAudio();
    this.musicShots = this.audio.createSceneAudio({bus: "music"});
    this.telegraphShots = this.audio.createSceneAudio();
  }

  /** The telegraph of a boss attack (Story ISLES-IA-ANIM-2): a synthesized tone that rises toward the blow, with a breath of
   * noise, panned toward the boss (`dx`, `dz` from the hunter, camera `yaw`). No recording. */
  telegraph(dx: number, dz: number, yaw: number, gain: number): void {
    if (this.disposed || this.paused || !(gain > 0)) return;
    const s = ISLES_BOSS_TELEGRAPH_V2.sound, pan = islesAudioPanV1(dx, dz, yaw);
    this.telegraphShots.setSpatial(1, pan);
    if (this.telegraphShots.play({tones: [{frequency: s.frequency, endFrequency: s.endFrequency, duration: s.duration, gain, type: "sawtooth", filterFrequency: s.filterFrequency},
      {frequency: s.frequency * 1.5, endFrequency: s.endFrequency * 1.5, duration: s.duration, gain: gain * 0.4, type: "square", filterFrequency: s.filterFrequency}],
    noises: [{duration: s.duration * 0.6, gain: s.noiseGain, filterType: "bandpass", filterFrequency: s.filterFrequency}]})) this.count("telegraph");
    this.pans.telegraph = pan;
  }

  /** From a key or a pointer event only: the browser lets audio start inside a user gesture. */
  gesture(): void {
    if (this.disposed) return;
    void this.audio.unlock();
  }

  setMix(mix: IslesAudioMixV1): void { this.mix = mix; this.applyMix(); }

  setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    if (paused) { this.last = null; this.stride = 0; }
    this.audio.setPaused(paused);
  }

  private applyMix(): void {
    this.audio.setMix({master: clampVolume(this.mix.masterVolume, 0.8), music: clampVolume(this.mix.musicVolume, 0.65),
      effects: clampVolume(this.mix.effectsVolume, 0.85), muted: Boolean(this.mix.muted)});
  }

  private roll(): number { this.rolls = (Math.imul(this.rolls, 1664525) + 1013904223) >>> 0; return this.rolls / 0x100000000; }

  private count(id: string): void { this.counts[id] = (this.counts[id] ?? 0) + 1; }

  private loop(name: LoopName, gain: number, max: number, sound: (gain: number) => SceneAudioSound): void {
    const voice = this.voices.get(name)!;
    const stepped = islesAudioStepV1(this.rules, gain, max);
    const key = name + ":" + stepped.toFixed(4);
    const changed = this.keys.get(name) !== key;
    // A cached mix key is not a live source: pause cancels scene voices and
    // the first pre-gesture unlock may have been refused by the browser.
    if (!changed && (stepped <= 0 || voice.isPlaying())) return;
    this.keys.set(name, key);
    if (stepped <= 0) { voice.stop(); return; }
    voice.loop(key, sound(stepped));
    if (changed || voice.isPlaying()) this.count("loop:" + name);
  }

  /** A recorded effect of public/audio (procedural fallback of GameAudio when a file is missing). */
  cue(id: Extract<GameSfxId, "plasma" | "hit" | "trophy" | "enemy-alert" | "objective" | "slash">): void {
    if (this.disposed || this.paused) return;
    this.audio.playSfx(id);
    this.count("sfx:" + id);
  }

  /** Called each frame; the mix is worked out four times a second, the steps and the beats each frame. */
  update(frame: IslesAudioFrameV1): void {
    if (this.disposed || this.paused) return;
    const r = this.rules, h = frame.hunter;
    // Footsteps: one per stride on the ground.
    if (this.last && h.grounded && h.moving) {
      this.stride += Math.hypot(h.x - this.last.x, h.z - this.last.z);
      const stride = r.footstepMeters * (h.running ? 1.35 : 1);
      if (this.stride >= stride) { this.stride = 0; this.audio.footstep(h.running ? 1 : 0.6); this.count("footstep"); }
    }
    this.last = {x: h.x, z: h.z};

    const ambience = islesAudioAmbienceV1(r, frame.biome, frame.underground);
    if (ambience !== this.ambience) { this.ambience = ambience; void this.audio.startAmbience(ambience as GameAudioBiome, {fadeSeconds: 1.2}); this.count("ambience:" + ambience); }

    const beds = islesAudioBedsV1(r, frame);
    this.loop("wind", beds.wind, r.beds.wind.max, LOOP_SOUNDS.wind);
    this.loop("surf", beds.surf, r.beds.surf.max, LOOP_SOUNDS.surf);
    this.loop("jungle", beds.jungle, r.beds.jungle.max, LOOP_SOUNDS.jungle);
    this.loop("city", beds.city, r.beds.city.max, LOOP_SOUNDS.city);
    this.loop("rain", beds.rain, r.beds.rain.max, LOOP_SOUNDS.rain);
    this.loop("pines", beds.pines, r.beds.pines.max, LOOP_SOUNDS.pines);

    const nearest = (list: {x: number; z: number}[]) => list.reduce<{d: number; x: number; z: number} | null>((best, item) => {
      const d = Math.hypot(item.x - h.x, item.z - h.z);
      return !best || d < best.d ? {d, x: item.x, z: item.z} : best;
    }, null);
    const car = nearest(frame.vehicles), heli = nearest(frame.helicopters);
    for (const [name, source] of [["engine", car], ["rotor", heli]] as const) {
      const pan = source ? islesAudioPanV1(source.x - h.x, source.z - h.z, frame.yaw) : 0;
      this.voices.get(name)!.setSpatial(1, pan);
      if (source) this.pans[name] = pan; else delete this.pans[name];
    }
    this.loop("engine", car ? islesAudioLoopGainV1(r.loops.vehicle, car.d) : 0, r.loops.vehicle.gain, LOOP_SOUNDS.engine);
    this.loop("rotor", heli ? islesAudioLoopGainV1(r.loops.helicopter, heli.d) : 0, r.loops.helicopter.gain, LOOP_SOUNDS.rotor);

    // Music: the recorded context through GameAudio (no file yet for these: silence) and the synthesized layer.
    const music = islesAudioMusicV1(r, {alert: frame.alert, boss: frame.boss, current: this.music});
    const layer = islesAudioMusicLayerV1(r, music);
    if (music !== this.music) {
      this.music = music; void this.audio.setMusicContext(music as GameMusicContext, {fadeSeconds: 1.5}); this.count("music:" + music);
      this.keys.delete("pad"); this.nextPulse = frame.seconds;
    }
    if (layer) {
      const padGain = layer.padGain;
      const key = "pad:" + music + ":" + padGain.toFixed(3);
      const voice = this.voices.get("pad")!, changed = this.keys.get("pad") !== key;
      if (changed || !voice.isPlaying()) {
        this.keys.set("pad", key);
        voice.loop(key, {tones: layer.pad.map(frequency => ({frequency, gain: padGain, type: "sine" as OscillatorType, filterFrequency: 600}))});
        if (changed || voice.isPlaying()) this.count("loop:pad");
      }
      if (layer.bpm > 0 && frame.seconds >= this.nextPulse) {
        this.nextPulse = frame.seconds + 60 / layer.bpm;
        if (this.musicShots.play({tones: [{frequency: 64, endFrequency: 40, duration: 0.2, gain: layer.pulseGain, type: "sine", filterFrequency: 400}]})) this.count("pulse");
      }
    }

    // Alert: the recorded alarm when the level rises; distant gunfire from its level on.
    if (frame.alert > this.lastAlert) this.cue("enemy-alert");
    this.lastAlert = frame.alert;
    if (frame.seconds >= this.nextGunfire) {
      const delay = islesAudioGunfireDelayV1(r, frame.alert, this.roll());
      if (delay === null) this.nextGunfire = frame.seconds + 1;
      else {
        this.nextGunfire = frame.seconds + delay;
        const shots = 2 + Math.floor(this.roll() * 4), noises = Array.from({length: Math.min(4, shots)}, (_, i) => ({delay: i * (0.09 + this.roll() * 0.05),
          duration: 0.07, gain: 0.05 + this.roll() * 0.03, filterType: "lowpass" as BiquadFilterType, filterFrequency: 1300, endFilterFrequency: 300}));
        if (this.oneShots.play({noises})) this.count("gunfire");
      }
    }
  }

  /** What was asked of the audio so far (QA): loops by key, recorded contexts, counts of cues. */
  report(): {ambience: string | null; music: string | null; loops: Record<string, string>; counts: Record<string, number>; pans: Record<string, number>; mix: ReturnType<GameAudio["getMix"]>} {
    return {ambience: this.ambience, music: this.music, loops: Object.fromEntries(this.keys), counts: {...this.counts}, pans: {...this.pans}, mix: this.audio.getMix()};
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const voice of this.voices.values()) voice.dispose();
    this.oneShots.dispose();
    this.musicShots.dispose();
    this.telegraphShots.dispose();
    this.audio.dispose();
  }
}
