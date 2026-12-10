import assert from "node:assert/strict";
import test from "node:test";
import { build, stop } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/mimicryPreviewV277';
  export * from './app/game/systems/mimicryAudioV275';`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
stop();
const frame = (nowSeconds = 10, extra = {}) => ({ nowSeconds, paused: true, alive: true, hidden: false, ...extra });
const all = ["yautja-click", "yautja-roar", "congo-releve", "congo-pirogue", "congo-guetteur"];
function fixture(available = all) {
  const channels = [];
  let ready = true, audioTime = 0;
  const factory = kind => {
    const channel = { kind, calls: [], spatial: [], stops: 0, disposals: 0,
      setSpatial(gain, pan) { this.spatial.push({ gain, pan }); },
      stop() { this.stops++; }, dispose() { this.disposals++; },
      playRecorded(id, options) { this.calls.push({ id, options }); return ready; },
      cue(cue, options) {
        this.calls.push({ cue, options });
        if (!ready) return null;
        const startedAt = audioTime;
        return { cue, startedAt, duration: cue === "roar" ? 2.1 : 1.1, source: "synth",
          time: () => this.stops || this.disposals ? null : audioTime - startedAt };
      },
    };
    channels.push(channel); return channel;
  };
  const options = { availableClipIds: available, createSceneAudio: () => factory("recording"), createYautjaVocalAudio: () => factory("vocal") };
  return { preview: m.createMimicryPreviewV277(options), channels, options,
    ready(value) { ready = value; }, time(value) { audioTime = value; } };
}

test("audition admits only the acquired inventory frozen at admission", () => {
  const available = ["yautja-click", "yautja-roar"], h = fixture(available);
  available.push("congo-releve");
  for (const id of ["congo-releve", "unknown", "__proto__"]) {
    assert.equal(h.preview.toggle(id, frame()).status, "unavailable");
    assert.equal(h.channels.length, 0);
  }
  assert.equal(h.preview.toggle("yautja-click", frame()).status, "playing");
  assert.equal(h.channels.length, 1);
});

test("recorded voices use their exact native sample and centred effects channel", () => {
  const h = fixture();
  for (const suffix of ["releve", "pirogue", "guetteur"]) {
    assert.equal(h.preview.toggle(`congo-${suffix}`, frame()).clipId, `congo-${suffix}`);
    const channel = h.channels.at(-1);
    assert.equal(channel.kind, "recording");
    assert.deepEqual(channel.calls, [{ id: `mimicry-congo-${suffix}`, options: {
      gain: 1, pan: 0, lowpassHz: 12000, preserveEnvelope: true,
    } }]);
    assert.deepEqual(channel.spatial[0], { gain: .86, pan: 0 });
  }
  assert.equal(h.channels.filter(channel => !channel.disposals).length, 1);
});

test("the same button stops; a new voice replaces and disposes the previous channel", () => {
  const h = fixture();
  h.preview.toggle("yautja-click", frame());
  assert.equal(h.channels[0].calls[0].cue, "click");
  h.preview.toggle("yautja-roar", frame(10.1));
  assert.equal(h.channels[0].disposals, 1);
  assert.equal(h.channels[1].calls[0].cue, "roar");
  assert.equal(h.preview.toggle("yautja-roar", frame(10.2)).status, "idle");
  h.preview.stop(); h.preview.stop();
  assert.equal(h.channels[1].disposals, 1);
  assert.equal(h.channels[1].stops, 1);
});

test("presentation time ends the audition while hunt simulation remains paused", () => {
  const h = fixture();
  h.preview.toggle("yautja-click", frame());
  assert.equal(h.preview.update(frame(10.5)).status, "playing");
  assert.equal(h.preview.update(frame(11.2)).status, "idle");
  assert.equal(h.channels[0].disposals, 1);
  h.preview.toggle("yautja-roar", frame(12));
  h.time(2.2);
  assert.equal(h.preview.update(frame(12.1)).status, "idle", "a native receipt can finish before the advertised wall deadline");
});

test("resume, death, hidden pages and invalid clocks stop and never resume an old audition", () => {
  for (const blocked of [frame(10.1, { paused: false }), frame(10.1, { alive: false }),
    frame(10.1, { hidden: true }), frame(NaN), frame(Infinity), frame(-1), frame(9)]) {
    const h = fixture();
    h.preview.toggle("congo-releve", frame());
    assert.equal(h.preview.update(blocked).status, "idle");
    assert.equal(h.channels[0].disposals, 1);
    assert.equal(h.preview.update(frame(11)).status, "idle");
    assert.equal(h.channels.length, 1, "restoring focus/unlocking sound does not queue a replay");
  }
  for (const blocked of [frame(10, { paused: false }), frame(10, { alive: false }), frame(10, { hidden: true })]) {
    const h = fixture();
    assert.equal(h.preview.toggle("yautja-roar", blocked).status, "idle");
    assert.equal(h.channels.length, 0);
  }
});

test("unavailable sound requires a fresh explicit request and cannot change the active voice", () => {
  const h = fixture(); h.ready(false);
  assert.equal(h.preview.toggle("congo-guetteur", frame()).status, "unavailable");
  assert.equal(h.channels[0].disposals, 1);
  h.ready(true);
  assert.equal(h.preview.update(frame(11)).status, "unavailable");
  assert.equal(h.channels.length, 1);
  assert.equal(h.preview.toggle("congo-guetteur", frame(11.1)).status, "playing");
  assert.equal(h.channels.length, 2);
});

test("audition stop does not silence deployed devices or consume their serials", () => {
  const h = fixture(), world = m.createMimicryAudioV275(h.options);
  const event = { id: "snare:1", deviceId: "snare", serial: 1, clipId: "yautja-roar", playbackSeconds: 2.1, x: 0, y: 0 };
  const worldFrame = { elapsedSeconds: 5, listener: { x: 0, y: 0 }, sources: [{ id: "snare", x: 0, y: 0 }] };
  assert.equal(world.play(event, worldFrame), true);
  h.preview.toggle("yautja-roar", frame());
  h.preview.stop();
  assert.equal(h.channels[0].disposals, 0);
  assert.equal(world.stats().active, 1);
  assert.equal(world.play(event, worldFrame), false);
  assert.equal(world.play({ ...event, serial: 2 }, worldFrame), true);
  world.dispose();
});

test("closing the owner releases the channel once and blocks later requests", () => {
  const h = fixture(); h.preview.toggle("congo-pirogue", frame());
  h.preview.dispose(); h.preview.dispose(); h.preview.stop();
  assert.equal(h.channels[0].disposals, 1);
  assert.equal(h.preview.toggle("yautja-click", frame(11)).status, "idle");
  assert.equal(h.preview.update(frame(12)).status, "idle");
  assert.equal(h.channels.length, 1);
});

test("native factory failures remain recoverable without leaking channels or queuing audio", () => {
  for (const kind of ["createSceneAudio", "createYautjaVocalAudio"]) {
    const preview = m.createMimicryPreviewV277({ availableClipIds: all, [kind]: () => { throw Error("device unavailable"); } });
    assert.equal(preview.toggle(kind === "createSceneAudio" ? "congo-releve" : "yautja-click", frame()).status, "unavailable");
    assert.equal(preview.update(frame(11)).status, "unavailable");
    preview.dispose();
  }
});
