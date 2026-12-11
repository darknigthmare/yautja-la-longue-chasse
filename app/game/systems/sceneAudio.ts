/**
 * A disposable voice on the owning GameAudio effects bus.
 * It never creates an AudioContext or fetches files. Short cues are immediate:
 * a blocked autoplay unlock cannot replay an old impact later.
 */
export interface SceneAudioTone {
  frequency: number;
  endFrequency?: number;
  duration?: number;
  delay?: number;
  gain?: number;
  type?: OscillatorType;
  filterFrequency?: number;
}

export interface SceneAudioNoise {
  duration?: number;
  delay?: number;
  gain?: number;
  filterFrequency?: number;
  endFilterFrequency?: number;
  filterType?: BiquadFilterType;
}

export interface SceneAudioSound {
  tones?: readonly SceneAudioTone[];
  noises?: readonly SceneAudioNoise[];
}

export interface SceneAudioPlayback {
  /** Skip elapsed one-shot audio; never schedule a delayed replay after unlock. */
  offsetSeconds?: number;
}

export interface SceneAudioPort {
  play(sound: SceneAudioSound, playback?: SceneAudioPlayback): boolean;
  loop(key: string, sound: SceneAudioSound): void;
  unlock(): void;
  stop(): void;
  dispose(): void;
}

export interface SceneAudioSample {
  gain: number;
  pan: number;
  lowpassHz: number;
  /** Keep an authored recording intact; apply only click-free attack/release edges. */
  preserveEnvelope?: boolean;
  offsetSeconds?: number;
}

export interface RecordedSceneAudioPort extends Pick<SceneAudioPort, "unlock" | "stop" | "dispose"> {
  playRecorded(id: string, sample: SceneAudioSample): boolean;
}

export interface SceneAudioGraph { context: AudioContext; effects: AudioNode }
export interface SceneAudioOwner {
  /** Null until the shared engine is ready, or while it is paused/disposed. */
  graph: () => SceneAudioGraph | null;
  unlock: () => Promise<void>;
  sample?: (id: string) => AudioBuffer | null;
  released?: () => void;
}

interface Voice {
  source: AudioScheduledSourceNode;
  envelope: GainNode;
  nodes: AudioNode[];
  loop: boolean;
  context: AudioContext;
}

interface SpatialOutput {
  context: AudioContext;
  destination: AudioNode;
  gain: GainNode;
  pan: StereoPannerNode | null;
  lowpass: BiquadFilterNode | null;
  /** Source coloration is independent of distance and world obstruction. */
  voiceGain: GainNode | null;
  voiceLowpass: BiquadFilterNode | null;
}

const SILENCE = .0001;
const finite = (value: number | undefined, fallback: number, minimum: number, maximum: number) =>
  Number.isFinite(value) ? Math.max(minimum, Math.min(maximum, value!)) : fallback;
const spatialCutoff = (value: number | null, context: AudioContext) => {
  const nyquist = Number.isFinite(context.sampleRate) && context.sampleRate > 0 ? context.sampleRate / 2 : 14_000;
  return value === null ? nyquist : Math.min(value, nyquist);
};

const progressedFrequency = (from: number, to: number, progress: number) => from * Math.pow(to / from, progress);
function progressedGain(gain: number, duration: number, elapsed: number): number {
  if (elapsed <= 0) return gain;
  const attack = Math.min(.018, duration * .15);
  if (elapsed < attack) return Math.max(SILENCE, SILENCE + (gain - SILENCE) * elapsed / attack);
  return Math.max(SILENCE, gain * Math.pow(SILENCE / Math.max(gain, SILENCE), (elapsed - attack) / (duration - attack)));
}

