import type { IslesAudioListenerV270 } from "./islesRemoteAudioV270";
import { islesSpatialBiomaskV4, type IslesBiomaskAudioChannelV4 } from "./islesRemoteBiomaskAudioV4";
import { islesBiomaskSoundDurationV4, islesBiomaskSoundV4, islesBiomaskWorldSfxV4, type IslesBiomaskWorldSoundV4 } from "./islesBiomaskSfxV4";

/** Local detached-object impacts use the same effects bus and metre attenuation
 * as remote impacts. No network identity, pending unlock, or replay queue. */
export function createIslesLocalGroundMaskAudioV5(options: { createChannel: () => IslesBiomaskAudioChannelV4 | null; nowMs: () => number }) {
  const active: { channel: IslesBiomaskAudioChannelV4; until: number; event: IslesBiomaskWorldSoundV4 }[] = [];
  let disposed = false, last = -Infinity;
  const stop = () => { for (const voice of active) { voice.channel.stop(); voice.channel.dispose(); } active.length = 0; };
  return {
    update(listener: IslesAudioListenerV270, blocked = false) {
      const now = options.nowMs();
      if (disposed || blocked || !Number.isFinite(now) || now < last) { stop(); last = now; return; }
      last = now;
      for (let i = active.length - 1; i >= 0; i--) {
        const voice = active[i], spatial = islesSpatialBiomaskV4(listener, voice.event.position, voice.event.type);
        if (now >= voice.until || spatial.gain <= 0) { voice.channel.stop(); voice.channel.dispose(); active.splice(i, 1); }
        else voice.channel.setSpatial(spatial.gain, spatial.pan);
      }
    },
    play(events: readonly IslesBiomaskWorldSoundV4[], maskId: string, listener: IslesAudioListenerV270, blocked = false) {
      if (disposed || blocked) { stop(); return 0; }
      const now = options.nowMs(); if (!Number.isFinite(now) || now < last) { stop(); return 0; }
      let played = 0;
      for (const event of events) {
        if (event.type !== "ground-impact" && event.type !== "ground-damage" && event.type !== "ground-failure") continue;
        const cue = islesBiomaskWorldSfxV4(event.type, maskId), spatial = islesSpatialBiomaskV4(listener, event.position, event.type);
        if (!cue || spatial.gain <= 0 || active.length >= 4) continue;
        const channel = options.createChannel(); if (!channel) continue;
        channel.setSpatial(spatial.gain, spatial.pan);
        if (!channel.play(islesBiomaskSoundV4(cue))) { channel.dispose(); continue; }
        active.push({ channel, until: now + islesBiomaskSoundDurationV4(cue) * 1000, event: { ...event, position: { ...event.position } } });
        played++;
      }
      last = now; return played;
    },
    stop,
    dispose() { if (disposed) return; disposed = true; stop(); },
  };
}
