/** Presentation of the existing voice-memory events. No microphone or gameplay mutation. */
export type BiomaskAudioIntentV270 = "capture" | "playback";
export type BiomaskMediaStatusV270 = "loading" | "playing" | "buffering" | "seeking" | "paused" | "ended" | "stopped" | "failed";
export type BiomaskAudioPhaseV270 = "acquiring" | "capturing" | "buffering" | "seeking" | "analysing" | "stored" | "playing" | "paused" | "finished" | "interrupted" | "unavailable";

export const BIOMASK_AUDIO_ANALYSIS_MS_V270 = 720;
export const BIOMASK_AUDIO_COLUMNS_V270 = 72;

export type BiomaskAudioEnvelopeV270 = { duration: number; peaks: readonly number[] };

const finite = (value: number, fallback = 0) => Number.isFinite(value) ? value : fallback;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, finite(value)));

/** Downsample the decoded game clip. Silence stays silent; no decorative random signal. */
export function buildBiomaskAudioEnvelopeV270(
  channels: readonly Float32Array[], sampleRate: number, columnCount = 768,
): BiomaskAudioEnvelopeV270 {
  const length = Math.max(0, ...channels.map(channel => channel.length));
  const count = Math.round(clamp(columnCount, 1, 2048));
  if (!length || !Number.isFinite(sampleRate) || sampleRate <= 0) return { duration: 0, peaks: Array(count).fill(0) };
  const peaks: number[] = [];
  for (let column = 0; column < count; column += 1) {
    const from = Math.floor(column * length / count);
    const to = Math.max(from + 1, Math.floor((column + 1) * length / count));
    let peak = 0;
    let squared = 0;
    let samples = 0;
    for (const channel of channels) {
      for (let index = from; index < Math.min(to, channel.length); index += 1) {
        const amplitude = clamp(Math.abs(finite(channel[index])), 0, 1);
        peak = Math.max(peak, amplitude);
        squared += amplitude * amplitude;
        samples += 1;
      }
    }
    // Fixed gain makes soft recordings visible without turning a noise floor into full-scale peaks.
    peaks.push(Math.min(1, Math.max(peak * 0.8, Math.sqrt(squared / Math.max(1, samples)) * 2.2)));
  }
  return { duration: length / sampleRate, peaks };
}

/** A trailing oscilloscope window follows media time. Aggregate each display
 * interval instead of point-sampling it: a short consonant/impact between two
 * display columns must survive the reduction. Only fully heard envelope bins
 * are exposed; the currently decoding bin may still contain future samples. */
export function sampleBiomaskAudioTraceV270(
  envelope: BiomaskAudioEnvelopeV270 | null, seconds: number,
  columns = BIOMASK_AUDIO_COLUMNS_V270, windowSeconds = 1.65,
): number[] {
  const count = Math.round(clamp(columns, 1, 256));
  if (!envelope || !Number.isFinite(envelope.duration) || envelope.duration <= 0 || !envelope.peaks.length) return Array(count).fill(0);
  const end = clamp(seconds, 0, envelope.duration);
  const window = clamp(windowSeconds, 0.05, 10);
  const heard = Math.min(envelope.peaks.length, Math.floor(end / envelope.duration * envelope.peaks.length));
  return Array.from({ length: count }, (_, column) => {
    const from = end - window + column / count * window;
    const to = end - window + (column + 1) / count * window;
    if (to <= 0 || from >= envelope.duration) return 0;
    const first = Math.max(0, Math.floor(from / envelope.duration * envelope.peaks.length));
    const last = Math.min(heard, Math.ceil(to / envelope.duration * envelope.peaks.length));
    let peak = 0;
    for (let index = first; index < last; index += 1) peak = Math.max(peak, clamp(envelope.peaks[index], 0, 1));
    return peak;
  });
}

/** Fixed trace for analysis/reduced motion. During capture, only samples at or
 * before throughSeconds are exposed: decoding a file is not hearing its future. */
export function biomaskAudioOverviewV270(envelope: BiomaskAudioEnvelopeV270 | null,
  columns = BIOMASK_AUDIO_COLUMNS_V270, throughSeconds?: number): number[] {
  const count = Math.round(clamp(columns, 1, 256));
  if (!envelope?.peaks.length) return Array(count).fill(0);
  const heard = throughSeconds === undefined ? envelope.peaks.length
    : envelope.duration > 0 ? Math.floor(clamp(throughSeconds, 0, envelope.duration) / envelope.duration * envelope.peaks.length) : 0;
  return Array.from({ length: count }, (_, column) => {
    const from = Math.floor(column * envelope.peaks.length / count);
    const to = Math.max(from + 1, Math.floor((column + 1) * envelope.peaks.length / count));
    let peak = 0;
    for (let index = from; index < Math.min(to, heard); index += 1) peak = Math.max(peak, clamp(envelope.peaks[index], 0, 1));
    return peak;
  });
}

export function biomaskAudioPhaseV270({ intent, media, confirmed, analysisMs, suspended = false }: {
  intent: BiomaskAudioIntentV270;
  media: BiomaskMediaStatusV270;
  confirmed: boolean;
  analysisMs: number;
  suspended?: boolean;
}): BiomaskAudioPhaseV270 {
  if (media === "stopped") return "interrupted";
  if (media === "paused") return "paused";
  if (intent === "playback" && media === "failed") return "unavailable";
  if (intent === "playback" && media === "ended") return "finished";
  if (intent === "capture" && (media === "ended" || media === "failed")) {
    // Audio/render completion never creates a captured phrase. The real saved view must confirm it.
    if (confirmed && finite(analysisMs) >= BIOMASK_AUDIO_ANALYSIS_MS_V270) return "stored";
    return suspended ? "paused" : "analysing";
  }
  if (suspended) return "paused";
  if (media === "loading") return "acquiring";
  if (media === "buffering") return "buffering";
  if (media === "seeking") return "seeking";
  return intent === "capture" ? "capturing" : "playing";
}

/** Four mask glyphs follow the same clocks as the trace. There is deliberately
 * no independent CSS/random oscillator to keep moving through a paused signal. */
export function biomaskAudioGlyphV272(seconds: number, analysisMs?: number): number {
  if (analysisMs !== undefined) return Math.min(3, Math.floor(clamp(analysisMs, 0, BIOMASK_AUDIO_ANALYSIS_MS_V270) / BIOMASK_AUDIO_ANALYSIS_MS_V270 * 4));
  return Math.floor(Math.max(0, finite(seconds)) / 0.28) % 4;
}

export function advanceBiomaskAnalysisV270(elapsedMs: number, deltaMs: number, media: BiomaskMediaStatusV270, suspended: boolean): number {
  const elapsed = clamp(elapsedMs, 0, BIOMASK_AUDIO_ANALYSIS_MS_V270);
  if (suspended || (media !== "ended" && media !== "failed")) return elapsed;
  // Clamp dropped frames, so a hidden tab or suspended device cannot jump through the feedback.
  return Math.min(BIOMASK_AUDIO_ANALYSIS_MS_V270, elapsed + clamp(deltaMs, 0, 100));
}