export class GameSceneAudio implements SceneAudioPort, RecordedSceneAudioPort {
  private readonly owner: SceneAudioOwner;
  private readonly voices = new Set<Voice>();
  private desiredLoop: { key: string; sound: SceneAudioSound } | null = null;
  private activeLoop: string | null = null;
  private generation = 0;
  private unlockAttempt = -1;
  private disposed = false;
  private spatial: {gain: number; pan: number; lowpassHz?: number | null} | null = null;
  private spatialOutput: SpatialOutput | null = null;
  private voiceFilter: {gain: number; lowpassHz: number | null} | null = null;

  constructor(owner: SceneAudioOwner) { this.owner = owner; }

  /** Triggered by an input gesture; no one-shot is retained behind this promise. */
  unlock(): void {
    if (this.disposed) return;
    const generation = this.generation;
    this.unlockAttempt = generation;
    void this.owner.unlock().then(() => {
      if (!this.disposed && this.generation === generation) this.startRequestedLoop();
    }).catch(() => undefined);
  }

  play(sound: SceneAudioSound, playback: SceneAudioPlayback = {}): boolean {
    if (this.disposed) return false;
    if (playback.offsetSeconds !== undefined && (!Number.isFinite(playback.offsetSeconds) || playback.offsetSeconds < 0)) return false;
    const graph = this.soundGraph();
    if (!graph) return false;
    return this.addSound(graph, sound, false, playback.offsetSeconds ?? 0);
  }

  /** Actual owned sources, including delayed layers, rather than a presentation
   * deadline. Observing an unavailable owner cancels suspended sources so an
   * obsolete one-shot cannot resume later with an already invalid receipt. */
  isPlaying(): boolean {
    if (this.disposed || this.voices.size === 0) return false;
    const graph = this.owner.graph();
    if (!graph || [...this.voices].some(voice => voice.context !== graph.context)) {
      this.stop();
      return false;
    }
    return true;
  }

  /** One owned spatial bus for all layers, without touching another actor or the master mix.
   * Optional obstruction filtering follows this channel only; null bypasses it
   * at Nyquist, and gain/pan-only calls retain its chosen cutoff. Channels never
   * opting in keep their original graph. */
  setSpatial(gain: number, pan: number, lowpassHz?: number | null): void {
    if (this.disposed) return;
    const next = {gain: finite(gain, 0, 0, 1), pan: finite(pan, 0, -1, 1),
      lowpassHz: lowpassHz === undefined ? this.spatial?.lowpassHz : lowpassHz === null ? null : finite(lowpassHz, 14_000, 40, 14_000)};
    if (this.spatial && Math.abs(next.gain - this.spatial.gain) < .0001 && Math.abs(next.pan - this.spatial.pan) < .0001 &&
        next.lowpassHz === this.spatial.lowpassHz) return;
    this.spatial = next;
    const output = this.spatialOutput;
    if (!output) return;
    if (next.lowpassHz !== undefined && !output.lowpass) {
      output.lowpass = this.createSpatialLowpass(output.context, next.lowpassHz);
      output.gain.disconnect();
      output.gain.connect(output.lowpass);
      output.lowpass.connect(output.pan ?? output.destination);
    }
    const now = output.context.currentTime;
    const parameters: [AudioParam, number][] = [[output.gain.gain, next.gain]];
    if (output.pan) parameters.push([output.pan.pan, next.pan]);
    if (output.lowpass && next.lowpassHz !== undefined)
      parameters.push([output.lowpass.frequency, spatialCutoff(next.lowpassHz, output.context)]);
    for (const [parameter, value] of parameters) {
      parameter.cancelScheduledValues(now);
      parameter.setValueAtTime(parameter.value, now);
      parameter.linearRampToValueAtTime(value, now + .03);
    }
  }

  /** A continuous source filter, before the independent spatial bus. Existing
   * scheduled sources are rerouted only when first opting in; their envelopes,
   * start/stop times and playback offsets remain untouched. */
  protected setVoiceFilter(gain: number, lowpassHz: number | null): void {
    if (this.disposed) return;
    const next = {gain: finite(gain, 1, 0, 1), lowpassHz: lowpassHz === null ? null : finite(lowpassHz, 14_000, 40, 14_000)};
    if (this.voiceFilter?.gain === next.gain && this.voiceFilter.lowpassHz === next.lowpassHz) return;
    this.voiceFilter = next;
    // Choosing an equipment state while silent never allocates audio resources.
    if (!this.isPlaying()) return;
    const graph = this.soundGraph(), output = this.spatialOutput;
    if (!graph || !output?.voiceGain || !output.voiceLowpass) return;
    const now = graph.context.currentTime;
    if (!Number.isFinite(now) || now < 0) { this.stop(); return; }
    for (const [parameter, value] of [[output.voiceGain.gain, next.gain],
      [output.voiceLowpass.frequency, spatialCutoff(next.lowpassHz, graph.context)]] as const) {
      parameter.cancelScheduledValues(now);
      parameter.setValueAtTime(parameter.value, now);
      parameter.linearRampToValueAtTime(value, now + .03);
    }
  }

  playRecorded(id: string, sample: SceneAudioSample): boolean {
    if (this.disposed) return false;
    const gain = finite(sample.gain, 0, 0, 1);
    if (gain <= 0 || !this.owner.graph()) return false;
    const buffer = this.owner.sample?.(id);
    if (!buffer || !Number.isFinite(buffer.duration) || buffer.duration <= 0) return false;
    const offset = sample.offsetSeconds ?? 0;
    if (!Number.isFinite(offset) || offset < 0 || offset >= buffer.duration) return false;
    const graph = this.soundGraph();
    if (!graph) return false;

    const { context, effects } = graph;
    const nodes: AudioNode[] = [];
    let voice: Voice | null = null;
    try {
      const source = context.createBufferSource();
      nodes.push(source);
      const filter = context.createBiquadFilter();
      nodes.push(filter);
      const envelope = context.createGain();
      nodes.push(envelope);
      source.buffer = buffer;
      filter.type = "lowpass";
      filter.frequency.value = finite(sample.lowpassHz, 8_000, 40, 14_000);
      filter.Q.value = .707;
      source.connect(filter);
      filter.connect(envelope);
      if (typeof context.createStereoPanner === "function") {
        const panner = context.createStereoPanner();
        nodes.push(panner);
        panner.pan.value = finite(sample.pan, 0, -1, 1);
        envelope.connect(panner);
        panner.connect(effects);
      } else {
        envelope.connect(effects);
      }
      voice = { source, envelope, nodes, loop: false, context };
      this.beginVoice(voice, context.currentTime, buffer.duration - offset, gain, sample.preserveEnvelope, offset);
      return true;
    } catch {
      if (voice && this.voices.has(voice)) this.stopVoice(voice, 0);
      else for (const node of nodes) node.disconnect();
      if (this.voices.size === 0) this.releaseSpatialOutput();
      return false;
    }
  }

  loop(key: string, sound: SceneAudioSound): void {
    if (this.disposed) return;
    if (this.desiredLoop?.key !== key) {
      this.generation += 1;
      this.desiredLoop = { key, sound };
      this.activeLoop = null;
      for (const voice of this.voices) if (voice.loop) this.stopVoice(voice, .16);
    }
    this.startRequestedLoop();
    if (this.activeLoop === null && this.unlockAttempt !== this.generation) this.unlock();
  }

  /** Stop both persistent and short sounds, including voices already fading out. */
  stop(): void {
    this.generation += 1;
    this.desiredLoop = null;
    this.activeLoop = null;
    for (const voice of [...this.voices]) this.stopVoice(voice, 0);
    this.releaseSpatialOutput();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.owner.released?.();
  }

  private startRequestedLoop(): void {
    if (this.disposed || !this.desiredLoop || this.activeLoop === this.desiredLoop.key) return;
    const graph = this.soundGraph();
    if (!graph) return;
    if (this.addSound(graph, this.desiredLoop.sound, true)) this.activeLoop = this.desiredLoop.key;
  }

  private soundGraph(): SceneAudioGraph | null {
    const graph = this.owner.graph();
    if (!graph || !this.spatial && !this.voiceFilter) return graph;
    if (this.spatialOutput && (this.spatialOutput.context !== graph.context || this.spatialOutput.destination !== graph.effects)) {
      for (const voice of [...this.voices]) this.stopVoice(voice, 0);
      this.releaseSpatialOutput();
    }
    if (!this.spatialOutput) {
      const gain = graph.context.createGain();
      const pan = typeof graph.context.createStereoPanner === "function" ? graph.context.createStereoPanner() : null;
      const lowpass = this.spatial?.lowpassHz === undefined ? null : this.createSpatialLowpass(graph.context, this.spatial.lowpassHz);
      gain.gain.value = this.spatial?.gain ?? 1;
      const output: AudioNode = lowpass ?? gain;
      if (lowpass) gain.connect(lowpass);
      if (pan) { pan.pan.value = this.spatial?.pan ?? 0; output.connect(pan); pan.connect(graph.effects); }
      else output.connect(graph.effects);
      this.spatialOutput = {context: graph.context, destination: graph.effects, gain, pan, lowpass, voiceGain: null, voiceLowpass: null};
    }
    const output = this.spatialOutput;
    if (this.voiceFilter && !output.voiceGain) {
      output.voiceGain = graph.context.createGain();
      output.voiceLowpass = this.createSpatialLowpass(graph.context, this.voices.size ? null : this.voiceFilter.lowpassHz);
      output.voiceGain.gain.value = this.voices.size ? 1 : this.voiceFilter.gain;
      output.voiceGain.connect(output.voiceLowpass); output.voiceLowpass.connect(output.gain);
      for (const voice of this.voices) {
        const tail = voice.nodes[voice.nodes.length - 1];
        tail.disconnect(); tail.connect(output.voiceGain);
      }
    }
    return {context: graph.context, effects: output.voiceGain ?? output.gain};
  }

  private releaseSpatialOutput(): void {
    this.spatialOutput?.voiceGain?.disconnect();
    this.spatialOutput?.voiceLowpass?.disconnect();
    this.spatialOutput?.gain.disconnect();
    this.spatialOutput?.lowpass?.disconnect();
    this.spatialOutput?.pan?.disconnect();
    this.spatialOutput = null;
  }

  private createSpatialLowpass(context: AudioContext, cutoff: number | null): BiquadFilterNode {
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = spatialCutoff(cutoff, context);
    filter.Q.value = .707;
    return filter;
  }

  private addSound(graph: SceneAudioGraph, sound: SceneAudioSound, loop: boolean, offset = 0): boolean {
    const before = this.voices.size;
    // Authored presets stay small; malformed callers cannot allocate unbounded layers.
    for (const tone of (sound.tones ?? []).slice(0, 6)) this.addTone(graph, tone, loop, offset);
    for (const noise of (sound.noises ?? []).slice(0, 4)) this.addNoise(graph, noise, loop, offset);
    if (this.voices.size === 0) this.releaseSpatialOutput();
    return this.voices.size > before;
  }

  private addTone({ context, effects }: SceneAudioGraph, tone: SceneAudioTone, loop: boolean, offset: number): void {
    const gain = finite(tone.gain, .08, 0, .5);
    if (gain === 0) return;
    const delay = loop ? 0 : finite(tone.delay, 0, 0, 2);
    const duration = finite(tone.duration, .18, .025, 4);
    if (!loop && offset >= delay + duration) return;
    const elapsed = loop ? 0 : Math.max(0, offset - delay);
    const source = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    const start = context.currentTime + Math.max(0, delay - offset);
    const frequency = finite(tone.frequency, 120, 20, 12_000);
    const endFrequency = finite(tone.endFrequency, frequency, 20, 12_000);
    source.type = tone.type ?? 'sine';
    source.frequency.setValueAtTime(progressedFrequency(frequency, endFrequency, elapsed / duration), start);
    if (!loop) source.frequency.exponentialRampToValueAtTime(endFrequency, start + duration - elapsed);
    filter.type = 'lowpass';
    filter.frequency.value = finite(tone.filterFrequency, 2_800, 40, 14_000);
    filter.Q.value = .55;
    source.connect(filter); filter.connect(envelope); envelope.connect(effects);
    this.beginVoice({ source, envelope, nodes: [source, filter, envelope], loop, context }, start, duration - elapsed, progressedGain(gain, duration, elapsed));
  }

  private addNoise({ context, effects }: SceneAudioGraph, noise: SceneAudioNoise, loop: boolean, offset: number): void {
    const gain = finite(noise.gain, .08, 0, .5);
    if (gain === 0) return;
    const delay = loop ? 0 : finite(noise.delay, 0, 0, 2);
    const duration = finite(noise.duration, .25, .035, 4);
    if (!loop && offset >= delay + duration) return;
    const elapsed = loop ? 0 : Math.max(0, offset - delay);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    const start = context.currentTime + Math.max(0, delay - offset);
    const frames = Math.max(1, Math.ceil(context.sampleRate * (loop ? 2.1 : duration + .03)));
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const samples = buffer.getChannelData(0);
    // Repeatable original noise, independent from the game's random/ecology state.
    let seed = 0x36fa947;
    for (let i = 0; i < frames; i += 1) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; samples[i] = seed / 0x80000000 - 1; }
    source.buffer = buffer;
    source.loop = loop;
    filter.type = noise.filterType ?? 'bandpass';
    const frequency = finite(noise.filterFrequency, 650, 20, 14_000);
    const endFrequency = finite(noise.endFilterFrequency, frequency, 20, 14_000);
    filter.frequency.setValueAtTime(progressedFrequency(frequency, endFrequency, elapsed / duration), start);
    if (!loop) filter.frequency.exponentialRampToValueAtTime(endFrequency, start + duration - elapsed);
    filter.Q.value = .65;
    source.connect(filter); filter.connect(envelope); envelope.connect(effects);
    this.beginVoice({ source, envelope, nodes: [source, filter, envelope], loop, context }, start, duration - elapsed, progressedGain(gain, duration, elapsed), false, elapsed);
  }

  private beginVoice(voice: Voice, start: number, duration: number, gain: number, preserveEnvelope = false, bufferOffset = 0): void {
    const parameter = voice.envelope.gain;
    parameter.setValueAtTime(SILENCE, start);
    parameter.linearRampToValueAtTime(gain, start + (voice.loop ? .35 : Math.min(.018, duration * .15)));
    if (!voice.loop) {
      if (preserveEnvelope) parameter.setValueAtTime(gain, start + Math.max(Math.min(.018, duration * .15), duration - .015));
      parameter.exponentialRampToValueAtTime(SILENCE, start + duration);
    }
    this.voices.add(voice);
    voice.source.onended = () => this.releaseVoice(voice);
    if (bufferOffset > 0) (voice.source as AudioBufferSourceNode).start(start, bufferOffset);
    else voice.source.start(start);
    if (!voice.loop) voice.source.stop(start + duration + .025);
  }

  private stopVoice(voice: Voice, fade: number): void {
    const at = voice.context.currentTime;
    const parameter = voice.envelope.gain;
    parameter.cancelScheduledValues(at);
    parameter.setValueAtTime(fade ? parameter.value : 0, at);
    if (fade) parameter.linearRampToValueAtTime(0, at + fade);
    try { voice.source.stop(at + fade); } catch { /* An already ended voice is safe to release. */ }
    if (!fade) this.releaseVoice(voice);
    // A retiring loop must not be rescheduled by another rapid phase change.
    voice.loop = false;
  }

  private releaseVoice(voice: Voice): void {
    if (!this.voices.delete(voice)) return;
    voice.source.onended = null;
    for (const node of voice.nodes) node.disconnect();
    if (this.voices.size === 0) this.releaseSpatialOutput();
  }
}
